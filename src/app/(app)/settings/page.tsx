"use client";

import React, { useEffect, useState } from "react";
import { Settings as SettingsIcon, Save, Volume2, Server, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select, Switch } from "@/components/ui";
import { LANGUAGES } from "@/lib/constants";
import { speakSafetyAlert } from "@/lib/i18n-alerts";
import type { SupportedLanguage } from "@/lib/types";

export default function SettingsPage() {
  const { user, driverProfile, backendMode, refresh } = useAuth();
  const { toast } = useToast();

  const [lang, setLang] = useState<SupportedLanguage>("en");
  const [staleMin, setStaleMin] = useState(180);
  const [audio, setAudio] = useState(true);
  const [vibration, setVibration] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.preferred_lang) setLang(user.preferred_lang);
    if (driverProfile) {
      setStaleMin(driverProfile.stale_threshold_minutes ?? 180);
      setAudio(driverProfile.audio_alerts_enabled ?? true);
      setVibration(driverProfile.vibration_alerts_enabled ?? true);
      setNotifications(driverProfile.notifications_enabled ?? true);
    }
  }, [user, driverProfile]);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferred_lang: lang,
          stale_threshold_minutes: Number(staleMin),
          audio_alerts_enabled: audio,
          vibration_alerts_enabled: vibration,
          notifications_enabled: notifications,
        }),
      });
      if (res.ok) {
        await refresh();
        toast({ title: "Settings saved", type: "success" });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure alert languages, stale-reading thresholds, and notification channels.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SettingsIcon className="h-5 w-5 text-cyan-dark" /> Monitoring & Alert Preferences
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveSettings} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="set-lang">Voice Alert Language</Label>
                <Select id="set-lang" value={lang} onChange={(e) => setLang(e.target.value as SupportedLanguage)}>
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.label} ({l.native})</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="set-stale">Stale Reading Threshold (minutes)</Label>
                <Input
                  id="set-stale"
                  type="number"
                  min={15}
                  max={1440}
                  value={staleMin}
                  onChange={(e) => setStaleMin(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-navy-primary">Audio Warnings</p>
                  <p className="text-xs text-slate-500">Play multilingual voice safety alerts in Driving Mode</p>
                </div>
                <Switch checked={audio} onCheckedChange={setAudio} />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-navy-primary">Optional Vibration</p>
                  <p className="text-xs text-slate-500">Haptic vibration pattern on supported mobile browsers</p>
                </div>
                <Switch checked={vibration} onCheckedChange={setVibration} />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-navy-primary">Browser Notifications</p>
                  <p className="text-xs text-slate-500">Allow safety notifications when permission is granted</p>
                </div>
                <Switch checked={notifications} onCheckedChange={setNotifications} />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Preferences
              </Button>
              <Button type="button" variant="outline" onClick={() => speakSafetyAlert("test", lang)}>
                <Volume2 className="h-4 w-4" /> Test Voice Alert
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5 text-navy-secondary" /> System Architecture Status
          </CardTitle>
          <CardDescription>Current storage & prediction integration mode.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <span className="text-slate-600">Persistence Backend</span>
            <Badge variant="cyan">{backendMode || "Local Persistent Server DB"}</Badge>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <span className="text-slate-600">Stage B ML Models (XGBoost / RF / LSTM)</span>
            <Badge variant="warning">Untrained (Honest Mode)</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
