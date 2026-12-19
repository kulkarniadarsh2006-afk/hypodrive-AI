import crypto from "crypto";
import { cookies } from "next/headers";
import { readDb } from "./store";
import type { PublicUser, UserRecord } from "./types";

const COOKIE_NAME = "hypodrive_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

// Stable dev secret persisted inside process or env; set HYPODRIVE_SESSION_SECRET in production
function getSessionSecret(): string {
  if (process.env.HYPODRIVE_SESSION_SECRET && process.env.HYPODRIVE_SESSION_SECRET.length >= 16) {
    return process.env.HYPODRIVE_SESSION_SECRET;
  }
  const g = globalThis as unknown as { __hypodriveSessionSecret?: string };
  if (!g.__hypodriveSessionSecret) {
    g.__hypodriveSessionSecret = crypto
      .createHash("sha256")
      .update(`hypodrive-local-${process.cwd()}`)
      .digest("hex");
  }
  return g.__hypodriveSessionSecret;
}

export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { hash, salt };
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signSessionToken(userId: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp })).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): { sub: string; exp: number } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as {
      sub: string;
      exp: number;
    };
    if (!parsed.sub || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function sanitizeUser(user: UserRecord): PublicUser {
  const { password_hash: _h, password_salt: _s, ...pub } = user;
  return pub;
}

export async function getSessionUser(): Promise<UserRecord | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  const verified = verifySessionToken(token);
  if (!verified) return null;
  const db = readDb();
  return db.users.find((u) => u.id === verified.sub) ?? null;
}

export function buildSessionCookieHeader(token: string) {
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function buildClearSessionCookie() {
  return {
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}
