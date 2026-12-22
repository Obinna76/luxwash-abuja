"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { homeFor, type Role } from "@/lib/roles";
import { isFirebaseConfigured } from "@/lib/firebase";
import { ConfigNotice } from "./AuthShell";

export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (profile && !roles.includes(profile.role)) router.replace(homeFor(profile.role));
  }, [loading, user, profile, roles, router]);

  if (!isFirebaseConfigured) return <ConfigNotice />;

  if (loading || !user || !profile || !roles.includes(profile.role)) {
    return (
      <div className="grid min-h-[60vh] place-items-center text-sm font-semibold text-brand-900/60">
        {user && !loading && !profile ? "Setting up your account…" : "Loading…"}
      </div>
    );
  }
  return <>{children}</>;
}
