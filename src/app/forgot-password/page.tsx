"use client";

import Link from "next/link";
import { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { ArrowLeft, MailCheck, Mail } from "lucide-react";
import { AuthShell, ConfigNotice, Field, FormError, SubmitButton, authMessage } from "@/components/AuthShell";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
      setSent(true);
    } catch (err) {
      setError(authMessage(err));
    }
    setBusy(false);
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email and we'll send you a reset link."
      footer={
        <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:text-brand-800">
          <ArrowLeft size={16} /> Back to log in
        </Link>
      }
    >
      {!isFirebaseConfigured ? (
        <ConfigNotice />
      ) : sent ? (
        <div className="rounded-xl border border-leaf-500/25 bg-leaf-50 p-5">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-white text-leaf-600 shadow-sm">
            <MailCheck size={20} />
          </span>
          <p className="mt-3 font-semibold text-brand-900">Check your email</p>
          <p className="mt-1 text-sm text-brand-900/65">
            If an account exists for <span className="font-semibold text-brand-900">{email}</span>, a reset link is on
            its way. Check your inbox and spam folder.
          </p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <Field label="Email address" icon={Mail} placeholder="you@example.com" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <FormError message={error} />
          <SubmitButton busy={busy}>Send reset link</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
