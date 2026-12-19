import { CLINICAL_THRESHOLDS, STRICT_MESSAGES } from "./constants";
import { computeTrend, isReadingOutdated, sortReadingsAsc } from "./glucose-engine";
import { getMedicationById } from "./medications-db";
import type {
  ContributingFactor,
  DriverMedication,
  GlucoseReading,
  MealEvent,
  ObservedHypoStatus,
  RiskAssessment,
  StageALevel,
} from "./types";
import { newId, nowIso } from "./store";

export interface RiskEvaluationInput {
  userId: string;
  readings: GlucoseReading[];
  driverMedications: DriverMedication[];
  previousHypoHistory: boolean;
  lastMeal?: MealEvent | null;
  staleThresholdMinutes?: number;
  deviceConnectedVirtual: boolean;
}

/**
 * Stage A — Transparent Clinical Rule-Based Assessment
 * Stage B — Modular ML stub (NEVER claims trained or returns fabricated probabilities)
 */
export function evaluateHypoRisk(input: RiskEvaluationInput): RiskAssessment {
  const evaluatedAt = nowIso();
  const staleMin = input.staleThresholdMinutes ?? CLINICAL_THRESHOLDS.defaultStaleMinutes;
  const factors: ContributingFactor[] = [];

  const activeMeds = input.driverMedications.filter((m) => m.is_active);
  const enriched = activeMeds.map((dm) => ({
    dm,
    ref: getMedicationById(dm.medication_id),
  }));

  const highRiskMeds = enriched.filter((e) => e.ref?.hypo_risk_level === "high");
  const modRiskMeds = enriched.filter((e) => e.ref?.hypo_risk_level === "moderate");
  const lowRiskMeds = enriched.filter((e) => e.ref?.hypo_risk_level === "low");

  for (const { dm, ref } of highRiskMeds) {
    factors.push({
      factor: `High-risk medication class: ${ref?.drug_class}`,
      category: "medication",
      severity: "high",
      detail: `${ref?.generic_name} (${dm.dosage} — ${dm.schedule}) carries clinically significant hypoglycaemia risk. Never alter dosage without your clinician.`,
    });
  }

  for (const { dm, ref } of modRiskMeds) {
    factors.push({
      factor: `Moderate-risk medication class: ${ref?.drug_class}`,
      category: "medication",
      severity: "moderate",
      detail: `${ref?.generic_name} (${dm.dosage} — ${dm.schedule}) can cause hypoglycaemia if taken without an adequate meal.`,
    });
  }

  if (lowRiskMeds.length > 0 && highRiskMeds.length === 0 && modRiskMeds.length === 0) {
    factors.push({
      factor: "Lower-risk monotherapy profile",
      category: "medication",
      severity: "low",
      detail: `${lowRiskMeds
        .map((e) => e.ref?.generic_name)
        .filter(Boolean)
        .join(", ")} alone generally carry low intrinsic risk of hypoglycaemia.`,
    });
  }

  if (input.previousHypoHistory) {
    factors.push({
      factor: "Previous hypoglycaemia history",
      category: "history",
      severity: "moderate",
      detail: "Prior hypoglycaemic episodes elevate the clinical importance of checking glucose before and during driving.",
    });
  }

  if (input.lastMeal) {
    const hrsSinceMeal = (Date.now() - new Date(input.lastMeal.occurred_at).getTime()) / 3600000;
    if (hrsSinceMeal >= 5 && (highRiskMeds.length > 0 || modRiskMeds.length > 0)) {
      factors.push({
        factor: "Prolonged interval since last logged meal",
        category: "meal",
        severity: "moderate",
        detail: `Last logged meal was ${hrsSinceMeal.toFixed(1)} hours ago while on hypoglycaemia-associated medication.`,
      });
    } else if (hrsSinceMeal >= 0) {
      factors.push({
        factor: "Recent meal logged",
        category: "meal",
        severity: "info",
        detail: `Last logged meal was ${hrsSinceMeal < 1 ? `${Math.round(hrsSinceMeal * 60)} min` : `${hrsSinceMeal.toFixed(1)} hours`} ago.`,
      });
    }
  } else if (highRiskMeds.length > 0 || modRiskMeds.length > 0) {
    factors.push({
      factor: "Meal timing unavailable",
      category: "meal",
      severity: "info",
      detail: "No recent meal logged. Exact administration/meal impact cannot be inferred without user input.",
    });
  }

  const sorted = sortReadingsAsc(input.readings);
  if (sorted.length === 0) {
    const msg = input.deviceConnectedVirtual
      ? STRICT_MESSAGES.waitingVirtual
      : STRICT_MESSAGES.noReadings;
    factors.push({
      factor: "No glucose measurements available",
      category: "data_quality",
      severity: "info",
      detail: msg,
    });
    return {
      id: newId(),
      user_id: input.userId,
      evaluated_at: evaluatedAt,
      stage_a_level: "unavailable",
      observed_hypoglycaemia: "unknown",
      latest_glucose_mgdl: null,
      rate_of_change_mgdl_min: null,
      trend_direction: "unavailable",
      data_status: input.deviceConnectedVirtual ? "waiting_virtual_device" : "no_readings",
      status_message: msg,
      contributing_factors: factors,
      clinical_explanation:
        "Stage A assessment cannot determine current glucose status because no actual glucose measurements exist.",
      ml_status: "untrained_insufficient_data",
      ml_probability: null,
      ml_message: STRICT_MESSAGES.mlUnavailable,
    };
  }

  const latest = sorted[sorted.length - 1];
  const trend = computeTrend(sorted, staleMin);

  if (isReadingOutdated(latest, staleMin)) {
    const ageMin = Math.round((Date.now() - new Date(latest.measured_at).getTime()) / 60000);
    factors.push({
      factor: "Outdated glucose reading",
      category: "data_quality",
      severity: "moderate",
      detail: `Latest reading (${latest.value_mgdl} mg/dL) is ${ageMin} min old (stale threshold: ${staleMin} min).`,
    });
    return {
      id: newId(),
      user_id: input.userId,
      evaluated_at: evaluatedAt,
      stage_a_level: "unavailable",
      observed_hypoglycaemia: "unknown",
      latest_glucose_mgdl: latest.value_mgdl,
      rate_of_change_mgdl_min: trend.ratePerMin,
      trend_direction: trend.direction,
      data_status: "outdated",
      status_message: STRICT_MESSAGES.outdated,
      contributing_factors: factors,
      clinical_explanation: STRICT_MESSAGES.outdated,
      ml_status: "untrained_insufficient_data",
      ml_probability: null,
      ml_message: STRICT_MESSAGES.mlUnavailable,
    };
  }

  let stageALevel: StageALevel = "normal";
  let observed: ObservedHypoStatus = "none_observed";
  let explanation = "";

  if (latest.value_mgdl < CLINICAL_THRESHOLDS.level2HypoMgdl) {
    stageALevel = "high_concern";
    observed = "level_2_below_54";
    explanation = `Observed Level 2 hypoglycaemia (${latest.value_mgdl} mg/dL < 54 mg/dL). Stop your vehicle safely, check glucose immediately, and follow clinician-approved treatment guidance. Do not continue driving until resolved per medical guidance.`;
    factors.push({
      factor: "Clinically significant hypoglycaemia (<54 mg/dL)",
      category: "glucose",
      severity: "high",
      detail: `Actual entered/imported measurement is ${latest.value_mgdl} mg/dL.`,
    });
  } else if (latest.value_mgdl < CLINICAL_THRESHOLDS.level1HypoMgdl) {
    stageALevel = "high_concern";
    observed = "level_1_below_70";
    explanation = `Observed Level 1 hypoglycaemia (${latest.value_mgdl} mg/dL < 70 mg/dL). Please stop your vehicle safely, check glucose, and follow clinician-approved recovery steps before resuming driving.`;
    factors.push({
      factor: "Observed hypoglycaemia (<70 mg/dL)",
      category: "glucose",
      severity: "high",
      detail: `Actual entered/imported measurement is ${latest.value_mgdl} mg/dL.`,
    });
  } else {
    explanation = `No observed hypoglycaemia at latest measurement (${latest.value_mgdl} mg/dL).`;

    if (trend.direction === "falling" || trend.direction === "falling_fast") {
      stageALevel = "caution";
      factors.push({
        factor: trend.direction === "falling_fast" ? "Rapidly falling glucose trend" : "Falling glucose trend",
        category: "trend",
        severity: trend.direction === "falling_fast" ? "high" : "moderate",
        detail: `Calculated from actual consecutive readings: ${trend.ratePerMin} mg/dL/min.`,
      });
      explanation += " Glucose is falling — please exercise caution and consider stopping safely to re-check if symptoms appear.";
    }

    if (latest.value_mgdl <= CLINICAL_THRESHOLDS.cautionApproachMgdl) {
      stageALevel = "caution";
      factors.push({
        factor: "Approaching hypoglycaemia threshold (70–90 mg/dL)",
        category: "glucose",
        severity: "moderate",
        detail: `Latest measurement (${latest.value_mgdl} mg/dL) is approaching the 70 mg/dL clinical threshold.`,
      });
      explanation += " Latest reading is approaching the 70 mg/dL threshold.";
    }

    if (highRiskMeds.length > 0 && (input.previousHypoHistory || latest.value_mgdl <= 105)) {
      if (stageALevel === "normal") stageALevel = "caution";
      explanation +=
        " High-risk medication class combined with your current context warrants attentive monitoring.";
    }
  }

  return {
    id: newId(),
    user_id: input.userId,
    evaluated_at: evaluatedAt,
    stage_a_level: stageALevel,
    observed_hypoglycaemia: observed,
    latest_glucose_mgdl: latest.value_mgdl,
    rate_of_change_mgdl_min: trend.ratePerMin,
    trend_direction: trend.direction,
    data_status: "available",
    status_message: explanation,
    contributing_factors: factors,
    clinical_explanation: explanation,
    ml_status: "untrained_insufficient_data",
    ml_probability: null,
    ml_message: STRICT_MESSAGES.mlUnavailable,
  };
}

