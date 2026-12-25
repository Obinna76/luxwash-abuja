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
export function HeroPanel({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return (
    <section
      className={`relative overflow-hidden rounded-3xl bg-linear-to-br from-brand-700 via-brand-800 to-brand-900 text-white shadow-[0_18px_40px_-18px_rgb(11_27_63/0.55)] ${compact ? "p-4 sm:p-5" : "p-6 sm:p-8"}`}
    >
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/[0.07]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-leaf-500/15 blur-2xl" />
      <div className="relative">{children}</div>
    </section>
  );
}
