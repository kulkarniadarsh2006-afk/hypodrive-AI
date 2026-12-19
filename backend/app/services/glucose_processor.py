"""
Glucose Processing Service (Pandas + NumPy)
Strict Data Integrity Policy:
  * NEVER synthesises or interpolates artificial glucose points.
  * Returns None / unavailable whenever verified readings are insufficient.
"""
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple
import numpy as np
import pandas as pd
from app.schemas import GlucosePoint, AnalyticsResponse


def readings_to_df(readings: List[GlucosePoint]) -> pd.DataFrame:
    if not readings:
        return pd.DataFrame(columns=["value_mgdl", "measured_at", "source_id"])
    df = pd.DataFrame([
        {
            "value_mgdl": float(r.value_mgdl),
            "measured_at": pd.to_datetime(r.measured_at, utc=True),
            "source_id": r.source_id,
        }
        for r in readings
    ])
    return df.sort_values("measured_at", ascending=True).reset_index(drop=True)


def compute_trend(
    readings: List[GlucosePoint],
    max_gap_minutes: int = 180,
) -> Tuple[Optional[float], str]:
    """
    Calculate rate of change (mg/dL per minute) ONLY when at least 2 actual
    timestamped readings exist within a reasonable interval.
    """
    df = readings_to_df(readings)
    if len(df) < 2:
        return None, "unavailable"

    latest = df.iloc[-1]
    prev = df.iloc[-2]
    delta_min = (latest["measured_at"] - prev["measured_at"]).total_seconds() / 60.0
    if delta_min <= 0 or delta_min > max_gap_minutes:
        return None, "unavailable"

    roc = float((latest["value_mgdl"] - prev["value_mgdl"]) / delta_min)
    if roc >= 2.0:
        direction = "rising_fast"
    elif roc >= 1.0:
        direction = "rising"
    elif roc <= -2.0:
        direction = "falling_fast"
    elif roc <= -1.0:
        direction = "falling"
    else:
        direction = "stable"
    return round(roc, 4), direction


def compute_analytics(
    readings: List[GlucosePoint],
    window_hours: Optional[int] = None,
) -> AnalyticsResponse:
    df = readings_to_df(readings)
    if window_hours is not None and len(df) > 0:
        cutoff = datetime.now(timezone.utc) - timedelta(hours=window_hours)
        df = df[df["measured_at"] >= cutoff].reset_index(drop=True)

    count = len(df)
    if count == 0:
        return AnalyticsResponse(
            reading_count=0,
            sufficient_for_average=False,
            sufficient_for_tir=False,
            sufficient_for_variability=False,
            message="No glucose measurements available. Enter or import your actual readings.",
        )

    vals = df["value_mgdl"].to_numpy(dtype=float)
    below_70 = int(np.sum(vals < 70.0))
    below_54 = int(np.sum(vals < 54.0))
    above_180 = int(np.sum(vals > 180.0))
    in_range = int(np.sum((vals >= 70.0) & (vals <= 180.0)))

    sufficient_avg = count >= 2
    sufficient_tir = count >= 3
    sufficient_var = count >= 3

    avg_val = round(float(np.mean(vals)), 1) if sufficient_avg else None
    std_val = round(float(np.std(vals, ddof=1)), 1) if sufficient_var else None
    cv_val = round(float((std_val / avg_val) * 100.0), 1) if (sufficient_var and avg_val and avg_val > 0) else None
    tir_val = round(float((in_range / count) * 100.0), 1) if sufficient_tir else None

    rising = 0
    falling = 0
    if count >= 2:
        diffs = np.diff(vals)
        rising = int(np.sum(diffs >= 5.0))
        falling = int(np.sum(diffs <= -5.0))

    return AnalyticsResponse(
        reading_count=count,
        sufficient_for_average=sufficient_avg,
        sufficient_for_tir=sufficient_tir,
        sufficient_for_variability=sufficient_var,
        average_mgdl=avg_val,
        min_mgdl=round(float(np.min(vals)), 1),
        max_mgdl=round(float(np.max(vals)), 1),
        std_dev_mgdl=std_val,
        cv_percent=cv_val,
        time_in_range_pct=tir_val,
        below_70_count=below_70,
        below_54_count=below_54,
        above_180_count=above_180,
        rising_transitions=rising,
        falling_transitions=falling,
        message=(
            f"Computed strictly from {count} actual user-supplied measurement(s)."
            if sufficient_tir
            else f"Only {count} actual measurement(s) available; add more readings for Time in Range and variability."
        ),
    )
