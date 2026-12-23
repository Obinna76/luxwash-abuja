"use client";

import type { ReactNode } from "react";
import { RequireRole } from "./RequireRole";
import { SubPageHeader } from "./SubPageHeader";

/** Frame for customer sub-pages: sign-in guard, glass back-button header and a centred column. */
export function CustomerPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <RequireRole roles={["customer"]}>
      <div className="min-h-screen bg-[#f6f8fc]">
        <SubPageHeader title={title} backHref="/dashboard" />
        <main className="mx-auto w-full max-w-4xl space-y-5 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">{children}</main>
      </div>
    </RequireRole>
  );
}

/** Dark hero panel at the top of a sub-page. */
export function HeroPanel({ children }: { children: ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-brand-700 via-brand-800 to-brand-900 p-6 text-white shadow-[0_18px_40px_-18px_rgb(11_27_63/0.55)] sm:p-8">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/[0.07]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-leaf-500/15 blur-2xl" />
      <div className="relative">{children}</div>
    </section>
  );
}

/** Small label/value fact used inside cards. */
export function Fact({ label, value, tone }: { label: string; value: ReactNode; tone?: "amber" | "red" }) {
  const c = tone === "amber" ? "text-amber-700" : tone === "red" ? "text-red-600" : "text-brand-900";
  return (
    <div className="bg-white p-4">
      <dt className="text-xs font-medium text-brand-900/50">{label}</dt>
      <dd className={`mt-1 text-sm font-bold tabular-nums ${c}`}>{value}</dd>
    </div>
  );
}
