"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ShieldAlert, Cpu, BrainCircuit, RefreshCw, Info, Loader2 } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { STRICT_MESSAGES } from "@/lib/constants";
import type { RiskAssessment } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

interface MlModelInfo {
  name: string;
  target: string;
  isTrained: boolean;
  status: string;
}

export default function RiskPage() {
  const { toast } = useToast();
  const [current, setCurrent] = useState<RiskAssessment | null>(null);
  const [engineSource, setEngineSource] = useState<string>("");
  const [mlModels, setMlModels] = useState<MlModelInfo[]>([]);
  const [history, setHistory] = useState<RiskAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const loadRisk = useCallback(async () => {
    try {
      const res = await fetch("/api/risk", { cache: "no-store" });
      const data = await res.json();
      setCurrent(data.current ?? null);
      setEngineSource(data.engineSource ?? "nextjs_local");
      setMlModels(data.mlModels ?? []);
      setHistory(data.history ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRisk();
  }, [loadRisk]);

  async function runAssessment() {
    setRunning(true);
    try {
      const res = await fetch("/api/risk", { method: "POST" });
      if (res.ok) {
        toast({ title: "Risk assessment saved", description: "Evaluated strictly from available actual data.", type: "success" });
        await loadRisk();
      }
    } finally {
      setRunning(false);
    }
  }

  if (loading || !current) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Evaluating risk engine...
      </div>
    );
  }

  const levelVariant =
    current.stage_a_level === "high_concern"
      ? "danger"
      : current.stage_a_level === "caution"
      ? "warning"
      : current.stage_a_level === "normal"
      ? "success"
      : "neutral";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">
            AI Hypoglycaemia Risk Engine
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Strictly separates observed readings, Stage A clinical rules, and untrained Stage B ML models.
          </p>
        </div>
        <Button variant="primary" onClick={runAssessment} disabled={running}>
          <RefreshCw className={`h-4 w-4 ${running ? "animate-spin" : ""}`} />
          Re-evaluate & Log Assessment
        </Button>
      </div>

      {/* Stage A vs Stage B Side by Side */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Stage A: Clinical Rule Engine */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <Badge variant="navy">Stage A — Active</Badge>
              <Badge variant="outline">
                Engine: {engineSource === "fastapi" ? "Python FastAPI" : "Local Rule Service"}
              </Badge>
            </div>
            <CardTitle className="mt-2 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-cyan-dark" /> Transparent Clinical Rule Assessment
            </CardTitle>
            <CardDescription>
              Evaluates ADA/clinical thresholds (&lt;70, &lt;54 mg/dL), rate of change, medication risk classes, and staleness.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Stage A Level
                </span>
                <Badge variant={levelVariant}>
                  {current.stage_a_level.replace("_", " ").toUpperCase()}
                </Badge>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Observed Hypoglycaemia:</span>
                <span className="font-semibold text-navy-primary">
                  {current.observed_hypoglycaemia.replace(/_/g, " ")}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Latest Actual Glucose:</span>
                <span className="font-semibold text-navy-primary tabular-nums">
                  {current.latest_glucose_mgdl !== null ? `${current.latest_glucose_mgdl} mg/dL` : "Unavailable"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Rate of Change:</span>
                <span className="font-semibold text-navy-primary tabular-nums">
                  {current.rate_of_change_mgdl_min !== null
                    ? `${current.rate_of_change_mgdl_min} mg/dL/min`
                    : "Insufficient data"}
                </span>
              </div>
              <p className="pt-2 border-t border-slate-200 text-sm text-navy-primary leading-relaxed">
                {current.clinical_explanation}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Stage B: Modular ML Integration */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <Badge variant="outline">Stage B — Architecture Ready</Badge>
              <Badge variant="warning">Untrained</Badge>
            </div>
            <CardTitle className="mt-2 flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-navy-secondary" /> Machine Learning Prediction Service
            </CardTitle>
            <CardDescription>
              Target: Probability of clinically defined hypoglycaemia (&lt;70 mg/dL) within the next 30–60 minutes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-amber-200 bg-status-warning-soft/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9C650D]">
                ML Prediction Status
              </p>
              <p className="text-base font-bold text-navy-primary">{STRICT_MESSAGES.mlUnavailable}</p>
              <p className="text-xs text-slate-600 leading-relaxed">
                HypoDrive AI never fabricates probabilities or fake accuracy percentages. ML models
                will activate only after training and clinical validation on consented, labelled data.
              </p>
            </div>

            <div className="space-y-2.5">
              {mlModels.map((m) => (
                <div key={m.name} className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Cpu className="h-4.5 w-4.5 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-navy-primary">{m.name}</p>
                      <p className="text-[11px] text-slate-500">{m.target}</p>
                    </div>
                  </div>
                  <Badge variant="outline">Not Trained</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Explainability: Contributing Factors */}
      <Card>
        <CardHeader>
          <CardTitle>Explainability — Contributing Factors</CardTitle>
          <CardDescription>
            Every factor actually available right now that informed the Stage A clinical assessment.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {current.contributing_factors.map((f, idx) => (
            <div
              key={`${f.factor}-${idx}`}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-navy-primary">{f.factor}</span>
                  <Badge variant="outline">{f.category}</Badge>
                </div>
                <p className="text-xs text-slate-600 mt-1">{f.detail}</p>
              </div>
              <Badge
                variant={
                  f.severity === "high"
                    ? "danger"
                    : f.severity === "moderate"
                    ? "warning"
                    : f.severity === "low"
                    ? "success"
                    : "neutral"
                }
              >
                {f.severity}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Logged History */}
      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Assessment History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                    <th className="py-2 pr-4">Time</th>
                    <th className="py-2 pr-4">Stage A</th>
                    <th className="py-2 pr-4">Observed</th>
                    <th className="py-2 pr-4">Glucose</th>
                    <th className="py-2">ML Output</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-4 whitespace-nowrap">{formatDateTime(h.evaluated_at)}</td>
                      <td className="py-2.5 pr-4 capitalize">{h.stage_a_level.replace("_", " ")}</td>
                      <td className="py-2.5 pr-4 capitalize">{h.observed_hypoglycaemia.replace(/_/g, " ")}</td>
                      <td className="py-2.5 pr-4 tabular-nums">
                        {h.latest_glucose_mgdl !== null ? `${h.latest_glucose_mgdl} mg/dL` : "—"}
                      </td>
                      <td className="py-2.5 text-slate-500">Null (untrained)</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-cyan-dark" />
        <p>{STRICT_MESSAGES.clinicalDisclaimer}</p>
      </div>
    </div>
  );
}
