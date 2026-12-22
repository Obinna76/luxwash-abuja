import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./Logo";

export function ConfigNotice() {
  return (
    <div className="mx-auto my-10 max-w-md rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
      <p className="font-bold">Firebase is not connected yet.</p>
      <p className="mt-1">
        Add your Firebase keys to <code>.env.local</code> (see <code>.env.example</code>) and restart the
        dev server.
      </p>
    </div>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-b from-white to-brand-50 px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex justify-center" aria-label="Back to home">
          <Logo />
        </Link>
        <div className="rounded-3xl bg-white p-6 shadow-lift sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-900">{title}</h1>
          <p className="mt-1 text-sm text-brand-900/60">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        {footer && <p className="mt-5 text-center text-sm text-brand-900/70">{footer}</p>}
      </div>
    </main>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold text-brand-900">{label}</span>
      <input
        {...props}
        className="w-full rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-sm outline-none transition placeholder:text-brand-900/35 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
      />
    </label>
  );
}

export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full rounded-full bg-brand-700 px-6 py-3.5 text-sm font-bold text-white shadow-card transition hover:bg-brand-800 disabled:opacity-60"
    >
      {busy ? "Please wait…" : children}
    </button>
  );
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
      {message}
    </p>
  );
}

const messages: Record<string, string> = {
  "auth/invalid-credential": "Incorrect email or password.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/email-already-in-use": "An account with this email already exists.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/too-many-requests": "Too many attempts. Please try again later.",
  "auth/network-request-failed": "Network error. Check your connection.",
};

export function authMessage(err: unknown) {
  const code = (err as { code?: string })?.code ?? "";
  return messages[code] ?? "Something went wrong. Please try again.";
}
