"use client";

import { IssuesCard } from "@/components/IssuesCard";
import { MyClothes } from "@/components/MyClothes";
import { SubPageHeader } from "@/components/SubPageHeader";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { homeFor } from "@/lib/roles";

function Content() {
  const { user, profile } = useAuth();
  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <SubPageHeader title="My clothes" backHref={homeFor(profile?.role ?? "customer")} />
      <main className="mx-auto w-full max-w-4xl space-y-5 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
        {user && <IssuesCard uid={user.uid} />}
        {user && <MyClothes uid={user.uid} />}
      </main>
    </div>
  );
}

export default function ClothesPage() {
  return (
    <RequireRole roles={["customer"]}>
      <Content />
    </RequireRole>
  );
}
