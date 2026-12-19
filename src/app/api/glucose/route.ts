import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import {
  computeAnalytics,
  computeTrend,
  filterReadingsByHours,
  isReadingOutdated,
  sortReadingsDesc,
  toMgDl,
} from "@/lib/glucose-engine";
import { maybeCreateAlertFromRisk } from "@/lib/alert-engine";
import { evaluateHypoRiskWithOptionalFastApi } from "@/lib/risk-engine";
import { newId, nowIso, readDb, writeDb } from "@/lib/store";
import { STRICT_MESSAGES } from "@/lib/constants";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const hoursParam = searchParams.get("hours");
  const hours = hoursParam ? Number(hoursParam) : null;

  const db = readDb();
  const dp = db.driver_profiles.find((p) => p.user_id === user.id);
  const diab = db.diabetes_profiles.find((p) => p.user_id === user.id);
  const allReadings = sortReadingsDesc(db.glucose_readings.filter((r) => r.user_id === user.id));
  const filtered =
    hours && Number.isFinite(hours) && hours > 0
      ? filterReadingsByHours(allReadings, hours)
      : [...allReadings].reverse();

  const latest = allReadings[0] ?? null;
  const staleThreshold = dp?.stale_threshold_minutes ?? 180;
  const activeVirtual = db.cgm_device_connections.some(
    (c) => c.user_id === user.id && c.status === "connected_virtual"
  );

  let dataStatus: "available" | "no_readings" | "waiting_virtual_device" | "outdated" = "available";
  let statusMessage = "Actual glucose readings available.";
  if (!latest) {
    dataStatus = activeVirtual ? "waiting_virtual_device" : "no_readings";
    statusMessage = activeVirtual ? STRICT_MESSAGES.waitingVirtual : STRICT_MESSAGES.noReadings;
  } else if (isReadingOutdated(latest, staleThreshold)) {
    dataStatus = "outdated";
    statusMessage = STRICT_MESSAGES.outdated;
  }

  const trend = computeTrend(allReadings, staleThreshold);
  const analytics = computeAnalytics(
    filtered,
    diab?.target_low_mgdl ?? 70,
    diab?.target_high_mgdl ?? 180
  );
  const importBatches = db.glucose_import_batches
    .filter((b) => b.user_id === user.id)
    .slice(0, 20);

  return NextResponse.json({
    readings: allReadings,
    chartReadings: filtered,
    latest,
    dataStatus,
    statusMessage,
    staleThresholdMinutes: staleThreshold,
    activeVirtualConnected: activeVirtual,
    trend,
    analytics,
    importBatches,
  });
}

const ManualReadingSchema = z.object({
  value: z.coerce.number().positive("Glucose value must be greater than zero").max(900),
  unit: z.enum(["mg/dL", "mmol/L"]).default("mg/dL"),
  measured_at: z.string().min(1, "Measurement date and time are required"),
  source_id: z.enum(["manual_entry", "virtual_device_entry"]).default("manual_entry"),
  notes: z.string().max(300).optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = ManualReadingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid glucose measurement" },
        { status: 400 }
      );
    }

    const measuredDate = new Date(parsed.data.measured_at);
    if (Number.isNaN(measuredDate.getTime())) {
      return NextResponse.json({ error: "Invalid measurement date/time." }, { status: 400 });
    }

    const valueMgdl = toMgDl(parsed.data.value, parsed.data.unit);
    if (valueMgdl < 15 || valueMgdl > 900) {
      return NextResponse.json(
        { error: `Value (${valueMgdl} mg/dL) is outside plausible human measurement bounds (15–900 mg/dL).` },
        { status: 400 }
      );
    }

    const db = readDb();
    const virtualConn = db.cgm_device_connections.find(
      (c) => c.user_id === user.id && c.status === "connected_virtual"
    );

    const reading = {
      id: newId(),
      user_id: user.id,
      original_value: Number(parsed.data.value),
      original_unit: parsed.data.unit,
      value_mgdl: valueMgdl,
      measured_at: measuredDate.toISOString(),
      source_id: parsed.data.source_id,
      device_id: parsed.data.source_id === "virtual_device_entry" ? virtualConn?.device_id : undefined,
      notes: parsed.data.notes?.trim(),
      created_at: nowIso(),
    };

    // Check exact duplicate
    const isDup = db.glucose_readings.some(
      (r) =>
        r.user_id === user.id &&
        r.measured_at === reading.measured_at &&
        r.original_value === reading.original_value &&
        r.original_unit === reading.original_unit
    );
    if (isDup) {
      return NextResponse.json(
        { error: "This exact measurement (timestamp, value, and unit) is already recorded." },
        { status: 409 }
      );
    }

    db.glucose_readings.push(reading);
    if (virtualConn) virtualConn.last_heartbeat_at = nowIso();

    // Immediately re-evaluate Stage A risk assessment & generate alert if criteria met
    const userReadings = db.glucose_readings.filter((r) => r.user_id === user.id);
    const userMeds = db.driver_medications.filter((m) => m.user_id === user.id);
    const diab = db.diabetes_profiles.find((p) => p.user_id === user.id);
    const dp = db.driver_profiles.find((p) => p.user_id === user.id);
    const lastMeal = db.meal_events.find((m) => m.user_id === user.id) ?? null;
    const activeSession = db.driving_sessions.find(
      (s) => s.user_id === user.id && s.status === "active"
    );

    const { assessment, engineSource } = await evaluateHypoRiskWithOptionalFastApi({
      userId: user.id,
      readings: userReadings,
      driverMedications: userMeds,
      previousHypoHistory: diab?.previous_hypo_history ?? false,
      lastMeal,
      staleThresholdMinutes: dp?.stale_threshold_minutes ?? 180,
      deviceConnectedVirtual: Boolean(virtualConn),
    });

    db.risk_assessments.unshift(assessment);
    const alert = maybeCreateAlertFromRisk(db, user.id, assessment, activeSession?.id);

    writeDb(db);
    return NextResponse.json({ reading, assessment, alert, engineSource }, { status: 201 });
  } catch (err) {
    console.error("Glucose POST error:", err);
    return NextResponse.json({ error: "Failed to save glucose reading." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Reading id required" }, { status: 400 });
  const db = readDb();
  const before = db.glucose_readings.length;
  db.glucose_readings = db.glucose_readings.filter((r) => !(r.id === id && r.user_id === user.id));
  if (db.glucose_readings.length === before) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  writeDb(db);
  return NextResponse.json({ ok: true });
}
