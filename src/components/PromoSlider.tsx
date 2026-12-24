"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Megaphone, X } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { transformed } from "@/lib/cloudinary";
import type { Promotion } from "@/lib/promotions";

/** "card" is the large image on the dashboard; "bar" is the compact strip under the header on other pages. */
type Variant = "card" | "bar";

const ROTATE_MS = 6000;
const CLOSED = "lw-promo-slider-closed";

// The bar shows a picture only if the whole of it stays readable in a small box.
const fitsBar = (ratio: number) => ratio >= 0.75 && ratio <= 2.4;

// Kept between pages so the slider doesn't blink while it reloads.
let cache: Promotion[] = [];

function wasClosed() {
  try {
    return sessionStorage.getItem(CLOSED) === "1";
  } catch {
    return false;
  }
}

/** Live offers for signed-in customers. Closing hides them for the rest of the session. */
export function PromoSlider({ variant }: { variant: Variant }) {
  const { profile } = useAuth();
  const customer = profile?.role === "customer";
  const [list, setList] = useState<Promotion[]>(() => (typeof window === "undefined" || wasClosed() ? [] : cache));

  useEffect(() => {
    if (!customer || wasClosed()) return;
    fetch("/api/promotions")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        cache = d.promotions;
        if (!wasClosed()) setList(cache);
      })
      .catch(() => {}); // the slider is optional; stay hidden if it can't load
  }, [customer]);

  if (!customer || !list.length) return null;

  function close() {
    try {
      sessionStorage.setItem(CLOSED, "1");
    } catch {
      /* storage unavailable: it closes on this page only */
    }
    setList([]);
  }

  return <Slider variant={variant} slides={list} onClose={close} />;
}

const control = "grid shrink-0 place-items-center rounded-lg text-brand-900/60 transition hover:bg-brand-50 hover:text-brand-900";

const arrow = "absolute top-1/2 grid h-10 w-9 -translate-y-1/2 place-items-center text-white drop-shadow-[0_1px_3px_rgb(0_0_0/0.7)]";

