"use client";

import { useEffect, useState } from "react";
import { Menu, MessageCircle, X } from "lucide-react";
import { whatsappLink } from "@/lib/site";

/** Hamburger menu for small screens. */
export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="grid h-10 w-10 place-items-center rounded-lg text-brand-900 transition hover:bg-brand-50"
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 top-[calc(4.5rem+env(safe-area-inset-top))] z-40 bg-brand-900/30 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <nav
            id="mobile-menu"
            aria-label="Mobile"
            className="fixed inset-x-0 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 border-b border-brand-900/[0.06] bg-white px-4 pb-5 pt-2 shadow-lift"
          >
            <ul className="divide-y divide-brand-900/[0.06]">
              {links.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="block py-3.5 text-base font-semibold text-brand-900 transition hover:text-brand-700"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <a
              href={whatsappLink("Hello Lux-Wash, I would like to start a laundry subscription.")}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap mt-3 flex items-center justify-center gap-2 rounded-lg border border-brand-900/10 px-4 py-2.5 text-sm font-semibold text-brand-900 transition hover:bg-brand-50"
            >
              <MessageCircle size={16} /> Chat on WhatsApp
            </a>
          </nav>
        </>
      )}
    </div>
  );
}
