"use client";

import { useState } from "react";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword, type User } from "firebase/auth";
import { KeyRound, Loader2 } from "lucide-react";
import { Card, CardHeader, inputClass, labelClass, primaryBtn, secondaryBtn } from "./dashboard/ui";

const errorText: Record<string, string> = {
  "auth/invalid-credential": "Your current password is incorrect.",
  "auth/wrong-password": "Your current password is incorrect.",
  "auth/weak-password": "Choose a stronger password.",
  "auth/too-many-requests": "Too many attempts. Please try again later.",
  "auth/network-request-failed": "Network error. Check your connection.",
};

export function PasswordCard({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function reset() {
    setCurrent("");
    setNext("");
    setConfirm("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (next.length < 8) return setMsg({ ok: false, text: "Your new password must be at least 8 characters." });
    if (next !== confirm) return setMsg({ ok: false, text: "The new passwords do not match." });
    if (!user.email) return setMsg({ ok: false, text: "This account has no email address." });
    setBusy(true);
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
      await updatePassword(user, next);
      reset();
      setOpen(false);
      setMsg({ ok: true, text: "Your password has been changed." });
    } catch (err) {
      setMsg({ ok: false, text: errorText[(err as { code?: string }).code ?? ""] ?? "Could not change your password. Please try again." });
    }
    setBusy(false);
  }

  return (
    <Card>
      <CardHeader
        icon={KeyRound}
        title="Password"
        subtitle="Keep your account secure"
        action={
          !open && (
            <button onClick={() => { setOpen(true); setMsg(null); }} className="text-sm font-semibold text-brand-700 hover:text-brand-800">
              Change
            </button>
          )
        }
      />
      {open ? (
        <form onSubmit={submit} className="space-y-4 p-4 sm:p-5">
          <label className={labelClass}>
            Current password
            <input type="password" required autoComplete="current-password" className={inputClass} value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              New password
              <input type="password" required minLength={8} autoComplete="new-password" className={inputClass} value={next} onChange={(e) => setNext(e.target.value)} />
            </label>
            <label className={labelClass}>
              Confirm new password
              <input type="password" required minLength={8} autoComplete="new-password" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </label>
          </div>
          {msg && !msg.ok && (
            <p role="alert" className="text-sm font-semibold text-red-600">
              {msg.text}
            </p>
          )}
          <div className="flex gap-2">
            <button disabled={busy} className={primaryBtn}>
              {busy && <Loader2 size={16} className="animate-spin" />} Update password
            </button>
            <button type="button" onClick={() => { setOpen(false); reset(); setMsg(null); }} className={secondaryBtn}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="px-4 py-3 sm:px-5">
          <p className="text-sm text-brand-900/60">Use at least 8 characters. You&apos;ll need your current password to change it.</p>
          {msg?.ok && <p role="status" className="mt-2 text-sm font-semibold text-leaf-600">{msg.text}</p>}
        </div>
      )}
    </Card>
  );
}
