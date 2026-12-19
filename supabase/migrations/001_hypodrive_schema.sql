-- =============================================================================
-- HypoDrive AI — Supabase / PostgreSQL Schema Migration 001
-- Strict Data Integrity Policy:
--   * Contains schema, constraints, indexes, RLS policies, and verified
--     clinical medication reference metadata ONLY.
--   * Contains ZERO fabricated users, patients, prescriptions, or glucose data.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. users (linked 1:1 with auth.users in Supabase Auth)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id    UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    email           TEXT NOT NULL UNIQUE,
    full_name       TEXT NOT NULL,
    role            TEXT NOT NULL DEFAULT 'driver'
                    CHECK (role IN ('driver', 'healthcare_professional', 'caregiver', 'admin')),
    preferred_lang  TEXT NOT NULL DEFAULT 'en'
                    CHECK (preferred_lang IN ('en', 'hi', 'te', 'kn')),
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. driver_profiles (one-time registration data)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_profiles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    full_name       TEXT NOT NULL,
    age             INTEGER NOT NULL CHECK (age >= 18 AND age <= 100),
    driver_category TEXT NOT NULL CHECK (driver_category IN ('truck', 'bus', 'taxi', 'personal')),
    vehicle_notes   TEXT,
    registered_by   TEXT NOT NULL DEFAULT 'self' CHECK (registered_by IN ('self', 'caregiver', 'clinician')),
    assisted_by_name TEXT,
    stale_threshold_minutes INTEGER NOT NULL DEFAULT 180 CHECK (stale_threshold_minutes BETWEEN 15 AND 1440),
    audio_alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    vibration_alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. diabetes_profiles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.diabetes_profiles (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    diabetes_type           TEXT NOT NULL CHECK (diabetes_type IN ('type_1', 'type_2')),
    previous_hypo_history   BOOLEAN NOT NULL DEFAULT FALSE,
    previous_hypo_notes     TEXT,
    target_low_mgdl         NUMERIC(6,2) NOT NULL DEFAULT 70.0,
    target_high_mgdl        NUMERIC(6,2) NOT NULL DEFAULT 180.0,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. medications (reference catalog — clinical drug metadata only)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medications (
    id                      TEXT PRIMARY KEY,
    generic_name            TEXT NOT NULL UNIQUE,
    brand_examples          TEXT[] NOT NULL DEFAULT '{}',
    drug_class              TEXT NOT NULL CHECK (drug_class IN (
                                'Insulin',
                                'Sulfonylurea',
                                'Meglitinide',
                                'Biguanide (Metformin)',
                                'DPP-4 Inhibitor',
                                'SGLT2 Inhibitor',
                                'GLP-1 Receptor Agonist',
                                'Thiazolidinedione',
                                'Alpha-Glucosidase Inhibitor'
                            )),
    hypo_risk_level         TEXT NOT NULL CHECK (hypo_risk_level IN ('high', 'moderate', 'low')),
    hypo_association_notes  TEXT NOT NULL,
    duration_of_action      TEXT NOT NULL,
    onset_notes             TEXT,
    known_risk_factors      TEXT[] NOT NULL DEFAULT '{}',
    interaction_notes       TEXT NOT NULL,
    clinical_references     TEXT[] NOT NULL DEFAULT '{}',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 5. driver_medications (individual driver's saved prescriptions)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_medications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    medication_id   TEXT NOT NULL REFERENCES public.medications(id) ON DELETE RESTRICT,
    custom_name     TEXT,
    dosage          TEXT NOT NULL,
    schedule        TEXT NOT NULL,
    timing_notes    TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_driver_medications_user ON public.driver_medications(user_id);

-- -----------------------------------------------------------------------------
-- 6. cgm_devices (registry of physical or virtual CGM devices)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cgm_devices (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    model_code      TEXT NOT NULL,
    device_name     TEXT NOT NULL,
    manufacturer    TEXT NOT NULL DEFAULT 'HypoDrive Software Lab',
    serial_number   TEXT NOT NULL,
    is_virtual      BOOLEAN NOT NULL DEFAULT TRUE,
    provider_type   TEXT NOT NULL DEFAULT 'virtual_hd_cgm_01'
                    CHECK (provider_type IN ('virtual_hd_cgm_01', 'dexcom_future', 'abbott_libre_future', 'medtronic_future', 'manual_meter')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cgm_devices_user ON public.cgm_devices(user_id);

-- -----------------------------------------------------------------------------
-- 7. cgm_device_connections (pairing & connection lifecycle)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cgm_device_connections (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    device_id       UUID NOT NULL REFERENCES public.cgm_devices(id) ON DELETE CASCADE,
    status          TEXT NOT NULL CHECK (status IN ('connected_virtual', 'connected_real', 'disconnected', 'pairing')),
    is_virtual      BOOLEAN NOT NULL DEFAULT TRUE,
    paired_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_heartbeat_at TIMESTAMPTZ,
    disconnected_at TIMESTAMPTZ,
    notes           TEXT
);
CREATE INDEX IF NOT EXISTS idx_cgm_connections_user ON public.cgm_device_connections(user_id);

-- -----------------------------------------------------------------------------
-- 8. virtual_cgm_devices (HD-CGM 01 specific metadata — explicitly simulated)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.virtual_cgm_devices (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id               UUID NOT NULL UNIQUE REFERENCES public.cgm_devices(id) ON DELETE CASCADE,
    user_id                 UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    sensor_identifier       TEXT NOT NULL UNIQUE,
    firmware_version        TEXT NOT NULL DEFAULT 'HD-SIM-1.0.0',
    simulated_battery_pct   INTEGER NOT NULL DEFAULT 100 CHECK (simulated_battery_pct BETWEEN 0 AND 100),
    attachment_site         TEXT NOT NULL DEFAULT 'left_upper_arm',
    is_active               BOOLEAN NOT NULL DEFAULT TRUE,
    simulation_disclaimer   TEXT NOT NULL DEFAULT 'Virtual software device for demonstration only. Does not measure blood glucose from the human body.',
    attached_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 9. glucose_data_sources (explicit provenance registry)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.glucose_data_sources (
    id              TEXT PRIMARY KEY,
    label           TEXT NOT NULL,
    description     TEXT NOT NULL,
    is_continuous   BOOLEAN NOT NULL DEFAULT FALSE
);

-- -----------------------------------------------------------------------------
-- 10. glucose_import_batches (CSV import audit log)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.glucose_import_batches (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    file_name           TEXT NOT NULL,
    total_rows          INTEGER NOT NULL DEFAULT 0,
    imported_rows       INTEGER NOT NULL DEFAULT 0,
    duplicate_rows      INTEGER NOT NULL DEFAULT 0,
    invalid_rows        INTEGER NOT NULL DEFAULT 0,
    device_identifier   TEXT,
    error_summary       JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_import_batches_user ON public.glucose_import_batches(user_id);

-- -----------------------------------------------------------------------------
-- 11. glucose_readings (ONLY actual user-supplied or imported values)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.glucose_readings (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    original_value      NUMERIC(8,2) NOT NULL CHECK (original_value > 0 AND original_value < 1000),
    original_unit       TEXT NOT NULL CHECK (original_unit IN ('mg/dL', 'mmol/L')),
    value_mgdl          NUMERIC(8,2) NOT NULL CHECK (value_mgdl > 0 AND value_mgdl < 1000),
    measured_at         TIMESTAMPTZ NOT NULL,
    source_id           TEXT NOT NULL REFERENCES public.glucose_data_sources(id),
    device_id           UUID REFERENCES public.cgm_devices(id) ON DELETE SET NULL,
    import_batch_id     UUID REFERENCES public.glucose_import_batches(id) ON DELETE SET NULL,
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, measured_at, original_value, original_unit)
);
CREATE INDEX IF NOT EXISTS idx_glucose_readings_user_time ON public.glucose_readings(user_id, measured_at DESC);

-- -----------------------------------------------------------------------------
-- 12. driving_sessions
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driving_sessions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    status              TEXT NOT NULL CHECK (status IN ('active', 'completed')),
    started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at            TIMESTAMPTZ,
    start_glucose_mgdl  NUMERIC(8,2),
    min_glucose_mgdl    NUMERIC(8,2),
    alerts_triggered    INTEGER NOT NULL DEFAULT 0,
    language_used       TEXT NOT NULL DEFAULT 'en',
    device_status_at_start TEXT,
    notes               TEXT
);
CREATE INDEX IF NOT EXISTS idx_driving_sessions_user ON public.driving_sessions(user_id, started_at DESC);

-- -----------------------------------------------------------------------------
-- 13. meal_events (optional quick action: "I Have Eaten")
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.meal_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    meal_type       TEXT DEFAULT 'unspecified' CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack', 'unspecified')),
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_meal_events_user ON public.meal_events(user_id, occurred_at DESC);

-- -----------------------------------------------------------------------------
-- 14. medication_confirmations (optional quick action: "Medication Taken")
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medication_confirmations (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    driver_medication_id    UUID REFERENCES public.driver_medications(id) ON DELETE SET NULL,
    medication_label        TEXT NOT NULL,
    confirmed_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes                   TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_med_confirmations_user ON public.medication_confirmations(user_id, confirmed_at DESC);

-- -----------------------------------------------------------------------------
-- 15. risk_assessments (Stage A rules separated from Stage B ML)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.risk_assessments (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    evaluated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    stage_a_level           TEXT NOT NULL CHECK (stage_a_level IN ('normal', 'caution', 'high_concern', 'unavailable')),
    observed_hypoglycaemia  TEXT NOT NULL CHECK (observed_hypoglycaemia IN ('none_observed', 'level_1_below_70', 'level_2_below_54', 'unknown')),
    latest_glucose_mgdl     NUMERIC(8,2),
    rate_of_change_mgdl_min NUMERIC(8,4),
    contributing_factors    JSONB NOT NULL DEFAULT '[]'::jsonb,
    clinical_explanation    TEXT NOT NULL,
    ml_status               TEXT NOT NULL DEFAULT 'untrained_insufficient_data',
    ml_probability          NUMERIC(5,4), -- MUST remain NULL until model trained & validated
    ml_message              TEXT NOT NULL DEFAULT 'Insufficient verified data for prediction.'
);
CREATE INDEX IF NOT EXISTS idx_risk_assessments_user ON public.risk_assessments(user_id, evaluated_at DESC);

-- -----------------------------------------------------------------------------
-- 16. safety_alerts
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.safety_alerts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    driving_session_id UUID REFERENCES public.driving_sessions(id) ON DELETE SET NULL,
    category        TEXT NOT NULL CHECK (category IN ('normal', 'caution', 'high_concern', 'system')),
    alert_type      TEXT NOT NULL,
    dedup_key       TEXT NOT NULL,
    title           TEXT NOT NULL,
    message         TEXT NOT NULL,
    guidance        TEXT,
    triggered_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    acknowledged_at TIMESTAMPTZ,
    is_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
    channels_used   TEXT[] NOT NULL DEFAULT ARRAY['visual']::TEXT[],
    metadata        JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_safety_alerts_user ON public.safety_alerts(user_id, triggered_at DESC);

-- -----------------------------------------------------------------------------
-- 17. emergency_contacts
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.emergency_contacts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    contact_name    TEXT NOT NULL,
    phone_number    TEXT NOT NULL,
    relationship    TEXT DEFAULT 'family',
    is_primary      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_user ON public.emergency_contacts(user_id);

-- -----------------------------------------------------------------------------
-- 18. profile_change_history
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profile_change_history (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    field_name      TEXT NOT NULL,
    previous_value  TEXT,
    new_value       TEXT,
    changed_by      TEXT NOT NULL DEFAULT 'driver',
    changed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_profile_history_user ON public.profile_change_history(user_id, changed_at DESC);

-- -----------------------------------------------------------------------------
-- 19. user_consents (explicit informed consent & clinician sharing controls)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_consents (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    terms_accepted          BOOLEAN NOT NULL DEFAULT FALSE,
    decision_support_ack    BOOLEAN NOT NULL DEFAULT FALSE,
    data_processing_consent BOOLEAN NOT NULL DEFAULT FALSE,
    share_with_clinician    BOOLEAN NOT NULL DEFAULT FALSE,
    share_with_caregiver    BOOLEAN NOT NULL DEFAULT FALSE,
    share_with_employer     BOOLEAN NOT NULL DEFAULT FALSE, -- MUST stay false unless explicit legal consent
    consent_version         TEXT NOT NULL DEFAULT '1.0-dpdp-in',
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Seed reference data ONLY (NO fake users, NO fake glucose readings!)
-- -----------------------------------------------------------------------------
INSERT INTO public.glucose_data_sources (id, label, description, is_continuous) VALUES
    ('manual_entry', 'Manual Entry', 'User-entered blood glucose measurement from personal meter or record.', FALSE),
    ('csv_import', 'Imported Dataset (CSV)', 'User-uploaded historical glucose readings preserved without modification.', FALSE),
    ('virtual_device_entry', 'Virtual Device Association (HD-CGM 01)', 'Explicitly user-supplied reading routed through the virtual HD-CGM 01 software pipeline.', FALSE),
    ('real_cgm', 'Real Physical CGM', 'Verified physical CGM hardware integration (future manufacturer adapter).', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.medications (id, generic_name, brand_examples, drug_class, hypo_risk_level, hypo_association_notes, duration_of_action, onset_notes, known_risk_factors, interaction_notes, clinical_references) VALUES
    ('insulin_rapid', 'Insulin Aspart / Lispro (Rapid-acting)', ARRAY['NovoRapid', 'Humalog'], 'Insulin', 'high', 'Direct exogenous insulin carries high risk of hypoglycaemia, especially if meals are delayed or physical exertion rises.', '3–5 hours', '10–20 minutes', ARRAY['Skipped or delayed meal', 'Unplanned physical activity', 'Long driving shift without glucose check', 'Previous hypoglycaemia'], 'Additive hypoglycaemia risk with sulfonylureas, alcohol, and beta-blockers (which may mask tremor/tachycardia).', ARRAY['ADA Standards of Care in Diabetes — Glycemic Goals & Hypoglycemia', 'ICMR Guidelines for Management of Type 2 Diabetes']),
    ('insulin_basal', 'Insulin Glargine / Degludec (Long-acting basal)', ARRAY['Lantus', 'Tresiba', 'Basaglar'], 'Insulin', 'high', 'Basal insulin reduces fasting and overnight glucose; carries notable hypoglycaemia risk during prolonged fasting or irregular commercial shifts.', '24–42 hours', '1–2 hours', ARRAY['Prolonged fasting', 'Renal impairment', 'Night shift driving', 'History of severe hypoglycaemia'], 'Combined use with rapid-acting insulin or sulfonylureas increases overall hypoglycaemia risk.', ARRAY['ADA Standards of Care in Diabetes', 'Endocrine Society Clinical Practice Guideline on Hypoglycemia']),
    ('glimepiride', 'Glimepiride', ARRAY['Amaryl'], 'Sulfonylurea', 'high', 'Stimulates endogenous insulin release independent of glucose levels; associated with significant hypoglycaemia risk.', 'Up to 24 hours', '1 hour', ARRAY['Missed meals', 'Older age', 'Renal or hepatic impairment', 'Alcohol use', 'High driving fatigue'], 'Increased hypoglycaemia risk when combined with insulin, NSAIDs, fluoroquinolones, or alcohol.', ARRAY['ADA Standards of Care in Diabetes', 'ICMR Guidelines for Management of Type 2 Diabetes']),
    ('gliclazide', 'Gliclazide', ARRAY['Diamicron'], 'Sulfonylurea', 'high', 'Sulfonylurea secretagogue with hypoglycaemia risk if meals are delayed or skipped, though modified-release may have slightly lower nocturnal risk than older agents.', '12–24 hours (MR)', '1–2 hours', ARRAY['Skipped or delayed meals', 'Irregular shift eating', 'Renal impairment'], 'Additive risk with insulin and certain antibiotics; review with prescribing clinician.', ARRAY['ADA Standards of Care in Diabetes', 'RSSDI Clinical Practice Recommendations']),
    ('glipizide', 'Glipizide', ARRAY['Glucotrol'], 'Sulfonylurea', 'high', 'Stimulates insulin secretion; carries meaningful risk of medication-associated hypoglycaemia.', '10–24 hours', '30 minutes', ARRAY['Delayed meal after dose', 'Renal/hepatic dysfunction', 'Alcohol intake'], 'Coadministration with insulin or ACE inhibitors may increase glucose-lowering effect.', ARRAY['ADA Standards of Care in Diabetes']),
    ('repaglinide', 'Repaglinide', ARRAY['Prandin', 'Novonorm'], 'Meglitinide', 'moderate', 'Short-acting insulin secretagogue; hypoglycaemia risk rises if taken without eating a meal.', '3–4 hours', '15–30 minutes', ARRAY['Dose taken without meal', 'Irregular eating schedule', 'High physical workload'], 'Avoid concurrent gemfibrozil; additive hypoglycaemia risk with insulin.', ARRAY['ADA Standards of Care in Diabetes']),
    ('metformin', 'Metformin', ARRAY['Glucophage', 'Glycomet'], 'Biguanide (Metformin)', 'low', 'Generally carries LOW risk of hypoglycaemia when used as monotherapy because it does not stimulate insulin secretion.', '6–12 hours (IR); up to 24h (ER)', '1–3 hours', ARRAY['Combination therapy with insulin or sulfonylurea raises overall risk', 'Severe renal impairment (lactic acidosis precaution)'], 'Monotherapy rarely causes hypoglycaemia; monitor closely when paired with insulin or secretagogues.', ARRAY['ADA Standards of Care in Diabetes', 'ICMR Guidelines for Management of Type 2 Diabetes']),
    ('sitagliptin', 'Sitagliptin', ARRAY['Januvia'], 'DPP-4 Inhibitor', 'low', 'Glucose-dependent incretin enhancer; low intrinsic hypoglycaemia risk alone, higher if combined with sulfonylurea or insulin.', '24 hours', '1–2 hours', ARRAY['Combination with insulin or sulfonylurea'], 'Ask prescribing clinician about monitoring when combined with secretagogues.', ARRAY['ADA Standards of Care in Diabetes']),
    ('empagliflozin', 'Empagliflozin', ARRAY['Jardiance'], 'SGLT2 Inhibitor', 'low', 'Low risk of hypoglycaemia as monotherapy; promotes urinary glucose excretion. Maintain hydration during long drives.', '24 hours', '1–2 hours', ARRAY['Combined with insulin or sulfonylurea', 'Dehydration during hot-weather driving'], 'Risk rises when combined with insulin/sulfonylureas; monitor hydration and ketosis risk when unwell.', ARRAY['ADA Standards of Care in Diabetes']),
    ('semaglutide', 'Semaglutide', ARRAY['Ozempic', 'Rybelsus'], 'GLP-1 Receptor Agonist', 'low', 'Glucose-dependent action; low intrinsic hypoglycaemia risk alone. May reduce appetite — verify meal adequacy when combined with insulin.', '7 days (SC) / 24h (oral)', 'Gradual', ARRAY['Combined with insulin or sulfonylurea', 'Reduced food intake'], 'Hypoglycaemia risk increases when combined with basal insulin or sulfonylureas.', ARRAY['ADA Standards of Care in Diabetes'])
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS) — User-level data isolation
-- -----------------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diabetes_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cgm_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cgm_device_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.virtual_cgm_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.glucose_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.glucose_import_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driving_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medication_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_change_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.glucose_data_sources ENABLE ROW LEVEL SECURITY;

-- Public read for clinical reference catalogs only
CREATE POLICY "read_medications_catalog" ON public.medications FOR SELECT USING (true);
CREATE POLICY "read_data_sources_catalog" ON public.glucose_data_sources FOR SELECT USING (true);

-- Owner-only policies for user-owned tables
CREATE POLICY "users_self" ON public.users
    FOR ALL USING (auth_user_id = auth.uid()) WITH CHECK (auth_user_id = auth.uid());

-- Helper function to map auth.uid() to public.users.id
CREATE OR REPLACE FUNCTION public.current_app_user_id()
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER AS $$
    SELECT id FROM public.users WHERE auth_user_id = auth.uid() LIMIT 1;
$$;

-- Helper: clinician can view driver ONLY when explicit share_with_clinician consent is TRUE
CREATE OR REPLACE FUNCTION public.clinician_has_consent(target_user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.users me
        JOIN public.user_consents c ON c.user_id = target_user_id
        WHERE me.auth_user_id = auth.uid()
          AND me.role = 'healthcare_professional'
          AND c.share_with_clinician = TRUE
    );
$$;

DO $$
DECLARE tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'driver_profiles', 'diabetes_profiles', 'driver_medications',
        'cgm_devices', 'cgm_device_connections', 'virtual_cgm_devices',
        'glucose_readings', 'glucose_import_batches', 'driving_sessions',
        'meal_events', 'medication_confirmations', 'risk_assessments',
        'safety_alerts', 'emergency_contacts', 'profile_change_history'
    ] LOOP
        EXECUTE format(
            'CREATE POLICY "%I_owner_all" ON public.%I FOR ALL USING (user_id = public.current_app_user_id()) WITH CHECK (user_id = public.current_app_user_id());',
            tbl, tbl
        );
        EXECUTE format(
            'CREATE POLICY "%I_clinician_read" ON public.%I FOR SELECT USING (public.clinician_has_consent(user_id));',
            tbl, tbl
        );
    END LOOP;
END $$;

CREATE POLICY "user_consents_owner_all" ON public.user_consents
    FOR ALL USING (user_id = public.current_app_user_id())
    WITH CHECK (user_id = public.current_app_user_id());
