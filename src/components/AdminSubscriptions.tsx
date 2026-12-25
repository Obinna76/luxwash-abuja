"use client";

import { Badge } from "./dashboard/ui";
import { useState } from "react";
import { doc, serverTimestamp, Timestamp, writeBatch } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { useAllSubscriptions } from "@/lib/hooks";
import { fmtDate, isLive, itemsUsed, statusLabel, type SubStatus, type Subscription } from "@/lib/subscriptions";
import { naira } from "@/lib/site";

export function AdminSubscriptions({ canEdit }: { canEdit: boolean }) {
  const { data: subs, loading } = useAllSubscriptions();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<SubStatus | "all">("all");
  const [search, setSearch] = useState("");

  async function setStatus(sub: Subscription, status: SubStatus) {
    setBusy(sub.id);
    setError("");
    try {
      const batch = writeBatch(getDb());
      const ref = doc(getDb(), "subscriptions", sub.id);
      if (status === "active" && sub.status === "pending") {
        // Starting a new plan ends the customer's other live plans.
        subs
          .filter((s) => s.customer_id === sub.customer_id && s.id !== sub.id && (s.status === "active" || s.status === "paused"))
          .forEach((s) => batch.update(doc(getDb(), "subscriptions", s.id), { status: "ended" }));
        const now = new Date();
        batch.update(ref, {
          status,
          start_date: Timestamp.fromDate(now),
          end_date: Timestamp.fromDate(new Date(now.getTime() + 30 * 864e5)),
          week_start: Timestamp.fromDate(now),
          items_this_week: 0,
          activated_at: serverTimestamp(),
        });
      } else {
        batch.update(ref, { status });
      }
      await batch.commit();
    } catch {
      setError("Update failed. Check your permissions and try again.");
    }
    setBusy("");
  }

  const q = search.trim().toLowerCase();
  const shown = subs.filter(
    (s) =>
      (filter === "all" || s.status === filter) &&
      (!q || s.customer_name.toLowerCase().includes(q) || s.customer_email?.toLowerCase().includes(q)),
  );
  const countOf = (f: SubStatus | "all") => (f === "all" ? subs.length : subs.filter((s) => s.status === f).length);
  const btn = "whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50";

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(["all", "pending", "active", "paused", "ended"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition capitalize ${
              filter === f ? "bg-brand-700 text-white" : "bg-white text-brand-900/70 ring-1 ring-inset ring-brand-900/10 hover:bg-brand-50"
            }`}
          >
            {f}
            <span className="ml-1.5 opacity-60">{countOf(f)}</span>
          </button>
        ))}
        <input
          className="w-full rounded-lg border border-brand-900/10 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 sm:ml-auto sm:w-64"
          placeholder="Search customer"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {error && <p className="mb-3 text-sm font-semibold text-red-600">{error}</p>}
      {loading ? (
        <p className="text-sm text-brand-900/60">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-brand-900/[0.06] bg-white p-6 text-sm text-brand-900/60 shadow-card">No subscriptions match this view.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-brand-900/[0.06] bg-white shadow-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-brand-50/60 text-xs font-semibold uppercase tracking-wider text-brand-900/50">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Items this week</th>
                <th className="px-4 py-3">Renews</th>
                {canEdit && <th className="px-4 py-3">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {shown.map((s) => (
                <tr key={s.id} className="border-t border-brand-900/[0.06] transition hover:bg-brand-50/40">
                  <td className="p-4">
                    <p className="font-bold text-brand-900">{s.customer_name}</p>
                    <p className="text-xs text-brand-900/50">{s.customer_email}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-bold">{s.plan_name}</p>
                    <p className="text-xs text-brand-900/50">{naira(s.price)}</p>
                  </td>
                  <td className="p-4"><Badge tone={s.status === "active" ? "green" : s.status === "pending" ? "amber" : "gray"}>{statusLabel[s.status]}</Badge></td>
                  <td className="p-4">
                    {s.status === "pending" ? "—" : `${itemsUsed(s)} / ${s.max_items}`}
                  </td>
                  <td className="p-4">{fmtDate(s.end_date)}</td>
                  {canEdit && (
                    <td className="p-4">
                      <div className="flex flex-wrap gap-2">
                        {s.status === "pending" && (
                          <button disabled={busy === s.id} onClick={() => setStatus(s, "active")} className={`${btn} bg-leaf-500 text-white`}>
                            Activate
                          </button>
                        )}
                        {s.status === "active" && (
                          <button disabled={busy === s.id} onClick={() => setStatus(s, "paused")} className={`${btn} bg-amber-100 text-amber-800`}>
                            Pause
                          </button>
                        )}
                        {s.status === "paused" && (
                          <button disabled={busy === s.id} onClick={() => setStatus(s, "active")} className={`${btn} bg-leaf-500 text-white`}>
                            Resume
                          </button>
                        )}
                        {isLive(s) && (
                          <button disabled={busy === s.id} onClick={() => setStatus(s, "ended")} className={`${btn} bg-red-50 text-red-700`}>
                            End
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
