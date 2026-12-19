import type { GlucoseDataSource, SupportedLanguage, DriverCategory } from "./types";

export const BRAND = {
  name: "HypoDrive AI",
  tagline: "Predict Early. Drive Safer.",
  vision: "Making roads safer through intelligent glucose monitoring and medication-risk prediction.",
  principle: "One-time registration. Continuous monitoring. Minimal driver interaction.",
  virtualSensorModel: "HD-CGM 01",
  virtualSensorName: "HypoDrive Virtual Glucose Sensor",
};

export const COLORS = {
  navyPrimary: "#10243A",
  navySecondary: "#173B57",
  cyan: "#20C7C9",
  bg: "#F4F7FA",
  white: "#FFFFFF",
  success: "#16A77A",
  warning: "#F2A93B",
  danger: "#E34B54",
};

export const CLINICAL_THRESHOLDS = {
  level2HypoMgdl: 54,
  level1HypoMgdl: 70,
  cautionApproachMgdl: 90,
  targetHighMgdl: 180,
  defaultStaleMinutes: 180, // 3 hours configurable
};

export const STRICT_MESSAGES = {
  noReadings: "No glucose measurements available. Enter or import your actual readings.",
  waitingVirtual: "Virtual device connected. Waiting for glucose data.",
  outdated: "Last reading is outdated. Monitoring data is unavailable until a new measurement arrives.",
  mlUnavailable: "Insufficient verified data for prediction.",
  virtualDisclaimer:
    "HD-CGM 01 is a virtual software demonstration device, not an actual glucose sensor. It never measures blood glucose from the human body and does not establish physical Bluetooth communication.",
  clinicalDisclaimer:
    "HypoDrive AI is a healthcare decision-support prototype. It does not diagnose, cure, or guarantee prevention of hypoglycaemia, and does not certify a driver as medically fit to drive. Never change or stop prescribed medications based on this software.",
};

export const DATA_SOURCES: GlucoseDataSource[] = [
  {
    id: "manual_entry",
    label: "Manual Entry",
    description: "User-entered actual glucose measurement from a personal meter or verified record.",
    is_continuous: false,
  },
  {
    id: "csv_import",
    label: "Imported Dataset (CSV)",
    description: "User-uploaded historical glucose dataset preserved without modifying original values.",
    is_continuous: false,
  },
  {
    id: "virtual_device_entry",
    label: "Virtual Device Association (HD-CGM 01)",
    description: "Explicitly user-supplied reading routed through the virtual HD-CGM 01 software pipeline.",
    is_continuous: false,
  },
  {
    id: "real_cgm",
    label: "Real Physical CGM",
    description: "Verified physical CGM hardware integration (future manufacturer-supported adapter).",
    is_continuous: true,
  },
];

export const DATA_SOURCE_LABELS: Record<string, string> = {
  manual_entry: "Manual entry",
  csv_import: "Imported dataset",
  virtual_device_entry: "Virtual device association",
  real_cgm: "Real CGM",
};

export const DRIVER_CATEGORIES: { value: DriverCategory; label: string; description: string }[] = [
  { value: "truck", label: "Truck Driver", description: "Long-haul, freight, or commercial goods vehicle" },
  { value: "bus", label: "Bus Driver", description: "Intercity, public transit, or passenger coach" },
  { value: "taxi", label: "Taxi / Cab Driver", description: "Ride-hailing, commercial cab, or auto service" },
  { value: "personal", label: "Personal Vehicle Driver", description: "Private car or two-wheeler with diabetes" },
];

export const LANGUAGES: { code: SupportedLanguage; label: string; native: string; speechLang: string }[] = [
  { code: "en", label: "English", native: "English", speechLang: "en-IN" },
  { code: "hi", label: "Hindi", native: "हिन्दी", speechLang: "hi-IN" },
  { code: "te", label: "Telugu", native: "తెలుగు", speechLang: "te-IN" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ", speechLang: "kn-IN" },
];

export const COMMON_SCHEDULES = [
  "Once daily — Morning (before breakfast)",
  "Once daily — Night (bedtime)",
  "Twice daily — Morning & Evening",
  "Before each major meal (3x daily)",
  "With breakfast & dinner",
  "Weekly (once a week)",
  "As prescribed by clinician",
];
