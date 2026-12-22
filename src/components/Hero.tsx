import { ArrowRight, MapPin, ShieldCheck, Truck } from "lucide-react";
import { whatsappLink } from "@/lib/site";

function TowelStack() {
  // Decorative stacked-laundry illustration in brand colours.
  const layers = [
    { y: 188, w: 250, fill: "#0b3aa8" },
    { y: 148, w: 240, fill: "#2557d6" },
    { y: 108, w: 230, fill: "#7fa4f2" },
    { y: 68, w: 220, fill: "#bcd1ff" },
    { y: 28, w: 210, fill: "#ffffff" },
  ];
  return (
    <svg viewBox="0 0 320 260" className="h-full w-full" role="img" aria-label="Neatly folded laundry in a basket">
      <ellipse cx="160" cy="246" rx="140" ry="9" fill="#0b1b3f" opacity="0.18" />
      {layers.map((l, i) => (
        <g key={i}>
          <rect x={160 - l.w / 2} y={l.y} width={l.w} height="42" rx="16" fill={l.fill} />
          <rect x={160 - l.w / 2} y={l.y} width={l.w} height="12" rx="6" fill="#fff" opacity="0.28" />
        </g>
      ))}
      <path d="M30 200 H290 L268 244 Q266 248 260 248 H60 Q54 248 52 244 Z" fill="#b4793a" />
      <path d="M44 218 H276 M52 232 H268" stroke="#8f5a24" strokeWidth="3" opacity="0.6" />
      <circle cx="262" cy="46" r="14" fill="#fff" opacity="0.6" />
      <circle cx="286" cy="82" r="8" fill="#fff" opacity="0.5" />
      <circle cx="44" cy="92" r="10" fill="#fff" opacity="0.5" />
    </svg>
  );
}

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-white via-brand-50 to-transparent" />
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6 lg:pb-16 lg:pt-12">
        <div className="mb-5 flex items-center gap-2 text-sm text-brand-900/70 lg:hidden">
          <MapPin size={16} className="text-brand-700" />
          <span>
            Serving <strong className="text-brand-900">Abuja</strong> · Durumi
          </span>
        </div>

        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-700 via-brand-700 to-brand-900 text-white shadow-lift">
          <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-leaf-500/20 blur-3xl" />

          <div className="relative grid items-center gap-6 px-6 py-10 sm:px-10 lg:grid-cols-2 lg:px-14 lg:py-16">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wider">
                <span className="h-2 w-2 rounded-full bg-leaf-400" /> Monthly laundry subscriptions
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                Fresh.
                <br />
                Folded.
                <br />
                <span className="text-leaf-400">Delivered.</span>
              </h1>
              <p className="mt-5 max-w-md text-base text-white/80 sm:text-lg">
                Laundry plans for busy homes across Abuja.{" "}
                <strong className="text-white">We pick up, we wash, we deliver.</strong>
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#plans"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-brand-700 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  View plans <ArrowRight size={16} />
                </a>
                <a
                  href={whatsappLink("Hello Lux-Wash, I would like to start a laundry subscription.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  Chat on WhatsApp
                </a>
              </div>

              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-white/85">
                <li className="inline-flex items-center gap-2">
                  <Truck size={18} className="text-leaf-400" /> Free pickup &amp; delivery
                </li>
                <li className="inline-flex items-center gap-2">
                  <ShieldCheck size={18} className="text-leaf-400" /> Every item tagged &amp; tracked
                </li>
              </ul>
            </div>

            <div className="mx-auto h-56 w-full max-w-sm animate-float-slow sm:h-72 lg:h-96 lg:max-w-md">
              <TowelStack />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
