"""
Stage B — Modular Machine Learning Prediction Architecture
IMPORTANT:
  * No ML model is trained or validated yet.
  * This module MUST NOT return fabricated probabilities or accuracy percentages.
  * Future training pipeline will ingest de-identified, consented, labelled CGM
    time-series data to train XGBoost, Random Forest, and LSTM architectures.
"""
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional, List


class BaseHypoMLModel(ABC):
    """Abstract interface for future 30–60 minute hypoglycaemia prediction models."""

    model_name: str
    is_trained: bool = False
    validation_summary: Optional[Dict[str, Any]] = None

    @abstractmethod
    def predict_probability(self, features: Dict[str, Any]) -> Optional[float]:
        """Returns None until trained and clinically validated."""


class XGBoostHypoPredictor(BaseHypoMLModel):
    model_name = "XGBoost"
    is_trained = False

    def predict_probability(self, features: Dict[str, Any]) -> Optional[float]:
        return None


class RandomForestHypoPredictor(BaseHypoMLModel):
    model_name = "Random Forest"
    is_trained = False

    def predict_probability(self, features: Dict[str, Any]) -> Optional[float]:
        return None


class LSTMTimeSeriesPredictor(BaseHypoMLModel):
    model_name = "LSTM"
    is_trained = False

    def predict_probability(self, features: Dict[str, Any]) -> Optional[float]:
        return None


MODEL_REGISTRY: List[BaseHypoMLModel] = [
    XGBoostHypoPredictor(),
    RandomForestHypoPredictor(),
    LSTMTimeSeriesPredictor(),
]


def evaluate_stage_b_availability(reading_count: int) -> Dict[str, Any]:
    trained_models = [m for m in MODEL_REGISTRY if m.is_trained]
    if not trained_models:
        return {
            "ml_status": "untrained_insufficient_data",
            "ml_probability": None,
            "ml_message": "Insufficient verified data for prediction.",
            "candidates": [
                {
                    "name": m.model_name,
                    "is_trained": m.is_trained,
                    "status": "Architecture ready — awaiting labelled clinical dataset for training & validation",
                }
                for m in MODEL_REGISTRY
            ],
            "available_reading_count": reading_count,
        }
    return {
        "ml_status": "available",
        "ml_probability": None,
        "ml_message": "Model validation required before enabling clinical probability display.",
        "candidates": [],
        "available_reading_count": reading_count,
    }