export function Slider({ variant, slides, onClose }: { variant: Variant; slides: Promotion[]; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [touched, setTouched] = useState(false);
  const [focused, setFocused] = useState(false);
  const [ratios, setRatios] = useState<Record<string, number>>({}); // image width ÷ height, once loaded
  const count = slides.length;
  const active = index % count;
  const current = slides[active];
  const paused = hovered || touched || focused;
  const card = variant === "card";

  // `active` is a dependency so that choosing a slide by hand restarts the wait.
  useEffect(() => {
    if (paused || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setIndex(active + 1), ROTATE_MS);
    return () => clearTimeout(timer);
  }, [paused, count, active]);

  const events = {
    "aria-label": "Current offers",
    "aria-roledescription": "carousel",
    // Mouse only: phones fake a mouse hover after a tap, which would leave it paused.
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && setHovered(true),
    onPointerLeave: () => setHovered(false),
    onTouchStart: () => setTouched(true),
    onTouchEnd: () => setTouched(false),
    onTouchCancel: () => setTouched(false),
    // Keyboard focus only, for the same reason.
    onFocus: (e: React.FocusEvent) => setFocused(e.target.matches(":focus-visible")),
    onBlur: () => setFocused(false),
  };

  // Records an image's shape. Also used as a ref, for images that loaded before React was listening.
  function measure(img: HTMLImageElement | null) {
    const id = img?.dataset.id;
    if (!img || !id || !img.complete || !img.naturalHeight || ratios[id]) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    setRatios((r) => ({ ...r, [id]: ratio }));
  }

  const dots = count > 1 && (
    <div className="flex h-4 items-center">
      {slides.map((s, i) => (
        <button key={s.id} onClick={() => setIndex(i)} aria-label={`Offer ${i + 1} of ${count}`} aria-current={i === active} className="grid h-4 w-4 place-items-center">
          <span className={`h-1.5 rounded-full transition-all ${i === active ? "w-3 bg-brand-700" : "w-1.5 bg-brand-900/20"}`} />
        </button>
      ))}
    </div>
  );

  const buttons = (
    <div className="flex shrink-0 items-center">
      {count > 1 && (
        <>
          <button onClick={() => setIndex((active - 1 + count) % count)} aria-label="Previous offer" className={`${control} h-8 w-7`}>
            <ChevronLeft size={18} />
          </button>
          <button onClick={() => setIndex((active + 1) % count)} aria-label="Next offer" className={`${control} h-8 w-7`}>
            <ChevronRight size={18} />
          </button>
        </>
      )}
      <button onClick={onClose} aria-label="Close offers" className={`${control} h-8 w-8`}>
        <X size={16} />
      </button>
    </div>
  );

  if (!card) {
    const ratio = ratios[current.id];
    const showImage = !!current.image && !!ratio && fitsBar(ratio);
    return (
      <aside {...events} className="border-b border-brand-900/[0.06] bg-white">
        <div className="mx-auto flex h-[60px] max-w-3xl items-center gap-3 px-4 sm:px-6">
          {current.image && (
            <Link href={`/promotions/${current.id}`} tabIndex={-1} aria-hidden className={showImage ? "shrink-0" : "invisible absolute h-0 w-0 overflow-hidden"}>
              {/* c_limit keeps the whole picture and its shape */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={current.id}
                src={transformed(current.image, "c_limit,w_264,h_132,f_auto,q_auto")}
                alt=""
                data-id={current.id}
                ref={measure}
                onLoad={(e) => measure(e.currentTarget)}
                className="h-11 w-auto max-w-none rounded-md"
              />
            </Link>
          )}
          {!showImage && <Megaphone size={18} className="shrink-0 text-brand-700" />}
          <div className="min-w-0 flex-1">
            <Link href={`/promotions/${current.id}`} className={`text-[13px] font-semibold leading-[18px] text-brand-900 hover:underline ${count > 1 ? "line-clamp-2" : "line-clamp-3"}`}>
              {current.headline}
            </Link>
            {dots}
          </div>
          {buttons}
        </div>
      </aside>
    );
  }

  // The dashboard version is just the picture, with the words and controls on top of it.
  return (
    <div {...events} role="region" className="relative aspect-[3/1] overflow-hidden rounded-2xl bg-brand-900 text-white">
      {slides.map((s, i) => {
        const shown = i === active;
        // Only the current slide and its neighbours load their image.
        const near = Math.min(Math.abs(i - active), count - Math.abs(i - active)) <= 1;
        const buttonClass =
          "pointer-events-auto mt-2 inline-flex max-w-full items-center rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-brand-900 transition hover:bg-brand-50 sm:mt-4 sm:px-6 sm:py-2.5 sm:text-sm";
        return (
          <div
            key={s.id}
            aria-hidden={!shown}
            inert={!shown}
            className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${shown ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <Link href={`/promotions/${s.id}`} aria-label={s.headline} className="absolute inset-0">
              {!s.image ? (
                <span className="block h-full w-full bg-linear-to-br from-brand-700 to-brand-900" />
              ) : (
                near && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={transformed(s.image, "c_lfill,g_auto,ar_3:1,w_900,f_auto,q_auto")}
                    srcSet={[480, 800, 1200, 1600].map((w) => `${transformed(s.image, `c_lfill,g_auto,ar_3:1,w_${w},f_auto,q_auto`)} ${w}w`).join(", ")}
                    sizes="(min-width: 1024px) 750px, 100vw"
                    alt=""
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                )
              )}
            </Link>
            {/* Shades the left side so the headline reads on any picture. Taps pass through to the slide. */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-start justify-center bg-linear-to-r from-black/65 via-black/30 to-transparent px-9 sm:px-12">
              <p className="line-clamp-2 max-w-[60%] text-sm font-extrabold leading-tight drop-shadow sm:text-2xl">{s.headline}</p>
              {s.button_label &&
                s.button_link &&
                (s.button_link.startsWith("/") ? (
                  <Link href={s.button_link} className={buttonClass}>
                    <span className="truncate">{s.button_label}</span>
                  </Link>
                ) : (
                  <a href={s.button_link} target="_blank" rel="noopener noreferrer" className={buttonClass}>
                    <span className="truncate">{s.button_label}</span>
                  </a>
                ))}
            </div>
          </div>
        );
      })}

      {count > 1 && (
        <>
          <button onClick={() => setIndex((active - 1 + count) % count)} aria-label="Previous offer" className={`${arrow} left-0`}>
            <ChevronLeft size={22} strokeWidth={3} />
          </button>
          <button onClick={() => setIndex((active + 1) % count)} aria-label="Next offer" className={`${arrow} right-0`}>
            <ChevronRight size={22} strokeWidth={3} />
          </button>
          <div className="absolute inset-x-0 bottom-1 flex justify-center sm:bottom-2">
            {slides.map((s, i) => (
              <button key={s.id} onClick={() => setIndex(i)} aria-label={`Offer ${i + 1} of ${count}`} aria-current={i === active} className="grid h-4 w-4 place-items-center">
                <span className={`h-2 w-2 rounded-full ${i === active ? "bg-white" : "bg-white/45"}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
