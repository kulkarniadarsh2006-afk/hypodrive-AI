"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CarFront,
  Droplets,
  BarChart3,
  Pill,
  ShieldAlert,
  Bell,
  UserCircle,
  PhoneCall,
  Cpu,
  FlaskConical,
  Stethoscope,
  Settings,
  Lock,
  LogOut,
  Loader2,
} from "lucide-react";
import { HypoDriveLogo } from "@/components/brand/HypoDriveLogo";
import { useAuth } from "@/components/providers/AuthProvider";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui";

const DRIVER_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/driving", label: "Driving Mode", icon: CarFront },
  { href: "/glucose", label: "Glucose Monitor", icon: Droplets },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/medications", label: "Medications", icon: Pill },
  { href: "/risk", label: "AI Risk Engine", icon: ShieldAlert },
  { href: "/alerts", label: "Alert History", icon: Bell },
  { href: "/devices", label: "HD-CGM 01", icon: Cpu },
  { href: "/cgm-lab", label: "Virtual CGM Lab", icon: FlaskConical },
];

const SECONDARY_NAV = [
  { href: "/profile", label: "Driver Profile", icon: UserCircle },
  { href: "/emergency", label: "Emergency Info", icon: PhoneCall },
  { href: "/clinician", label: "Clinician Portal", icon: Stethoscope },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/privacy", label: "Privacy & Consent", icon: Lock },
];

const MOBILE_TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/driving", label: "Drive", icon: CarFront },
  { href: "/glucose", label: "Glucose", icon: Droplets },
  { href: "/devices", label: "CGM", icon: Cpu },
  { href: "/profile", label: "Profile", icon: UserCircle },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    } else if (
      !loading &&
      user &&
      user.role === "driver" &&
      !user.onboarding_completed &&
      pathname !== "/onboarding"
    ) {
      router.replace("/onboarding");
    }
  }, [loading, user, pathname, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-surface-bg gap-4">
        <HypoDriveLogo size="lg" showTagline />
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-cyan-dark" />
          Loading your secure HypoDrive workspace...
        </div>
      </div>
    );
  }

  if (!user) return null;

  const isDrivingPage = pathname === "/driving";

  return (
    <div className="min-h-screen flex bg-surface-bg">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 xl:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-navy-primary text-white border-r border-white/10 z-30">
        <div className="px-5 py-5 border-b border-white/10">
          <Link href="/dashboard">
            <HypoDriveLogo variant="light" size="sm" showTagline />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Monitoring & Safety
            </p>
            <div className="space-y-1">
              {DRIVER_NAV.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                      active
                        ? "bg-cyan-brand text-navy-primary shadow-sm"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Profile & Governance
            </p>
            <div className="space-y-1">
              {SECONDARY_NAV.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                      active
                        ? "bg-white/15 text-white"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-white/10 bg-navy-secondary/40">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user.full_name}</p>
              <p className="text-[11px] text-slate-300 truncate capitalize">
                {user.role.replace("_", " ")}
              </p>
            </div>
            <Badge className="bg-white/10 text-cyan-brand border-white/15 text-[10px]">
              Saved
            </Badge>
          </div>
          <button
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/15 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 xl:pl-72 flex flex-col min-h-screen min-w-0">
        {/* Compact Mobile Top Bar */}
        {!isDrivingPage && (
          <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between bg-navy-primary px-4 py-3 text-white shadow-sm">
            <Link href="/dashboard">
              <HypoDriveLogo variant="light" size="sm" />
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href="/alerts"
                className="rounded-lg bg-white/10 p-2 text-slate-200 hover:bg-white/20"
                aria-label="Alert history"
              >
                <Bell className="h-4 w-4" />
              </Link>
              <Link
                href="/settings"
                className="rounded-lg bg-white/10 p-2 text-slate-200 hover:bg-white/20"
                aria-label="Settings"
              >
                <Settings className="h-4 w-4" />
              </Link>
            </div>
          </header>
        )}

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation — large touch targets */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-[0_-4px_16px_rgba(16,36,58,0.06)]"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map((tab) => {
            const active = pathname === tab.href;
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition",
                  active ? "text-navy-primary" : "text-slate-500"
                )}
              >
                <span
                  className={cn(
                    "flex items-center justify-center h-7 w-11 rounded-full transition",
                    active ? "bg-cyan-soft text-[#0E7476]" : ""
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
