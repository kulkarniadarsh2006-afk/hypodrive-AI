"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Download, Trash2, ShieldCheck, AlertTriangle, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Switch } from "@/components/ui";
import { STRICT_MESSAGES } from "@/lib/constants";
import type { UserConsent } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export default function PrivacyPage() {
  const router = useRouter();
  const { logout } = useAuth();
  const { toast } = useToast();

  const [consent, setConsent] = useState<UserConsent | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadConsent = useCallback(async () => {
    try {
      const res = await fetch("/api/consents", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setConsent(data.consent ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConsent();
  }, [loadConsent]);

  async function toggleFlag(field: keyof UserConsent, value: boolean) {
    const res = await fetch("/api/consents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
    if (res.ok) {
      const data = await res.json();
      setConsent(data.consent);
      toast({ title: "Consent preference updated", type: "success" });
    }
  }

  async function deleteAllData() {
    setDeleting(true);
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      if (res.ok) {
        await logout();
        toast({ title: "Account and all health data permanently deleted", type: "info" });
        router.push("/");
      }
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Loading privacy controls...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">
          Privacy & Consent Management
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          User-controlled health-data sharing aligned with Indian data protection (DPDP) principles.
        </p>
      </div>

      {/* Granular Consent Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-cyan-dark" /> Explicit Sharing Consents
            </CardTitle>
            {consent && <Badge variant="outline">Version {consent.consent_version}</Badge>}
          </div>
          <CardDescription>
            Health data is isolated to your account and never shared with employers or fleet managers without explicit opt-in.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {consent ? (
            <>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-semibold text-navy-primary">Share with Authorised Healthcare Professional</p>
                  <p className="text-xs text-slate-500">Allows clinicians in the Clinician Portal to view your glucose history, medications, and alerts.</p>
                </div>
                <Switch
                  checked={consent.share_with_clinician}
                  onCheckedChange={(v) => toggleFlag("share_with_clinician", v)}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-semibold text-navy-primary">Share with Authorised Caregiver</p>
                  <p className="text-xs text-slate-500">Enables caregiver-assisted monitoring when supported.</p>
                </div>
                <Switch
                  checked={consent.share_with_caregiver}
                  onCheckedChange={(v) => toggleFlag("share_with_caregiver", v)}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                <div>
                  <p className="text-sm font-semibold text-navy-primary">Employer / Fleet Manager Sharing (Disabled by Default)</p>
                  <p className="text-xs text-slate-600">Medical details are NOT visible to employers unless you separately enable explicit consent.</p>
                </div>
                <Switch
                  checked={consent.share_with_employer}
                  onCheckedChange={(v) => toggleFlag("share_with_employer", v)}
                />
              </div>

              <p className="text-[11px] text-slate-400 pt-1">
                Last updated: {formatDateTime(consent.updated_at)}
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-500">Sign in to manage account consent preferences.</p>
          )}
        </CardContent>
      </Card>

      {/* Data Export */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5 text-navy-secondary" /> Export Your Data
          </CardTitle>
          <CardDescription>Download a complete portable copy of your stored profile and actual glucose measurements.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <a href="/api/export?format=json">
            <Button variant="outline">
              <Download className="h-4 w-4" /> Export Full Account (JSON)
            </Button>
          </a>
          <a href="/api/export?format=csv">
            <Button variant="outline">
              <Download className="h-4 w-4" /> Export Glucose History (CSV)
            </Button>
          </a>
        </CardContent>
      </Card>

      {/* Clinical & Prototype Disclosure */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-status-success" /> Clinical & Privacy Policy Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
          <p>{STRICT_MESSAGES.clinicalDisclaimer}</p>
          <p>{STRICT_MESSAGES.virtualDisclaimer}</p>
          <p>
            Passwords are hashed using per-user random salts with <code>scrypt</code>. Session
            tokens are HMAC-SHA256 signed in <code>HttpOnly</code> cookies. Supabase Row Level
            Security (RLS) policies enforce user-level isolation in PostgreSQL deployments.
          </p>
        </CardContent>
      </Card>

      {/* Account Deletion */}
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#B4232C]">
            <Trash2 className="h-5 w-5" /> Delete Account & Erase All Data
          </CardTitle>
          <CardDescription>
            Permanently removes your profile, medications, glucose readings, alerts, sessions, and consent records.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!confirmDelete ? (
            <Button variant="outline" className="border-red-300 text-[#B4232C] hover:bg-red-50" onClick={() => setConfirmDelete(true)}>
              Request Permanent Deletion
            </Button>
          ) : (
            <div className="rounded-xl border border-red-300 bg-status-danger-soft p-4 space-y-3">
              <p className="text-sm font-semibold text-[#9F1D26] flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" /> This action cannot be undone. Are you sure?
              </p>
              <div className="flex gap-2">
                <Button variant="danger" onClick={deleteAllData} disabled={deleting}>
                  {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Yes, Permanently Delete My Data
                </Button>
                <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
