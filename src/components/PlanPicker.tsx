"use client";

import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Check } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { getDb } from "@/lib/firebase";
import { usePlans } from "@/lib/hooks";
import { naira } from "@/lib/site";

export function PlanPicker({ onDone }: { onDone?: () => void }) {
  const { user, profile } = useAuth();
  const { data: plans, loading } = usePlans();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const active = plans.filter((p) => p.active);

  async function choose(planId: string) {
    const p = plans.find((x) => x.id === planId);
    if (!p || !user || !profile) return;
    setBusy(planId);
    setError("");
    try {
      await addDoc(collection(getDb(), "subscriptions"), {
        customer_id: user.uid,
        customer_name: profile.name,
        customer_email: profile.email,
        plan_id: p.id,
        plan_name: p.name,
        price: p.price,
        min_items: p.min_items,
        max_items: p.max_items,
        status: "pending",
        start_date: null,
        end_date: null,
        week_start: null,
        items_this_week: 0,
        created_at: serverTimestamp(),
      });
      onDone?.();
    } catch {
      setError("Could not start the plan. Please try again.");
    }
    setBusy("");
  }

  if (loading) return <p className="text-sm text-brand-900/60">Loading plans…</p>;
  if (!active.length)
    return <p className="text-sm text-brand-900/60">Plans are being set up. Please check back soon.</p>;

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {active.map((p) => (
          <div
            key={p.id}
            className={`relative flex flex-col rounded-3xl p-6 ${
              p.popular ? "bg-brand-700 text-white shadow-lift" : "bg-white text-brand-900 shadow-card"
            }`}
          >
            {p.popular && (
              <span className="absolute -top-3 left-5 rounded-full bg-leaf-500 px-3 py-1 text-[11px] font-extrabold uppercase text-white">
                Most popular
              </span>
            )}
            <h3 className="text-lg font-extrabold">{p.name}</h3>
            <p className="mt-3 text-3xl font-extrabold">
              {naira(p.price)}
              <span className="text-sm font-semibold opacity-70"> / month</span>
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold opacity-90">
              <Check size={16} /> {p.min_items}–{p.max_items} items / week
            </p>
            <button
              onClick={() => choose(p.id)}
              disabled={!!busy}
              className={`mt-6 rounded-full px-5 py-3 text-sm font-bold transition disabled:opacity-60 ${
                p.popular ? "bg-white text-brand-700" : "bg-brand-700 text-white hover:bg-brand-800"
              }`}
            >
              {busy === p.id ? "Please wait…" : `Choose ${p.name}`}
            </button>
          </div>
        ))}
      </div>
      {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
    </div>
  );
}
