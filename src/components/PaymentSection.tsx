"use client";

import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Check, Copy, Loader2, MessageCircle, Receipt, Wallet } from "lucide-react";
import { getDb } from "@/lib/firebase";
import { useMyPayments } from "@/lib/hooks";
import { paymentStatusLabel, type PaymentStatus } from "@/lib/payments";
import { business, naira, whatsappLink } from "@/lib/site";
import { fmtDate, type Subscription } from "@/lib/subscriptions";
import { Badge, Card, CardHeader, EmptyState, inputClass, labelClass, primaryBtn, type BadgeTone } from "./dashboard/ui";

const tone: Record<PaymentStatus, BadgeTone> = { pending: "amber", confirmed: "green", rejected: "red" };

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable – the number is still visible to copy by hand */
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label="Copy account number"
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
    </button>
  );
}

/** `payable` is the subscription that currently needs a payment (new plan or renewal), if any. */
export function PaymentSection({
  uid,
  payable,
  showHistory = true,
}: {
  uid: string;
  payable: Subscription | null;
  /** The plan page shows its own full history, so it hides this short one. */
  showHistory?: boolean;
}) {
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

  return (
    <Card id="payments">
      <CardHeader
        icon={Wallet}
        title={showHistory ? "Payments" : "Payment due"}
        subtitle={showHistory ? "Bank transfer details and history" : "Pay by bank transfer, then let us know"}
      />

      {payable && (
        <div className={`p-4 sm:p-5 ${showHistory ? "border-b border-brand-900/[0.06]" : ""}`}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-semibold text-brand-900">
              {kind === "new" ? "Activate" : "Renew"} {payable.plan_name}
            </p>
            <p className="text-xl font-extrabold tracking-tight text-brand-900">{naira(payable.price)}</p>
          </div>

          <div className="mt-4 rounded-xl bg-brand-50/70 p-4">
            <p className="text-xs font-medium text-brand-900/55">Account number</p>
            <div className="mt-0.5 flex items-center justify-between gap-2">
              <p className="text-xl font-extrabold tracking-wider text-brand-900 tabular-nums">
                {business.bank.accountNumber}
              </p>
              <CopyButton value={business.bank.accountNumber} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-brand-900/[0.06] pt-3 text-sm">
              <div>
                <p className="text-xs font-medium text-brand-900/55">Bank</p>
                <p className="font-semibold text-brand-900">{business.bank.bankName}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-brand-900/55">Account name</p>
                <p className="font-semibold text-brand-900">{business.bank.accountName}</p>
              </div>
            </div>
          </div>

          {waiting ? (
            <div className="mt-4 flex gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
              <Loader2 size={18} className="mt-0.5 shrink-0 animate-spin text-amber-600" />
              <p>
                <span className="font-semibold">Payment notice received.</span> We&apos;ll confirm your transfer
                shortly. You&apos;ll see the update here.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-3">
              <label className={labelClass}>
                Transfer reference or sender name
                <input
                  required
                  className={inputClass}
                  placeholder="e.g. John Okafor or TRF-123456"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </label>
              <button disabled={busy} className={`${primaryBtn} w-full`}>
                {busy && <Loader2 size={16} className="animate-spin" />}
                {busy ? "Sending…" : "I have made the transfer"}
              </button>
            </form>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm font-semibold text-red-600">
              {error}
            </p>
          )}

          <a
            href={whatsappLink(
              `Hello Lux-Wash, I have paid ${naira(payable.price)} for my ${payable.plan_name} plan. My name is ${payable.customer_name}.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-leaf-600 hover:text-leaf-500"
          >
            <MessageCircle size={16} /> Send proof of payment on WhatsApp
          </a>
        </div>
      )}

      {!showHistory ? null : payments.length > 0 ? (
        <ul className="divide-y divide-brand-900/[0.06]">
          {payments.slice(0, 6).map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-brand-900">
                  {naira(p.amount)} <span className="font-normal text-brand-900/55">· {p.plan_name}</span>
                </p>
                <p className="truncate text-xs text-brand-900/50">
                  {fmtDate(p.created_at)}
                  {p.reference ? ` · ${p.reference}` : ""}
                </p>
                {p.status === "rejected" && p.reject_reason && (
                  <p className="mt-0.5 text-xs text-red-600">{p.reject_reason}</p>
                )}
              </div>
              <Badge tone={tone[p.status]}>{paymentStatusLabel[p.status]}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        !payable && <EmptyState icon={Receipt} title="No payments yet" text="Your payment history will appear here." />
      )}
    </Card>
  );
}
