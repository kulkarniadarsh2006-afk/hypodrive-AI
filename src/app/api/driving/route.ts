import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { maybeCreateAlertFromRisk } from "@/lib/alert-engine";
import { sortReadingsDesc } from "@/lib/glucose-engine";
import { evaluateHypoRiskWithOptionalFastApi } from "@/lib/risk-engine";
import { newId, nowIso, readDb, writeDb } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();
  const sessions = db.driving_sessions.filter((s) => s.user_id === user.id).slice(0, 30);
  const activeSession = sessions.find((s) => s.status === "active") ?? null;
  return NextResponse.json({ activeSession, sessions });
}

const DrivingActionSchema = z.object({
  action: z.enum(["start", "stop"]),
  language: z.enum(["en", "hi", "te", "kn"]).optional(),
  notes: z.string().max(240).optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const parsed = DrivingActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid driving session action" }, { status: 400 });
  }

  const db = readDb();
  const ts = nowIso();

  if (parsed.data.action === "start") {
    const existing = db.driving_sessions.find(
      (s) => s.user_id === user.id && s.status === "active"
    );
    if (existing) return NextResponse.json({ session: existing });

    const readings = sortReadingsDesc(db.glucose_readings.filter((r) => r.user_id === user.id));
    const latest = readings[0] ?? null;
    const activeVirtual = db.cgm_device_connections.some(
      (c) => c.user_id === user.id && c.status === "connected_virtual"
    );
    const diab = db.diabetes_profiles.find((p) => p.user_id === user.id);
    const dp = db.driver_profiles.find((p) => p.user_id === user.id);
    const meds = db.driver_medications.filter((m) => m.user_id === user.id);
    const lastMeal = db.meal_events.find((m) => m.user_id === user.id) ?? null;

    const session = {
      id: newId(),
      user_id: user.id,
      status: "active" as const,
      started_at: ts,
      start_glucose_mgdl: latest?.value_mgdl,
      min_glucose_mgdl: latest?.value_mgdl,
      alerts_triggered: 0,
      language_used: parsed.data.language ?? user.preferred_lang,
      device_status_at_start: activeVirtual ? "Connected – Virtual Device (HD-CGM 01)" : "No CGM Connected",
      notes: parsed.data.notes?.trim(),
    };
    db.driving_sessions.unshift(session);

    const { assessment } = await evaluateHypoRiskWithOptionalFastApi({
      userId: user.id,
      readings,
      driverMedications: meds,
      previousHypoHistory: diab?.previous_hypo_history ?? false,
      lastMeal,
      staleThresholdMinutes: dp?.stale_threshold_minutes ?? 180,
      deviceConnectedVirtual: activeVirtual,
    });
    db.risk_assessments.unshift(assessment);
    const alert = maybeCreateAlertFromRisk(db, user.id, assessment, session.id);

    writeDb(db);
    return NextResponse.json({ session, assessment, alert }, { status: 201 });
  }

  // Stop driving session
  const active = db.driving_sessions.filter((s) => s.user_id === user.id && s.status === "active");
  active.forEach((s) => {
    s.status = "completed";
    s.ended_at = ts;
    if (parsed.data.notes) s.notes = parsed.data.notes.trim();
  });
  writeDb(db);
  return NextResponse.json({ ok: true, stoppedCount: active.length });
}
