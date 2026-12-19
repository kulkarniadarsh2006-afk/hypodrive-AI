# HypoDrive AI — Python FastAPI Service

Modular backend service providing:
- Pandas / NumPy glucose trend and analytics processing (`app/services/glucose_processor.py`)
- Stage A transparent clinical rule-based hypoglycaemia risk assessment (`app/services/risk_engine.py`)
- Stage B ML integration architecture for XGBoost, Random Forest, and LSTM (`app/services/ml_pipeline.py`)

## Running Locally

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs will be available at `http://localhost:8000/docs`.

## Data Integrity Policy

- Never generates synthetic glucose data or fake accuracy percentages.
- All ML models report `is_trained = False` and return `Insufficient verified data for prediction.` until trained and validated with an appropriate labelled clinical dataset.
