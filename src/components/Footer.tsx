import { Logo } from "./Logo";
import { business } from "@/lib/site";

export function Footer() {
  return (
    <footer className="bg-brand-900 pb-28 pt-10 text-white md:pb-10">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:px-6 md:flex-row md:items-center">
        <Logo light />
        <p className="text-sm text-white/60">
          {business.tagline} © 2026 {business.name}
        </p>
      </div>
    </footer>
  );
}
