"use client";

import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  Layers,
  PackagePlus,
  Repeat,
  Shirt,
  Truck,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";
import { AdminUsers } from "@/components/AdminUsers";
import { useAllIssues, useAllSubscriptions, useDeliveryItems, useOpenPickups, usePendingPayments, useSupportThreads } from "@/lib/hooks";
import { renewalDue } from "@/lib/subscriptions";
import { DashboardHeader } from "@/components/DashboardHeader";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { AdminIssues } from "@/components/AdminIssues";
import { AdminSupport } from "@/components/AdminSupport";
import { AdminOverview } from "@/components/AdminOverview";
import { AdminSubscriptions } from "@/components/AdminSubscriptions";
import { AdminPlans } from "@/components/AdminPlans";
import { AdminPromotions } from "@/components/AdminPromotions";
import { AdminIntake } from "@/components/AdminIntake";
import { AdminItems } from "@/components/AdminItems";
import { AdminReports } from "@/components/AdminReports";
import { AdminPayments } from "@/components/AdminPayments";
import { AdminLogistics } from "@/components/AdminLogistics";

type Tab = "overview" | "problems" | "support" | "reports" | "payments" | "intake" | "logistics" | "items" | "subscriptions" | "plans" | "promotions" | "users";

const META: Record<Tab, { label: string; icon: LucideIcon; title: string; description: string }> = {
  overview: { label: "Overview", icon: LayoutDashboard, title: "Overview", description: "What needs your attention today." },
  intake: { label: "Log items", icon: PackagePlus, title: "Log collected items", description: "Record clothes collected from a customer and generate tags." },
  logistics: { label: "Pickups & deliveries", icon: Truck, title: "Pickups & deliveries", description: "Collections to make and clean laundry to return." },
  problems: { label: "Problem reports", icon: TriangleAlert, title: "Problem reports", description: "Raise a problem with a customer's clothes, attach photos, and follow the conversation." },
  support: { label: "Support chat", icon: MessageSquare, title: "Support chat", description: "Customer messages. Threads waiting for a reply are shown first." },
  items: { label: "Items", icon: Shirt, title: "Items", description: "Track and update the status of every tagged item." },
  payments: { label: "Payments", icon: CreditCard, title: "Payments", description: "Confirm transfers and record payments." },
  reports: { label: "Reports", icon: BarChart3, title: "Reports", description: "Revenue, activity and customers at a glance." },
  subscriptions: { label: "Subscriptions", icon: Repeat, title: "Subscriptions", description: "Activate, pause and end customer plans." },
  plans: { label: "Plans & pricing", icon: Layers, title: "Plans & pricing", description: "Set prices and weekly item limits." },
  promotions: { label: "Promotions", icon: Megaphone, title: "Promotions", description: "Offers shown to customers in the banner and on the Promotions page." },
  users: { label: "Users", icon: Users, title: "Users", description: "Create accounts, change roles and reset passwords." },
};

const GROUPS: { title: string; tabs: Tab[] }[] = [
  { title: "", tabs: ["overview"] },
  { title: "Operations", tabs: ["intake", "logistics", "items", "problems", "support"] },
  { title: "Finance", tabs: ["payments", "reports"] },
  { title: "Management", tabs: ["subscriptions", "plans", "promotions", "users"] },
];

/** Count bubble shown on a nav item when something needs attention. */
function Count({ n, active }: { n: number; active: boolean }) {
  if (n <= 0) return null;
  return (
    <span
      aria-label={`${n} need attention`}
      className={`ml-auto inline-flex min-w-[1.1rem] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-[1.1rem] ${
        active ? "bg-white text-brand-700" : "bg-red-500 text-white"
      }`}
    >
      {n}
    </span>
  );
}

