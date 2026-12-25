"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { homeFor } from "@/lib/roles";

const primary =
  "whitespace-nowrap inline-flex items-center rounded-lg bg-brand-700 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800";

export function AuthLinks() {
  const { user, profile } = useAuth();

  if (user && profile) {
    return (
      <Link href={homeFor(profile.role)} className={primary}>
        My account
      </Link>
    );
  }
  return (
    <>
      <Link
        href="/login"
        className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-semibold text-brand-900/75 transition hover:bg-brand-50 hover:text-brand-900"
      >
        Log in
      </Link>
      <Link href="/signup" className={primary}>
        Sign up
      </Link>
    </>
  );
}
