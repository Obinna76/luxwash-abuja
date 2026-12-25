"use client";

import { useState } from "react";
import { collection, doc, runTransaction, serverTimestamp, Timestamp } from "firebase/firestore";
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { getDb } from "@/lib/firebase";
import { useAllSubscriptions, useCustomers, useOpenPickups, type Customer } from "@/lib/hooks";
import { CLOTHING_TYPES, formatTag } from "@/lib/items";
import { notifyItemsChanged } from "@/lib/itemActions";
import { currentWeek, itemsUsed } from "@/lib/subscriptions";
import { freeToApply } from "@/lib/referrals";
import { useFreeClothes } from "@/lib/useFreeClothes";

type Line = { type: string; qty: number; notes: string };
const MAX_PER_INTAKE = 100;
const input = "rounded-lg border border-brand-900/10 bg-white px-3 py-2.5 text-sm text-brand-900 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";

export function AdminIntake({ initialSearch = "" }: { initialSearch?: string }) {
  const { user, profile } = useAuth();
  const { data: customers } = useCustomers();
  const { data: subs } = useAllSubscriptions();
  const [search, setSearch] = useState(initialSearch);
  const { data: openPickups } = useOpenPickups();
  const [linkedId, setLinkedId] = useState("");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [lines, setLines] = useState<Line[]>([{ type: CLOTHING_TYPES[0], qty: 1, notes: "" }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [freeUsed, setFreeUsed] = useState(0); // free clothes spent on the last save
  const freeBalance = useFreeClothes(customer?.id);

  const q = search.trim().toLowerCase();
  const matches = q
    ? customers
        .filter((c) => [c.name, c.email, c.phone].some((v) => v?.toLowerCase().includes(q)))
        .slice(0, 6)
    : [];

  const requests = customer ? openPickups.filter((p) => p.customer_id === customer.id) : [];
  const linked = requests.find((p) => p.id === linkedId) ?? requests[0];
  const sub = customer ? subs.find((s) => s.customer_id === customer.id && s.status === "active") : undefined;
  const used = sub ? itemsUsed(sub) : 0;
  const total = lines.reduce((n, l) => n + (Number.isFinite(l.qty) ? l.qty : 0), 0);
  const free = sub ? freeToApply(used, total, sub.max_items, freeBalance) : 0;
  const overBy = sub ? used + total - free - sub.max_items : 0;
  const tooMany = total > MAX_PER_INTAKE;

  const setLine = (i: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  async function submit() {
    if (!customer || !sub || !user || !profile) return;
    setBusy(true);
    setError("");
    setTags([]);
    setFreeUsed(0);
    try {
      const db = getDb();
      const created = await runTransaction(db, async (tx) => {
        const counterRef = doc(db, "counters", "items");
        const subRef = doc(db, "subscriptions", sub.id);
        const accountRef = doc(db, "referral_accounts", customer.id);
        // Only read the balance when there is one to spend, so logging never depends on it otherwise.
        const [counter, subSnap, account] = await Promise.all([
          tx.get(counterRef),
          tx.get(subRef),
          freeBalance > 0 ? tx.get(accountRef) : null,
        ]);
        const live = subSnap.data();
        if (!live || live.status !== "active") throw new Error("This customer's plan is no longer active.");

        // Recompute this week's usage from fresh data inside the transaction.
        const start = (live.start_date as Timestamp).toDate();
        const week = currentWeek(start);
        const weekStart = live.week_start as Timestamp | null;
        const currentUsed = weekStart && weekStart.toDate() >= week.from ? (live.items_this_week as number) : 0;

        const balance: number = account?.data()?.free_balance ?? 0;
        const freeNow = freeToApply(currentUsed, total, live.max_items as number, balance);

        let next: number = counter.exists() ? counter.data().next : 1;
        const pickupRef = linked ? doc(db, "pickups", linked.id) : doc(collection(db, "pickups"));
        if (linked) {
          tx.update(pickupRef, {
            status: "collected",
            item_count: total,
            free_count: freeNow,
            subscription_id: sub.id,
            collected_by: user.uid,
            collected_at: serverTimestamp(),
          });
        } else {
          tx.set(pickupRef, {
            customer_id: customer.id,
            customer_name: customer.name,
            subscription_id: sub.id,
            address: customer.address ?? "",
            status: "collected",
            item_count: total,
            free_count: freeNow,
            created_by: user.uid,
            created_at: serverTimestamp(),
          });
        }

        const out: string[] = [];
        const newIds: string[] = [];
        for (const line of lines) {
          for (let k = 0; k < line.qty; k++) {
            const tag = formatTag(next++);
            const itemRef = doc(collection(db, "items"));
            tx.set(itemRef, {
              tag_code: tag,
              customer_id: customer.id,
              customer_name: customer.name,
              subscription_id: sub.id,
              pickup_id: pickupRef.id,
              type: line.type,
              notes: line.notes.trim(),
              current_status: "received",
              created_at: serverTimestamp(),
              updated_at: serverTimestamp(),
            });
            tx.set(doc(collection(itemRef, "history")), {
              status: "received",
              note: "Collected from customer",
              changed_by: user.uid,
              changed_by_name: profile.name,
              changed_at: serverTimestamp(),
            });
            out.push(`${tag} (${line.type})`);
            newIds.push(itemRef.id);
          }
        }
        tx.set(counterRef, { next });
        tx.update(subRef, {
          // Free clothes don't count against the weekly allowance.
          items_this_week: currentUsed + total - freeNow,
          week_start: Timestamp.fromDate(week.from),
        });
        if (freeNow > 0) {
          tx.update(accountRef, { free_balance: balance - freeNow, free_used: (account?.data()?.free_used ?? 0) + freeNow });
        }
        return { out, newIds, freeNow };
      });
      setTags(created.out);
      setFreeUsed(created.freeNow);
      void notifyItemsChanged(created.newIds, "received");
      setLines([{ type: CLOTHING_TYPES[0], qty: 1, notes: "" }]);
    } catch (err) {
      setError((err as Error).message || "Could not save. Please try again.");
    }
    setBusy(false);
  }

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-3">
        <div className="rounded-2xl border border-brand-900/[0.06] bg-white p-6 shadow-card">
          <h2 className="text-base font-bold text-brand-900">1. Customer</h2>
          {customer ? (
            <div className="mt-3 flex items-center justify-between rounded-2xl bg-brand-50 p-4">
              <div>
                <p className="font-bold text-brand-900">{customer.name}</p>
                <p className="text-xs text-brand-900/55">
                  {customer.phone} · {customer.email}
                </p>
              </div>
              <button onClick={() => { setCustomer(null); setTags([]); }} className="text-sm font-bold text-brand-700">
                Change
              </button>
            </div>
          ) : (
            <>
              <input
                className={`${input} mt-3 w-full`}
                placeholder="Search by name, email or phone"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {matches.map((c) => (
                <button
                  key={c.id}
                  onClick={() => { setCustomer(c); setSearch(""); }}
                  className="mt-2 block w-full rounded-xl bg-brand-50 px-4 py-3 text-left text-sm hover:bg-brand-100"
                >
                  <span className="font-bold text-brand-900">{c.name}</span>
                  <span className="ml-2 text-brand-900/55">{c.phone}</span>
                </button>
              ))}
              {q && matches.length === 0 && <p className="mt-2 text-sm text-brand-900/55">No customers found.</p>}
            </>
          )}

          {customer && !sub && (
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 p-4 text-sm font-semibold text-amber-900">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              This customer has no active plan. Activate their subscription first.
            </p>
          )}
          {customer && requests.length > 0 && (
            <label className="mt-4 block text-sm font-bold text-brand-900">
              Link to pickup request
              <select className={`${input} mt-1 block w-full`} value={linked?.id ?? ""} onChange={(e) => setLinkedId(e.target.value)}>
                {requests.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.requested_date ? r.requested_date.toDate().toLocaleDateString("en-NG", { day: "numeric", month: "short" }) : "Requested"}
                    {r.note ? ` · ${r.note}` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          {sub && (
            <p className="mt-4 text-sm text-brand-900/70">
              <strong>{sub.plan_name}</strong> plan · used {used} of {sub.max_items} items this week
              {freeBalance > 0 && <span className="font-semibold text-leaf-600"> · {freeBalance} free from referrals</span>}
            </p>
          )}
        </div>

        <div className={`rounded-2xl border border-brand-900/[0.06] bg-white p-6 shadow-card ${!sub ? "pointer-events-none opacity-50" : ""}`}>
          <h2 className="text-base font-bold text-brand-900">2. Items collected</h2>
          <div className="mt-4 space-y-3">
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-12 gap-2">
                <select className={`${input} col-span-6 sm:col-span-4`} value={l.type} onChange={(e) => setLine(i, { type: e.target.value })}>
                  {CLOTHING_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
                <input
                  type="number" min={1} max={MAX_PER_INTAKE} className={`${input} col-span-3 sm:col-span-2`}
                  value={l.qty || ""} onChange={(e) => setLine(i, { qty: Math.max(0, Math.floor(+e.target.value)) })}
                  aria-label="Quantity"
                />
                <input className={`${input} col-span-12 order-last sm:order-none sm:col-span-5`} placeholder="Notes (stain, damage…)" value={l.notes} onChange={(e) => setLine(i, { notes: e.target.value })} />
                <button
                  onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((_, j) => j !== i) : ls))}
                  className="col-span-3 grid place-items-center text-brand-900/40 hover:text-red-600 sm:col-span-1"
                  aria-label="Remove line"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={() => setLines((ls) => [...ls, { type: CLOTHING_TYPES[0], qty: 1, notes: "" }])}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700"
          >
            <Plus size={16} /> Add another type
          </button>
        </div>
      </div>

      <aside className="lg:col-span-2">
        <div className="sticky top-36 rounded-2xl lg:top-24 border border-brand-900/[0.06] bg-white p-6 shadow-card">
          <h2 className="text-base font-bold text-brand-900">Summary</h2>
          <p className="mt-3 text-4xl font-extrabold text-brand-700">{total}</p>
          <p className="text-sm font-semibold text-brand-900/55">items to log</p>

          {free > 0 && (
            <p className="mt-4 rounded-2xl bg-leaf-50 p-4 text-sm font-semibold text-leaf-600">
              {free} over the weekly limit will use the customer&apos;s free clothes.
            </p>
          )}
          {sub && overBy > 0 && (
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              This puts the customer {overBy} over their weekly limit. Ask them to start a new plan.
            </p>
          )}
          {tooMany && <p className="mt-3 text-sm font-semibold text-red-600">Maximum {MAX_PER_INTAKE} items per intake.</p>}
          {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-600">{error}</p>}

          <button
            onClick={submit}
            disabled={busy || !sub || total < 1 || tooMany}
            className="whitespace-nowrap mt-5 w-full rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-800 transition hover:bg-brand-800 disabled:opacity-50"
          >
            {busy ? "Saving…" : "Log items & generate tags"}
          </button>

          {tags.length > 0 && (
            <div className="mt-5 rounded-2xl bg-leaf-50 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-leaf-600">
                <CheckCircle2 size={18} /> {tags.length} items logged{freeUsed > 0 ? ` (${freeUsed} free)` : ""}
              </p>
              <ul className="mt-2 max-h-48 space-y-1 overflow-auto text-xs font-semibold text-brand-900/80">
                {tags.map((t) => <li key={t}>{t}</li>)}
              </ul>
              <button onClick={() => navigator.clipboard?.writeText(tags.join("\n"))} className="mt-3 text-xs font-bold text-brand-700">
                Copy tag list
              </button>
            </div>
          )}
        </div>
      </aside>
    </section>
  );
}
