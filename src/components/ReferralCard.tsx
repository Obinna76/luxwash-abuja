"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { HeroPanel } from "./CustomerPage";
import { transformed } from "@/lib/cloudinary";
import type { Promotion } from "@/lib/promotions";

const ROTATE_MS = 5000;
const SWIPE_PX = 40;

/**
 * The top card on Refer & earn. It shows the images of the live promotions the admin ticked for
 * it, whole and unshaded, scrolling when there is more than one. With none, it is the plain blue
 * card. `children` is the explanation, which extends the card when toggled open.
 */
export function ReferralCard({ balance, children }: { balance: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Width / height of each picture, known once it loads, so the card can take its exact shape.
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [slides, setSlides] = useState<Promotion[]>([]);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [touched, setTouched] = useState(false);
  const touchStart = useRef(0);
  const count = slides.length;
  const active = count ? index % count : 0;
  const paused = hovered || touched || open;

  useEffect(() => {
    fetch("/api/promotions")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { promotions: Promotion[] }) => setSlides(d.promotions.filter((p) => p.show_on_referrals && p.image)))
      .catch(() => {}); // the pictures are optional; the plain card stays
  }, []);

  // `active` is a dependency so that choosing a picture by hand restarts the wait.
  useEffect(() => {
    if (paused || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setIndex(active + 1), ROTATE_MS);
    return () => clearTimeout(timer);
  }, [paused, count, active]);

  function measure(id: string, img: HTMLImageElement) {
    const ratio = img.naturalWidth / img.naturalHeight;
    if (ratio) setRatios((known) => (known[id] === ratio ? known : { ...known, [id]: ratio }));
  }

  const toggle = (
    <button
      type="button"
      onClick={() => setOpen(!open)}
      aria-expanded={open}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-white transition ${count ? "bg-brand-900 shadow-lg ring-2 ring-white hover:bg-brand-800" : "bg-white/10 hover:bg-white/15"}`}
    >
      How it works
      <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
    </button>
  );
  const explanation = open && <p className="text-sm leading-relaxed text-white/75">{children}</p>;

  if (!count) {
    return (
      <HeroPanel>
        <p className="text-sm font-medium text-white/60">Free clothes left</p>
        <p className="mt-1 text-5xl font-extrabold tabular-nums tracking-tight">{balance}</p>
        <div className="mt-3 space-y-3">
          {toggle}
          {explanation}
        </div>
      </HeroPanel>
    );
  }

  return (
    <section className="overflow-hidden rounded-3xl bg-brand-900 text-white shadow-[0_18px_40px_-18px_rgb(11_27_63/0.55)]">
      <div
        className="relative overflow-hidden transition-[aspect-ratio] duration-700 motion-reduce:transition-none"
        style={{ aspectRatio: ratios[slides[active].id] ?? 16 / 9 }}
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
              src={transformed(s.image, "c_limit,w_1200,f_auto,q_auto")}
              alt={s.headline}
              aria-hidden={i !== active}
              // A cached picture can finish loading before React attaches onLoad, so check the ref too.
              ref={(img) => {
                if (img?.complete) measure(s.id, img);
              }}
              onLoad={(e) => measure(s.id, e.currentTarget)}
              className="h-full w-full shrink-0 object-contain"
            />
          ))}
        </div>
        {/* Solid navy, so the count stands out on light and sky-blue pictures as well as dark ones. */}
        <div className="absolute left-2 top-2 rounded-2xl bg-brand-900 px-3.5 py-2 shadow-[0_8px_24px_-6px_rgb(11_27_63/0.6)] ring-2 ring-white sm:left-4 sm:top-4 sm:px-5 sm:py-3">
          <p className="text-[11px] font-semibold text-white/80 sm:text-sm">Free clothes left</p>
          <p className="text-3xl font-extrabold leading-none tabular-nums tracking-tight sm:mt-1 sm:text-5xl">{balance}</p>
        </div>
        <div className="absolute bottom-2 right-2 sm:bottom-4 sm:right-4">{toggle}</div>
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
      {explanation && <div className="p-5 sm:px-8">{explanation}</div>}
    </section>
  );
}
