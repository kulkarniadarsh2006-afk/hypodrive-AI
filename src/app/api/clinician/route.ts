import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { sortReadingsDesc, isReadingOutdated } from "@/lib/glucose-engine";
import { getMedicationById } from "@/lib/medications-db";
import { readDb } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Strict RBAC: only healthcare_professional role may access consented driver views
  if (user.role !== "healthcare_professional" && user.role !== "admin") {
    return NextResponse.json(
      {
        error: "Role-based access restricted. Only authorised healthcare professionals can view consented driver summaries.",
        drivers: [],
      },
      { status: 403 }
    );
  }

  const db = readDb();

  // Strict consent enforcement: ONLY drivers who explicitly granted share_with_clinician === true
  const consentedUserIds = new Set(
    db.user_consents.filter((c) => c.share_with_clinician).map((c) => c.user_id)
  );

  const drivers = db.users
    .filter((u) => u.role === "driver" && consentedUserIds.has(u.id))
    .map((u) => {
      const dp = db.driver_profiles.find((p) => p.user_id === u.id) ?? null;
      const diab = db.diabetes_profiles.find((p) => p.user_id === u.id) ?? null;
      const readings = sortReadingsDesc(db.glucose_readings.filter((r) => r.user_id === u.id));
      const latest = readings[0] ?? null;
      const activeVirtual = db.cgm_device_connections.some(
        (c) => c.user_id === u.id && c.status === "connected_virtual"
      );
      const stale = latest ? isReadingOutdated(latest, dp?.stale_threshold_minutes ?? 180) : false;
      const meds = db.driver_medications
        .filter((m) => m.user_id === u.id && m.is_active)
        .map((m) => {
          const ref = getMedicationById(m.medication_id);
          return {
            id: m.id,
            generic_name: ref?.generic_name ?? m.medication_id,
            drug_class: ref?.drug_class ?? "Unknown",
            hypo_risk_level: ref?.hypo_risk_level ?? "low",
            dosage: m.dosage,
            schedule: m.schedule,
          };
        });
      const alerts = db.safety_alerts.filter((a) => a.user_id === u.id).slice(0, 10);
      const sessions = db.driving_sessions.filter((s) => s.user_id === u.id).slice(0, 10);

      return {
        id: u.id,
        full_name: dp?.full_name ?? u.full_name,
        age: dp?.age ?? null,
        driver_category: dp?.driver_category ?? null,
        diabetes_type: diab?.diabetes_type ?? null,
        previous_hypo_history: diab?.previous_hypo_history ?? false,
        sensor_connected_virtual: activeVirtual,
        reading_count: readings.length,
        latest_glucose: latest,
        data_status: !latest ? (activeVirtual ? "waiting_virtual_device" : "no_readings") : stale ? "outdated" : "available",
        medications: meds,
        recent_readings: readings.slice(0, 10),
        alerts,
        driving_sessions: sessions,
      };
    });

  return NextResponse.json({
    drivers,
    totalConsented: drivers.length,
    privacyNotice:
      "Showing ONLY drivers who explicitly granted healthcare professional sharing consent. Employer/fleet access is disabled by default.",
  });
}
