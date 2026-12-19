import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { newId, nowIso, readDb, writeDb } from "@/lib/store";

const MealSchema = z.object({
  meal_type: z.enum(["breakfast", "lunch", "dinner", "snack", "unspecified"]).default("unspecified"),
  occurred_at: z.string().optional(),
  notes: z.string().max(240).optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();
  return NextResponse.json({
    meals: db.meal_events.filter((m) => m.user_id === user.id).slice(0, 30),
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const parsed = MealSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid meal log" }, { status: 400 });
  }
  const db = readDb();
  const ts = nowIso();
  const occurredAt =
    parsed.data.occurred_at && !Number.isNaN(new Date(parsed.data.occurred_at).getTime())
      ? new Date(parsed.data.occurred_at).toISOString()
      : ts;
  const meal = {
    id: newId(),
    user_id: user.id,
    occurred_at: occurredAt,
    meal_type: parsed.data.meal_type,
    notes: parsed.data.notes?.trim(),
    created_at: ts,
  };
  db.meal_events.unshift(meal);
  writeDb(db);
  return NextResponse.json({ meal }, { status: 201 });
}
