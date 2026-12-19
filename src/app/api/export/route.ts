import { NextResponse } from "next/server";
import { getSessionUser, sanitizeUser } from "@/lib/auth";
import { readDb } from "@/lib/store";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") || "json";

  const db = readDb();

  if (format === "csv") {
    const readings = db.glucose_readings.filter((r) => r.user_id === user.id);
    const header = "timestamp,glucose,unit,value_mgdl,source,notes";
    const lines = readings.map((r) =>
      [
        r.measured_at,
        r.original_value,
        r.original_unit,
        r.value_mgdl,
        r.source_id,
        `"${(r.notes || "").replace(/"/g, '""')}"`,
      ].join(",")
    );
    const csv = [header, ...lines].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="hypodrive-glucose-export.csv"',
      },
    });
  }

  const payload = {
    exported_at: new Date().toISOString(),
    user: sanitizeUser(user),
    driver_profile: db.driver_profiles.find((p) => p.user_id === user.id) ?? null,
    diabetes_profile: db.diabetes_profiles.find((p) => p.user_id === user.id) ?? null,
    driver_medications: db.driver_medications.filter((m) => m.user_id === user.id),
    cgm_devices: db.cgm_devices.filter((d) => d.user_id === user.id),
    cgm_device_connections: db.cgm_device_connections.filter((c) => c.user_id === user.id),
    virtual_cgm_devices: db.virtual_cgm_devices.filter((v) => v.user_id === user.id),
    glucose_readings: db.glucose_readings.filter((r) => r.user_id === user.id),
    glucose_import_batches: db.glucose_import_batches.filter((b) => b.user_id === user.id),
    driving_sessions: db.driving_sessions.filter((s) => s.user_id === user.id),
    meal_events: db.meal_events.filter((m) => m.user_id === user.id),
    medication_confirmations: db.medication_confirmations.filter((c) => c.user_id === user.id),
    risk_assessments: db.risk_assessments.filter((r) => r.user_id === user.id),
    safety_alerts: db.safety_alerts.filter((a) => a.user_id === user.id),
    emergency_contacts: db.emergency_contacts.filter((c) => c.user_id === user.id),
    profile_change_history: db.profile_change_history.filter((h) => h.user_id === user.id),
    user_consents: db.user_consents.find((c) => c.user_id === user.id) ?? null,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="hypodrive-data-export.json"',
    },
  });
}
