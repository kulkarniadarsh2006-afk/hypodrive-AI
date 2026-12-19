import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { MEDICATION_CATALOG, getMedicationById } from "@/lib/medications-db";
import { newId, nowIso, readDb, recordProfileChange, writeDb } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();
  const driverMedications = db.driver_medications
    .filter((m) => m.user_id === user.id)
    .map((dm) => ({ ...dm, reference: getMedicationById(dm.medication_id) ?? null }));
  const confirmations = db.medication_confirmations
    .filter((c) => c.user_id === user.id)
    .slice(0, 30);
  return NextResponse.json({
    catalog: MEDICATION_CATALOG,
    driverMedications,
    confirmations,
  });
}

const AddMedSchema = z.object({
  medication_id: z.string().min(1),
  dosage: z.string().min(1).max(120),
  schedule: z.string().min(1).max(160),
  timing_notes: z.string().max(240).optional(),
});

const ConfirmMedSchema = z.object({
  action: z.literal("confirm"),
  driver_medication_id: z.string().optional(),
  medication_label: z.string().min(1).max(160),
  notes: z.string().max(240).optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  if (body?.action === "confirm") {
    const parsed = ConfirmMedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid medication confirmation" }, { status: 400 });
    }
    const db = readDb();
    const ts = nowIso();
    const confirmation = {
      id: newId(),
      user_id: user.id,
      driver_medication_id: parsed.data.driver_medication_id,
      medication_label: parsed.data.medication_label,
      confirmed_at: ts,
      notes: parsed.data.notes?.trim(),
      created_at: ts,
    };
    db.medication_confirmations.unshift(confirmation);
    writeDb(db);
    return NextResponse.json({ confirmation }, { status: 201 });
  }

  const parsed = AddMedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid medication entry" },
      { status: 400 }
    );
  }
  const ref = getMedicationById(parsed.data.medication_id);
  if (!ref) {
    return NextResponse.json({ error: "Selected medication was not found in reference catalog." }, { status: 400 });
  }

  const db = readDb();
  const ts = nowIso();
  const item = {
    id: newId(),
    user_id: user.id,
    medication_id: ref.id,
    dosage: parsed.data.dosage.trim(),
    schedule: parsed.data.schedule.trim(),
    timing_notes: parsed.data.timing_notes?.trim(),
    is_active: true,
    created_at: ts,
    updated_at: ts,
  };
  db.driver_medications.push(item);
  recordProfileChange(db, user.id, "medication_added", null, `${ref.generic_name} (${item.dosage})`);
  writeDb(db);
  return NextResponse.json({ item: { ...item, reference: ref } }, { status: 201 });
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Medication id required" }, { status: 400 });
  const db = readDb();
  const idx = db.driver_medications.findIndex((m) => m.id === id && m.user_id === user.id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [removed] = db.driver_medications.splice(idx, 1);
  const ref = getMedicationById(removed.medication_id);
  recordProfileChange(db, user.id, "medication_removed", ref?.generic_name ?? removed.medication_id, null);
  writeDb(db);
  return NextResponse.json({ ok: true });
}
