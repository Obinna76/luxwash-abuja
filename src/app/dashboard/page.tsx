"use client";

import { useState } from "react";
import { DashboardHeader } from "@/components/DashboardHeader";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { MyClothes } from "@/components/MyClothes";
import { PaymentSection } from "@/components/PaymentSection";
import { PickupSection } from "@/components/PickupSection";
import { PlanPicker } from "@/components/PlanPicker";
import { SubscriptionCard } from "@/components/SubscriptionCard";
import { useMySubscriptions } from "@/lib/hooks";
import { isLive, itemsUsed, renewalDue } from "@/lib/subscriptions";

function Content() {
  const { user, profile } = useAuth();
  const { data: subs, loading } = useMySubscriptions(user?.uid);
  const [choosing, setChoosing] = useState(false);

  const live = subs.filter(isLive);
  const current = live.find((s) => s.status !== "pending") ?? live[0];
  const waiting = live.find((s) => s.status === "pending" && s.id !== current?.id);
  const over = current ? itemsUsed(current) > current.max_items : false;
  const payable = waiting ?? (current && (current.status === "pending" || renewalDue(current)) ? current : null);
  const showPicker = !loading && (live.length === 0 || (choosing && !waiting));

  return (
    <>
      <DashboardHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Hi, {profile?.name.split(" ")[0]} 👋</h1>
          <p className="mt-1 text-brand-900/60">Manage your laundry plan here.</p>
        </div>

        {loading && <p className="text-sm text-brand-900/60">Loading…</p>}

        {current && <SubscriptionCard sub={current} onUpgrade={over && !waiting ? () => setChoosing(true) : undefined} />}

        {waiting && (
          <div className="rounded-3xl bg-amber-50 p-5 text-sm text-amber-900">
            <p className="font-bold">New plan requested: {waiting.plan_name}</p>
            <p className="mt-1">It will replace your current plan once payment is confirmed.</p>
          </div>
        )}

        {showPicker && (
          <div>
            <h2 className="mb-4 text-lg font-extrabold text-brand-900">
              {live.length === 0 ? "Choose a plan to get started" : "Choose your new plan"}
            </h2>
            <PlanPicker onDone={() => setChoosing(false)} />
          </div>
        )}

        {current && !showPicker && !waiting && (
          <button onClick={() => setChoosing(true)} className="text-sm font-bold text-brand-700 underline">
            Change my plan
          </button>
        )}

        {user && <PaymentSection uid={user.uid} payable={payable} />}

        {user && profile && current?.status === "active" && (
          <PickupSection uid={user.uid} profile={profile} subscriptionId={current.id} />
        )}

        {user && <MyClothes uid={user.uid} />}
      </main>
    </>
  );
}

export default function DashboardPage() {
  return (
    <RequireRole roles={["customer"]}>
      <Content />
    </RequireRole>
  );
}
