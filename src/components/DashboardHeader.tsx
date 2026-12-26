"use client";

import Link from "next/link";
import { Check, Menu } from "lucide-react";
import { InstallButton } from "./InstallButton";
import { Avatar } from "./Avatar";
import { useAuth } from "./AuthProvider";

export { initials } from "./Avatar";

/**
 * The single top bar of the staff workspace: menu button, page title, and the
 * profile picture with a verified badge (like a verified account on Facebook).
 * Customers get CustomerHeader instead.
 */
export function DashboardHeader({
  title,
  onMenu,
  menuOpen = false,
  wide = false,
}: {
  title: string;
  onMenu: () => void;
  menuOpen?: boolean;
  wide?: boolean;
}) {
  const { user, profile } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-[#f6f8fc] pt-[calc(env(safe-area-inset-top)+0.5rem)] text-brand-900 shadow-[0_8px_24px_-16px_rgb(11_27_63/0.25)]">
      <div className={`relative top-1.5 mx-auto flex h-16 ${wide ? "max-w-7xl" : "max-w-6xl"} items-center gap-3 px-4 sm:px-6`}>
        <button
          onClick={onMenu}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 transition hover:bg-brand-100"
        >
          <Menu size={20} />
        </button>

        <p className="min-w-0 flex-1 truncate text-base font-bold text-brand-900">{title}</p>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <InstallButton />
          <Link
            href="/account"
            aria-label="My profile"
            className="group flex items-center gap-3 rounded-full p-0.5 transition hover:bg-brand-50 sm:rounded-xl sm:py-1 sm:pl-1 sm:pr-2"
          >
            <span className="relative inline-flex shrink-0">
              <Avatar uid={user?.uid} name={profile?.name} size={40} className="ring-brand-100" />
              <span
                title="Verified staff"
                className="absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full bg-brand-700 ring-2 ring-white"
              >
                <Check size={10} strokeWidth={3.5} className="text-white" aria-hidden="true" />
              </span>
            </span>
            <span className="hidden leading-tight sm:block">
              <span className="block text-sm font-semibold text-brand-900">{profile?.name}</span>
              <span className="block text-xs capitalize text-brand-900/50">{profile?.role}</span>
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
