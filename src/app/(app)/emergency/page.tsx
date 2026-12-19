"use client";

import React, { useCallback, useEffect, useState } from "react";
import { PhoneCall, Plus, Trash2, AlertTriangle, Loader2, ShieldAlert } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, Input, Label } from "@/components/ui";
import type { EmergencyContact } from "@/lib/types";

export default function EmergencyPage() {
  const { toast } = useToast();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relation, setRelation] = useState("Family");
  const [saving, setSaving] = useState(false);

  const loadContacts = useCallback(async () => {
    try {
      const res = await fetch("/api/emergency", { cache: "no-store" });
      const data = await res.json();
      setContacts(data.contacts ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  async function addContact(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/emergency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact_name: name,
          phone_number: phone,
          relationship: relation,
          is_primary: contacts.length === 0,
        }),
      });
      if (res.ok) {
        toast({ title: "Emergency contact saved", type: "success" });
        setName("");
        setPhone("");
        await loadContacts();
      }
    } finally {
      setSaving(false);
    }
  }

  async function removeContact(id: string) {
    const res = await fetch(`/api/emergency?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Contact removed", type: "info" });
      loadContacts();
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-dark" /> Loading emergency contacts...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy-primary">
          Emergency Contacts & Guidance
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          HypoDrive AI never contacts emergency services automatically without a separately consented workflow.
        </p>
      </div>

      {/* Clinician-Approved Recovery Guidance */}
      <Card className="border-red-200 bg-status-danger-soft/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#9F1D26]">
            <ShieldAlert className="h-5 w-5" /> If Hypoglycaemia Is Suspected While Driving
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm text-[#7A181F]">
          <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed">
            <li><strong>Stop your vehicle safely</strong> in a secure area off the road and turn off the ignition.</li>
            <li><strong>Check your blood glucose</strong> using a reliable blood glucose meter if available.</li>
            <li><strong>Follow clinician-approved treatment guidance</strong> (for conscious individuals, many clinical guidelines describe the 15-15 approach: 15g fast-acting carbohydrate, re-check after 15 minutes — follow your own doctor&apos;s instructions).</li>
            <li><strong>Do NOT resume driving</strong> immediately after symptoms fade; wait until blood glucose is confirmed safe according to medical advice.</li>
            <li>If severe symptoms (confusion, inability to swallow, loss of consciousness) occur, bystanders should seek emergency medical help immediately (India emergency: <strong>108 / 112</strong>).</li>
          </ol>
        </CardContent>
      </Card>

      {/* Saved Emergency Contacts */}
      <Card>
        <CardHeader>
          <CardTitle>Your Saved Emergency Contacts</CardTitle>
          <CardDescription>Quick tap-to-call access on mobile devices.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {contacts.length === 0 ? (
            <EmptyState
              icon={<PhoneCall className="h-5 w-5 text-slate-400" />}
              title="No emergency contacts added"
              description="Add a trusted family member, caregiver, or clinician below."
            />
          ) : (
            <div className="space-y-3">
              {contacts.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-navy-primary">{c.contact_name}</span>
                      {c.is_primary && <Badge variant="cyan">Primary</Badge>}
                      <Badge variant="outline">{c.relationship}</Badge>
                    </div>
                    <p className="text-sm font-mono text-slate-700 mt-1">{c.phone_number}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a href={`tel:${c.phone_number}`}>
                      <Button variant="danger" size="sm">
                        <PhoneCall className="h-4 w-4" /> Call
                      </Button>
                    </a>
                    <Button variant="ghost" size="sm" onClick={() => removeContact(c.id)}>
                      <Trash2 className="h-4 w-4 text-slate-400" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={addContact} className="pt-4 border-t border-slate-200 grid sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4">
              <Label htmlFor="ec2-name">Name</Label>
              <Input id="ec2-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contact name" />
            </div>
            <div className="sm:col-span-4">
              <Label htmlFor="ec2-phone">Phone Number</Label>
              <Input id="ec2-phone" required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98XXXXXXXX" />
            </div>
            <div className="sm:col-span-3">
              <Label htmlFor="ec2-rel">Relationship</Label>
              <Input id="ec2-rel" value={relation} onChange={(e) => setRelation(e.target.value)} placeholder="Family / Doctor" />
            </div>
            <div className="sm:col-span-1">
              <Button type="submit" variant="primary" disabled={saving} className="w-full" aria-label="Add emergency contact">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
        <p>HypoDrive AI does not automatically place calls or SMS alerts without a separate consented and verified emergency workflow.</p>
      </div>
    </div>
  );
}
