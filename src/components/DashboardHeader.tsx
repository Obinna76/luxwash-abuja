"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, MessageCircle } from "lucide-react";
import { signOut } from "firebase/auth";
import { Logo } from "./Logo";
import { useAuth } from "./AuthProvider";
import { getFirebaseAuth } from "@/lib/firebase";
import { whatsappLink } from "@/lib/site";

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

export function DashboardHeader({ wide = false }: { wide?: boolean }) {
  const { profile } = useAuth();
  const router = useRouter();

  async function logout() {
    await signOut(getFirebaseAuth());
    router.replace("/");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-brand-900/[0.06] bg-white/90 backdrop-blur">
      <div className={`mx-auto flex h-16 ${wide ? "max-w-7xl" : "max-w-6xl"} items-center justify-between gap-4 px-4 sm:px-6`}>
        <Link href="/" aria-label="Lux-Wash home">
          <Logo size={40} />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {profile?.role === "customer" && (
            <a
              href={whatsappLink(`Hello Lux-Wash, this is ${profile.name}. I need help with my account.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-brand-900/70 transition hover:bg-brand-50 hover:text-brand-900 md:inline-flex"
            >
              <MessageCircle size={16} /> Support
            </a>
          )}
          <div className="hidden h-6 w-px bg-brand-900/10 md:block" />
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-700 text-xs font-bold text-white">
              {initials(profile?.name)}
            </span>
            <div className="hidden leading-tight sm:block">
              <p className="text-sm font-semibold text-brand-900">{profile?.name}</p>
              <p className="text-xs capitalize text-brand-900/50">
                {profile?.role === "customer" ? profile.email : profile?.role}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            aria-label="Log out"
            className="ml-1 inline-flex items-center gap-2 rounded-lg border border-brand-900/10 px-3 py-2 text-sm font-semibold text-brand-900/75 transition hover:bg-brand-50 hover:text-brand-900"
          >
            <LogOut size={16} /> <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
