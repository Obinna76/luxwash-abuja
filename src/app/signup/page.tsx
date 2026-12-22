"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { Lock, Mail, MapPin, Phone, UserRound } from "lucide-react";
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
      subtitle="Takes less than a minute. Choose your plan right after signing up."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand-700 hover:text-brand-800">
            Log in
          </Link>
        </>
      }
    >
      {!isFirebaseConfigured ? (
        <ConfigNotice />
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" icon={UserRound} autoComplete="name" required placeholder="Ada Okafor" value={form.name} onChange={set("name")} />
            <Field label="Phone number" icon={Phone} type="tel" autoComplete="tel" required placeholder="0701 234 5678" value={form.phone} onChange={set("phone")} />
          </div>
          <Field label="Email address" icon={Mail} type="email" autoComplete="email" required placeholder="you@example.com" value={form.email} onChange={set("email")} />
          <Field label="Pickup address" icon={MapPin} autoComplete="street-address" required placeholder="House number, street, area" hint="Where we collect and deliver your laundry in Abuja." value={form.address} onChange={set("address")} />
          <Field label="Password" icon={Lock} type="password" autoComplete="new-password" required minLength={8} placeholder="Create a password" hint="At least 8 characters." value={form.password} onChange={set("password")} />
          <FormError message={error} />
          <SubmitButton busy={busy}>Create account</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
