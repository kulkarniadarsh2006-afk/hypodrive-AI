// =============================================================================
// HypoDrive AI — Shared Domain Types (mirrors all 19 Supabase PostgreSQL tables)
// =============================================================================

export type UserRole = "driver" | "healthcare_professional" | "caregiver" | "admin";
export type DriverCategory = "truck" | "bus" | "taxi" | "personal";
export type DiabetesType = "type_1" | "type_2";
export type SupportedLanguage = "en" | "hi" | "te" | "kn";
export type GlucoseUnit = "mg/dL" | "mmol/L";
export type HypoRiskLevel = "high" | "moderate" | "low";
export type DataSourceId = "manual_entry" | "csv_import" | "virtual_device_entry" | "real_cgm";
export type TrendDirection = "rising_fast" | "rising" | "stable" | "falling" | "falling_fast" | "unavailable";
export type StageALevel = "normal" | "caution" | "high_concern" | "unavailable";
export type ObservedHypoStatus = "none_observed" | "level_1_below_70" | "level_2_below_54" | "unknown";
export type AlertCategory = "normal" | "caution" | "high_concern" | "system";
export type DataAvailabilityStatus = "available" | "no_readings" | "waiting_virtual_device" | "outdated";

// 1. users
export interface UserRecord {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  password_salt: string;
  role: UserRole;
  preferred_lang: SupportedLanguage;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export type PublicUser = Omit<UserRecord, "password_hash" | "password_salt">;

// 2. driver_profiles
export interface DriverProfile {
  id: string;
  user_id: string;
  full_name: string;
  age: number;
  driver_category: DriverCategory;
  vehicle_notes?: string;
  registered_by: "self" | "caregiver" | "clinician";
  assisted_by_name?: string;
  stale_threshold_minutes: number;
  audio_alerts_enabled: boolean;
  vibration_alerts_enabled: boolean;
  notifications_enabled: boolean;
  created_at: string;
  updated_at: string;
}

// 3. diabetes_profiles
export interface DiabetesProfile {
  id: string;
  user_id: string;
  diabetes_type: DiabetesType;
  previous_hypo_history: boolean;
  previous_hypo_notes?: string;
  target_low_mgdl: number;
  target_high_mgdl: number;
  created_at: string;
  updated_at: string;
}

// 4. medications (reference catalog)
export interface MedicationReference {
  id: string;
  generic_name: string;
  brand_examples: string[];
  drug_class:
    | "Insulin"
    | "Sulfonylurea"
    | "Meglitinide"
    | "Biguanide (Metformin)"
    | "DPP-4 Inhibitor"
    | "SGLT2 Inhibitor"
    | "GLP-1 Receptor Agonist"
    | "Thiazolidinedione"
    | "Alpha-Glucosidase Inhibitor";
  hypo_risk_level: HypoRiskLevel;
  hypo_association_notes: string;
  duration_of_action: string;
  onset_notes: string;
  known_risk_factors: string[];
  interaction_notes: string;
  clinical_references: string[];
}

// 5. driver_medications
export interface DriverMedication {
  id: string;
  user_id: string;
  medication_id: string;
  custom_name?: string;
  dosage: string;
  schedule: string;
  timing_notes?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// 6. cgm_devices
export interface CgmDevice {
  id: string;
  user_id: string;
  model_code: string;
  device_name: string;
  manufacturer: string;
  serial_number: string;
  is_virtual: boolean;
  provider_type: "virtual_hd_cgm_01" | "dexcom_future" | "abbott_libre_future" | "medtronic_future" | "manual_meter";
  created_at: string;
}

// 7. cgm_device_connections
export interface CgmDeviceConnection {
  id: string;
  user_id: string;
  device_id: string;
  status: "connected_virtual" | "connected_real" | "disconnected" | "pairing";
  is_virtual: boolean;
  paired_at: string;
  last_heartbeat_at?: string;
  disconnected_at?: string;
  notes?: string;
}

// 8. virtual_cgm_devices
export interface VirtualCgmDevice {
  id: string;
  device_id: string;
  user_id: string;
  sensor_identifier: string;
  firmware_version: string;
  simulated_battery_pct: number;
  attachment_site: string;
  is_active: boolean;
  simulation_disclaimer: string;
  attached_at: string;
}

// 9. glucose_data_sources
export interface GlucoseDataSource {
  id: DataSourceId;
  label: string;
  description: string;
  is_continuous: boolean;
}

// 10. glucose_import_batches
export interface GlucoseImportBatch {
  id: string;
  user_id: string;
  file_name: string;
  total_rows: number;
  imported_rows: number;
  duplicate_rows: number;
  invalid_rows: number;
  device_identifier?: string;
  error_summary: { row: number; reason: string }[];
  created_at: string;
}

// 11. glucose_readings
export interface GlucoseReading {
  id: string;
  user_id: string;
  original_value: number;
  original_unit: GlucoseUnit;
  value_mgdl: number;
  measured_at: string;
  source_id: DataSourceId;
  device_id?: string;
  import_batch_id?: string;
  notes?: string;
  created_at: string;
}

// 12. driving_sessions
export interface DrivingSession {
  id: string;
  user_id: string;
  status: "active" | "completed";
  started_at: string;
  ended_at?: string;
  start_glucose_mgdl?: number;
  min_glucose_mgdl?: number;
  alerts_triggered: number;
  language_used: SupportedLanguage;
  device_status_at_start: string;
  notes?: string;
}

// 13. meal_events
export interface MealEvent {
  id: string;
  user_id: string;
  occurred_at: string;
  meal_type: "breakfast" | "lunch" | "dinner" | "snack" | "unspecified";
  notes?: string;
  created_at: string;
}

// 14. medication_confirmations
export interface MedicationConfirmation {
  id: string;
  user_id: string;
  driver_medication_id?: string;
  medication_label: string;
  confirmed_at: string;
  notes?: string;
  created_at: string;
}

// 15. risk_assessments
export interface ContributingFactor {
  factor: string;
  category: "glucose" | "trend" | "medication" | "history" | "data_quality" | "meal";
  severity: "high" | "moderate" | "low" | "info";
  detail: string;
}

export interface RiskAssessment {
  id: string;
  user_id: string;
  evaluated_at: string;
  stage_a_level: StageALevel;
  observed_hypoglycaemia: ObservedHypoStatus;
  latest_glucose_mgdl: number | null;
  rate_of_change_mgdl_min: number | null;
  trend_direction: TrendDirection;
  data_status: DataAvailabilityStatus;
  status_message: string;
  contributing_factors: ContributingFactor[];
  clinical_explanation: string;
  ml_status: "untrained_insufficient_data";
  ml_probability: null; // Never fabricated until trained & validated
  ml_message: string;
}

// 16. safety_alerts
export interface SafetyAlert {
  id: string;
  user_id: string;
  driving_session_id?: string;
  category: AlertCategory;
  alert_type: string;
  dedup_key: string;
  title: string;
  message: string;
  guidance?: string;
  triggered_at: string;
  acknowledged_at?: string;
  is_acknowledged: boolean;
  channels_used: string[];
}

// 17. emergency_contacts
export interface EmergencyContact {
  id: string;
  user_id: string;
  contact_name: string;
  phone_number: string;
  relationship: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

// 18. profile_change_history
export interface ProfileChangeHistory {
  id: string;
  user_id: string;
  field_name: string;
  previous_value: string | null;
  new_value: string | null;
  changed_by: string;
  changed_at: string;
}

// 19. user_consents
export interface UserConsent {
  id: string;
  user_id: string;
  terms_accepted: boolean;
  decision_support_ack: boolean;
  data_processing_consent: boolean;
  share_with_clinician: boolean;
  share_with_caregiver: boolean;
  share_with_employer: boolean;
  consent_version: string;
  updated_at: string;
}

export interface LocalDatabase {
  users: UserRecord[];
  driver_profiles: DriverProfile[];
  diabetes_profiles: DiabetesProfile[];
  driver_medications: DriverMedication[];
  cgm_devices: CgmDevice[];
  cgm_device_connections: CgmDeviceConnection[];
  virtual_cgm_devices: VirtualCgmDevice[];
  glucose_readings: GlucoseReading[];
  glucose_import_batches: GlucoseImportBatch[];
  driving_sessions: DrivingSession[];
  meal_events: MealEvent[];
  medication_confirmations: MedicationConfirmation[];
  risk_assessments: RiskAssessment[];
  safety_alerts: SafetyAlert[];
  emergency_contacts: EmergencyContact[];
  profile_change_history: ProfileChangeHistory[];
  user_consents: UserConsent[];
}

export interface GlucoseAnalyticsSummary {
  reading_count: number;
  sufficient_for_average: boolean;
  sufficient_for_tir: boolean;
  sufficient_for_variability: boolean;
  average_mgdl: number | null;
  min_mgdl: number | null;
  max_mgdl: number | null;
  std_dev_mgdl: number | null;
  cv_percent: number | null;
  time_in_range_pct: number | null;
  below_70_count: number;
  below_54_count: number;
  above_180_count: number;
  in_range_count: number;
  rising_transitions: number;
  falling_transitions: number;
  message: string;
}
