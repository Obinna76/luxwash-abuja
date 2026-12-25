import Link from "next/link";
import { ArrowRight, Check, Shirt } from "lucide-react";
import { statuses } from "@/lib/site";

const sample = [
  { tag: "LW-000241", item: "White shirt", step: 5 },
  { tag: "LW-000242", item: "Bedsheet", step: 3 },
  { tag: "LW-000243", item: "Trousers", step: 2 },
];

const tone = (step: number) =>
  step === statuses.length - 1
    ? "bg-leaf-50 text-leaf-600 ring-leaf-500/20"
    : step >= 3
      ? "bg-amber-50 text-amber-700 ring-amber-500/20"
      : "bg-brand-50 text-brand-700 ring-brand-500/20";

export function TrackPreview() {
  return (
    <section id="track" className="border-t border-brand-900/[0.04] bg-[#f6f8fc] py-14 lg:py-24">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-leaf-600">Live tracking</p>
          <h2 className="mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight text-brand-900 sm:text-4xl">
            Know where every item is
          </h2>
          <p className="mt-3 max-w-md text-brand-900/65">
            Each garment gets its own tag code. Log in to follow it through every stage, from pickup to your door.
          </p>
          <ol className="mt-6 grid max-w-md grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3">
            {statuses.map((s, i) => (
              <li key={s} className="flex items-center gap-2 text-sm text-brand-900/75">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-700 text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
          <Link
            href="/signup"
            className="whitespace-nowrap mt-8 inline-flex items-center gap-2 rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800"
          >
            Create your account <ArrowRight size={16} />
          </Link>
        </div>

        <div
          className="rounded-2xl border border-brand-900/[0.06] bg-white shadow-lift"
          aria-label="Preview of the My clothes page"
        >
          <div className="flex items-center justify-between border-b border-brand-900/[0.06] px-5 py-4">
            <p className="text-[15px] font-bold text-brand-900">My clothes</p>
            <span className="rounded-full bg-leaf-50 px-2 py-0.5 text-[10px] leading-4 font-semibold text-leaf-600 ring-1 ring-inset ring-leaf-500/20">
              Standard plan
            </span>
          </div>
          <ul className="divide-y divide-brand-900/[0.06]">
            {sample.map((s) => (
              <li key={s.tag} className="px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                      <Shirt size={17} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-brand-900">{s.item}</p>
                      <p className="font-mono text-xs text-brand-900/50">{s.tag}</p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] leading-4 font-semibold ring-1 ring-inset ${tone(s.step)}`}
                  >
                    {s.step === statuses.length - 1 && <Check size={10} strokeWidth={3} />}
                    {statuses[s.step]}
                  </span>
                </div>
                <div className="mt-3 flex gap-1 pl-12" aria-hidden="true">
                  {statuses.map((_, i) => (
                    <span key={i} className={`h-1 flex-1 rounded-full ${i <= s.step ? "bg-leaf-500" : "bg-brand-100"}`} />
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <p className="border-t border-brand-900/[0.06] py-3 text-center text-xs text-brand-900/40">
            Sample data for illustration
          </p>
        </div>
      </div>
    </section>
  );
}
