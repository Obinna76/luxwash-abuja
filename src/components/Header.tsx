import { AuthLinks } from "./AuthLinks";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";

export const navLinks = [
  { href: "#plans", label: "Plans" },
  { href: "#how", label: "How it works" },
  { href: "#track", label: "Track clothes" },
  { href: "#contact", label: "Contact" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-brand-900/[0.06] bg-white/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="#top" aria-label="Lux-Wash Abuja home">
          <Logo size={42} />
        </a>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} className="text-sm font-semibold text-brand-900/70 transition hover:text-brand-700">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <AuthLinks />
          <MobileMenu links={navLinks} />
        </div>
      </div>
    </header>
  );
}
