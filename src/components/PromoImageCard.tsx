"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Skeleton } from "./dashboard/ui";
import { transformed } from "@/lib/cloudinary";
import type { Promotion, PromotionPlacement } from "@/lib/promotions";

const ROTATE_MS = 5000;
const SWIPE_PX = 40;

/**
 * The top card on Refer & earn and My plan. It shows the images of the live promotions the admin
 * ticked for that page, scrolling when there is more than one. Pictures use the same 3:1 crop as
 * the dashboard slider, so an offer looks the same everywhere and the card never changes size.
 * `footer` always shows under the picture, `children` only when toggled open, and `fallback` is
 * the whole card when there are no pictures.
 */
export function PromoImageCard({
  placement,
  badge,
  toggleLabel,
  footer,
  fallback,
  children,
}: {
  placement: PromotionPlacement;
  badge: ReactNode;
  toggleLabel: string;
  footer?: ReactNode;
  fallback: ReactNode;
  children: ReactNode;
}) {
  const [slides, setSlides] = useState<Promotion[] | null>(null); // null while loading
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [touched, setTouched] = useState(false);
  const touchStart = useRef(0);
  const count = slides?.length ?? 0;
  const active = count ? index % count : 0;
  const paused = hovered || touched || open;

  useEffect(() => {
    fetch("/api/promotions")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { promotions: Promotion[] }) => setSlides(d.promotions.filter((p) => p[placement] && p.image)))
      .catch(() => setSlides([])); // the pictures are optional
  }, [placement]);

  // `active` is a dependency so that choosing a picture by hand restarts the wait.
  useEffect(() => {
    if (paused || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setIndex(active + 1), ROTATE_MS);
    return () => clearTimeout(timer);
  }, [paused, count, active]);

  if (!slides) return <Skeleton className="aspect-[3/1] rounded-3xl" />;
  if (!count) return fallback;

  return (
    <section className="overflow-hidden rounded-3xl bg-linear-to-br from-brand-700 via-brand-800 to-brand-900 text-white shadow-[0_18px_40px_-18px_rgb(11_27_63/0.55)]">
      <div
        className="relative aspect-[3/1] overflow-hidden"
        onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onTouchStart={(e) => {
          touchStart.current = e.touches[0].clientX;
          setTouched(true);
        }}
        onTouchEnd={(e) => {
          setTouched(false);
          const moved = e.changedTouches[0].clientX - touchStart.current;
          if (Math.abs(moved) >= SWIPE_PX) setIndex((active + (moved < 0 ? 1 : count - 1)) % count);
        }}
        onTouchCancel={() => setTouched(false)}
      >
        <div
          className="absolute inset-0 flex transition-transform duration-700 motion-reduce:transition-none"
          style={{ transform: `translateX(-${active * 100}%)` }}
        >
          {slides.map((s, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={s.id}
              src={transformed(s.image, "c_lfill,g_auto,ar_3:1,w_1600,f_auto,q_auto")}
              alt={s.headline}
              aria-hidden={i !== active}
              className="h-full w-full shrink-0 object-cover"
            />
          ))}
        </div>
        {/* Solid navy, so the words stand out on light and sky-blue pictures as well as dark ones. */}
        <div className="absolute left-2 top-2 max-w-[70%] rounded-xl bg-brand-900 px-3 py-1.5 shadow-[0_8px_24px_-6px_rgb(11_27_63/0.6)] ring-2 ring-white sm:left-4 sm:top-4 sm:rounded-2xl sm:px-5 sm:py-3">
          {badge}
        </div>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="absolute bottom-2 right-2 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-brand-900 px-2.5 py-1 text-xs font-semibold shadow-lg ring-2 ring-white transition hover:bg-brand-800 sm:bottom-4 sm:right-4"
        >
          {toggleLabel}
          <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {count > 1 && (
          <div className="absolute right-2 top-2 flex rounded-full bg-black/35 px-1.5 py-1 sm:right-3 sm:top-3">
            {slides.map((s, i) => (
              <button key={s.id} onClick={() => setIndex(i)} aria-label={`Picture ${i + 1} of ${count}: ${s.headline}`} aria-current={i === active} className="grid h-4 w-4 place-items-center">
                <span className={`h-2 w-2 rounded-full ${i === active ? "bg-white" : "bg-white/45"}`} />
              </button>
            ))}
          </div>
        )}
      </div>
      {(open || footer) && (
        <div className="p-4 sm:p-5">
          {open && children}
          {footer && <div className={open ? "mt-3 border-t border-white/10 pt-3" : ""}>{footer}</div>}
        </div>
      )}
    </section>
  );
}

/** The same toggle for the plain blue cards. */
export function HeroToggle({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group mt-3">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 whitespace-nowrap rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown size={13} className="transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