/**
 * Optional FastAPI bridge: if FASTAPI_INTERNAL_URL is reachable, forwards risk evaluation;
 * otherwise seamlessly runs the identical local TypeScript engine.
 */
export async function evaluateHypoRiskWithOptionalFastApi(
  input: RiskEvaluationInput
): Promise<{ assessment: RiskAssessment; engineSource: "fastapi" | "nextjs_local" }> {
  const fastApiUrl = process.env.FASTAPI_INTERNAL_URL;
  if (fastApiUrl) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1200);
      const res = await fetch(`${fastApiUrl.replace(/\/$/, "")}/api/v1/risk/evaluate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          readings: input.readings.map((r) => ({
            value_mgdl: r.value_mgdl,
            measured_at: r.measured_at,
            source_id: r.source_id,
            original_value: r.original_value,
            original_unit: r.original_unit,
          })),
          medications: input.driverMedications
            .filter((m) => m.is_active)
            .map((m) => {
              const ref = getMedicationById(m.medication_id);
              return {
                medication_id: m.medication_id,
                generic_name: ref?.generic_name ?? m.custom_name ?? m.medication_id,
                drug_class: ref?.drug_class ?? "Unknown",
                hypo_risk_level: ref?.hypo_risk_level ?? "low",
                dosage: m.dosage,
                schedule: m.schedule,
              };
            }),
          previous_hypo_history: input.previousHypoHistory,
          last_meal_at: input.lastMeal?.occurred_at ?? null,
          stale_threshold_minutes: input.staleThresholdMinutes ?? CLINICAL_THRESHOLDS.defaultStaleMinutes,
          device_connected_virtual: input.deviceConnectedVirtual,
          device_connected_real: false,
        }),
      });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        return {
          assessment: {
            id: newId(),
            user_id: input.userId,
            evaluated_at: data.evaluated_at ?? nowIso(),
            stage_a_level: data.stage_a_level,
            observed_hypoglycaemia: data.observed_hypoglycaemia,
            latest_glucose_mgdl: data.latest_glucose_mgdl,
            rate_of_change_mgdl_min: data.rate_of_change_mgdl_min,
            trend_direction: data.trend_direction,
            data_status: data.data_status,
            status_message: data.status_message,
            contributing_factors: data.contributing_factors,
            clinical_explanation: data.clinical_explanation,
            ml_status: "untrained_insufficient_data",
            ml_probability: null,
            ml_message: data.ml_message ?? STRICT_MESSAGES.mlUnavailable,
          },
          engineSource: "fastapi",
        };
      }
    } catch {
      // FastAPI not running locally — fall back to local TS Stage A engine silently
    }
  }
  return { assessment: evaluateHypoRisk(input), engineSource: "nextjs_local" };
}
