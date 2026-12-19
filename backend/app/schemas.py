from datetime import datetime
from typing import Literal, Optional, List
from pydantic import BaseModel, Field


class GlucosePoint(BaseModel):
    value_mgdl: float = Field(..., gt=0, lt=1000)
    measured_at: datetime
    source_id: str = "manual_entry"
    original_value: Optional[float] = None
    original_unit: Literal["mg/dL", "mmol/L"] = "mg/dL"


class MedicationContext(BaseModel):
    medication_id: str
    generic_name: str
    drug_class: str
    hypo_risk_level: Literal["high", "moderate", "low"]
    dosage: str
    schedule: str
    last_confirmed_at: Optional[datetime] = None


class RiskEvaluationRequest(BaseModel):
    readings: List[GlucosePoint] = Field(default_factory=list)
    medications: List[MedicationContext] = Field(default_factory=list)
    previous_hypo_history: bool = False
    last_meal_at: Optional[datetime] = None
    stale_threshold_minutes: int = Field(default=180, ge=15, le=1440)
    device_connected_virtual: bool = False
    device_connected_real: bool = False


class ContributingFactor(BaseModel):
    factor: str
    category: Literal["glucose", "trend", "medication", "history", "data_quality", "meal"]
    severity: Literal["high", "moderate", "low", "info"]
    detail: str


class RiskEvaluationResponse(BaseModel):
    evaluated_at: datetime
    stage_a_level: Literal["normal", "caution", "high_concern", "unavailable"]
    observed_hypoglycaemia: Literal["none_observed", "level_1_below_70", "level_2_below_54", "unknown"]
    latest_glucose_mgdl: Optional[float] = None
    rate_of_change_mgdl_min: Optional[float] = None
    trend_direction: Literal["rising_fast", "rising", "stable", "falling", "falling_fast", "unavailable"]
    data_status: Literal["available", "no_readings", "waiting_virtual_device", "outdated"]
    status_message: str
    contributing_factors: List[ContributingFactor]
    clinical_explanation: str
    ml_status: str = "untrained_insufficient_data"
    ml_model_candidates: List[str] = ["XGBoost", "Random Forest", "LSTM"]
    ml_probability: Optional[float] = None  # NEVER fabricated — None until trained & validated
    ml_prediction_target: str = "Probability of clinically defined hypoglycaemia (<70 mg/dL) within 30–60 minutes"
    ml_message: str = "Insufficient verified data for prediction."
    disclaimer: str = (
        "Decision-support prototype only. Does not diagnose, cure, or certify fitness to drive. "
        "Never alter medication dosage based solely on this software."
    )


class AnalyticsRequest(BaseModel):
    readings: List[GlucosePoint] = Field(default_factory=list)
    window_hours: Optional[int] = Field(default=None, ge=1, le=720)


class AnalyticsResponse(BaseModel):
    reading_count: int
    sufficient_for_average: bool
    sufficient_for_tir: bool
    sufficient_for_variability: bool
    average_mgdl: Optional[float] = None
    min_mgdl: Optional[float] = None
    max_mgdl: Optional[float] = None
    std_dev_mgdl: Optional[float] = None
    cv_percent: Optional[float] = None
    time_in_range_pct: Optional[float] = None
    below_70_count: int = 0
    below_54_count: int = 0
    above_180_count: int = 0
    rising_transitions: int = 0
    falling_transitions: int = 0
    message: str
