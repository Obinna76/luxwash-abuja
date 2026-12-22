import { PackageCheck, Shirt, Truck } from "lucide-react";
import { steps } from "@/lib/site";

const stepIcons = [Truck, Shirt, PackageCheck];

export function HowItWorks() {
  return (
    <section id="how" className="bg-white py-14 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-leaf-600">How it works</p>
          <h2 className="mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight text-brand-900 sm:text-4xl">
            Laundry day, handled in three steps
          </h2>
        </div>

        <ol className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6 lg:mt-14">
          {steps.map((s, i) => {
            const Icon = stepIcons[i];
            return (
              <li
                key={s.title}
                className="flex gap-4 rounded-2xl border border-brand-900/[0.06] bg-[#f8faff] p-5 md:flex-col md:p-7"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-700 text-white shadow-sm">
                  <Icon size={20} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-brand-700">Step {i + 1}</p>
                  <h3 className="mt-0.5 text-base font-bold text-brand-900 md:text-lg">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-brand-900/65">{s.text}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
