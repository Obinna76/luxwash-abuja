"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOut } from "firebase/auth";
import { Logo } from "./Logo";
import { useAuth } from "./AuthProvider";
import { getFirebaseAuth } from "@/lib/firebase";

export function DashboardHeader() {
  const { profile } = useAuth();
  const router = useRouter();

  async function logout() {
    await signOut(getFirebaseAuth());
    router.replace("/");
  }

  return (
    <header className="border-b border-brand-100/70 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-bold text-brand-900">{profile?.name}</p>
            <p className="text-xs font-semibold capitalize text-brand-900/50">{profile?.role}</p>
          </div>
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-sm font-bold text-brand-700 transition hover:bg-brand-100"
          >
            <LogOut size={16} /> Log out
          </button>
        </div>
      </div>
    </header>
  );
}
