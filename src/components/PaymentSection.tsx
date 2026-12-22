"use client";

import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Landmark, MessageCircle } from "lucide-react";
import { getDb } from "@/lib/firebase";
import { useMyPayments } from "@/lib/hooks";
import { paymentStatusLabel } from "@/lib/payments";
import { business, naira, whatsappLink } from "@/lib/site";
import { fmtDate, type Subscription } from "@/lib/subscriptions";

const tone = { pending: "bg-amber-50 text-amber-700", confirmed: "bg-leaf-50 text-leaf-600", rejected: "bg-red-50 text-red-700" };

/** `payable` is the subscription that currently needs a payment (new plan or renewal), if any. */
export function PaymentSection({ uid, payable }: { uid: string; payable: Subscription | null }) {
  const { data: payments } = useMyPayments(uid);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const waiting = payable ? payments.find((p) => p.subscription_id === payable.id && p.status === "pending") : undefined;
  const kind = payable?.status === "pending" ? "new" : "renewal";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!payable) return;
    setBusy(true);
    setError("");
    try {
      await addDoc(collection(getDb(), "payments"), {
        customer_id: uid,
        customer_name: payable.customer_name,
        subscription_id: payable.id,
        plan_name: payable.plan_name,
        amount: payable.price,
        method: "transfer",
        reference: reference.trim(),
        status: "pending",
        kind,
        created_at: serverTimestamp(),
      });
      setReference("");
    } catch {
      setError("Could not submit. Please try again.");
    }
    setBusy(false);
  }

  if (!payable && payments.length === 0) return null;

  return (
    <section>
      <h2 className="text-xl font-extrabold text-brand-900">Payments</h2>

      {payable && (
        <div className="mt-4 rounded-3xl bg-white p-6 shadow-card">
          <p className="flex items-center gap-2 font-bold text-brand-900">
            <Landmark size={18} className="text-brand-700" />
            {kind === "new" ? "Pay to activate" : "Renew"} your {payable.plan_name} plan: {naira(payable.price)}
          </p>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-xs font-bold uppercase text-brand-900/45">Account name</dt><dd className="font-bold">{business.bank.accountName}</dd></div>
            <div><dt className="text-xs font-bold uppercase text-brand-900/45">Account number</dt><dd className="text-lg font-extrabold text-brand-700">{business.bank.accountNumber}</dd></div>
            <div><dt className="text-xs font-bold uppercase text-brand-900/45">Bank</dt><dd className="font-bold">{business.bank.bankName}</dd></div>
          </dl>

          {waiting ? (
            <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm font-semibold text-amber-800">
              Thanks. We received your payment notice and will confirm it shortly.
            </p>
          ) : (
            <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
              <label className="min-w-0 flex-1 text-sm font-bold text-brand-900">
                After transferring, enter your transfer reference or sender name
                <input
                  required
                  className="mt-1 w-full rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-sm outline-none focus:border-brand-500"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </label>
              <button disabled={busy} className="rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white disabled:opacity-60">
                {busy ? "Sending…" : "I have paid"}
              </button>
            </form>
          )}
          {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{error}</p>}

          <a
            href={whatsappLink(`Hello Lux-Wash, I have paid ${naira(payable.price)} for my ${payable.plan_name} plan. My name is ${payable.customer_name}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-leaf-600"
          >
            <MessageCircle size={16} /> Send proof of payment on WhatsApp
          </a>
        </div>
      )}

      {payments.length > 0 && (
        <ul className="mt-4 divide-y divide-brand-100/70 rounded-2xl bg-white shadow-card">
          {payments.slice(0, 8).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
              <div>
                <p className="font-bold text-brand-900">{naira(p.amount)} · {p.plan_name}</p>
                <p className="text-xs text-brand-900/50">
                  {fmtDate(p.created_at)}{p.reference ? ` · ${p.reference}` : ""}
                  {p.status === "rejected" && p.reject_reason ? ` · ${p.reject_reason}` : ""}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${tone[p.status]}`}>{paymentStatusLabel[p.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
