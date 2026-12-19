import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { newId, nowIso, readDb, recordProfileChange, writeDb } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();
  const consent = db.user_consents.find((c) => c.user_id === user.id) ?? null;
  return NextResponse.json({ consent });
}

const ConsentPatchSchema = z.object({
  share_with_clinician: z.boolean().optional(),
  share_with_caregiver: z.boolean().optional(),
  share_with_employer: z.boolean().optional(),
  decision_support_ack: z.boolean().optional(),
  data_processing_consent: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const parsed = ConsentPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid consent update" }, { status: 400 });
  }

  const db = readDb();
  const ts = nowIso();
  let consent = db.user_consents.find((c) => c.user_id === user.id);
  if (!consent) {
    consent = {
      id: newId(),
      user_id: user.id,
      terms_accepted: true,
      decision_support_ack: true,
      data_processing_consent: true,
      share_with_clinician: false,
      share_with_caregiver: false,
      share_with_employer: false,
      consent_version: "1.0-dpdp-in",
      updated_at: ts,
    };
    db.user_consents.push(consent);
  }

  if (parsed.data.share_with_clinician !== undefined) {
    recordProfileChange(
      db,
      user.id,
      "consent_share_with_clinician",
      String(consent.share_with_clinician),
      String(parsed.data.share_with_clinician)
    );
    consent.share_with_clinician = parsed.data.share_with_clinician;
  }
  if (parsed.data.share_with_caregiver !== undefined) {
    consent.share_with_caregiver = parsed.data.share_with_caregiver;
  }
  if (parsed.data.share_with_employer !== undefined) {
    recordProfileChange(
      db,
      user.id,
      "consent_share_with_employer",
      String(consent.share_with_employer),
      String(parsed.data.share_with_employer)
    );
    consent.share_with_employer = parsed.data.share_with_employer;
  }
  if (parsed.data.decision_support_ack !== undefined) {
    consent.decision_support_ack = parsed.data.decision_support_ack;
  }
  if (parsed.data.data_processing_consent !== undefined) {
    consent.data_processing_consent = parsed.data.data_processing_consent;
  }
  consent.updated_at = ts;
  writeDb(db);
  return NextResponse.json({ consent });
}
