import Link from "next/link";
import { Check } from "lucide-react";
import { statuses } from "@/lib/site";

const sample = [
  { tag: "LW-000241", item: "White shirt", step: 5 },
  { tag: "LW-000242", item: "Bedsheet", step: 3 },
  { tag: "LW-000243", item: "Trousers", step: 2 },
];

export function TrackPreview() {
  return (
    <section id="track" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-20">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-leaf-600">See your clothes</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-900 sm:text-4xl">
            Know where every item is
          </h2>
          <p className="mt-3 max-w-md text-brand-900/70">
            Each garment gets its own tag code. Log in to your account and follow it from pickup to your door.
          </p>
          <ol className="mt-6 flex flex-wrap gap-2">
            {statuses.map((s) => (
              <li key={s} className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-brand-700 shadow-card">
                {s}
              </li>
            ))}
          </ol>
          <Link href="/signup" className="mt-6 inline-block rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white shadow-card transition hover:bg-brand-800">
            Create your account
          </Link>
        </div>

        <div className="rounded-[2rem] bg-white p-5 shadow-lift sm:p-6" aria-label="Preview of the My Clothes page">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-brand-900">My clothes</h3>
            <span className="rounded-full bg-leaf-50 px-3 py-1 text-xs font-bold text-leaf-600">Standard plan</span>
          </div>
          <ul className="mt-4 space-y-3">
            {sample.map((s) => (
              <li key={s.tag} className="rounded-2xl bg-brand-50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-brand-900">{s.item}</p>
                    <p className="text-xs font-semibold text-brand-900/55">{s.tag}</p>
                  </div>
                  <span className="rounded-full bg-brand-700 px-3 py-1 text-xs font-bold text-white">
                    {statuses[s.step]}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-1" aria-hidden="true">
                  {statuses.map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 flex-1 rounded-full ${i <= s.step ? "bg-leaf-500" : "bg-brand-200"}`}
                    />
                  ))}
                </div>
                {s.step === statuses.length - 1 && (
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-leaf-600">
                    <Check size={14} /> Delivered
                  </p>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-center text-xs text-brand-900/45">Sample data for illustration</p>
        </div>
      </div>
    </section>
  );
}
