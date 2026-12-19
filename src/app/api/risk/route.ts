import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { evaluateHypoRiskWithOptionalFastApi } from "@/lib/risk-engine";
import { readDb, writeDb } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();

  const readings = db.glucose_readings.filter((r) => r.user_id === user.id);
  const meds = db.driver_medications.filter((m) => m.user_id === user.id);
  const diab = db.diabetes_profiles.find((p) => p.user_id === user.id);
  const dp = db.driver_profiles.find((p) => p.user_id === user.id);
  const lastMeal = db.meal_events.find((m) => m.user_id === user.id) ?? null;
  const activeVirtual = db.cgm_device_connections.some(
    (c) => c.user_id === user.id && c.status === "connected_virtual"
  );

  const { assessment, engineSource } = await evaluateHypoRiskWithOptionalFastApi({
    userId: user.id,
    readings,
    driverMedications: meds,
    previousHypoHistory: diab?.previous_hypo_history ?? false,
    lastMeal,
    staleThresholdMinutes: dp?.stale_threshold_minutes ?? 180,
    deviceConnectedVirtual: activeVirtual,
  });

  const history = db.risk_assessments.filter((r) => r.user_id === user.id).slice(0, 20);
  return NextResponse.json({
    current: assessment,
    engineSource,
    history,
    mlModels: [
      {
        name: "XGBoost",
        target: "Hypoglycaemia (<70 mg/dL) in next 30–60 min",
        isTrained: false,
        status: "Not trained — awaiting labelled verified clinical dataset",
      },
      {
        name: "Random Forest",
        target: "Hypoglycaemia (<70 mg/dL) in next 30–60 min",
        isTrained: false,
        status: "Not trained — awaiting labelled verified clinical dataset",
      },
      {
        name: "LSTM (Time-Series)",
        target: "Continuous glucose sequence forecasting (30–60 min)",
        isTrained: false,
        status: "Not trained — requires continuous CGM sequences & clinical validation",
      },
    ],
  });
}

export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();

  const readings = db.glucose_readings.filter((r) => r.user_id === user.id);
  const meds = db.driver_medications.filter((m) => m.user_id === user.id);
  const diab = db.diabetes_profiles.find((p) => p.user_id === user.id);
  const dp = db.driver_profiles.find((p) => p.user_id === user.id);
  const lastMeal = db.meal_events.find((m) => m.user_id === user.id) ?? null;
  const activeVirtual = db.cgm_device_connections.some(
    (c) => c.user_id === user.id && c.status === "connected_virtual"
  );

  const { assessment, engineSource } = await evaluateHypoRiskWithOptionalFastApi({
    userId: user.id,
    readings,
    driverMedications: meds,
    previousHypoHistory: diab?.previous_hypo_history ?? false,
    lastMeal,
    staleThresholdMinutes: dp?.stale_threshold_minutes ?? 180,
    deviceConnectedVirtual: activeVirtual,
  });

  db.risk_assessments.unshift(assessment);
  writeDb(db);
  return NextResponse.json({ assessment, engineSource }, { status: 201 });
}
