import { Landmark, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { business, whatsappLink } from "@/lib/site";

export function Contact() {
  const rows = [
    { Icon: MapPin, label: "Visit us", value: business.address, href: undefined },
    { Icon: Phone, label: "Call", value: business.phoneDisplay, href: `tel:${business.phoneTel}` },
    { Icon: Mail, label: "Email", value: business.email, href: `mailto:${business.email}` },
  ];
  return (
    <section id="contact" className="bg-white py-14 lg:py-24">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 px-4 sm:px-6 lg:grid-cols-5 lg:gap-6">
        <div className="relative overflow-hidden rounded-2xl bg-brand-900 p-6 text-white shadow-lift sm:p-10 lg:col-span-3">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand-700/40 blur-3xl" />
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-leaf-400">Get in touch</p>
            <h2 className="mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-3xl">
              Ready for fresh laundry?
            </h2>
            <p className="mt-2 max-w-md text-white/65">Message us to choose a plan and book your first pickup.</p>
            <ul className="mt-8 space-y-5">
              {rows.map(({ Icon, label, value, href }) => (
                <li key={label} className="flex items-start gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/10 text-leaf-400 ring-1 ring-inset ring-white/10">
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white/50">{label}</p>
                    {href ? (
                      <a href={href} className="break-words font-semibold transition hover:text-leaf-400">
                        {value}
                      </a>
                    ) : (
                      <p className="font-semibold">{value}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <a
              href={whatsappLink("Hello Lux-Wash, I would like to start a laundry subscription.")}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap mt-8 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-leaf-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-leaf-600 sm:w-auto"
            >
              <MessageCircle size={18} /> Chat on WhatsApp
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-brand-900/[0.06] bg-[#f8faff] p-6 sm:p-8 lg:col-span-2">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-white text-brand-700 shadow-sm ring-1 ring-inset ring-brand-900/[0.06]">
            <Landmark size={18} />
          </span>
          <h3 className="mt-4 text-lg font-bold text-brand-900">Pay by bank transfer</h3>
          <p className="mt-1 text-sm text-brand-900/55">Transfer your plan amount to the account below.</p>
          <dl className="mt-6 space-y-4 text-sm">
            <div>
              <dt className="text-xs font-medium text-brand-900/50">Account number</dt>
              <dd className="mt-0.5 text-2xl font-extrabold tracking-wider text-brand-900 tabular-nums">
                {business.bank.accountNumber}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-brand-900/[0.06] pt-4">
              <div>
                <dt className="text-xs font-medium text-brand-900/50">Bank</dt>
                <dd className="mt-0.5 font-semibold text-brand-900">{business.bank.bankName}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-900/50">Account name</dt>
                <dd className="mt-0.5 font-semibold text-brand-900">{business.bank.accountName}</dd>
              </div>
            </div>
          </dl>
          <p className="mt-6 rounded-lg bg-white p-3 text-xs leading-relaxed text-brand-900/60 ring-1 ring-inset ring-brand-900/[0.06]">
            After paying, send your proof of payment on WhatsApp so we can activate your plan.
          </p>
        </div>
      </div>
    </section>
  );
}
