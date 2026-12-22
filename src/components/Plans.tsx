import Link from "next/link";
import { Check, Shirt, WashingMachine, Sparkles } from "lucide-react";
import { naira, plans, whatsappLink } from "@/lib/site";

const icons = {
  basic: Shirt,
  standard: WashingMachine,
  premium: Sparkles,
} as const;

export function Plans() {
  return (
    <section id="plans" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-20">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-leaf-600">Subscription plans</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-900 sm:text-4xl">
            Pick the plan that fits your home
          </h2>
          <p className="mt-2 max-w-xl text-brand-900/70">
            One simple monthly price. Your weekly item allowance, with pickup and delivery included.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3 md:items-stretch">
        {plans.map((p) => {
          const Icon = icons[p.id];
          const featured = !!p.popular;
          return (
            <article
              key={p.id}
              className={`relative flex flex-col rounded-3xl p-6 transition hover:-translate-y-1 sm:p-7 ${
                featured
                  ? "bg-gradient-to-b from-brand-700 to-brand-900 text-white shadow-lift md:-my-3"
                  : "bg-white text-brand-900 shadow-card hover:shadow-lift"
              }`}
            >
              {featured && (
                <span className="absolute -top-3 left-6 rounded-full bg-leaf-500 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-card">
                  Most popular
                </span>
              )}

              <div className="flex items-center gap-3">
                <span
                  className={`grid h-12 w-12 place-items-center rounded-2xl ${
                    featured ? "bg-white/15 text-white" : "bg-leaf-50 text-leaf-600"
                  }`}
                >
                  <Icon size={24} />
                </span>
                <h3 className="text-xl font-extrabold">{p.name}</h3>
              </div>

              <p className={`mt-4 text-sm ${featured ? "text-white/75" : "text-brand-900/65"}`}>{p.blurb}</p>

              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold tracking-tight">{naira(p.price)}</span>
                <span className={`text-sm font-semibold ${featured ? "text-white/70" : "text-brand-900/55"}`}>
                  / month
                </span>
              </p>
              <p className={`mt-1 text-sm font-semibold ${featured ? "text-leaf-400" : "text-brand-700"}`}>
                {p.itemsMin}–{p.itemsMax} items / week
              </p>

              <ul className="mt-6 space-y-3 text-sm">
                {p.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                        featured ? "bg-leaf-500 text-white" : "bg-leaf-50 text-leaf-600"
                      }`}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span className={featured ? "text-white/90" : "text-brand-900/80"}>{perk}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/signup"
                className={`mt-8 inline-flex items-center justify-center rounded-full px-6 py-3.5 text-sm font-bold transition ${
                  featured
                    ? "bg-white text-brand-700 hover:bg-brand-50"
                    : "bg-brand-700 text-white hover:bg-brand-800"
                }`}
              >
                Choose {p.name}
              </Link>
              <a
                href={whatsappLink(`Hello Lux-Wash, I have a question about the ${p.name} plan.`)}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-3 text-center text-xs font-bold ${featured ? "text-white/70 hover:text-white" : "text-brand-900/55 hover:text-brand-700"}`}
              >
                Ask on WhatsApp
              </a>
            </article>
          );
        })}
      </div>

      <p className="mt-6 text-center text-sm text-brand-900/60">
        Going over your weekly items? We&apos;ll invite you to start a larger plan.
      </p>
    </section>
  );
}
