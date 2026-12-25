import { Headphones, MessageCircle, Phone } from "lucide-react";
import { business, whatsappLink } from "@/lib/site";

export function SupportCard({ name }: { name?: string }) {
  return (
    <section className="overflow-hidden rounded-2xl bg-linear-to-br from-brand-700 to-brand-900 p-5 text-white shadow-lift sm:p-6">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/15">
        <Headphones size={18} />
      </span>
      <h2 className="mt-4 text-[15px] font-bold">Need a hand?</h2>
      <p className="mt-1 text-sm text-white/70">Questions about a pickup, an item or a payment? Our team is a message away.</p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <a
          href={whatsappLink(`Hello Lux-Wash${name ? `, this is ${name}` : ""}. I need some help.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-brand-900 transition hover:bg-brand-50"
        >
          <MessageCircle size={16} /> WhatsApp
        </a>
        <a
          href={`tel:${business.phoneTel}`}
          className="whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-lg border border-white/25 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
        >
          <Phone size={16} /> {business.phoneDisplay}
        </a>
      </div>
    </section>
  );
}
