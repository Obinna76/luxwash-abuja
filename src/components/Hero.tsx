import Image from "next/image";
import { ArrowRight, CalendarCheck, MapPin, ShieldCheck, Truck } from "lucide-react";
import { LogoIcon } from "./Logo";
import { plans, whatsappLink } from "@/lib/site";
import heroImage from "../../public/hero-laundry.jpg";

const startingPrice = Math.min(...plans.map((p) => p.price));
const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });

const trust = [
  { icon: Truck, label: "Free pickup & delivery" },
  { icon: ShieldCheck, label: "Every item tagged & tracked" },
  { icon: LogoIcon, label: "Washed, ironed & folded" },
];

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-white">
      {/* Subtle backdrop */}
      <div className="pointer-events-none absolute inset-0 -z-0 bg-[radial-gradient(60rem_30rem_at_85%_-10%,var(--color-brand-100),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-brand-200 to-transparent" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-8 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-16">
        {/* Copy */}
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            <MapPin size={14} /> Now serving homes across Abuja
          </span>

          <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.05] tracking-tight text-brand-900 sm:text-5xl lg:text-[3.6rem]">
            Laundry day,
            <br />
            <span className="bg-linear-to-r from-brand-700 to-brand-500 bg-clip-text text-transparent">
              taken off your plate.
            </span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-brand-900/65">
            A monthly laundry subscription for busy Abuja households. We collect from your door, clean with care, and
            return everything fresh and folded — on schedule.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a
              href="#plans"
              className="whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-sm font-bold text-white shadow-lift transition hover:-translate-y-0.5 hover:bg-brand-800"
            >
              See plans &amp; pricing <ArrowRight size={16} />
            </a>
            <a
              href={whatsappLink("Hello Lux-Wash, I would like to start a laundry subscription.")}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-xl border border-brand-900/10 bg-white px-5 py-3 text-sm font-bold text-brand-900 shadow-card transition hover:border-brand-200 hover:bg-brand-50"
            >
              Chat on WhatsApp
            </a>
          </div>

          <ul className="mt-10 grid gap-3 border-t border-brand-900/8 pt-8 text-sm font-medium text-brand-900/75 sm:grid-cols-3 sm:gap-4">
            {trust.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-leaf-50 text-leaf-600">
                  <Icon size={16} />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        {/* Visual */}
        <div className="relative">
          <div className="absolute -inset-4 -z-0 rounded-[2.5rem] bg-linear-to-br from-brand-100 to-transparent sm:-inset-6" />
          <div className="relative overflow-hidden rounded-[2rem] shadow-lift ring-1 ring-brand-900/5">
            <Image
              src={heroImage}
              alt="Freshly laundered towels folded beside a washing machine"
              placeholder="blur"
              preload
              fetchPriority="high"
              sizes="(min-width: 1024px) 540px, 100vw"
              className="aspect-[4/3.4] h-auto w-full object-cover object-[30%_center] sm:aspect-[16/11]"
            />
            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-brand-900/25 via-transparent to-transparent" />
          </div>

          {/* Floating cards */}
          <div className="absolute -bottom-6 left-4 flex items-center gap-3 rounded-2xl bg-white/95 p-3.5 pr-5 shadow-lift ring-1 ring-brand-900/5 backdrop-blur sm:-left-6">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-700 text-white">
              <CalendarCheck size={20} />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-medium text-brand-900/55">Plans from</p>
              <p className="text-base font-extrabold text-brand-900">
                {naira.format(startingPrice)}
                <span className="text-xs font-semibold text-brand-900/55"> / month</span>
              </p>
            </div>
          </div>

          <div className="absolute -top-4 right-4 hidden items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-bold text-brand-900 shadow-card ring-1 ring-brand-900/5 backdrop-blur sm:flex lg:-right-4">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-leaf-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-leaf-500" />
            </span>
            Based in Durumi, Abuja
          </div>
        </div>
      </div>
    </section>
  );
}
