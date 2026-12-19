import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { newId, nowIso, readDb, recordProfileChange, writeDb } from "@/lib/store";

const ContactSchema = z.object({
  contact_name: z.string().min(2).max(120),
  phone_number: z.string().min(6).max(30),
  relationship: z.string().max(60).default("family"),
  is_primary: z.boolean().default(false),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();
  return NextResponse.json({
    contacts: db.emergency_contacts.filter((c) => c.user_id === user.id),
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const parsed = ContactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid contact" }, { status: 400 });
  }
  const db = readDb();
  const ts = nowIso();
  if (parsed.data.is_primary) {
    db.emergency_contacts
      .filter((c) => c.user_id === user.id)
      .forEach((c) => (c.is_primary = false));
  }
  const contact = {
    id: newId(),
    user_id: user.id,
    contact_name: parsed.data.contact_name.trim(),
    phone_number: parsed.data.phone_number.trim(),
    relationship: parsed.data.relationship.trim() || "family",
    is_primary: parsed.data.is_primary || db.emergency_contacts.filter((c) => c.user_id === user.id).length === 0,
    created_at: ts,
    updated_at: ts,
  };
  db.emergency_contacts.push(contact);
  recordProfileChange(db, user.id, "emergency_contact_added", null, contact.contact_name);
  writeDb(db);
  return NextResponse.json({ contact }, { status: 201 });
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Contact id required" }, { status: 400 });
  const db = readDb();
  const idx = db.emergency_contacts.findIndex((c) => c.id === id && c.user_id === user.id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [removed] = db.emergency_contacts.splice(idx, 1);
  recordProfileChange(db, user.id, "emergency_contact_removed", removed.contact_name, null);
  writeDb(db);
  return NextResponse.json({ ok: true });
}
