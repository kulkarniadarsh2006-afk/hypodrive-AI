"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { DiabetesProfile, DriverProfile, PublicUser, UserConsent } from "@/lib/types";

interface AuthState {
  user: PublicUser | null;
  driverProfile: DriverProfile | null;
  diabetesProfile: DiabetesProfile | null;
  consents: UserConsent | null;
  backendMode: string;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  driverProfile: null,
  diabetesProfile: null,
  consents: null,
  backendMode: "",
  loading: true,
  refresh: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [diabetesProfile, setDiabetesProfile] = useState<DiabetesProfile | null>(null);
  const [consents, setConsents] = useState<UserConsent | null>(null);
  const [backendMode, setBackendMode] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        setDriverProfile(data.driverProfile ?? null);
        setDiabetesProfile(data.diabetesProfile ?? null);
        setConsents(data.consents ?? null);
        setBackendMode(data.backendMode ?? "");
      }
    } catch {
      // Keep safe state
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setDriverProfile(null);
    setDiabetesProfile(null);
    setConsents(null);
  }, []);

  useEffect(() => {
    refresh();
    // Register PWA service worker safely
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [refresh]);

  return (
    <AuthContext.Provider
      value={{ user, driverProfile, diabetesProfile, consents, backendMode, loading, refresh, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
