import { Landmark, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { business, whatsappLink } from "@/lib/site";

export function Contact() {
  const rows = [
    { Icon: MapPin, label: "Visit us", value: business.address, href: undefined },
    { Icon: Phone, label: "Call", value: business.phoneDisplay, href: `tel:${business.phoneTel}` },
    { Icon: Mail, label: "Email", value: business.email, href: `mailto:${business.email}` },
  ];
  return (
    <section id="contact" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:pb-24">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="rounded-[2rem] bg-brand-900 p-6 text-white shadow-lift sm:p-8 lg:col-span-3">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Ready for fresh laundry?</h2>
          <p className="mt-2 max-w-md text-white/70">
            Message us to choose a plan and book your first pickup.
          </p>
          <ul className="mt-6 space-y-4">
            {rows.map(({ Icon, label, value, href }) => (
              <li key={label} className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-leaf-400">
                  <Icon size={20} />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-white/50">{label}</p>
                  {href ? (
                    <a href={href} className="font-semibold hover:text-leaf-400">{value}</a>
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
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-leaf-500 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-leaf-600"
          >
            <MessageCircle size={18} /> Chat on WhatsApp
          </a>
        </div>

        <div className="rounded-[2rem] bg-white p-6 shadow-card sm:p-8 lg:col-span-2">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-leaf-50 text-leaf-600">
            <Landmark size={24} />
          </span>
          <h3 className="mt-4 text-lg font-extrabold text-brand-900">Pay by bank transfer</h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-brand-900/45">Account name</dt>
              <dd className="font-bold text-brand-900">{business.bank.accountName}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-brand-900/45">Account number</dt>
              <dd className="text-2xl font-extrabold tracking-wider text-brand-700">{business.bank.accountNumber}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-brand-900/45">Bank</dt>
              <dd className="font-bold text-brand-900">{business.bank.bankName}</dd>
            </div>
          </dl>
          <p className="mt-5 text-xs text-brand-900/55">
            After paying, send your proof of payment on WhatsApp so we can activate your plan.
          </p>
        </div>
      </div>
    </section>
  );
}
