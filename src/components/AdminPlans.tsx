"use client";

import { useState } from "react";
import { doc, setDoc, updateDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { usePlans } from "@/lib/hooks";
import { plans as defaults } from "@/lib/site";
import type { PlanDoc } from "@/lib/subscriptions";

function PlanRow({ plan }: { plan: PlanDoc }) {
  const [f, setF] = useState({ price: plan.price, min: plan.min_items, max: plan.max_items, active: plan.active });
  const [state, setState] = useState<"" | "saving" | "saved" | "error">("");
  const num = "w-28 rounded-lg border border-brand-900/10 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";

  async function save() {
    if (f.min < 1 || f.max < f.min || f.price < 0) return setState("error");
    setState("saving");
    try {
      await updateDoc(doc(getDb(), "plans", plan.id), {
        price: Number(f.price),
        min_items: Number(f.min),
        max_items: Number(f.max),
        active: f.active,
      });
      setState("saved");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-brand-900/[0.06] bg-white p-5 shadow-card">
      <p className="w-full text-base font-bold text-brand-900 sm:w-28">{plan.name}</p>
      <label className="text-xs font-bold text-brand-900/60">
        Price (₦)
        <input type="number" className={`${num} mt-1 block`} value={f.price} onChange={(e) => setF({ ...f, price: +e.target.value })} />
      </label>
      <label className="text-xs font-bold text-brand-900/60">
        Min items/week
        <input type="number" className={`${num} mt-1 block`} value={f.min} onChange={(e) => setF({ ...f, min: +e.target.value })} />
      </label>
      <label className="text-xs font-bold text-brand-900/60">
        Max items/week
        <input type="number" className={`${num} mt-1 block`} value={f.max} onChange={(e) => setF({ ...f, max: +e.target.value })} />
      </label>
      <label className="flex items-center gap-2 pb-2 text-sm font-bold text-brand-900">
        <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Available
      </label>
      <button onClick={save} className="whitespace-nowrap rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-800">
        {state === "saving" ? "Saving…" : "Save"}
      </button>
      {state === "saved" && <span className="pb-2 text-sm font-semibold text-leaf-600">Saved</span>}
      {state === "error" && <span className="pb-2 text-sm font-semibold text-red-600">Could not save. Check the numbers.</span>}
    </div>
  );
}

export function AdminPlans() {
  const { data: plans, loading } = usePlans();
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");

  async function seed() {
    setSeeding(true);
    setError("");
    try {
      await Promise.all(
        defaults.map((p, i) =>
          setDoc(doc(getDb(), "plans", p.id), {
            name: p.name,
            price: p.price,
            min_items: p.itemsMin,
            max_items: p.itemsMax,
            active: true,
            popular: !!p.popular,
            sort: i,
            blurb: p.blurb,
          }),
        ),
      );
    } catch {
      setError("Could not create the default plans.");
    }
    setSeeding(false);
  }

  if (loading) return <p className="mt-6 text-sm text-brand-900/60">Loading…</p>;

  return (
    <section className="space-y-4">
      {plans.length === 0 ? (
        <div className="rounded-2xl border border-brand-900/[0.06] bg-white p-6 shadow-card">
          <p className="font-bold text-brand-900">No plans yet.</p>
          <p className="mt-1 text-sm text-brand-900/60">Load Basic, Standard and Premium from the poster, then edit if needed.</p>
          <button onClick={seed} disabled={seeding} className="whitespace-nowrap mt-4 rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-800 disabled:opacity-60">
            {seeding ? "Creating…" : "Load default plans"}
          </button>
          {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
        </div>
      ) : (
        <>
          {plans.map((p) => (
            <PlanRow key={p.id} plan={p} />
          ))}
          <p className="text-xs text-brand-900/50">Changing a price affects new subscriptions only. Existing ones keep their price.</p>
        </>
      )}
    </section>
  );
}
