import { PackageCheck, Shirt, Truck } from "lucide-react";
import { steps } from "@/lib/site";

const stepIcons = [Truck, Shirt, PackageCheck];

export function HowItWorks() {
  return (
    <section id="how" className="bg-white py-12 lg:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="text-sm font-bold uppercase tracking-widest text-leaf-600">How it works</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-900 sm:text-4xl">
          Laundry day, handled
        </h2>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => {
            const Icon = stepIcons[i];
            return (
              <div key={s.title} className="relative rounded-3xl bg-brand-50 p-6 sm:p-7">
                <span className="absolute right-6 top-5 text-5xl font-extrabold text-brand-200/70">{i + 1}</span>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-700 text-white shadow-card">
                  <Icon size={24} />
                </span>
                <h3 className="mt-5 text-lg font-extrabold text-brand-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-brand-900/70">{s.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
