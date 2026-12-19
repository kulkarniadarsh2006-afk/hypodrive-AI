import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Cpu,
  Pill,
  CarFront,
  ArrowRight,
  Lock,
  Languages,
  Activity,
  CheckCircle2,
  Database,
  AlertTriangle,
} from "lucide-react";
import { HypoDriveLogo } from "@/components/brand/HypoDriveLogo";
import { VirtualPatchVisual } from "@/components/cgm/VirtualPatchVisual";
import { Badge, Button } from "@/components/ui";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface-bg text-navy-primary">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <HypoDriveLogo size="sm" showTagline />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-navy-primary transition">Platform</a>
            <a href="#virtual-cgm" className="hover:text-navy-primary transition">HD-CGM 01</a>
            <a href="#integrity" className="hover:text-navy-primary transition">Data Integrity</a>
            <a href="#safety" className="hover:text-navy-primary transition">Safety & Privacy</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link href="/login">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button variant="primary" size="sm">
                Get Started <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-navy-primary text-white">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 25%, #20C7C9 0%, transparent 40%), radial-gradient(circle at 80% 70%, #173B57 0%, transparent 45%)",
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <Badge className="bg-white/10 text-cyan-brand border-cyan-brand/30 px-3 py-1">
              Healthcare Technology Prototype • Decision-Support Only
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
              Predict Early. <span className="text-cyan-brand">Drive Safer.</span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-300 max-w-2xl leading-relaxed">
              An intelligent glucose-monitoring and medication-risk platform designed for commercial
              truck, bus, taxi, and personal drivers living with diabetes.
            </p>
            <div className="rounded-2xl border border-white/15 bg-white/5 px-5 py-3.5 max-w-xl">
              <p className="text-sm font-medium text-cyan-brand">Core Design Principle</p>
              <p className="text-base text-white mt-0.5">
                One-time registration. Continuous monitoring. Minimal driver interaction.
              </p>
            </div>
            <div className="flex flex-wrap gap-3.5 pt-2">
              <Link href="/register">
                <Button variant="cyan" size="lg">
                  Create Driver Profile <ArrowRight className="h-4.5 w-4.5" />
                </Button>
              </Link>
              <Link href="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="bg-white/10 border-white/25 text-white hover:bg-white/20 hover:border-white/40"
                >
                  Sign In to Dashboard
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-status-success" /> Zero fake glucose data
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-status-success" /> Virtual CGM (HD-CGM 01)
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-status-success" /> EN / HI / TE / KN Audio Alerts
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/5 backdrop-blur-md p-6 sm:p-8 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-cyan-brand">
                    Virtual Wearable Sensor
                  </p>
                  <p className="text-lg font-bold text-white">HD-CGM 01</p>
                </div>
                <Badge className="bg-white/10 text-slate-200 border-white/20">Software Lab</Badge>
              </div>
              <VirtualPatchVisual
                connected={false}
                sensorId="HD01-VIRTUAL-DEMO"
                attachmentSite="Upper Arm Illustration"
                size="md"
              />
              <p className="mt-5 text-[11px] leading-relaxed text-slate-300 text-center">
                Virtual demonstration sensor only. Never measures glucose from the human body and
                never invents readings — processes strictly actual user-entered or CSV-imported data.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="max-w-2xl mb-12">
          <Badge variant="cyan">Platform Capabilities</Badge>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-navy-primary">
            Built for real roads, real medications, and zero daily clutter.
          </h2>
          <p className="mt-3 text-slate-600 text-base leading-relaxed">
            Drivers register once with optional caregiver or clinician assistance. From there,
            HypoDrive AI retrieves their permanent profile automatically on every sign-in.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: "One-Time Driver Onboarding",
              desc: "Capture diabetes type, medications, schedules, previous hypoglycaemia history, and emergency contacts once. Never ask every day.",
            },
            {
              icon: Cpu,
              title: "Virtual CGM Patch (HD-CGM 01)",
              desc: "Pair a realistic upper-arm virtual sensor to test the complete monitoring pipeline without physical hardware — clearly labelled as simulated.",
            },
            {
              icon: Pill,
              title: "Medication Intelligence Engine",
              desc: "Clinically distinguishes high-risk agents (Insulin, Sulfonylureas) and moderate-risk Meglitinides from low-risk monotherapy like Metformin.",
            },
            {
              icon: Activity,
              title: "Two-Stage Risk Engine",
              desc: "Transparent Stage A clinical rules evaluate actual readings & trends today. Stage B ML interfaces (XGBoost, Random Forest, LSTM) await validated data.",
            },
            {
              icon: CarFront,
              title: "Distraction-Minimising Driving Mode",
              desc: "Large high-contrast numbers, trend arrows, sensor status, and hands-free safety alerts — no complex graphs while driving.",
            },
            {
              icon: Languages,
              title: "Multilingual Audio Warnings",
              desc: "Built-in spoken safety prompts in English, Hindi, Telugu, and Kannada for urgent falling-glucose and low-glucose advisories.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="card-surface p-6 hover:shadow-card-hover transition-shadow"
              >
                <div className="h-11 w-11 rounded-xl bg-cyan-soft text-[#0E7476] flex items-center justify-center mb-4">
                  <Icon className="h-5.5 w-5.5" />
                </div>
                <h3 className="text-lg font-semibold text-navy-primary">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Strict No-Fake-Data Commitment */}
      <section id="integrity" className="bg-white border-y border-slate-200/80 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <Badge variant="success">Strict Clinical Data Policy</Badge>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-primary">
              Zero fabricated glucose values. Ever.
            </h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Unlike typical demo dashboards filled with random curves and fake patient histories,
              HypoDrive AI strictly separates device connection from glucose data availability.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <Database className="h-5 w-5 text-cyan-dark shrink-0 mt-0.5" />
                <span><strong>Manual Glucose Entry:</strong> Enter actual readings with exact timestamp, unit (mg/dL or mmol/L), and provenance.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Database className="h-5 w-5 text-cyan-dark shrink-0 mt-0.5" />
                <span><strong>Validated CSV Import:</strong> Preview, deduplicate, and import your own historical glucose datasets without altering original values.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Database className="h-5 w-5 text-cyan-dark shrink-0 mt-0.5" />
                <span><strong>Honest AI Status:</strong> Displays <em>&ldquo;Insufficient verified data for prediction.&rdquo;</em> rather than inventing accuracy scores.</span>
              </li>
            </ul>
          </div>

          <div id="virtual-cgm" className="rounded-3xl bg-surface-bg border border-slate-200 p-6 sm:p-8 space-y-4">
            <h3 className="text-lg font-semibold text-navy-primary">
              Separate States, Zero Ambiguity
            </h3>
            <div className="space-y-3">
              <div className="rounded-xl bg-white border border-slate-200 p-4">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">No Measurements Yet</p>
                <p className="text-sm text-navy-primary mt-1 font-medium">
                  &ldquo;No glucose measurements available. Enter or import your actual readings.&rdquo;
                </p>
              </div>
              <div className="rounded-xl bg-white border border-cyan-brand/40 p-4">
                <p className="text-xs font-semibold text-[#0E7476] uppercase tracking-wider">Virtual Patch Paired, Awaiting Data</p>
                <p className="text-sm text-navy-primary mt-1 font-medium">
                  &ldquo;Virtual device connected. Waiting for glucose data.&rdquo;
                </p>
              </div>
              <div className="rounded-xl bg-white border border-status-warning/40 p-4">
                <p className="text-xs font-semibold text-[#9C650D] uppercase tracking-wider">Reading Outdated</p>
                <p className="text-sm text-navy-primary mt-1 font-medium">
                  &ldquo;Last reading is outdated. Monitoring data is unavailable until a new measurement arrives.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Safety & Privacy Footer Banner */}
      <section id="safety" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="rounded-3xl bg-navy-primary text-white p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2 text-cyan-brand text-sm font-semibold">
              <Lock className="h-4 w-4" /> Consent-First Privacy • Aligned with India DPDP Principles
            </div>
            <h3 className="text-2xl font-bold">Ready to test the full HypoDrive AI workflow?</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Health data is never shared automatically with employers or fleet managers. Register
              once, pair HD-CGM 01, enter or import actual readings, and evaluate Driving Mode alerts.
            </p>
          </div>
          <Link href="/register" className="shrink-0">
            <Button variant="cyan" size="lg">
              Start Registration <ArrowRight className="h-4.5 w-4.5" />
            </Button>
          </Link>
        </div>

        <div className="mt-8 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <p>
            <strong>Clinical Safety Notice:</strong> HypoDrive AI is a healthcare decision-support
            prototype. It does not diagnose, cure, or guarantee prevention of hypoglycaemia, and does
            not certify any driver as medically fit to drive. Never change prescribed medication
            dosages based on this software.
          </p>
        </div>

        <footer className="mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} HypoDrive AI — Predict Early. Drive Safer.</span>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="hover:text-navy-primary">Privacy & Consent</Link>
            <Link href="/login" className="hover:text-navy-primary">Sign In</Link>
            <Link href="/register" className="hover:text-navy-primary">Register</Link>
          </div>
        </footer>
      </section>
    </div>
  );
}
