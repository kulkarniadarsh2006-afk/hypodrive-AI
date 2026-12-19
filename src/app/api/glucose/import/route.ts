import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { parseGlucoseCsv } from "@/lib/glucose-engine";
import { newId, nowIso, readDb, writeDb } from "@/lib/store";
import { evaluateHypoRiskWithOptionalFastApi } from "@/lib/risk-engine";
import { maybeCreateAlertFromRisk } from "@/lib/alert-engine";

const ImportSchema = z.object({
  mode: z.enum(["preview", "confirm"]),
  file_name: z.string().min(1).max(200),
  csv_text: z.string().min(1).max(2_000_000),
  device_identifier: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = ImportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid CSV import request." }, { status: 400 });
    }

    const db = readDb();
    const existing = db.glucose_readings.filter((r) => r.user_id === user.id);
    const { rows, headerError } = parseGlucoseCsv(parsed.data.csv_text, existing);

    if (headerError) {
      return NextResponse.json({ error: headerError }, { status: 400 });
    }

    const validRows = rows.filter((r) => r.status === "valid");
    const duplicateRows = rows.filter((r) => r.status === "duplicate");
    const invalidRows = rows.filter((r) => r.status === "invalid");

    if (parsed.data.mode === "preview") {
      return NextResponse.json({
        preview: true,
        summary: {
          total_rows: rows.length,
          valid_rows: validRows.length,
          duplicate_rows: duplicateRows.length,
          invalid_rows: invalidRows.length,
        },
        rows: rows.slice(0, 100),
      });
    }

    // Confirm import — preserve original measurements without modification
    const batchId = newId();
    const ts = nowIso();
    const batch = {
      id: batchId,
      user_id: user.id,
      file_name: parsed.data.file_name,
      total_rows: rows.length,
      imported_rows: validRows.length,
      duplicate_rows: duplicateRows.length,
      invalid_rows: invalidRows.length,
      device_identifier: parsed.data.device_identifier?.trim(),
      error_summary: invalidRows.slice(0, 25).map((r) => ({
        row: r.rowNumber,
        reason: r.error ?? "Invalid row",
      })),
      created_at: ts,
    };

    for (const r of validRows) {
      db.glucose_readings.push({
        id: newId(),
        user_id: user.id,
        original_value: r.original_value,
        original_unit: r.original_unit,
        value_mgdl: r.value_mgdl,
        measured_at: r.measured_at,
        source_id: "csv_import",
        import_batch_id: batchId,
        notes: [r.device_identifier ? `Source: ${r.device_identifier}` : "", r.notes || ""]
          .filter(Boolean)
          .join(" | ") || undefined,
        created_at: ts,
      });
    }

    db.glucose_import_batches.unshift(batch);

    // Re-evaluate risk after importing actual dataset
    const userReadings = db.glucose_readings.filter((r) => r.user_id === user.id);
    const userMeds = db.driver_medications.filter((m) => m.user_id === user.id);
    const diab = db.diabetes_profiles.find((p) => p.user_id === user.id);
    const dp = db.driver_profiles.find((p) => p.user_id === user.id);
    const activeVirtual = db.cgm_device_connections.some(
      (c) => c.user_id === user.id && c.status === "connected_virtual"
    );
    const { assessment } = await evaluateHypoRiskWithOptionalFastApi({
      userId: user.id,
      readings: userReadings,
      driverMedications: userMeds,
      previousHypoHistory: diab?.previous_hypo_history ?? false,
      lastMeal: db.meal_events.find((m) => m.user_id === user.id) ?? null,
      staleThresholdMinutes: dp?.stale_threshold_minutes ?? 180,
      deviceConnectedVirtual: activeVirtual,
    });
    db.risk_assessments.unshift(assessment);
    const alert = maybeCreateAlertFromRisk(db, user.id, assessment);

    writeDb(db);
    return NextResponse.json({ batch, assessment, alert }, { status: 201 });
  } catch (err) {
    console.error("CSV import error:", err);
    return NextResponse.json({ error: "Failed to process CSV import." }, { status: 500 });
  }
}
