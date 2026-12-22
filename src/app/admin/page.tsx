"use client";

import { useState } from "react";
import { AdminUsers } from "@/components/AdminUsers";
import { useAllSubscriptions, useDeliveryItems, useOpenPickups, usePendingPayments } from "@/lib/hooks";
import { renewalDue } from "@/lib/subscriptions";
import { DashboardHeader } from "@/components/DashboardHeader";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { AdminSubscriptions } from "@/components/AdminSubscriptions";
import { AdminPlans } from "@/components/AdminPlans";
import { AdminIntake } from "@/components/AdminIntake";
import { AdminItems } from "@/components/AdminItems";
import { AdminReports } from "@/components/AdminReports";
import { AdminPayments } from "@/components/AdminPayments";
import { AdminLogistics } from "@/components/AdminLogistics";

type Tab = "reports" | "payments" | "intake" | "logistics" | "items" | "subscriptions" | "plans" | "users";

const LABELS: Partial<Record<Tab, string>> = {
  logistics: "pickups & deliveries",
  payments: "payments",
  users: "users",
};

/** Red count bubble shown on a tab when something needs attention. */
function Badge({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span
      aria-label={`${n} need attention`}
      className="ml-2 inline-flex min-w-[1.35rem] items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-extrabold leading-5 text-white"
    >
      {n}
    </span>
  );
}

function Content() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";
  const tabs: Tab[] = isAdmin
    ? ["intake", "logistics", "items", "payments", "reports", "subscriptions", "plans", "users"]
    : ["payments", "reports", "subscriptions"];
  const [tab, setTab] = useState<Tab>(tabs[0]);
  const [intakeFor, setIntakeFor] = useState("");

  // Live counts for the red badges.
  const { data: pendingPayments } = usePendingPayments();
  const { data: subs } = useAllSubscriptions();
  const { data: openPickups } = useOpenPickups();
  const { data: deliveries } = useDeliveryItems();
  const counts: Partial<Record<Tab, number>> = {
    payments: pendingPayments.length,
    subscriptions: subs.filter((s) => s.status === "pending" || renewalDue(s)).length,
    logistics: openPickups.length + new Set(deliveries.map((d) => d.customer_id)).size,
  };

  return (
    <>
      <DashboardHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">
          {isAdmin ? "Admin" : "Accountant"} dashboard
        </h1>
        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`inline-flex items-center rounded-full px-5 py-2 text-sm font-bold capitalize ${
                tab === t ? "bg-brand-700 text-white" : "bg-white text-brand-700 shadow-card"
              }`}
            >
              {LABELS[t] ?? t}
              <Badge n={counts[t] ?? 0} />
            </button>
          ))}
        </div>
        {tab === "intake" && isAdmin && <AdminIntake key={intakeFor} initialSearch={intakeFor} />}
        {tab === "logistics" && isAdmin && (
          <AdminLogistics onLogItems={(name) => { setIntakeFor(name); setTab("intake"); }} />
        )}
        {tab === "items" && isAdmin && <AdminItems />}
        {tab === "payments" && <AdminPayments />}
        {tab === "reports" && profile && <AdminReports role={profile.role as "admin" | "accountant"} />}
        {tab === "subscriptions" && <AdminSubscriptions canEdit={isAdmin} />}
        {tab === "plans" && isAdmin && <AdminPlans />}
        {tab === "users" && isAdmin && <AdminUsers />}
      </main>
    </>
  );
}

export default function AdminPage() {
  return (
    <RequireRole roles={["admin", "accountant"]}>
      <Content />
    </RequireRole>
  );
}
