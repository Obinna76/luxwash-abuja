"use client";

import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Check, Loader2 } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { getDb } from "@/lib/firebase";
import { usePlans } from "@/lib/hooks";
import { naira } from "@/lib/site";
import { Skeleton } from "./dashboard/ui";

export function PlanPicker({ onDone, currentPlanId }: { onDone?: () => void; currentPlanId?: string }) {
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

  if (loading)
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-64 rounded-2xl" />
        ))}
      </div>
    );
  if (!active.length)
    return <p className="text-sm text-brand-900/60">Plans are being set up. Please check back soon.</p>;

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {active.map((p) => {
          const isCurrent = p.id === currentPlanId;
          return (
            <div
              key={p.id}
              className={`relative flex flex-col rounded-2xl border bg-white p-6 transition ${
                p.popular ? "border-brand-500 shadow-lift ring-1 ring-brand-500" : "border-brand-900/[0.08] shadow-card"
              }`}
            >
              {p.popular && (
                <span className="absolute -top-2.5 left-5 rounded-full bg-brand-700 px-2 py-0.5 text-[10px] leading-4 font-bold uppercase tracking-wide text-white">
                  Most popular
                </span>
              )}
              <h3 className="text-base font-bold text-brand-900">{p.name}</h3>
              {p.blurb && <p className="mt-1 text-sm text-brand-900/55">{p.blurb}</p>}
              <p className="mt-5 text-3xl font-extrabold tracking-tight text-brand-900">
                {naira(p.price)}
                <span className="text-sm font-medium text-brand-900/50"> / month</span>
              </p>
              <ul className="mt-5 space-y-2.5 border-t border-brand-900/[0.06] pt-5 text-sm text-brand-900/75">
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-leaf-600" /> {p.min_items}–{p.max_items} items per week
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-leaf-600" /> Free pickup &amp; delivery
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-leaf-600" /> Every item tagged &amp; tracked
                </li>
              </ul>
              <button
                onClick={() => choose(p.id)}
                disabled={!!busy || isCurrent}
                className={`whitespace-nowrap mt-6 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  p.popular
                    ? "bg-brand-700 text-white hover:bg-brand-800"
                    : "border border-brand-900/10 bg-white text-brand-900 hover:bg-brand-50"
                }`}
              >
                {busy === p.id && <Loader2 size={16} className="animate-spin" />}
                {isCurrent ? "Current plan" : busy === p.id ? "Please wait…" : `Choose ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
