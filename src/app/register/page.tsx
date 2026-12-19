"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { HypoDriveLogo } from "@/components/brand/HypoDriveLogo";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Button, Card, CardContent, Input, Label, Select } from "@/components/ui";
import { LANGUAGES } from "@/lib/constants";
import type { SupportedLanguage, UserRole } from "@/lib/types";

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("driver");
  const [lang, setLang] = useState<SupportedLanguage>("en");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!accepted) {
      setError("Please acknowledge the informed consent and decision-support notice to continue.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          role,
          preferred_lang: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      await refresh();
      toast({
        title: "Account created",
        description:
          role === "healthcare_professional"
            ? "Welcome to the Healthcare Professional Portal."
            : "Complete your one-time health profile to enable monitoring.",
        type: "success",
      });
      router.push(role === "healthcare_professional" ? "/clinician" : "/onboarding");
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface-bg flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link href="/">
            <HypoDriveLogo size="lg" showTagline />
          </Link>
          <p className="mt-3 text-sm text-slate-600">
            Create your account once. Your profile persists securely across every login.
          </p>
        </div>

        <Card>
          <CardContent className="p-6 sm:p-7">
            <h1 className="text-xl font-bold text-navy-primary mb-5">Create Account</h1>
            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-status-danger-soft px-4 py-3 text-sm text-[#B4232C]">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                />
              </div>
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <Label htmlFor="password">Password (minimum 8 characters)</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a secure password"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="role">Account Role</Label>
                  <Select
                    id="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                  >
                    <option value="driver">Driver</option>
                    <option value="healthcare_professional">Healthcare Professional</option>
                    <option value="caregiver">Authorised Caregiver</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="lang">Preferred Language</Label>
                  <Select
                    id="lang"
                    value={lang}
                    onChange={(e) => setLang(e.target.value as SupportedLanguage)}
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} ({l.native})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-dark focus:ring-cyan-brand"
                />
                <span>
                  I understand HypoDrive AI is a <strong>decision-support prototype</strong> (not a
                  diagnostic device or medical fitness certificate). I consent to local/configured
                  storage of data I explicitly enter. Health data is never shared with employers
                  without separate explicit consent.
                </span>
              </label>

              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-slate-600">
              Already registered?{" "}
              <Link href="/login" className="font-semibold text-navy-primary hover:text-cyan-dark">
                Sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
