import Link from "next/link";
import { Check, MessageCircle } from "lucide-react";
import { naira, plans, whatsappLink } from "@/lib/site";

export function Plans() {
  return (
    <section id="plans" className="border-t border-brand-900/[0.04] bg-[#f6f8fc] py-14 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-leaf-600">Subscription plans</p>
          <h2 className="mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight text-brand-900 sm:text-4xl">
            Simple monthly pricing
          </h2>
          <p className="mt-3 text-brand-900/65">
            One fixed price with a weekly item allowance. Pickup and delivery are always included.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3 md:items-stretch lg:mt-14">
          {plans.map((p) => {
            const featured = !!p.popular;
            return (
              <article
                key={p.id}
                className={`relative flex flex-col rounded-2xl border bg-white p-6 sm:p-7 ${
                  featured ? "border-brand-500 shadow-lift ring-1 ring-brand-500" : "border-brand-900/[0.08] shadow-card"
                }`}
              >
                {featured && (
                  <span className="absolute -top-2.5 left-5 rounded-full bg-brand-700 px-2 py-0.5 text-[10px] leading-4 font-bold uppercase tracking-wide text-white">
                    Most popular
                  </span>
                )}

                <h3 className="text-lg font-bold text-brand-900">{p.name}</h3>
                <p className="mt-1 text-sm text-brand-900/55">{p.blurb}</p>

                <p className="mt-6 flex items-baseline gap-1">
                  <span className="text-[2.25rem] font-extrabold leading-none tracking-tight text-brand-900">{naira(p.price)}</span>
                  <span className="text-sm font-medium text-brand-900/50">/ month</span>
                </p>
                <p className="mt-2 inline-flex w-fit rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                  {p.itemsMin}–{p.itemsMax} items per week
                </p>

                <ul className="mt-6 space-y-3 border-t border-brand-900/[0.06] pt-6 text-sm">
                  {p.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-3 text-brand-900/80">
                      <Check size={17} className="mt-0.5 shrink-0 text-leaf-600" strokeWidth={2.5} />
                      {perk}
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-8">
                  <Link
                    href="/signup"
                    className={`whitespace-nowrap flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                      featured
                        ? "bg-brand-700 text-white shadow-sm hover:bg-brand-800"
                        : "border border-brand-900/10 bg-white text-brand-900 hover:bg-brand-50"
                    }`}
                  >
                    Choose {p.name}
                  </Link>
                  <a
                    href={whatsappLink(`Hello Lux-Wash, I have a question about the ${p.name} plan.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-brand-900/50 transition hover:text-brand-700"
                  >
                    <MessageCircle size={14} /> Ask a question
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-center text-sm text-brand-900/55">
          Going over your weekly items? We&apos;ll invite you to move to a larger plan.
        </p>
      </div>
    </section>
  );
}
