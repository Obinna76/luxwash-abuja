"use client";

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

  const shown = subs.filter((s) => filter === "all" || s.status === filter);
  const btn = "rounded-full px-3 py-1.5 text-xs font-bold transition disabled:opacity-50";

  return (
    <section className="mt-6">
      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", "pending", "active", "paused", "ended"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-sm font-bold capitalize ${
              filter === f ? "bg-brand-700 text-white" : "bg-white text-brand-700 shadow-card"
            }`}
          >
            {f}
          </button>
        ))}
      </div>
      {error && <p className="mb-3 text-sm font-semibold text-red-600">{error}</p>}
      {loading ? (
        <p className="text-sm text-brand-900/60">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-sm text-brand-900/60 shadow-card">No subscriptions yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-3xl bg-white shadow-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-brand-900/45">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Plan</th>
                <th className="p-4">Status</th>
                <th className="p-4">Items this week</th>
                <th className="p-4">Renews</th>
                {canEdit && <th className="p-4">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {shown.map((s) => (
                <tr key={s.id} className="border-t border-brand-100/70">
                  <td className="p-4">
                    <p className="font-bold text-brand-900">{s.customer_name}</p>
                    <p className="text-xs text-brand-900/50">{s.customer_email}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-bold">{s.plan_name}</p>
                    <p className="text-xs text-brand-900/50">{naira(s.price)}</p>
                  </td>
                  <td className="p-4 font-semibold">{statusLabel[s.status]}</td>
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
