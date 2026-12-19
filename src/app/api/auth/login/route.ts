import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildSessionCookieHeader,
  sanitizeUser,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { readDb } from "@/lib/store";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email and password are required." }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const db = readDb();
    const user = db.users.find((u) => u.email === email);

    if (!user || !verifyPassword(parsed.data.password, user.password_salt, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const token = signSessionToken(user.id);
    const res = NextResponse.json({ user: sanitizeUser(user) });
    res.cookies.set(buildSessionCookieHeader(token));
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
