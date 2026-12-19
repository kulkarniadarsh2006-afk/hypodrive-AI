"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Info, Link2, Loader2 } from "lucide-react";
import { VirtualPatchVisual } from "@/components/cgm/VirtualPatchVisual";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, Label, Select } from "@/components/ui";
import { STRICT_MESSAGES } from "@/lib/constants";

export default function PairDevicePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [site, setSite] = useState("Left Upper Arm");
  const [stage, setStage] = useState<"ready" | "pairing" | "paired">("ready");
  const [sensorId, setSensorId] = useState("HD01-VIR-PENDING");

  async function startPairing() {
    setStage("pairing");
    // Short visual pairing sequence (software simulation only — not Bluetooth)
    await new Promise((resolve) => setTimeout(resolve, 1800));
    try {
      const res = await fetch("/api/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "pair_virtual", attachment_site: site }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStage("ready");
        toast({ title: data.error || "Pairing failed", type: "error" });
        return;
      }
      setSensorId(data.virtualDevice?.sensor_identifier || "HD01-VIR-ACTIVE");
      setStage("paired");
      toast({
        title: "Connected – Virtual Device",
        description: "HD-CGM 01 attached to your profile. Waiting for actual glucose data.",
        type: "success",
      });
    } catch {
      setStage("ready");
      toast({ title: "Network error during virtual pairing", type: "error" });
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link href="/devices" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-navy-primary">
        <ArrowLeft className="h-4 w-4" /> Back to Device Management
      </Link>

      <Card>
        <CardContent className="p-6 sm:p-10 text-center space-y-6">
          <div className="flex flex-col items-center gap-2">
            <Badge variant={stage === "paired" ? "success" : "cyan"}>
              {stage === "paired" ? "Connected – Virtual Device" : stage === "pairing" ? "Virtual Pairing in Progress" : "Software Demonstration Device"}
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">
              Pair HD-CGM 01 Virtual Sensor
            </h1>
            <p className="text-sm text-slate-500 max-w-lg">
              Attach the virtual wearable patch to your authenticated driver profile to test the
              HypoDrive AI monitoring pipeline without physical hardware.
            </p>
          </div>

          <VirtualPatchVisual
            connected={stage === "paired"}
            pairing={stage === "pairing"}
            sensorId={sensorId}
            attachmentSite={site}
          />

          {stage === "ready" && (
            <div className="max-w-xs mx-auto text-left">
              <Label htmlFor="site">Simulated Attachment Site</Label>
              <Select id="site" value={site} onChange={(e) => setSite(e.target.value)}>
                <option value="Left Upper Arm">Left Upper Arm</option>
                <option value="Right Upper Arm">Right Upper Arm</option>
              </Select>
            </div>
          )}

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 flex items-start gap-2 text-left max-w-xl mx-auto">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <span>{STRICT_MESSAGES.virtualDisclaimer}</span>
          </div>

          {stage === "ready" && (
            <Button variant="cyan" size="xl" onClick={startPairing}>
              <Link2 className="h-5 w-5" /> Connect Virtual CGM
            </Button>
          )}

          {stage === "pairing" && (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-cyan-dark" />
              <p className="text-sm font-medium text-navy-primary">
                Associating digital sensor ID with your driver profile...
              </p>
              <p className="text-xs text-slate-500">
                Simulated software pairing — not a physical Bluetooth connection.
              </p>
            </div>
          )}

          {stage === "paired" && (
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-status-success-soft px-4 py-2 text-sm font-semibold text-[#0F7657]">
                <CheckCircle2 className="h-4.5 w-4.5" />
                HD-CGM 01 Connected – Virtual Device
              </div>
              <p className="text-sm text-slate-600">
                <strong>Important:</strong> {STRICT_MESSAGES.waitingVirtual}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button variant="primary" size="lg" onClick={() => router.push("/dashboard")}>
                  Go to Dashboard
                </Button>
                <Button variant="outline" size="lg" onClick={() => router.push("/cgm-lab")}>
                  Open Virtual CGM Lab
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
