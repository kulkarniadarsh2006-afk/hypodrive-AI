"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { UserCircle, History, Save, Loader2, Pill, Cpu, PhoneCall } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select, Textarea } from "@/components/ui";
import { DRIVER_CATEGORIES } from "@/lib/constants";
import type { DiabetesType, DriverCategory, ProfileChangeHistory } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export default function ProfilePage() {
  const { refresh } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [category, setCategory] = useState<DriverCategory>("truck");
  const [vehicleNotes, setVehicleNotes] = useState("");
  const [diabetesType, setDiabetesType] = useState<DiabetesType>("type_2");
  const [prevHypo, setPrevHypo] = useState(false);
  const [prevHypoNotes, setPrevHypoNotes] = useState("");
  const [history, setHistory] = useState<ProfileChangeHistory[]>([]);

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/profile", { cache: "no-store" });
      const data = await res.json();
      if (data.driverProfile) {
        setFullName(data.driverProfile.full_name);
        setAge(String(data.driverProfile.age));
        setCategory(data.driverProfile.driver_category);
        setVehicleNotes(data.driverProfile.vehicle_notes ?? "");
      } else if (data.user) {
        setFullName(data.user.full_name);
      }
      if (data.diabetesProfile) {
        setDiabetesType(data.diabetesProfile.diabetes_type);
        setPrevHypo(Boolean(data.diabetesProfile.previous_hypo_history));
        setPrevHypoNotes(data.diabetesProfile.previous_hypo_notes ?? "");
      }
      setHistory(data.changeHistory ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function saveChanges(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          age: age ? Number(age) : undefined,
          driver_category: category,
          vehicle_notes: vehicleNotes,
          diabetes_type: diabetesType,
          previous_hypo_history: prevHypo,
          previous_hypo_notes: prevHypoNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Update failed", type: "error" });
        return;
      }
      setHistory(data.changeHistory ?? []);
      await refresh();
      toast({ title: "Profile updated", description: "Changes recorded in modification history.", type: "success" });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Loading saved driver profile...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">Driver Profile</h1>
          <p className="text-sm text-slate-500 mt-1">
            Update individual fields anytime without repeating full registration. Every edit is audited.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/medications">
            <Button variant="outline" size="sm"><Pill className="h-4 w-4" /> Medications</Button>
          </Link>
          <Link href="/devices">
            <Button variant="outline" size="sm"><Cpu className="h-4 w-4" /> CGM Device</Button>
          </Link>
          <Link href="/emergency">
            <Button variant="outline" size="sm"><PhoneCall className="h-4 w-4" /> Emergency Contact</Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="h-5 w-5 text-cyan-dark" /> Personal & Diabetes Information
          </CardTitle>
          <CardDescription>Persisted securely in your account across every sign-in.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveChanges} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="p-name">Full Name</Label>
                <Input id="p-name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
              <div>
                <Label htmlFor="p-age">Age</Label>
                <Input id="p-age" type="number" min={18} max={100} value={age} onChange={(e) => setAge(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="p-cat">Driver Category</Label>
                <Select id="p-cat" value={category} onChange={(e) => setCategory(e.target.value as DriverCategory)}>
                  {DRIVER_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="p-diab">Diabetes Type</Label>
                <Select id="p-diab" value={diabetesType} onChange={(e) => setDiabetesType(e.target.value as DiabetesType)}>
                  <option value="type_1">Type 1 Diabetes</option>
                  <option value="type_2">Type 2 Diabetes</option>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="p-veh">Vehicle / Shift Notes</Label>
              <Input id="p-veh" value={vehicleNotes} onChange={(e) => setVehicleNotes(e.target.value)} />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prevHypo}
                  onChange={(e) => setPrevHypo(e.target.checked)}
                  className="h-4.5 w-4.5 rounded border-slate-300 text-cyan-dark"
                />
                <span className="text-sm font-medium text-navy-primary">
                  History of previous hypoglycaemic episodes
                </span>
              </label>
              {prevHypo && (
                <div>
                  <Label htmlFor="p-hypo-n">Notes on prior episodes</Label>
                  <Textarea id="p-hypo-n" rows={2} value={prevHypoNotes} onChange={(e) => setPrevHypoNotes(e.target.value)} />
                </div>
              )}
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Updated Fields
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Modification History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-navy-secondary" /> Profile Modification History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500">No modification events logged yet.</p>
          ) : (
            <div className="space-y-2">
              {history.map((h) => (
                <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-navy-primary">{h.field_name}</span>
                    <span className="text-slate-500 ml-2">
                      {h.previous_value ?? "—"} → <strong>{h.new_value ?? "—"}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{h.changed_by}</Badge>
                    <span className="text-slate-400">{formatDateTime(h.changed_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
