import Link from "next/link";
import { Logo } from "./Logo";
import { business, whatsappLink } from "@/lib/site";

const explore = [
  { href: "#plans", label: "Plans & pricing" },
  { href: "#how", label: "How it works" },
  { href: "#track", label: "Track clothes" },
  { href: "#contact", label: "Contact" },
];

export function Footer() {
  return (
    <footer className="bg-brand-900 pb-28 pt-14 text-white md:pb-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          <div className="col-span-2">
            <span className="inline-flex rounded-xl bg-white p-1.5">
              <Logo size={40} />
            </span>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
              Monthly laundry subscriptions for busy homes across Abuja. {business.tagline}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white/40">Explore</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {explore.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="text-white/70 transition hover:text-white">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white/40">Account</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/login" className="text-white/70 transition hover:text-white">Log in</Link>
              </li>
              <li>
                <Link href="/signup" className="text-white/70 transition hover:text-white">Create account</Link>
              </li>
              <li>
                <a href={`tel:${business.phoneTel}`} className="text-white/70 transition hover:text-white">{business.phoneDisplay}</a>
              </li>
              <li>
                <a href={whatsappLink("Hello Lux-Wash")} target="_blank" rel="noopener noreferrer" className="text-white/70 transition hover:text-white">
                  WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 border-t border-white/10 pt-6 text-xs text-white/45">
          © 2026 {business.name}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
