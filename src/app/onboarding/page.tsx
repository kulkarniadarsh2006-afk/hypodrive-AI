"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  Plus,
  Trash2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { HypoDriveLogo } from "@/components/brand/HypoDriveLogo";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, Input, Label, Select, Textarea } from "@/components/ui";
import { COMMON_SCHEDULES, DRIVER_CATEGORIES, LANGUAGES } from "@/lib/constants";
import { searchMedications } from "@/lib/medications-db";
import type { DiabetesType, DriverCategory, SupportedLanguage } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SelectedMed {
  medication_id: string;
  generic_name: string;
  drug_class: string;
  hypo_risk_level: "high" | "moderate" | "low";
  dosage: string;
  schedule: string;
  timing_notes: string;
}

const STEPS = [
  "Driver Details",
  "Diabetes Profile",
  "Medications",
  "Emergency Contact",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, loading: authLoading, refresh } = useAuth();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Step 0: Driver details
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [driverCategory, setDriverCategory] = useState<DriverCategory>("truck");
  const [vehicleNotes, setVehicleNotes] = useState("");
  const [registeredBy, setRegisteredBy] = useState<"self" | "caregiver" | "clinician">("self");
  const [assistedByName, setAssistedByName] = useState("");
  const [preferredLang, setPreferredLang] = useState<SupportedLanguage>("en");

  // Step 1: Diabetes profile
  const [diabetesType, setDiabetesType] = useState<DiabetesType>("type_2");
  const [previousHypo, setPreviousHypo] = useState(false);
  const [previousHypoNotes, setPreviousHypoNotes] = useState("");

  // Step 2: Medications (searchable)
  const [medQuery, setMedQuery] = useState("");
  const [selectedMeds, setSelectedMeds] = useState<SelectedMed[]>([]);

  // Step 3: Emergency contact
  const [ecName, setEcName] = useState("");
  const [ecPhone, setEcPhone] = useState("");
  const [ecRelation, setEcRelation] = useState("Family");

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
    if (user) {
      setFullName((prev) => prev || user.full_name);
      setPreferredLang(user.preferred_lang || "en");
      if (user.onboarding_completed) {
        router.replace("/dashboard");
      }
    }
  }, [authLoading, user, router]);

  const filteredCatalog = useMemo(() => searchMedications(medQuery), [medQuery]);

  function addMedication(medId: string) {
    const ref = filteredCatalog.find((m) => m.id === medId);
    if (!ref) return;
    if (selectedMeds.some((m) => m.medication_id === medId)) return;
    setSelectedMeds((prev) => [
      ...prev,
      {
        medication_id: ref.id,
        generic_name: ref.generic_name,
        drug_class: ref.drug_class,
        hypo_risk_level: ref.hypo_risk_level,
        dosage: "",
        schedule: COMMON_SCHEDULES[0],
        timing_notes: "",
      },
    ]);
  }

  function updateMed(idx: number, patch: Partial<SelectedMed>) {
    setSelectedMeds((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  }

  function removeMed(idx: number) {
    setSelectedMeds((prev) => prev.filter((_, i) => i !== idx));
  }

  function validateStep(): string | null {
    if (step === 0) {
      if (fullName.trim().length < 2) return "Please enter driver name.";
      const ageNum = Number(age);
      if (!age || Number.isNaN(ageNum) || ageNum < 18 || ageNum > 100)
        return "Please enter a valid age between 18 and 100.";
    }
    if (step === 2) {
      if (selectedMeds.length === 0)
        return "Select at least one prescribed medication from the searchable list.";
      if (selectedMeds.some((m) => !m.dosage.trim()))
        return "Please enter the prescribed dosage for each selected medication.";
    }
    if (step === 3) {
      if (ecName.trim().length < 2) return "Please enter an emergency contact name.";
      if (ecPhone.trim().length < 6) return "Please enter a valid emergency contact number.";
    }
    return null;
  }

  function nextStep() {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  async function finishOnboarding() {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          age: Number(age),
          driver_category: driverCategory,
          vehicle_notes: vehicleNotes,
          diabetes_type: diabetesType,
          previous_hypo_history: previousHypo,
          previous_hypo_notes: previousHypoNotes,
          medications: selectedMeds.map((m) => ({
            medication_id: m.medication_id,
            dosage: m.dosage,
            schedule: m.schedule,
            timing_notes: m.timing_notes,
          })),
          emergency_contact_name: ecName,
          emergency_contact_phone: ecPhone,
          emergency_contact_relationship: ecRelation,
          registered_by: registeredBy,
          assisted_by_name: assistedByName,
          preferred_lang: preferredLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save onboarding profile.");
        return;
      }
      await refresh();
      toast({
        title: "One-time registration complete!",
        description: "Your profile is saved permanently and will load automatically on every login.",
        type: "success",
      });
      router.push("/devices/pair");
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface-bg py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <HypoDriveLogo size="md" showTagline />
          <Badge variant="cyan">
            <ShieldCheck className="h-3.5 w-3.5" /> One-Time Registration Only
          </Badge>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-4 gap-2">
          {STEPS.map((label, idx) => (
            <div key={label} className="space-y-1.5">
              <div
                className={cn(
                  "h-2 rounded-full transition-colors",
                  idx <= step ? "bg-cyan-brand" : "bg-slate-200"
                )}
              />
              <p
                className={cn(
                  "text-xs font-medium truncate",
                  idx === step ? "text-navy-primary font-semibold" : "text-slate-500"
                )}
              >
                {idx + 1}. {label}
              </p>
            </div>
          ))}
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8">
            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-status-danger-soft px-4 py-3 text-sm text-[#B4232C]">
                {error}
              </div>
            )}

            {/* Step 0: Driver Details */}
            {step === 0 && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-navy-primary">Driver Details</h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Register once — you will never be asked for these details every day.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <Label htmlFor="onb-name">Driver Full Name</Label>
                    <Input id="onb-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="onb-age">Age (years)</Label>
                    <Input
                      id="onb-age"
                      type="number"
                      min={18}
                      max={100}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g., 42"
                    />
                  </div>
                  <div>
                    <Label htmlFor="onb-lang">Alert Language</Label>
                    <Select
                      id="onb-lang"
                      value={preferredLang}
                      onChange={(e) => setPreferredLang(e.target.value as SupportedLanguage)}
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label} ({l.native})
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Driver Category</Label>
                  <div className="grid sm:grid-cols-2 gap-3 mt-1">
                    {DRIVER_CATEGORIES.map((cat) => (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => setDriverCategory(cat.value)}
                        className={cn(
                          "rounded-xl border p-3.5 text-left transition",
                          driverCategory === cat.value
                            ? "border-cyan-brand bg-cyan-soft/60 ring-1 ring-cyan-brand"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        <p className="text-sm font-semibold text-navy-primary">{cat.label}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <Label htmlFor="reg-by">Who is completing this registration?</Label>
                    <Select
                      id="reg-by"
                      value={registeredBy}
                      onChange={(e) =>
                        setRegisteredBy(e.target.value as "self" | "caregiver" | "clinician")
                      }
                    >
                      <option value="self">Driver (self)</option>
                      <option value="caregiver">Authorised Caregiver assisting</option>
                      <option value="clinician">Healthcare Professional assisting</option>
                    </Select>
                  </div>
                  {registeredBy !== "self" && (
                    <div>
                      <Label htmlFor="assist-name">Assistant Name</Label>
                      <Input
                        id="assist-name"
                        value={assistedByName}
                        onChange={(e) => setAssistedByName(e.target.value)}
                        placeholder="Name of caregiver or clinician"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="vehicle-notes">Vehicle / Route Notes (optional)</Label>
                  <Input
                    id="vehicle-notes"
                    value={vehicleNotes}
                    onChange={(e) => setVehicleNotes(e.target.value)}
                    placeholder="e.g., Night highway route, city cab shift"
                  />
                </div>
              </div>
            )}

            {/* Step 1: Diabetes Profile */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-navy-primary">Diabetes Profile</h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Stored permanently to contextualise hypoglycaemia risk assessments.
                  </p>
                </div>

                <div>
                  <Label>Diabetes Type</Label>
                  <div className="grid sm:grid-cols-2 gap-3 mt-1">
                    {[
                      { val: "type_1" as const, title: "Type 1 Diabetes", desc: "Autoimmune insulin-dependent diabetes" },
                      { val: "type_2" as const, title: "Type 2 Diabetes", desc: "Managed with oral agents, injectables, or insulin" },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setDiabetesType(opt.val)}
                        className={cn(
                          "rounded-xl border p-4 text-left transition",
                          diabetesType === opt.val
                            ? "border-cyan-brand bg-cyan-soft/60 ring-1 ring-cyan-brand"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        <p className="text-base font-semibold text-navy-primary">{opt.title}</p>
                        <p className="text-xs text-slate-500 mt-1">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={previousHypo}
                      onChange={(e) => setPreviousHypo(e.target.checked)}
                      className="mt-1 h-4.5 w-4.5 rounded border-slate-300 text-cyan-dark"
                    />
                    <div>
                      <p className="text-sm font-semibold text-navy-primary">
                        Previous hypoglycaemia episode history (if known)
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Helps flag higher clinical caution when combined with high-risk medications.
                      </p>
                    </div>
                  </label>

                  {previousHypo && (
                    <div>
                      <Label htmlFor="hypo-notes">Optional notes about prior episodes</Label>
                      <Textarea
                        id="hypo-notes"
                        rows={2}
                        value={previousHypoNotes}
                        onChange={(e) => setPreviousHypoNotes(e.target.value)}
                        placeholder="e.g., Occasional early-morning low readings when meals are delayed"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 2: Medications */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-navy-primary">Prescribed Medications</h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Search and add only the diabetes medications actually prescribed by your doctor.
                  </p>
                </div>

                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <Input
                    value={medQuery}
                    onChange={(e) => setMedQuery(e.target.value)}
                    placeholder="Search generic name, brand, or drug class (e.g., Insulin, Glimepiride, Metformin)..."
                    className="pl-10"
                  />
                </div>

                <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {filteredCatalog.map((m) => {
                    const already = selectedMeds.some((x) => x.medication_id === m.id);
                    return (
                      <div key={m.id} className="flex items-center justify-between gap-3 p-3 hover:bg-slate-50">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-navy-primary">{m.generic_name}</p>
                            <Badge
                              variant={
                                m.hypo_risk_level === "high"
                                  ? "danger"
                                  : m.hypo_risk_level === "moderate"
                                  ? "warning"
                                  : "success"
                              }
                            >
                              {m.hypo_risk_level} hypo risk
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {m.drug_class} • e.g., {m.brand_examples.join(", ")}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={already ? "secondary" : "outline"}
                          disabled={already}
                          onClick={() => addMedication(m.id)}
                        >
                          {already ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 text-status-success" /> Added
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" /> Add
                            </>
                          )}
                        </Button>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Medications Configuration */}
                <div className="space-y-3">
                  <Label>Your Selected Regimen ({selectedMeds.length})</Label>
                  {selectedMeds.length === 0 ? (
                    <p className="text-sm text-slate-500 rounded-xl border border-dashed border-slate-300 p-4 text-center">
                      No medications added yet. Select at least one prescribed medicine above.
                    </p>
                  ) : (
                    selectedMeds.map((med, idx) => (
                      <div key={med.medication_id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-navy-primary">{med.generic_name}</p>
                            <p className="text-xs text-slate-500">{med.drug_class}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeMed(idx)}
                            className="text-slate-400 hover:text-status-danger p-1"
                            aria-label="Remove medication"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <Label>Prescribed Dosage *</Label>
                            <Input
                              placeholder="e.g., 2 mg or 10 units"
                              value={med.dosage}
                              onChange={(e) => updateMed(idx, { dosage: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>Schedule *</Label>
                            <Select
                              value={med.schedule}
                              onChange={(e) => updateMed(idx, { schedule: e.target.value })}
                            >
                              {COMMON_SCHEDULES.map((sch) => (
                                <option key={sch} value={sch}>
                                  {sch}
                                </option>
                              ))}
                            </Select>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Step 3: Emergency Contact */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-navy-primary">Emergency Contact</h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Stored for quick reference during emergencies. HypoDrive AI never contacts
                    services automatically without your consent.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <Label htmlFor="ec-name">Contact Name *</Label>
                    <Input
                      id="ec-name"
                      value={ecName}
                      onChange={(e) => setEcName(e.target.value)}
                      placeholder="Full name of family member or trusted contact"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ec-phone">Phone Number *</Label>
                    <Input
                      id="ec-phone"
                      type="tel"
                      value={ecPhone}
                      onChange={(e) => setEcPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ec-rel">Relationship</Label>
                    <Input
                      id="ec-rel"
                      value={ecRelation}
                      onChange={(e) => setEcRelation(e.target.value)}
                      placeholder="e.g., Spouse, Brother, Doctor"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-cyan-brand/30 bg-cyan-soft/50 p-4 text-xs text-navy-primary leading-relaxed">
                  <strong>Next step after saving:</strong> You&apos;ll be taken to Device Management
                  to attach the virtual <strong>HD-CGM 01</strong> sensor patch to your profile.
                  Remember: no fake readings are ever added automatically.
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0 || submitting}
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </Button>

              {step < STEPS.length - 1 ? (
                <Button type="button" variant="primary" onClick={nextStep}>
                  Continue <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="cyan"
                  size="lg"
                  disabled={submitting}
                  onClick={finishOnboarding}
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Save Profile Permanently <CheckCircle2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
