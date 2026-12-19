import { NextResponse } from "next/server";
import { getSessionUser, sanitizeUser } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { getBackendModeLabel } from "@/lib/supabase/config";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null, backendMode: getBackendModeLabel() });
  }
  const db = readDb();
  const driverProfile = db.driver_profiles.find((p) => p.user_id === user.id) ?? null;
  const diabetesProfile = db.diabetes_profiles.find((p) => p.user_id === user.id) ?? null;
  const consents = db.user_consents.find((c) => c.user_id === user.id) ?? null;
  return NextResponse.json({
    user: sanitizeUser(user),
    driverProfile,
    diabetesProfile,
    consents,
    backendMode: getBackendModeLabel(),
  });
}
