"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { signInWithEmailAndPassword } from "firebase/auth";
import { AuthShell, ConfigNotice, Field, FormError, SubmitButton, authMessage } from "@/components/AuthShell";
import { useAuth } from "@/components/AuthProvider";
import { getDb, getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { homeFor, type Profile } from "@/lib/roles";

export default function LoginPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user && profile) router.replace(homeFor(profile.role));
  }, [user, profile, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
      const snap = await getDoc(doc(getDb(), "users", cred.user.uid));
      router.replace(snap.exists() ? homeFor((snap.data() as Profile).role) : "/dashboard");
    } catch (err) {
      setError(authMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to see your clothes and your plan."
      footer={
        <>
          New to Lux-Wash?{" "}
          <Link href="/signup" className="font-bold text-brand-700">
            Create an account
          </Link>
        </>
      }
    >
      {!isFirebaseConfigured ? (
        <ConfigNotice />
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="text-right">
            <Link href="/forgot-password" className="text-sm font-semibold text-brand-700">
              Forgot password?
            </Link>
          </div>
          <FormError message={error} />
          <SubmitButton busy={busy}>Log in</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
