# HypoDrive AI

**Predict Early. Drive Safer.**

An AI-powered medication-induced hypoglycaemia decision-support and driver safety platform built for commercial truck, bus, taxi, and personal drivers living with diabetes.

> **Core Design Principle:** One-time registration. Continuous monitoring. Minimal driver interaction.

---

## Strict Data Integrity & Clinical Safety Policy

- **Zero fabricated data:** No random glucose values, synthetic patient accounts, fake medication prescriptions, fake hypoglycaemia events, or fabricated ML accuracy percentages exist anywhere in this codebase.
- **Explicit data provenance:** Every measurement retains its original value, unit (`mg/dL` or `mmol/L`), timestamp, and source (`Manual entry`, `Imported dataset`, `Virtual device association`, or `Real CGM`).
- **Virtual CGM transparency:** **HD-CGM 01** is strictly a software demonstration device. It never measures blood glucose from the human body and does not claim real Bluetooth communication.
- **Separate connection & data states:**
  - No readings: *"No glucose measurements available. Enter or import your actual readings."*
  - Virtual device connected, no readings: *"Virtual device connected. Waiting for glucose data."*
  - Outdated readings: *"Last reading is outdated. Monitoring data is unavailable until a new measurement arrives."*
- **Honest AI status:** Stage A clinical rules evaluate real data immediately. Stage B ML models (XGBoost, Random Forest, LSTM) report *"Insufficient verified data for prediction."* until trained and validated with consented, labelled clinical datasets.
- **Clinical disclaimer:** Decision-support prototype only. Does not diagnose, cure, certify fitness to drive, or recommend medication dosage changes.

---

## Architecture Overview

```
hypodrive-ai/
├── src/
│   ├── app/
│   │   ├── page.tsx                  # 1. Landing Page
│   │   ├── login/page.tsx            # 2. Login
│   │   ├── register/page.tsx         # 3. Registration
│   │   ├── onboarding/page.tsx       # 4. One-Time Onboarding Wizard
│   │   ├── (app)/                    # Authenticated Shell (Sidebar + Mobile Bottom Nav)
│   │   │   ├── dashboard/            # 6. Driver Home Dashboard
│   │   │   ├── driving/              # 7. Driving Mode (EN/HI/TE/KN audio alerts)
│   │   │   ├── glucose/              # 8. Glucose Monitoring (Manual + CSV Import)
│   │   │   ├── analytics/            # 9. Glucose Analytics (Recharts + Empty States)
│   │   │   ├── medications/          # 10. Medication Intelligence Engine
│   │   │   ├── risk/                 # 11. AI Risk Assessment (Stage A + Stage B)
│   │   │   ├── alerts/               # 12. Alert History (Dedup + Acknowledge)
│   │   │   ├── profile/              # 13. Driver Profile & Change History
│   │   │   ├── emergency/            # 14. Emergency Contacts & Recovery Guide
│   │   │   ├── devices/              # 15. Device Management & CGMProvider Registry
│   │   │   ├── devices/pair/         # 5. HD-CGM 01 Virtual Pairing Workflow
│   │   │   ├── cgm-lab/              # 16. Virtual CGM Demonstration Laboratory
│   │   │   ├── clinician/            # 17. Healthcare Professional Portal (Consent-Gated)
│   │   │   ├── settings/             # 18. Settings & Notification Preferences
│   │   │   └── privacy/              # 19. Privacy, Consent, Export & Deletion
│   │   └── api/                      # Full persistent REST API backend
│   ├── components/
│   │   ├── brand/HypoDriveLogo.tsx
│   │   ├── cgm/VirtualPatchVisual.tsx
│   │   ├── charts/GlucoseCharts.tsx
│   │   ├── layout/AppShell.tsx
│   │   ├── providers/AuthProvider.tsx & ToastProvider.tsx
│   │   └── ui/index.tsx
│   └── lib/
│       ├── types.ts                  # Types for all 19 database tables
│       ├── constants.ts              # Branding, colours, thresholds, strict messages
│       ├── medications-db.ts         # Verified clinical medication reference catalog
│       ├── store.ts                  # Atomic local server-side DB (.hypodrive-data/db.json)
│       ├── auth.ts                   # scrypt salted hashing + HMAC HttpOnly sessions
│       ├── glucose-engine.ts         # Trend, TIR, variability, CSV parser & validator
│       ├── risk-engine.ts            # Stage A clinical rules + optional FastAPI bridge
│       ├── alert-engine.ts           # Deduplication, disconnect & stale-reading alerts
│       ├── cgm-provider.ts           # Extensible future CGM hardware adapter interfaces
│       ├── i18n-alerts.ts            # Multilingual EN/HI/TE/KN spoken safety prompts
│       └── supabase/config.ts
├── backend/                          # Optional Python FastAPI prediction & analytics service
│   ├── app/main.py
│   ├── app/schemas.py
│   ├── app/services/
│   │   ├── glucose_processor.py      # Pandas + NumPy processor
│   │   ├── risk_engine.py            # Stage A rules mirroring TS engine
│   │   └── ml_pipeline.py            # Stage B XGBoost / Random Forest / LSTM stubs
│   └── requirements.txt
└── supabase/
    └── migrations/
        └── 001_hypodrive_schema.sql  # All 19 PostgreSQL tables, FKs, indexes & RLS policies
```

---

## Quick Start (Local Development / Hackathon Demo)

### 1. Frontend & Built-in Persistent Backend

No external cloud keys are required to run the full application locally:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. All data you register and enter persists in `.hypodrive-data/db.json` (gitignored).

### 2. Optional: Python FastAPI Microservice

```bash
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1   # Windows PowerShell
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Set `FASTAPI_INTERNAL_URL=http://localhost:8000` in `.env.local` to delegate Stage A risk evaluation directly to FastAPI.

### 3. Optional: Supabase PostgreSQL Deployment

1. Create a Supabase project.
2. Run `supabase/migrations/001_hypodrive_schema.sql` in the SQL Editor (creates all 19 tables, RLS policies, and clinical medication reference metadata ONLY).
3. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-only `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.

---

## Live Hackathon Demonstration Walkthrough

1. Open `/` → Click **Create Driver Profile**.
2. Register a driver account on `/register`.
3. Complete the **one-time onboarding wizard** (`/onboarding`): name, age, category, diabetes type, searchable medication(s) with dosage & schedule, and emergency contact.
4. Pair **HD-CGM 01** on `/devices/pair` → observe *"Virtual device connected. Waiting for glucose data."*
5. Sign out and sign back in on `/login` → confirm your profile persists with zero daily registration.
6. Enter actual glucose readings on `/glucose` or `/cgm-lab`, or upload a validated CSV (`timestamp,glucose,unit,source,notes`).
7. Inspect calculated trends (`/analytics`), medication class risks (`/medications`), and transparent Stage A vs untrained Stage B ML status (`/risk`).
8. Launch **Driving Mode** (`/driving`), test audio warnings in English / Hindi / Telugu / Kannada, and observe real clinical warnings when entered data meets thresholds (<70 mg/dL, <54 mg/dL, or falling trend).
9. Review and acknowledge alerts on `/alerts`.
10. Optionally toggle clinician-sharing consent on `/privacy`, register a Healthcare Professional account, and verify consent-gated access on `/clinician`.
