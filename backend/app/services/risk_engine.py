"""
Stage A — Transparent Clinical Rule-Based Hypoglycaemia Risk Assessment Engine
Clearly separates:
  1. Observed hypoglycaemia (<70 mg/dL, <54 mg/dL)
  2. Data availability / staleness
  3. Medication-associated risk factors (never recommends dose changes)
  4. Stage B ML status (always honest — never fabricates probabilities)
"""
from datetime import datetime, timezone
from typing import List
from app.schemas import RiskEvaluationRequest, RiskEvaluationResponse, ContributingFactor
from app.services.glucose_processor import compute_trend, readings_to_df
from app.services.ml_pipeline import evaluate_stage_b_availability


def evaluate_risk(req: RiskEvaluationRequest) -> RiskEvaluationResponse:
    now = datetime.now(timezone.utc)
    factors: List[ContributingFactor] = []

    high_risk_meds = [m for m in req.medications if m.hypo_risk_level == "high"]
    mod_risk_meds = [m for m in req.medications if m.hypo_risk_level == "moderate"]
    low_risk_meds = [m for m in req.medications if m.hypo_risk_level == "low"]

    for m in high_risk_meds:
        factors.append(ContributingFactor(
            factor=f"High-risk medication class: {m.drug_class}",
            category="medication",
            severity="high",
            detail=f"{m.generic_name} ({m.dosage}, {m.schedule}) is associated with clinically significant hypoglycaemia risk. Never adjust dosage without clinician advice.",
        ))
    for m in mod_risk_meds:
        factors.append(ContributingFactor(
            factor=f"Moderate-risk medication class: {m.drug_class}",
            category="medication",
            severity="moderate",
            detail=f"{m.generic_name} ({m.dosage}, {m.schedule}) carries hypoglycaemia risk if taken without adequate meals.",
        ))
    if low_risk_meds and not high_risk_meds and not mod_risk_meds:
        factors.append(ContributingFactor(
            factor="Lower-risk monotherapy profile",
            category="medication",
            severity="low",
            detail=", ".join(m.generic_name for m in low_risk_meds) + " alone generally carry low intrinsic hypoglycaemia risk.",
        ))

    if req.previous_hypo_history:
        factors.append(ContributingFactor(
            factor="Previous hypoglycaemia history",
            category="history",
            severity="moderate",
            detail="Prior episodes increase the clinical importance of proactive glucose checks before and during driving.",
        ))

    if req.last_meal_at:
        meal_ts = req.last_meal_at if req.last_meal_at.tzinfo else req.last_meal_at.replace(tzinfo=timezone.utc)
        hours_since_meal = (now - meal_ts).total_seconds() / 3600.0
        if hours_since_meal >= 5 and (high_risk_meds or mod_risk_meds):
            factors.append(ContributingFactor(
                factor="Prolonged interval since logged meal",
                category="meal",
                severity="moderate",
                detail=f"Last logged meal was approximately {hours_since_meal:.1f} hours ago while on hypoglycaemia-associated medication.",
            ))
    elif high_risk_meds or mod_risk_meds:
        factors.append(ContributingFactor(
            factor="Meal timing unknown",
            category="meal",
            severity="info",
            detail="No recent meal event logged. Use the optional 'I Have Eaten' action when relevant.",
        ))

    ml_info = evaluate_stage_b_availability(len(req.readings))
    df = readings_to_df(req.readings)

    if df.empty:
        data_status = "waiting_virtual_device" if req.device_connected_virtual else "no_readings"
        status_msg = (
            "Virtual device connected. Waiting for glucose data."
            if req.device_connected_virtual
            else "No glucose measurements available. Enter or import your actual readings."
        )
        factors.append(ContributingFactor(
            factor="No glucose measurements available",
            category="data_quality",
            severity="info",
            detail=status_msg,
        ))
        return RiskEvaluationResponse(
            evaluated_at=now,
            stage_a_level="unavailable",
            observed_hypoglycaemia="unknown",
            latest_glucose_mgdl=None,
            rate_of_change_mgdl_min=None,
            trend_direction="unavailable",
            data_status=data_status,
            status_message=status_msg,
            contributing_factors=factors,
            clinical_explanation="Stage A rule assessment cannot determine current glucose status without actual measurements.",
            ml_status=ml_info["ml_status"],
            ml_probability=None,
            ml_message=ml_info["ml_message"],
        )

    latest_val = float(df.iloc[-1]["value_mgdl"])
    latest_ts = df.iloc[-1]["measured_at"].to_pydatetime()
    age_min = (now - latest_ts).total_seconds() / 60.0
    is_outdated = age_min > req.stale_threshold_minutes
    roc, direction = compute_trend(req.readings, max_gap_minutes=req.stale_threshold_minutes)

    if is_outdated:
        status_msg = "Last reading is outdated. Monitoring data is unavailable until a new measurement arrives."
        factors.append(ContributingFactor(
            factor="Outdated glucose reading",
            category="data_quality",
            severity="moderate",
            detail=f"Most recent reading ({latest_val:.0f} mg/dL) is {int(age_min)} minutes old (threshold: {req.stale_threshold_minutes} min).",
        ))
        return RiskEvaluationResponse(
            evaluated_at=now,
            stage_a_level="unavailable",
            observed_hypoglycaemia="unknown",
            latest_glucose_mgdl=round(latest_val, 1),
            rate_of_change_mgdl_min=roc,
            trend_direction=direction,
            data_status="outdated",
            status_message=status_msg,
            contributing_factors=factors,
            clinical_explanation=status_msg,
            ml_status=ml_info["ml_status"],
            ml_probability=None,
            ml_message=ml_info["ml_message"],
        )

    # Observed clinical hypoglycaemia thresholds (ADA / international consensus)
    if latest_val < 54.0:
        observed = "level_2_below_54"
        level = "high_concern"
        factors.append(ContributingFactor(
            factor="Clinically significant hypoglycaemia (<54 mg/dL)",
            category="glucose",
            severity="high",
            detail=f"Latest actual reading is {latest_val:.0f} mg/dL (Level 2 hypoglycaemia threshold).",
        ))
        explanation = "Observed Level 2 hypoglycaemia (<54 mg/dL). Do not continue driving. Stop safely, re-check glucose, and follow clinician-approved treatment guidance."
    elif latest_val < 70.0:
        observed = "level_1_below_70"
        level = "high_concern"
        factors.append(ContributingFactor(
            factor="Observed hypoglycaemia (<70 mg/dL)",
            category="glucose",
            severity="high",
            detail=f"Latest actual reading is {latest_val:.0f} mg/dL (Level 1 hypoglycaemia threshold).",
        ))
        explanation = "Observed hypoglycaemia (<70 mg/dL). Stop your vehicle safely, check glucose, and follow clinician-approved recovery steps before resuming driving."
    else:
        observed = "none_observed"
        level = "normal"
        explanation = f"Latest actual reading is {latest_val:.0f} mg/dL (no observed hypoglycaemia at or below 70 mg/dL)."

        if direction in ("falling", "falling_fast"):
            level = "caution"
            factors.append(ContributingFactor(
                factor="Falling glucose trend",
                category="trend",
                severity="high" if direction == "falling_fast" else "moderate",
                detail=f"Observed rate of change: {roc:.2f} mg/dL/min between the two most recent actual readings.",
            ))
            explanation += " Glucose is falling — increase monitoring caution and consider pulling over safely to re-check if symptoms appear."

        if latest_val <= 90.0:
            level = "caution"
            factors.append(ContributingFactor(
                factor="Glucose approaching hypoglycaemia threshold",
                category="glucose",
                severity="moderate",
                detail=f"Latest reading ({latest_val:.0f} mg/dL) is within 20 mg/dL above the 70 mg/dL clinical threshold.",
            ))
            explanation += " Reading is approaching the 70 mg/dL caution zone."

        if high_risk_meds and (req.previous_hypo_history or latest_val <= 105.0):
            if level == "normal":
                level = "caution"
            explanation += " High-risk medication class combined with current context warrants heightened vigilance."

    return RiskEvaluationResponse(
        evaluated_at=now,
        stage_a_level=level,
        observed_hypoglycaemia=observed,
        latest_glucose_mgdl=round(latest_val, 1),
        rate_of_change_mgdl_min=roc,
        trend_direction=direction,
        data_status="available",
        status_message=explanation,
        contributing_factors=factors,
        clinical_explanation=explanation,
        ml_status=ml_info["ml_status"],
        ml_probability=None,
        ml_message=ml_info["ml_message"],
    )
