"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { NotificationBell } from "./NotificationBell";
import { PromoSlider } from "./PromoSlider";

/**
 * Top bar for customer sub-pages (profile, my clothes): a glass iOS-style back button
 * on the left and a centred page title. Use it on every sub-page so they stay consistent.
 */
export function SubPageHeader({ title, backHref }: { title: string; backHref: string }) {
  return (
    <>
      <header className="sticky top-0 z-50 bg-[#f6f8fc] pt-[calc(env(safe-area-inset-top)+0.5rem)] text-brand-900 shadow-[0_8px_24px_-16px_rgb(11_27_63/0.25)]">
        <div className="relative top-1.5 mx-auto flex h-16 max-w-3xl items-center px-4 sm:px-6">
          <Link
            href={backHref}
            aria-label="Back"
            className="grid h-10 w-10 place-items-center rounded-full border border-white/70 bg-white/55 text-brand-700 shadow-[0_2px_10px_rgb(11_27_63/0.08)] backdrop-blur-xl transition hover:bg-white/80 active:scale-95"
          >
            <ChevronLeft size={22} strokeWidth={2.4} />
          </Link>
          <h1 className="pointer-events-none absolute inset-x-0 text-center text-[17px] font-semibold tracking-tight text-brand-900">
            {title}
          </h1>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 sm:right-6">
            <NotificationBell tone="light" />
          </div>
        </div>
      </header>
      <PromoSlider variant="bar" />
    </>
  );
}
