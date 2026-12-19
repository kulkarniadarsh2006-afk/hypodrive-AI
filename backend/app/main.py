from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.schemas import RiskEvaluationRequest, RiskEvaluationResponse, AnalyticsRequest, AnalyticsResponse
from app.services.risk_engine import evaluate_risk
from app.services.glucose_processor import compute_analytics
from app.services.ml_pipeline import evaluate_stage_b_availability

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    description=(
        "Modular glucose trend processing, clinical rule-based hypoglycaemia risk assessment, "
        "and future ML integration API for HypoDrive AI. Contains ZERO fabricated patient data."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "hypodrive-fastapi",
        "version": settings.VERSION,
        "ml_models_trained": False,
        "supabase_configured": bool(settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY),
    }


@app.post("/api/v1/risk/evaluate", response_model=RiskEvaluationResponse)
def risk_evaluate(payload: RiskEvaluationRequest):
    return evaluate_risk(payload)


@app.post("/api/v1/glucose/analytics", response_model=AnalyticsResponse)
def glucose_analytics(payload: AnalyticsRequest):
    return compute_analytics(payload.readings, payload.window_hours)


@app.get("/api/v1/ml/status")
def ml_status():
    return evaluate_stage_b_availability(reading_count=0)
