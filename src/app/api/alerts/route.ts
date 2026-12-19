import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { newId, nowIso, readDb, writeDb } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();
  const alerts = db.safety_alerts.filter((a) => a.user_id === user.id);
  return NextResponse.json({ alerts });
}

const AlertActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("acknowledge"),
    alert_id: z.string().min(1),
  }),
  z.object({
    action: z.literal("report_symptoms"),
    symptoms: z.array(z.string()).min(1),
    notes: z.string().max(300).optional(),
  }),
]);

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const parsed = AlertActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid alert action" }, { status: 400 });
  }

  const db = readDb();
  const ts = nowIso();

  if (parsed.data.action === "acknowledge") {
    const alertId = parsed.data.alert_id;
    const alert = db.safety_alerts.find(
      (a) => a.id === alertId && a.user_id === user.id
    );
    if (!alert) return NextResponse.json({ error: "Alert not found" }, { status: 404 });
    alert.is_acknowledged = true;
    alert.acknowledged_at = ts;
    writeDb(db);
    return NextResponse.json({ alert });
  }

  // Self-reported symptom safety alert
  const activeSession = db.driving_sessions.find(
    (s) => s.user_id === user.id && s.status === "active"
  );
  const alert = {
    id: newId(),
    user_id: user.id,
    driving_session_id: activeSession?.id,
    category: "high_concern" as const,
    alert_type: "driver_reported_symptoms",
    dedup_key: `symptoms_${Date.now()}`,
    title: "Driver-Reported Hypoglycaemia Symptoms",
    message: `Reported symptoms: ${parsed.data.symptoms.join(", ")}. ${parsed.data.notes ? `Notes: ${parsed.data.notes}` : ""}`,
    guidance:
      "If driving, pull over safely right now. Check blood glucose immediately and follow clinician-approved recovery steps.",
    triggered_at: ts,
    is_acknowledged: false,
    channels_used: ["visual", "driver_reported"],
  };
  db.safety_alerts.unshift(alert);
  if (activeSession) activeSession.alerts_triggered += 1;
  writeDb(db);
  return NextResponse.json({ alert }, { status: 201 });
}
