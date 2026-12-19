import type { LocalDatabase, RiskAssessment, SafetyAlert } from "./types";
import { newId, nowIso } from "./store";

const DEDUP_WINDOW_MS = 20 * 60 * 1000; // 20 minutes duplicate alert suppression

function hasRecentDuplicate(db: LocalDatabase, userId: string, dedupKey: string): boolean {
  const cutoff = Date.now() - DEDUP_WINDOW_MS;
  return db.safety_alerts.some(
    (a) =>
      a.user_id === userId &&
      a.dedup_key === dedupKey &&
      new Date(a.triggered_at).getTime() >= cutoff
  );
}

/**
 * Generates clinically appropriate alerts from a real Stage A RiskAssessment
 * with duplicate alert prevention. Never fabricates alerts.
 */
export function maybeCreateAlertFromRisk(
  db: LocalDatabase,
  userId: string,
  assessment: RiskAssessment,
  drivingSessionId?: string
): SafetyAlert | null {
  let category: SafetyAlert["category"] | null = null;
  let alertType = "";
  let title = "";
  let message = "";
  let guidance = "";
  let dedupKey = "";

  if (assessment.observed_hypoglycaemia === "level_2_below_54") {
    category = "high_concern";
    alertType = "level_2_hypo";
    title = "Urgent: Clinically Significant Low Glucose (<54 mg/dL)";
    message = `Observed reading ${assessment.latest_glucose_mgdl} mg/dL is below 54 mg/dL. Please stop your vehicle safely immediately.`;
    guidance =
      "Pull over safely. Check blood glucose with a reliable meter if available. Follow clinician-approved fast-acting carbohydrate treatment guidance (often the 15-15 rule if advised by your doctor) and do NOT resume driving until recovered per medical guidance.";
    dedupKey = `hypo_l2_${assessment.latest_glucose_mgdl}`;
  } else if (assessment.observed_hypoglycaemia === "level_1_below_70") {
    category = "high_concern";
    alertType = "level_1_hypo";
    title = "High Concern: Low Glucose (<70 mg/dL)";
    message = `Observed reading ${assessment.latest_glucose_mgdl} mg/dL is below 70 mg/dL. Stop your vehicle safely and check your glucose.`;
    guidance =
      "Stop in a safe location away from traffic. Re-check your glucose and follow your doctor's hypoglycaemia recovery plan. Do not continue driving until glucose returns to a safe level per medical guidance.";
    dedupKey = `hypo_l1_${assessment.latest_glucose_mgdl}`;
  } else if (assessment.stage_a_level === "caution") {
    category = "caution";
    alertType =
      assessment.trend_direction === "falling" || assessment.trend_direction === "falling_fast"
        ? "falling_trend"
        : "elevated_risk";
    title =
      alertType === "falling_trend"
        ? "Caution: Glucose Is Falling"
        : "Caution: Elevated Hypoglycaemia Risk Factors";
    message =
      alertType === "falling_trend"
        ? "Your glucose is falling. Please stop your vehicle safely and check your glucose."
        : assessment.clinical_explanation;
    guidance =
      "Stay alert for sweating, shakiness, dizziness, confusion, or blurred vision. Consider stopping safely to check your glucose before continuing.";
    dedupKey = `${alertType}_${Math.round((assessment.latest_glucose_mgdl ?? 0) / 5) * 5}`;
  } else if (assessment.data_status === "outdated") {
    category = "system";
    alertType = "stale_reading";
    title = "Monitoring Notice: Last Reading Outdated";
    message = assessment.status_message;
    guidance = "Enter or import a new actual measurement before relying on dashboard status.";
    dedupKey = "stale_reading";
  }

  if (!category) return null;
  if (hasRecentDuplicate(db, userId, dedupKey)) return null;

  const alert: SafetyAlert = {
    id: newId(),
    user_id: userId,
    driving_session_id: drivingSessionId,
    category,
    alert_type: alertType,
    dedup_key: dedupKey,
    title,
    message,
    guidance,
    triggered_at: nowIso(),
    is_acknowledged: false,
    channels_used: ["visual", "audio_ready"],
  };

  db.safety_alerts.unshift(alert);

  if (drivingSessionId) {
    const session = db.driving_sessions.find(
      (s) => s.id === drivingSessionId && s.user_id === userId
    );
    if (session) {
      session.alerts_triggered += 1;
      if (
        assessment.latest_glucose_mgdl !== null &&
        (session.min_glucose_mgdl === undefined ||
          assessment.latest_glucose_mgdl < session.min_glucose_mgdl)
      ) {
        session.min_glucose_mgdl = assessment.latest_glucose_mgdl;
      }
    }
  }

  return alert;
}

export function createDeviceDisconnectAlert(db: LocalDatabase, userId: string, deviceName: string): SafetyAlert | null {
  const dedupKey = `disconnect_${deviceName}`;
  if (hasRecentDuplicate(db, userId, dedupKey)) return null;
  const alert: SafetyAlert = {
    id: newId(),
    user_id: userId,
    category: "system",
    alert_type: "sensor_disconnected",
    dedup_key: dedupKey,
    title: "Sensor Disconnected",
    message: `${deviceName} was disconnected from your profile. Monitoring data is paused until a device reconnects or new readings are entered.`,
    guidance: "Re-attach in Device Management or enter actual blood glucose readings manually.",
    triggered_at: nowIso(),
    is_acknowledged: false,
    channels_used: ["visual"],
  };
  db.safety_alerts.unshift(alert);
  return alert;
}
