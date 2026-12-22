"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { AuthShell, ConfigNotice, Field, FormError, SubmitButton, authMessage } from "@/components/AuthShell";
import { getDb, getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), form.email.trim(), form.password);
      await updateProfile(cred.user, { displayName: form.name.trim() });
      await setDoc(doc(getDb(), "users", cred.user.uid), {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        role: "customer",
        created_at: serverTimestamp(),
      });
      router.replace("/dashboard");
    } catch (err) {
      setError(authMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Sign up to follow your laundry from pickup to delivery."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-brand-700">
            Log in
          </Link>
        </>
      }
    >
      {!isFirebaseConfigured ? (
        <ConfigNotice />
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Full name" autoComplete="name" required value={form.name} onChange={set("name")} />
          <Field label="Phone number" type="tel" autoComplete="tel" required placeholder="0701 234 5678" value={form.phone} onChange={set("phone")} />
          <Field label="Email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
          <Field label="Pickup address" autoComplete="street-address" required placeholder="House, street, area" value={form.address} onChange={set("address")} />
          <Field label="Password" type="password" autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" value={form.password} onChange={set("password")} />
          <FormError message={error} />
          <SubmitButton busy={busy}>Create account</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
