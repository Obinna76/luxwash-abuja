"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Logo } from "./Logo";
import { InstallButton } from "./InstallButton";
import { Avatar } from "./Avatar";
import { useAuth } from "./AuthProvider";

export { initials } from "./Avatar";

/** Top bar of the staff workspace. Customers get CustomerHeader instead. */
export function DashboardHeader({ wide = false }: { wide?: boolean }) {
  const { user, profile } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-brand-900/[0.06] bg-white/90 backdrop-blur">
      <div className={`mx-auto flex h-16 ${wide ? "max-w-7xl" : "max-w-6xl"} items-center justify-between gap-4 px-4 sm:px-6`}>
        <Link href="/admin" aria-label="Go to dashboard">
          <Logo size={40} />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <InstallButton />
          <Link
            href="/account"
            aria-label="My profile"
            className="group flex items-center gap-3 rounded-full p-0.5 transition hover:bg-brand-50 sm:rounded-xl sm:py-1 sm:pl-1 sm:pr-2"
          >
            <Avatar uid={user?.uid} name={profile?.name} size={38} className="ring-brand-100" />
            <span className="hidden leading-tight sm:block">
              <span className="block text-sm font-semibold text-brand-900">{profile?.name}</span>
              <span className="block text-xs capitalize text-brand-900/50">
                {profile?.role}
              </span>
            </span>
            <ChevronRight size={16} className="hidden text-brand-900/30 transition group-hover:translate-x-0.5 sm:block" />
          </Link>
        </div>
      </div>
    </header>
  );
}
