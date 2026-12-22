import { Home, MapPin, Phone, Tag } from "lucide-react";

const items = [
  { href: "#top", label: "Home", Icon: Home, active: true },
  { href: "#plans", label: "Plans", Icon: Tag },
  { href: "#track", label: "Track", Icon: MapPin },
  { href: "#contact", label: "Contact", Icon: Phone },
];

// Mobile-only tab bar, mirroring the app-style reference design.
export function BottomNav() {
  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-brand-100 bg-white/95 px-2 py-2 shadow-lift backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-4">
        {items.map(({ href, label, Icon, active }) => (
          <li key={label}>
            <a
              href={href}
              className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold ${
                active ? "text-brand-700" : "text-brand-900/55"
              }`}
            >
              <Icon size={22} />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