function Content() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";
  const allowed: Tab[] = isAdmin
    ? ["overview", "intake", "logistics", "items", "problems", "support", "payments", "reports", "subscriptions", "plans", "promotions", "users"]
    : ["overview", "payments", "reports", "subscriptions"];
  const [tab, setTab] = useState<Tab>("overview");
  const [intakeFor, setIntakeFor] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  // Lock page scroll and close on Escape while the mobile menu is open.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  // Live counts for the nav badges.
  const { data: pendingPayments } = usePendingPayments();
  const { data: subs } = useAllSubscriptions();
  const { data: openPickups } = useOpenPickups();
  const { data: deliveries } = useDeliveryItems();
  const { data: issues } = useAllIssues();
  const { data: supportThreads } = useSupportThreads();
  const counts: Partial<Record<Tab, number>> = {
    payments: pendingPayments.length,
    problems: issues.filter((i) => i.status === "open").length,
    support: supportThreads.filter((t) => t.needs_reply).length,
    subscriptions: subs.filter((s) => s.status === "pending" || renewalDue(s)).length,
    logistics: isAdmin ? openPickups.length + new Set(deliveries.map((d) => d.customer_id)).size : 0,
  };

  const go = (t: Tab) => {
    setTab(t);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const meta = META[tab];
  const groups = GROUPS.map((g) => ({ ...g, tabs: g.tabs.filter((t) => allowed.includes(t)) })).filter((g) => g.tabs.length);

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <DashboardHeader wide />

      {/* Mobile / tablet: hamburger bar that opens the section menu */}
      <div className="sticky top-16 z-20 border-b border-brand-900/[0.06] bg-white/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand-700 transition hover:bg-brand-100"
          >
            <Menu size={20} />
          </button>
          <p className="min-w-0 flex-1 truncate text-sm font-bold text-brand-900">{meta.title}</p>
          <span className="text-xs font-semibold text-brand-900/45">{isAdmin ? "Admin" : "Accounts"}</span>
        </div>
      </div>

      {/* Mobile menu modal (same sections as the desktop sidebar) */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard sections" id="mobile-menu">
          <button className="absolute inset-0 bg-brand-900/40 backdrop-blur-[2px]" onClick={() => setMenuOpen(false)} aria-label="Close menu" />
          <aside className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col bg-[#f6f8fc] shadow-lift">
            <div className="flex h-14 items-center justify-between border-b border-brand-900/[0.06] bg-white px-4">
              <p className="text-sm font-extrabold text-brand-900">{isAdmin ? "Admin" : "Accounts"} workspace</p>
              <button onClick={() => setMenuOpen(false)} aria-label="Close menu" className="grid h-9 w-9 place-items-center rounded-lg text-brand-900/60 hover:bg-brand-50">
                <X size={20} />
              </button>
            </div>
            <nav aria-label="Dashboard sections" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
              {groups.map((g) => (
                <div key={g.title || "top"}>
                  {g.title && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-brand-900/35">{g.title}</p>}
                  <ul className="space-y-0.5">
                    {g.tabs.map((t) => {
                      const { label, icon: Icon } = META[t];
                      const active = tab === t;
                      return (
                        <li key={t}>
                          <button
                            onClick={() => go(t)}
                            aria-current={active ? "page" : undefined}
                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                              active ? "bg-brand-700 text-white shadow-sm" : "text-brand-900/70 hover:bg-white hover:text-brand-900"
                            }`}
                          >
                            <Icon size={17} className={active ? "" : "text-brand-900/40"} />
                            {label}
                            <Count n={counts[t] ?? 0} active={active} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
            <p className="border-t border-brand-900/[0.06] bg-white px-4 py-3 text-xs text-brand-900/55">
              Signed in as <span className="font-semibold text-brand-900">{profile?.name}</span>
            </p>
          </aside>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl gap-8 px-4 sm:px-6">
        {/* Desktop sidebar */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 overflow-y-auto py-8 lg:block">
          <p className="px-3 text-xs font-semibold uppercase tracking-wider text-brand-900/40">
            {isAdmin ? "Admin" : "Accounts"} workspace
          </p>
          <nav aria-label="Dashboard sections" className="mt-4 space-y-6">
            {groups.map((g) => (
              <div key={g.title || "top"}>
                {g.title && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-brand-900/35">{g.title}</p>}
                <ul className="space-y-0.5">
                  {g.tabs.map((t) => {
                    const { label, icon: Icon } = META[t];
                    const active = tab === t;
                    return (
                      <li key={t}>
                        <button
                          onClick={() => go(t)}
                          aria-current={active ? "page" : undefined}
                          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                            active ? "bg-brand-700 text-white shadow-sm" : "text-brand-900/70 hover:bg-white hover:text-brand-900"
                          }`}
                        >
                          <Icon size={17} className={active ? "" : "text-brand-900/40"} />
                          {label}
                          <Count n={counts[t] ?? 0} active={active} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="mt-8 rounded-xl border border-brand-900/[0.06] bg-white p-4">
            <ClipboardList size={18} className="text-brand-700" />
            <p className="mt-2 text-xs leading-relaxed text-brand-900/60">
              Signed in as <span className="font-semibold text-brand-900">{profile?.name}</span>. Changes save instantly and
              update customers live.
            </p>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 pb-16 pt-6 lg:pt-8">
          <div className="mb-6 border-b border-brand-900/[0.06] pb-5">
            <h1 className="text-2xl font-extrabold tracking-tight text-brand-900">{meta.title}</h1>
            <p className="mt-1 text-sm text-brand-900/55">{meta.description}</p>
          </div>

          {tab === "overview" && <AdminOverview isAdmin={isAdmin} go={go} />}
          {tab === "intake" && isAdmin && <AdminIntake key={intakeFor} initialSearch={intakeFor} />}
          {tab === "logistics" && isAdmin && (
            <AdminLogistics
              onLogItems={(name) => {
                setIntakeFor(name);
                go("intake");
              }}
            />
          )}
          {tab === "items" && isAdmin && <AdminItems />}
          {tab === "problems" && isAdmin && <AdminIssues />}
          {tab === "support" && isAdmin && <AdminSupport />}
          {tab === "payments" && <AdminPayments />}
          {tab === "reports" && profile && <AdminReports role={profile.role as "admin" | "accountant"} />}
          {tab === "subscriptions" && <AdminSubscriptions canEdit={isAdmin} />}
          {tab === "plans" && isAdmin && <AdminPlans />}
          {tab === "promotions" && isAdmin && <AdminPromotions />}
          {tab === "users" && isAdmin && <AdminUsers />}
        </main>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <RequireRole roles={["admin", "accountant"]}>
      <Content />
    </RequireRole>
  );
}
