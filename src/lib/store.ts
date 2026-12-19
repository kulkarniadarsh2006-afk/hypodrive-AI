import fs from "fs";
import path from "path";
import crypto from "crypto";
import type { LocalDatabase } from "./types";

const DATA_DIR = path.resolve(process.cwd(), process.env.HYPODRIVE_DATA_DIR || ".hypodrive-data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function createEmptyDb(): LocalDatabase {
  // STRICT DATA POLICY: ZERO fake users, ZERO fake glucose readings, ZERO fake medications!
  return {
    users: [],
    driver_profiles: [],
    diabetes_profiles: [],
    driver_medications: [],
    cgm_devices: [],
    cgm_device_connections: [],
    virtual_cgm_devices: [],
    glucose_readings: [],
    glucose_import_batches: [],
    driving_sessions: [],
    meal_events: [],
    medication_confirmations: [],
    risk_assessments: [],
    safety_alerts: [],
    emergency_contacts: [],
    profile_change_history: [],
    user_consents: [],
  };
}

function ensureStorage(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const empty = createEmptyDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(empty, null, 2), "utf-8");
  }
}

export function readDb(): LocalDatabase {
  ensureStorage();
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return { ...createEmptyDb(), ...parsed };
  } catch {
    return createEmptyDb();
  }
}

export function writeDb(db: LocalDatabase): void {
  ensureStorage();
  const tmpFile = path.join(DATA_DIR, `db.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmpFile, DB_FILE);
}

export function newId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function recordProfileChange(
  db: LocalDatabase,
  userId: string,
  fieldName: string,
  previousValue: string | null | undefined,
  newValue: string | null | undefined,
  changedBy: string = "driver"
): void {
  const prev = previousValue ?? null;
  const next = newValue ?? null;
  if (prev === next) return;
  db.profile_change_history.unshift({
    id: newId(),
    user_id: userId,
    field_name: fieldName,
    previous_value: prev,
    new_value: next,
    changed_by: changedBy,
    changed_at: nowIso(),
  });
}
