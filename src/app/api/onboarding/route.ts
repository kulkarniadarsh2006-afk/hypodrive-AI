import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, sanitizeUser } from "@/lib/auth";
import { newId, nowIso, readDb, recordProfileChange, writeDb } from "@/lib/store";

const OnboardingSchema = z.object({
  full_name: z.string().min(2).max(120),
  age: z.coerce.number().int().min(18).max(100),
  driver_category: z.enum(["truck", "bus", "taxi", "personal"]),
  vehicle_notes: z.string().max(200).optional(),
  diabetes_type: z.enum(["type_1", "type_2"]),
  previous_hypo_history: z.boolean(),
  previous_hypo_notes: z.string().max(400).optional(),
  medications: z
    .array(
      z.object({
        medication_id: z.string().min(1),
        dosage: z.string().min(1).max(120),
        schedule: z.string().min(1).max(160),
        timing_notes: z.string().max(240).optional(),
      })
    )
    .min(1, "Select at least one prescribed medication"),
  emergency_contact_name: z.string().min(2).max(120),
  emergency_contact_phone: z.string().min(6).max(30),
  emergency_contact_relationship: z.string().max(60).default("family"),
  registered_by: z.enum(["self", "caregiver", "clinician"]).default("self"),
  assisted_by_name: z.string().max(120).optional(),
  preferred_lang: z.enum(["en", "hi", "te", "kn"]).default("en"),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = OnboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please complete all required fields." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = readDb();
    const ts = nowIso();
    const dbUser = db.users.find((u) => u.id === user.id);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    dbUser.full_name = d.full_name.trim();
    dbUser.preferred_lang = d.preferred_lang;
    dbUser.onboarding_completed = true;
    dbUser.updated_at = ts;

    // 2. Upsert driver_profile
    const existingProfile = db.driver_profiles.find((p) => p.user_id === user.id);
    if (existingProfile) {
      existingProfile.full_name = d.full_name.trim();
      existingProfile.age = d.age;
      existingProfile.driver_category = d.driver_category;
      existingProfile.vehicle_notes = d.vehicle_notes?.trim();
      existingProfile.registered_by = d.registered_by;
      existingProfile.assisted_by_name = d.assisted_by_name?.trim();
      existingProfile.updated_at = ts;
    } else {
      db.driver_profiles.push({
        id: newId(),
        user_id: user.id,
        full_name: d.full_name.trim(),
        age: d.age,
        driver_category: d.driver_category,
        vehicle_notes: d.vehicle_notes?.trim(),
        registered_by: d.registered_by,
        assisted_by_name: d.assisted_by_name?.trim(),
        stale_threshold_minutes: 180,
        audio_alerts_enabled: true,
        vibration_alerts_enabled: true,
        notifications_enabled: true,
        created_at: ts,
        updated_at: ts,
      });
    }

    // 3. Upsert diabetes_profile
    const existingDiabetes = db.diabetes_profiles.find((p) => p.user_id === user.id);
    if (existingDiabetes) {
      existingDiabetes.diabetes_type = d.diabetes_type;
      existingDiabetes.previous_hypo_history = d.previous_hypo_history;
      existingDiabetes.previous_hypo_notes = d.previous_hypo_notes?.trim();
      existingDiabetes.updated_at = ts;
    } else {
      db.diabetes_profiles.push({
        id: newId(),
        user_id: user.id,
        diabetes_type: d.diabetes_type,
        previous_hypo_history: d.previous_hypo_history,
        previous_hypo_notes: d.previous_hypo_notes?.trim(),
        target_low_mgdl: 70,
        target_high_mgdl: 180,
        created_at: ts,
        updated_at: ts,
      });
    }

    // 5. Save medications (replace only if onboarding first time)
    db.driver_medications = db.driver_medications.filter((m) => m.user_id !== user.id);
    for (const med of d.medications) {
      db.driver_medications.push({
        id: newId(),
        user_id: user.id,
        medication_id: med.medication_id,
        dosage: med.dosage.trim(),
        schedule: med.schedule.trim(),
        timing_notes: med.timing_notes?.trim(),
        is_active: true,
        created_at: ts,
        updated_at: ts,
      });
    }

    // 17. Save primary emergency contact
    db.emergency_contacts = db.emergency_contacts.filter((c) => c.user_id !== user.id);
    db.emergency_contacts.push({
      id: newId(),
      user_id: user.id,
      contact_name: d.emergency_contact_name.trim(),
      phone_number: d.emergency_contact_phone.trim(),
      relationship: d.emergency_contact_relationship.trim() || "family",
      is_primary: true,
      created_at: ts,
      updated_at: ts,
    });

    recordProfileChange(
      db,
      user.id,
      "onboarding_completed",
      "false",
      "true",
      d.registered_by === "self" ? "driver" : d.assisted_by_name?.trim() || d.registered_by
    );

    writeDb(db);
    return NextResponse.json({ user: sanitizeUser(dbUser), ok: true }, { status: 201 });
  } catch (err) {
    console.error("Onboarding error:", err);
    return NextResponse.json({ error: "Failed to save driver profile." }, { status: 500 });
  }
}
