"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck, Truck } from "lucide-react";
import { Logo, LogoIcon } from "./Logo";
import { business } from "@/lib/site";
import heroImage from "../../public/hero-laundry.jpg";

export function ConfigNotice() {
  return (
    <div className="mx-auto my-10 max-w-md rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
      <p className="font-bold">Firebase is not connected yet.</p>
      <p className="mt-1">
        Add your Firebase keys to <code>.env.local</code> (see <code>.env.example</code>) and restart the dev server.
      </p>
    </div>
  );
}

const benefits = [
  { icon: Truck, text: "Free pickup and delivery to your door" },
  { icon: ShieldCheck, text: "Every item tagged and tracked live" },
  { icon: LogoIcon, text: "Washed, ironed and neatly folded" },
];

function BrandPanel() {
  return (
    <div className="relative hidden overflow-hidden bg-brand-900 lg:block">
      <Image
        src={heroImage}
        alt=""
        fill
        placeholder="blur"
        sizes="50vw"
        className="object-cover object-[30%_center] opacity-60"
        preload
      />
      <div className="absolute inset-0 bg-linear-to-t from-brand-900 via-brand-900/70 to-brand-900/20" />
      <div className="relative flex h-full flex-col justify-end p-12 text-white xl:p-16">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-leaf-400">{business.name}</p>
        <h2 className="mt-4 max-w-md text-4xl font-extrabold leading-tight tracking-tight">
          Laundry day, taken off your plate.
        </h2>
        <p className="mt-4 max-w-md text-base text-white/70">
          Monthly laundry plans for busy homes across Abuja. Follow every item from pickup to delivery.
        </p>
        <ul className="mt-8 space-y-3">
          {benefits.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm font-medium text-white/85">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 ring-1 ring-inset ring-white/15">
                <Icon size={16} className="text-leaf-400" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>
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
    <main className="grid grid-cols-1 min-h-screen bg-white lg:grid-cols-2">
      <BrandPanel />

      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Lux-Wash home">
            <Logo size={44} />
          </Link>
          <Link
            href="/"
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-brand-900/60 transition hover:bg-brand-50 hover:text-brand-900"
          >
            <ArrowLeft size={16} /> Home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">
            <h1 className="text-[1.75rem] font-extrabold tracking-tight text-brand-900">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-brand-900/60">{subtitle}</p>
            <div className="mt-8">{children}</div>
            {footer && (
              <p className="mt-8 border-t border-brand-900/[0.06] pt-6 text-center text-sm text-brand-900/60">{footer}</p>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-brand-900/40">
          {business.name} · Need help? Call{" "}
          <a href={`tel:${business.phoneTel}`} className="font-semibold text-brand-900/60 hover:text-brand-900">
            {business.phoneDisplay}
          </a>
        </p>
      </div>
    </main>
  );
}

const inputBase =
  "w-full rounded-lg border border-brand-900/10 bg-white py-3 text-sm text-brand-900 shadow-[0_1px_2px_rgb(11_27_63/0.04)] outline-none transition placeholder:text-brand-900/35 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";

export function Field({
  label,
  icon: Icon,
  hint,
  type,
  ...props
}: { label: string; icon?: LucideIcon; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-brand-900/85">{label}</span>
      <span className="relative block">
        {Icon && (
          <Icon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-900/35" />
        )}
        <input
          {...props}
          type={isPassword && show ? "text" : type}
          className={`${inputBase} ${Icon ? "pl-10" : "pl-3.5"} ${isPassword ? "pr-11" : "pr-3.5"}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-brand-900/40 transition hover:bg-brand-50 hover:text-brand-900"
          >
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </span>
      {hint && <span className="mt-1.5 block text-xs text-brand-900/50">{hint}</span>}
    </label>
  );
}

export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="whitespace-nowrap inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {busy && <Loader2 size={16} className="animate-spin" />}
      {busy ? "Please wait…" : children}
    </button>
  );
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
      <AlertCircle size={17} className="mt-px shrink-0" />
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
  "auth/user-disabled": "This account has been disabled. Please contact us.",
};

export function authMessage(err: unknown) {
  const code = (err as { code?: string })?.code ?? "";
  return messages[code] ?? "Something went wrong. Please try again.";
}
