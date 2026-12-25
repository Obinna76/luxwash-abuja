"use client";

import { Badge } from "./dashboard/ui";
import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { useAllPayments, useAllSubscriptions } from "@/lib/hooks";
import { paymentStatusLabel } from "@/lib/payments";
import { naira } from "@/lib/site";
import { fmtDate } from "@/lib/subscriptions";

const field = "w-full rounded-lg border border-brand-900/10 bg-white px-3 py-2.5 text-sm text-brand-900 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";

export function AdminPayments() {
  const { user } = useAuth();
  const { data: payments, loading } = useAllPayments();
  const { data: subs } = useAllSubscriptions();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [rec, setRec] = useState({ subscriptionId: "", method: "transfer", reference: "" });

  async function call(key: string, body: object) {
    if (!user) return;
    setBusy(key);
    setError("");
    setMsg("");
    try {
      const res = await fetch("/api/payments/review", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed.");
      return true;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function reject(id: string) {
    const reason = window.prompt("Reason for rejecting (shown to the customer):", "Payment not received");
    if (reason === null) return;
    await call(id, { action: "reject", paymentId: id, reason });
  }

  async function record(e: React.FormEvent) {
    e.preventDefault();
    if (await call("record", { action: "record", ...rec })) {
      setMsg("Payment recorded and plan updated.");
      setRec({ subscriptionId: "", method: "transfer", reference: "" });
    }
  }

  const pending = payments.filter((p) => p.status === "pending");
  const reviewed = payments.filter((p) => p.status !== "pending");
  const payable = subs.filter((s) => s.status === "pending" || s.status === "active" || s.status === "paused");
  const confirmedTotal = payments.filter((p) => p.status === "confirmed").reduce((n, p) => n + p.amount, 0);

  return (
    <section className="grid grid-cols-1 gap-8 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-3">
        <div>
          <h2 className="text-base font-bold text-brand-900">Waiting for confirmation · {pending.length}</h2>
          {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
          {loading ? (
            <p className="mt-3 text-sm text-brand-900/60">Loading…</p>
          ) : pending.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-brand-900/[0.06] bg-white p-5 text-sm text-brand-900/60 shadow-card">No payments waiting.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {pending.map((p) => (
                <li key={p.id} className="rounded-2xl border border-brand-900/[0.06] bg-white p-4 shadow-card">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-brand-900">{p.customer_name}</p>
                      <p className="text-sm text-brand-900/65">
                        {p.plan_name} · {p.kind === "renewal" ? "Renewal" : "New plan"} · {fmtDate(p.created_at)}
                      </p>
                      <p className="mt-1 text-sm">Reference: <strong>{p.reference || "—"}</strong></p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-extrabold tracking-tight text-brand-900">{naira(p.amount)}</p>
                      <div className="mt-2 flex justify-end gap-2">
                        <button disabled={busy === p.id} onClick={() => call(p.id, { action: "confirm", paymentId: p.id })} className="whitespace-nowrap rounded-lg bg-leaf-500 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">
                          {busy === p.id ? "Working…" : "Confirm"}
                        </button>
                        <button disabled={busy === p.id} onClick={() => reject(p.id)} className="whitespace-nowrap rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 disabled:opacity-50">
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-bold text-brand-900">History</h2>
            <p className="text-sm font-semibold text-brand-900/55">Confirmed (latest 200): {naira(confirmedTotal)}</p>
          </div>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-brand-900/[0.06] bg-white shadow-card">
            <table className="w-full min-w-[520px] text-left text-sm">
              <tbody>
                {reviewed.length === 0 && <tr><td className="p-4 text-brand-900/60">Nothing yet.</td></tr>}
                {reviewed.map((p) => (
                  <tr key={p.id} className="border-t border-brand-900/[0.06] first:border-0">
                    <td className="p-4"><p className="font-bold">{p.customer_name}</p><p className="text-xs text-brand-900/50">{p.plan_name} · {p.method}</p></td>
                    <td className="p-4 font-semibold tabular-nums">{naira(p.amount)}</td>
                    <td className="p-4 text-xs">{fmtDate(p.paid_at ?? p.created_at)}</td>
                    <td className="p-4"><Badge tone={p.status === "confirmed" ? "green" : "red"}>{paymentStatusLabel[p.status]}</Badge>{p.confirmed_by_name && <p className="mt-1 text-xs text-brand-900/50">by {p.confirmed_by_name}</p>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <form onSubmit={record} className="h-fit space-y-3 rounded-2xl border border-brand-900/[0.06] bg-white p-6 shadow-card lg:col-span-2">
        <h2 className="text-base font-bold text-brand-900">Record a payment</h2>
        <p className="text-sm text-brand-900/60">For customers who paid but did not submit a reference (or paid cash). This confirms immediately.</p>
        <select required className={field} value={rec.subscriptionId} onChange={(e) => setRec({ ...rec, subscriptionId: e.target.value })}>
          <option value="">Choose customer plan…</option>
          {payable.map((s) => (
            <option key={s.id} value={s.id}>
              {s.customer_name} · {s.plan_name} {naira(s.price)} ({s.status === "pending" ? "new" : "renewal"})
            </option>
          ))}
        </select>
        <select className={field} value={rec.method} onChange={(e) => setRec({ ...rec, method: e.target.value })}>
          <option value="transfer">Bank transfer</option>
          <option value="cash">Cash</option>
        </select>
        <input className={field} placeholder="Reference (optional)" value={rec.reference} onChange={(e) => setRec({ ...rec, reference: e.target.value })} />
        <button disabled={busy === "record"} className="whitespace-nowrap w-full rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-800 disabled:opacity-60">
          {busy === "record" ? "Saving…" : "Record & confirm"}
        </button>
        {msg && <p className="text-sm font-semibold text-leaf-600">{msg}</p>}
      </form>
    </section>
  );
}
