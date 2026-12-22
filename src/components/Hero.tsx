import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { whatsappLink } from "@/lib/site";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-white via-brand-50 to-transparent" />
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6 lg:pb-16 lg:pt-10">
        <div className="overflow-hidden rounded-[2rem] shadow-lift ring-1 ring-brand-900/5">
          <Image
            src="/hero.jpg"
            alt="Lux-Wash Abuja. Fresh. Folded. Delivered. Laundry plans for busy homes across Abuja: we pick up, we wash, we deliver."
            width={1600}
            height={818}
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="h-auto w-full"
          />
        </div>

        <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-3">
            <a
              href="#plans"
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-sm font-bold text-white shadow-card transition hover:-translate-y-0.5 hover:bg-brand-800"
            >
              View plans <ArrowRight size={16} />
            </a>
            <a
              href={whatsappLink("Hello Lux-Wash, I would like to start a laundry subscription.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-6 py-3.5 text-sm font-bold text-brand-700 transition hover:bg-brand-50"
            >
              Chat on WhatsApp
            </a>
          </div>
          <p className="text-sm font-semibold text-brand-900/60">Free pickup &amp; delivery · Every item tagged &amp; tracked</p>
        </div>
      </div>
    </section>
  );
}
