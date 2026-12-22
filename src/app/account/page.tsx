"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "firebase/auth";
import { ChevronLeft, Loader2, LogOut, Mail, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { PhotoUploader } from "@/components/PhotoUploader";
import { ProfileCard } from "@/components/ProfileCard";
import { PasswordCard } from "@/components/PasswordCard";
import { Badge, Card, CardHeader } from "@/components/dashboard/ui";
import { getFirebaseAuth } from "@/lib/firebase";
import { homeFor } from "@/lib/roles";

/** Top bar for the profile page: glass iOS-style back button, centred title, avatar. */
function AccountHeader({ backHref, name, uid }: { backHref: string; name: string; uid: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-brand-900/[0.06] bg-[#f6f8fc]/75 backdrop-blur-xl">
      <div className="relative mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
        <Link
          href={backHref}
          aria-label="Back"
          className="grid h-10 w-10 place-items-center rounded-full border border-white/70 bg-white/55 text-brand-700 shadow-[0_2px_10px_rgb(11_27_63/0.08)] backdrop-blur-xl transition hover:bg-white/80 active:scale-95"
        >
          <ChevronLeft size={22} strokeWidth={2.4} />
        </Link>
        <h1 className="pointer-events-none absolute inset-x-0 text-center text-[17px] font-semibold tracking-tight text-brand-900">
          My profile
        </h1>
        <Avatar uid={uid} name={name} size={36} className="ring-brand-100" />
      </div>
    </header>
  );
}

const roleName = { customer: "Customer", admin: "Administrator", accountant: "Accountant" } as const;

function Content() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  if (!user || !profile) return null;
  const isStaff = profile.role !== "customer";
  const joined = user.metadata.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString("en-NG", { month: "long", year: "numeric" })
    : null;

  async function logout() {
    setLeaving(true);
    await signOut(getFirebaseAuth());
    router.replace("/");
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <AccountHeader backHref={homeFor(profile.role)} name={profile.name} uid={user.uid} />
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">

        {/* Identity */}
        <Card className="overflow-hidden">
          <div className="h-20 bg-linear-to-r from-brand-700 to-brand-900 sm:h-24" />
          <div className="-mt-12 px-5 pb-6 sm:px-8">
            <PhotoUploader uid={user.uid} name={profile.name} />
            <div className="mt-5 flex flex-col items-center gap-2 border-t border-brand-900/[0.06] pt-5 text-center sm:flex-row sm:justify-between sm:text-left">
              <div className="min-w-0">
                <p className="truncate text-lg font-bold text-brand-900">{profile.name}</p>
                <p className="flex items-center justify-center gap-1.5 truncate text-sm text-brand-900/55 sm:justify-start">
                  <Mail size={14} /> {profile.email}
                </p>
              </div>
              <div className="flex flex-col items-center gap-1 sm:items-end">
                <Badge tone={isStaff ? "blue" : "green"}>{roleName[profile.role]}</Badge>
                {joined && <p className="text-xs text-brand-900/45">Member since {joined}</p>}
              </div>
            </div>
          </div>
        </Card>

        <ProfileCard uid={user.uid} profile={profile} />
        <PasswordCard user={user} />

        {/* Session */}
        <Card>
          <CardHeader icon={ShieldCheck} title="Sign out" subtitle="End your session on this device" />
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-sm text-brand-900/60">You&apos;ll need your email and password to log in again.</p>
            <button
              onClick={logout}
              disabled={leaving}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              {leaving ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />} Log out
            </button>
          </div>
        </Card>
      </main>
    </div>
  );
}

export default function AccountPage() {
  return (
    <RequireRole roles={["customer", "admin", "accountant"]}>
      <Content />
    </RequireRole>
  );
}
