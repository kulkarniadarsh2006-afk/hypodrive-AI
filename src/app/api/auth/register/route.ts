import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildSessionCookieHeader,
  hashPassword,
  sanitizeUser,
  signSessionToken,
} from "@/lib/auth";
import { newId, nowIso, readDb, writeDb } from "@/lib/store";
import type { UserRecord } from "@/lib/types";

const RegisterSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  full_name: z.string().min(2, "Full name is required").max(120),
  role: z.enum(["driver", "healthcare_professional", "caregiver"]).default("driver"),
  preferred_lang: z.enum(["en", "hi", "te", "kn"]).default("en"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const db = readDb();

    if (db.users.some((u) => u.email === email)) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    const { hash, salt } = hashPassword(parsed.data.password);
    const ts = nowIso();
    const user: UserRecord = {
      id: newId(),
      email,
      full_name: parsed.data.full_name.trim(),
      password_hash: hash,
      password_salt: salt,
      role: parsed.data.role,
      preferred_lang: parsed.data.preferred_lang,
      // Clinicians do not need the driver onboarding wizard
      onboarding_completed: parsed.data.role === "healthcare_professional",
      created_at: ts,
      updated_at: ts,
    };

    db.users.push(user);
    db.user_consents.push({
      id: newId(),
      user_id: user.id,
      terms_accepted: true,
      decision_support_ack: true,
      data_processing_consent: true,
      share_with_clinician: false, // Must be explicitly enabled by the user
      share_with_caregiver: false,
      share_with_employer: false, // NEVER enabled automatically
      consent_version: "1.0-dpdp-in",
      updated_at: ts,
    });

    writeDb(db);

    const token = signSessionToken(user.id);
    const res = NextResponse.json({ user: sanitizeUser(user) }, { status: 201 });
    res.cookies.set(buildSessionCookieHeader(token));
    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Unable to complete registration." }, { status: 500 });
  }
}
