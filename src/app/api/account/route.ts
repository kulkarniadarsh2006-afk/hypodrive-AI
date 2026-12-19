import { NextResponse } from "next/server";
import { buildClearSessionCookie, getSessionUser } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = readDb();
  const uid = user.id;

  // Complete erasure of user record and all associated health data
  db.users = db.users.filter((u) => u.id !== uid);
  db.driver_profiles = db.driver_profiles.filter((x) => x.user_id !== uid);
  db.diabetes_profiles = db.diabetes_profiles.filter((x) => x.user_id !== uid);
  db.driver_medications = db.driver_medications.filter((x) => x.user_id !== uid);
  db.cgm_devices = db.cgm_devices.filter((x) => x.user_id !== uid);
  db.cgm_device_connections = db.cgm_device_connections.filter((x) => x.user_id !== uid);
  db.virtual_cgm_devices = db.virtual_cgm_devices.filter((x) => x.user_id !== uid);
  db.glucose_readings = db.glucose_readings.filter((x) => x.user_id !== uid);
  db.glucose_import_batches = db.glucose_import_batches.filter((x) => x.user_id !== uid);
  db.driving_sessions = db.driving_sessions.filter((x) => x.user_id !== uid);
  db.meal_events = db.meal_events.filter((x) => x.user_id !== uid);
  db.medication_confirmations = db.medication_confirmations.filter((x) => x.user_id !== uid);
  db.risk_assessments = db.risk_assessments.filter((x) => x.user_id !== uid);
  db.safety_alerts = db.safety_alerts.filter((x) => x.user_id !== uid);
  db.emergency_contacts = db.emergency_contacts.filter((x) => x.user_id !== uid);
  db.profile_change_history = db.profile_change_history.filter((x) => x.user_id !== uid);
  db.user_consents = db.user_consents.filter((x) => x.user_id !== uid);

  writeDb(db);
  const res = NextResponse.json({ ok: true, deleted: true });
  res.cookies.set(buildClearSessionCookie());
  return res;
}
