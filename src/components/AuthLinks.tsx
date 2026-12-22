"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { homeFor } from "@/lib/roles";

export function AuthLinks() {
  const { user, profile } = useAuth();

  if (user && profile) {
    return (
      <Link
        href={homeFor(profile.role)}
        className="rounded-full bg-brand-700 px-5 py-2.5 text-sm font-bold text-white shadow-card transition hover:bg-brand-800"
      >
        My account
      </Link>
    );
  }
  return (
    <>
      <Link href="/login" className="rounded-full px-4 py-2.5 text-sm font-bold text-brand-700 transition hover:bg-brand-50">
        Log in
      </Link>
      <Link
        href="/signup"
        className="hidden items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-bold text-white shadow-card transition hover:bg-brand-800 md:inline-flex"
      >
        Sign up
      </Link>
    </>
  );
}
