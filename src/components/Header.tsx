import { AuthLinks } from "./AuthLinks";
import { Logo } from "./Logo";

const links = [
  { href: "#plans", label: "Plans" },
  { href: "#how", label: "How it works" },
  { href: "#track", label: "Track clothes" },
  { href: "#contact", label: "Contact" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-brand-100/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#top" aria-label="Lux-Wash Abuja home">
          <Logo />
        </a>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm font-semibold text-brand-900/70 transition hover:text-brand-700"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <AuthLinks />
        </div>
      </div>
    </header>
  );
}
