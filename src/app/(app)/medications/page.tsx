"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pill, Plus, Search, Trash2, Info, Loader2, CheckCircle2 } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Label,
  Select,
} from "@/components/ui";
import { COMMON_SCHEDULES } from "@/lib/constants";
import type { DriverMedication, MedicationConfirmation, MedicationReference } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

interface EnrichedDriverMed extends DriverMedication {
  reference: MedicationReference | null;
}

export default function MedicationsPage() {
  const { toast } = useToast();
  const [catalog, setCatalog] = useState<MedicationReference[]>([]);
  const [driverMeds, setDriverMeds] = useState<EnrichedDriverMed[]>([]);
  const [confirmations, setConfirmations] = useState<MedicationConfirmation[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const [addingId, setAddingId] = useState("");
  const [dosage, setDosage] = useState("");
  const [schedule, setSchedule] = useState(COMMON_SCHEDULES[0]);
  const [busy, setBusy] = useState(false);

  const loadMeds = useCallback(async () => {
    try {
      const res = await fetch("/api/medications", { cache: "no-store" });
      const data = await res.json();
      setCatalog(data.catalog ?? []);
      setDriverMeds(data.driverMedications ?? []);
      setConfirmations(data.confirmations ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeds();
  }, [loadMeds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (m) =>
        m.generic_name.toLowerCase().includes(q) ||
        m.drug_class.toLowerCase().includes(q) ||
        m.brand_examples.some((b) => b.toLowerCase().includes(q))
    );
  }, [catalog, query]);

  async function addToProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!addingId || !dosage.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/medications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medication_id: addingId, dosage, schedule }),
      });
      if (res.ok) {
        toast({ title: "Medication saved to your profile", type: "success" });
        setAddingId("");
        setDosage("");
        await loadMeds();
      }
    } finally {
      setBusy(false);
    }
  }

  async function removeMed(id: string) {
    const res = await fetch(`/api/medications?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Medication removed", type: "info" });
      loadMeds();
    }
  }

  async function confirmTaken(dm: EnrichedDriverMed) {
    const label = `${dm.reference?.generic_name ?? dm.medication_id} (${dm.dosage})`;
    const res = await fetch("/api/medications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "confirm",
        driver_medication_id: dm.id,
        medication_label: label,
      }),
    });
    if (res.ok) {
      toast({ title: "Medication taken confirmed", description: label, type: "success" });
      loadMeds();
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Loading Medication Intelligence Engine...
      </div>
    );
  }

  const hasHighRisk = driverMeds.some((m) => m.reference?.hypo_risk_level === "high");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">
          Medication Intelligence Engine
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Structured diabetes drug reference evaluating hypoglycaemia association by class, dosage, and schedule.
        </p>
      </div>

      <div className="rounded-2xl border border-cyan-brand/35 bg-cyan-soft/60 p-4 flex items-start gap-3 text-xs sm:text-sm text-navy-primary">
        <Info className="h-5 w-5 text-cyan-dark shrink-0 mt-0.5" />
        <p>
          <strong>Clinical Distinction:</strong> Insulin, Sulfonylureas (e.g., Glimepiride,
          Gliclazide, Glipizide), and Meglitinides (e.g., Repaglinide) are important
          hypoglycaemia-associated classes. <strong>Metformin alone generally carries low risk.</strong>{" "}
          HypoDrive AI never recommends changing dosage or stopping any prescribed medicine.
        </p>
      </div>

      {/* Saved Driver Regimen */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Pill className="h-5 w-5 text-cyan-dark" /> Your Saved Regimen ({driverMeds.length})
            </CardTitle>
            {driverMeds.length > 0 && (
              <Badge variant={hasHighRisk ? "danger" : "success"}>
                {hasHighRisk ? "Contains high-risk hypo class" : "Lower intrinsic hypo-risk regimen"}
              </Badge>
            )}
          </div>
          <CardDescription>
            Retrieved automatically from your one-time registration. Update only if your doctor changes your prescription.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {driverMeds.length === 0 ? (
            <EmptyState
              icon={<Pill className="h-5 w-5 text-slate-400" />}
              title="No prescribed medications saved yet"
              description="Add only medications explicitly prescribed to you using the reference catalog below."
            />
          ) : (
            driverMeds.map((dm) => {
              const ref = dm.reference;
              return (
                <div key={dm.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-navy-primary">
                        {ref?.generic_name ?? dm.medication_id}
                      </span>
                      {ref && (
                        <Badge
                          variant={
                            ref.hypo_risk_level === "high"
                              ? "danger"
                              : ref.hypo_risk_level === "moderate"
                              ? "warning"
                              : "success"
                          }
                        >
                          {ref.hypo_risk_level} hypo risk
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-slate-700">
                      Dosage: <strong>{dm.dosage}</strong> • Schedule: <strong>{dm.schedule}</strong>
                    </p>
                    {ref && (
                      <p className="text-xs text-slate-500">
                        Class: {ref.drug_class} • Duration: {ref.duration_of_action}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => confirmTaken(dm)}>
                      <CheckCircle2 className="h-4 w-4 text-status-success" /> Taken
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => removeMed(dm.id)}>
                      <Trash2 className="h-4 w-4 text-slate-400 hover:text-status-danger" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}

          {/* Add medication form */}
          <form onSubmit={addToProfile} className="pt-4 mt-4 border-t border-slate-200 grid sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <Label htmlFor="add-med-sel">Add Prescribed Medication</Label>
              <Select
                id="add-med-sel"
                value={addingId}
                onChange={(e) => setAddingId(e.target.value)}
                required
              >
                <option value="">Choose medication...</option>
                {catalog.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.generic_name} ({m.drug_class})
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-3">
              <Label htmlFor="add-med-dose">Dosage</Label>
              <Input
                id="add-med-dose"
                required
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder="e.g., 2 mg / 10 units"
              />
            </div>
            <div className="sm:col-span-3">
              <Label htmlFor="add-med-sch">Schedule</Label>
              <Select
                id="add-med-sch"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
              >
                {COMMON_SCHEDULES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-1">
              <Button type="submit" variant="primary" disabled={busy} className="w-full" aria-label="Add medication">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Confirmations log */}
      {confirmations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Medication Confirmations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {confirmations.slice(0, 5).map((c) => (
              <div key={c.id} className="flex items-center justify-between text-xs bg-slate-50 rounded-xl border border-slate-200 px-3.5 py-2.5">
                <span className="font-medium text-navy-primary">{c.medication_label}</span>
                <span className="text-slate-500">{formatDateTime(c.confirmed_at)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Searchable Reference Database */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Clinical Medication Reference Database</CardTitle>
              <CardDescription>
                Verified drug-class intelligence (not patient records).
              </CardDescription>
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3.5" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search medication or class..."
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4">
          {filtered.map((m) => (
            <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-navy-primary">{m.generic_name}</h3>
                  <p className="text-xs text-slate-500">
                    {m.drug_class} • Brands: {m.brand_examples.join(", ")}
                  </p>
                </div>
                <Badge
                  variant={
                    m.hypo_risk_level === "high"
                      ? "danger"
                      : m.hypo_risk_level === "moderate"
                      ? "warning"
                      : "success"
                  }
                >
                  {m.hypo_risk_level} risk
                </Badge>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{m.hypo_association_notes}</p>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 bg-slate-50 rounded-lg p-2.5">
                <div>
                  <span className="font-semibold text-navy-primary">Duration:</span> {m.duration_of_action}
                </div>
                <div>
                  <span className="font-semibold text-navy-primary">Onset:</span> {m.onset_notes}
                </div>
              </div>
              <p className="text-[11px] text-slate-600">
                <strong className="text-navy-primary">Interactions:</strong> {m.interaction_notes}
              </p>
              <p className="text-[10px] text-slate-400">
                Refs: {m.clinical_references.join(" • ")}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
