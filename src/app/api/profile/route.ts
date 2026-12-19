import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, sanitizeUser } from "@/lib/auth";
import { readDb, recordProfileChange, writeDb, nowIso } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = readDb();
  return NextResponse.json({
    user: sanitizeUser(user),
    driverProfile: db.driver_profiles.find((p) => p.user_id === user.id) ?? null,
    diabetesProfile: db.diabetes_profiles.find((p) => p.user_id === user.id) ?? null,
    emergencyContacts: db.emergency_contacts.filter((c) => c.user_id === user.id),
    changeHistory: db.profile_change_history
      .filter((h) => h.user_id === user.id)
      .slice(0, 50),
  });
}

const ProfilePatchSchema = z.object({
  full_name: z.string().min(2).max(120).optional(),
  age: z.coerce.number().int().min(18).max(100).optional(),
  driver_category: z.enum(["truck", "bus", "taxi", "personal"]).optional(),
  vehicle_notes: z.string().max(200).optional(),
  preferred_lang: z.enum(["en", "hi", "te", "kn"]).optional(),
  stale_threshold_minutes: z.coerce.number().int().min(15).max(1440).optional(),
  audio_alerts_enabled: z.boolean().optional(),
  vibration_alerts_enabled: z.boolean().optional(),
  notifications_enabled: z.boolean().optional(),
  diabetes_type: z.enum(["type_1", "type_2"]).optional(),
  previous_hypo_history: z.boolean().optional(),
  previous_hypo_notes: z.string().max(400).optional(),
  target_low_mgdl: z.coerce.number().min(55).max(100).optional(),
  target_high_mgdl: z.coerce.number().min(120).max(300).optional(),
});

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = ProfilePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile update" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = readDb();
  const ts = nowIso();
  const dbUser = db.users.find((u) => u.id === user.id);
  const dp = db.driver_profiles.find((p) => p.user_id === user.id);
  const diab = db.diabetes_profiles.find((p) => p.user_id === user.id);

  if (dbUser) {
    if (d.full_name !== undefined) {
      recordProfileChange(db, user.id, "full_name", dbUser.full_name, d.full_name);
      dbUser.full_name = d.full_name.trim();
      if (dp) dp.full_name = d.full_name.trim();
    }
    if (d.preferred_lang !== undefined) {
      recordProfileChange(db, user.id, "preferred_lang", dbUser.preferred_lang, d.preferred_lang);
      dbUser.preferred_lang = d.preferred_lang;
    }
    dbUser.updated_at = ts;
  }

  if (dp) {
    if (d.age !== undefined) {
      recordProfileChange(db, user.id, "age", String(dp.age), String(d.age));
      dp.age = d.age;
    }
    if (d.driver_category !== undefined) {
      recordProfileChange(db, user.id, "driver_category", dp.driver_category, d.driver_category);
      dp.driver_category = d.driver_category;
    }
    if (d.vehicle_notes !== undefined) {
      recordProfileChange(db, user.id, "vehicle_notes", dp.vehicle_notes ?? "", d.vehicle_notes);
      dp.vehicle_notes = d.vehicle_notes.trim();
    }
    if (d.stale_threshold_minutes !== undefined) {
      recordProfileChange(
        db,
        user.id,
        "stale_threshold_minutes",
        String(dp.stale_threshold_minutes),
        String(d.stale_threshold_minutes)
      );
      dp.stale_threshold_minutes = d.stale_threshold_minutes;
    }
    if (d.audio_alerts_enabled !== undefined) {
      recordProfileChange(
        db,
        user.id,
        "audio_alerts_enabled",
        String(dp.audio_alerts_enabled),
        String(d.audio_alerts_enabled)
      );
      dp.audio_alerts_enabled = d.audio_alerts_enabled;
    }
    if (d.vibration_alerts_enabled !== undefined) {
      dp.vibration_alerts_enabled = d.vibration_alerts_enabled;
    }
    if (d.notifications_enabled !== undefined) {
      dp.notifications_enabled = d.notifications_enabled;
    }
    dp.updated_at = ts;
  }

  if (diab) {
    if (d.diabetes_type !== undefined) {
      recordProfileChange(db, user.id, "diabetes_type", diab.diabetes_type, d.diabetes_type);
      diab.diabetes_type = d.diabetes_type;
    }
    if (d.previous_hypo_history !== undefined) {
      recordProfileChange(
        db,
        user.id,
        "previous_hypo_history",
        String(diab.previous_hypo_history),
        String(d.previous_hypo_history)
      );
      diab.previous_hypo_history = d.previous_hypo_history;
    }
    if (d.previous_hypo_notes !== undefined) {
      recordProfileChange(
        db,
        user.id,
        "previous_hypo_notes",
        diab.previous_hypo_notes ?? "",
        d.previous_hypo_notes
      );
      diab.previous_hypo_notes = d.previous_hypo_notes.trim();
    }
    if (d.target_low_mgdl !== undefined) diab.target_low_mgdl = d.target_low_mgdl;
    if (d.target_high_mgdl !== undefined) diab.target_high_mgdl = d.target_high_mgdl;
    diab.updated_at = ts;
  }

  writeDb(db);
  return NextResponse.json({
    ok: true,
    user: dbUser ? sanitizeUser(dbUser) : null,
    driverProfile: dp ?? null,
    diabetesProfile: diab ?? null,
    changeHistory: db.profile_change_history.filter((h) => h.user_id === user.id).slice(0, 50),
  });
}
