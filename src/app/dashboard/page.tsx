"use client";

import { useState } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, ArrowUpRight, CalendarClock, ChevronRight, Clock, Gauge, Gift, Info, PackageCheck, Shirt, Sparkles, X } from "lucide-react";
import { DashboardHeader } from "@/components/DashboardHeader";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { ClothesPreview } from "@/components/ClothesPreview";
import { PaymentSection } from "@/components/PaymentSection";
import { PickupSection } from "@/components/PickupSection";
import { PlanPicker } from "@/components/PlanPicker";
import { PromoSlider } from "@/components/PromoSlider";
import { SubscriptionCard } from "@/components/SubscriptionCard";
import { SupportCard } from "@/components/SupportCard";
import { Skeleton, secondaryBtn } from "@/components/dashboard/ui";
import { useMyItems, useMyPayments, useMyPickups, useMySubscriptions } from "@/lib/hooks";
import { useFreeClothes } from "@/lib/useFreeClothes";
import { fmtDate, isLive, itemsUsed, renewalDue, statusLabel } from "@/lib/subscriptions";

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Stat({ icon: Icon, label, value, hint, href }: { icon: LucideIcon; label: string; value: string; hint?: string; href: string }) {
  return (
    <Link
      href={href}
      aria-label={`${label}: ${value}. Open ${label.toLowerCase()}`}
      className="group relative block rounded-2xl border border-brand-900/[0.06] bg-white p-4 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_14px_30px_-14px_rgb(11_27_63/0.25)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20 active:translate-y-0 sm:p-5"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-brand-900/55 sm:text-sm">{label}</p>
        <span className="relative grid h-6 w-6 place-items-center">
          <Icon size={16} className="text-green-500 transition duration-200 group-hover:scale-75 group-hover:opacity-0" />
          <ArrowUpRight size={16} className="absolute text-brand-700 opacity-0 transition duration-200 group-hover:opacity-100" />
        </span>
      </div>
      <p className="mt-2 truncate text-xl font-extrabold tracking-tight text-brand-900 sm:text-2xl">{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-brand-900/50">{hint}</p>}
    </Link>
  );
}

function NextStep({ tone, icon: Icon, title, text, href, cta }: {
  tone: "brand" | "amber" | "green";
  icon: LucideIcon;
  title: string;
  text: string;
  href?: string;
  cta?: string;
}) {
  const [box, ic] = {
    brand: ["border-brand-200 bg-brand-50/70", "text-brand-700"],
    amber: ["border-amber-200 bg-amber-50/70", "text-amber-600"],
    green: ["border-leaf-500/25 bg-leaf-50", "text-leaf-600"],
  }[tone];
  return (
    <div className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${box}`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white shadow-sm ${ic}`}>
          <Icon size={18} />
        </span>
        <div>
          <p className="font-semibold text-brand-900">{title}</p>
          <p className="text-sm text-brand-900/65">{text}</p>
        </div>
      </div>
      {href && cta && (
        <a
          href={href}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
        >
          {cta} <ArrowRight size={16} />
        </a>
      )}
    </div>
  );
}

function Content() {
  const { user, profile } = useAuth();
  const uid = user?.uid;
  const { data: subs, loading } = useMySubscriptions(uid);
  const { data: items } = useMyItems(uid);
  const { data: pickups } = useMyPickups(uid);
  const { data: payments } = useMyPayments(uid);
  const [choosing, setChoosing] = useState(false);
  const freeClothes = useFreeClothes(uid);

  const live = subs.filter(isLive);
  const current = live.find((s) => s.status !== "pending") ?? live[0];
  const waiting = live.find((s) => s.status === "pending" && s.id !== current?.id);
  const over = current ? itemsUsed(current) > current.max_items : false;
  const payable = waiting ?? (current && (current.status === "pending" || renewalDue(current)) ? current : null);
  const showPicker = !loading && (live.length === 0 || (choosing && !waiting));

  const inProgress = items.filter((i) => !["ready", "out_for_delivery", "delivered"].includes(i.current_status)).length;
  const ready = items.filter((i) => i.current_status === "ready" || i.current_status === "out_for_delivery").length;
  const openPickup = pickups.find((p) => p.status === "requested");
  const paymentNoticeSent = payable && payments.some((p) => p.subscription_id === payable.id && p.status === "pending");
  const isActive = current?.status === "active";
  const firstName = profile?.name.split(" ")[0] ?? "";

  // The single most useful thing for the customer to do next.
  let next: React.ComponentProps<typeof NextStep> | null = null;
  if (!loading) {
    if (live.length === 0)
      next = { tone: "brand", icon: Sparkles, title: "Choose a plan to get started", text: "Pick the plan that fits your household. You can change it any time." };
    else if (payable && paymentNoticeSent)
      next = { tone: "amber", icon: Clock, title: "We're confirming your payment", text: "This usually takes a short while. Your plan updates automatically once confirmed." };
    else if (payable)
      next = {
        tone: "amber",
        icon: Info,
        title: payable.status === "pending" ? "Complete payment to activate your plan" : "Your plan renews soon",
        text: "Transfer to our account, then tell us your reference so we can confirm it.",
        href: "#payments",
        cta: "Pay now",
      };
    else if (ready > 0)
      next = { tone: "green", icon: PackageCheck, title: `${ready} item${ready > 1 ? "s" : ""} ready for delivery`, text: "Your clean laundry is on its way back to you.", href: "/clothes", cta: "View items" };
    else if (isActive && !openPickup)
      next = { tone: "brand", icon: CalendarClock, title: "Book your next pickup", text: "Choose a date and we'll collect from your door.", href: "#pickups", cta: "Schedule pickup" };
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <DashboardHeader />
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-16 pt-8 sm:px-6">
        {/* Page heading */}
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-brand-900/50">
              {new Date().toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-brand-900 sm:text-3xl">
              {greeting()}, {firstName}
            </h1>
          </div>
          <p className="text-sm text-brand-900/55">Here&apos;s an overview of your laundry.</p>
        </div>

        {next && <NextStep {...next} />}

        {waiting && (
          <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-white p-4 text-sm shadow-card sm:p-5">
            <Info size={18} className="mt-0.5 shrink-0 text-brand-700" />
            <p className="text-brand-900/70">
              <span className="font-semibold text-brand-900">Plan change requested: {waiting.plan_name}.</span> It
              replaces your current plan once payment is confirmed.
            </p>
          </div>
        )}

        {/* Plan chooser */}
        {showPicker && (
          <section className="rounded-2xl border border-brand-900/[0.06] bg-white p-5 shadow-card sm:p-6">
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-brand-900">
                  {live.length === 0 ? "Choose your plan" : "Choose a new plan"}
                </h2>
                <p className="text-sm text-brand-900/55">Monthly billing. Free pickup and delivery on every plan.</p>
              </div>
              {live.length > 0 && (
                <button onClick={() => setChoosing(false)} className={secondaryBtn} aria-label="Close plan chooser">
                  <X size={16} /> <span className="hidden sm:inline">Cancel</span>
                </button>
              )}
            </div>
            <PlanPicker onDone={() => setChoosing(false)} currentPlanId={current?.plan_id} />
          </section>
        )}

        {/* Summary tiles */}
        {loading ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[104px] rounded-2xl" />
            ))}
          </div>
        ) : (
          current && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              <Stat href="/plan" icon={Sparkles} label="Plan" value={current.plan_name} hint={statusLabel[current.status]} />
              <Stat
                href="/usage"
                icon={Gauge}
                label="Items this week"
                value={isActive ? `${itemsUsed(current)} / ${current.max_items}` : "—"}
                hint={isActive ? "Resets every 7 days" : "Starts when active"}
              />
              <Stat href="/progress" icon={Shirt} label="In progress" value={String(inProgress)} hint={ready ? `${ready} ready` : "Being cleaned"} />
              <Stat
                href="/pickups"
                icon={CalendarClock}
                label="Next pickup"
                value={openPickup ? fmtDate(openPickup.requested_date) : "None"}
                hint={openPickup ? "Requested" : isActive ? "Tap to schedule" : "—"}
              />
            </div>
          )
        )}

        <Link
          href="/referrals"
          className="flex items-center gap-3 rounded-2xl border border-brand-900/[0.06] bg-white p-4 shadow-card transition hover:bg-brand-50/50 sm:p-5"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-leaf-50 text-leaf-600">
            <Gift size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-brand-900">Refer &amp; earn free clothes</span>
            <span className="block text-sm text-brand-900/65">
              {freeClothes > 0 ? `You have ${freeClothes} free ${freeClothes === 1 ? "item" : "items"} left` : "Invite a friend and get 3 free"}
            </span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-brand-900/35" />
        </Link>

        {/* Main grid */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            <PromoSlider variant="card" />
            {current && (
              <SubscriptionCard
                sub={current}
                onUpgrade={over && !waiting ? () => setChoosing(true) : undefined}
                onChange={!showPicker && !waiting ? () => setChoosing(true) : undefined}
              />
            )}
            {uid && <ClothesPreview uid={uid} />}
          </div>

          <div className="min-w-0 space-y-6">
            {uid && profile && current && (
              <PickupSection uid={uid} profile={profile} subscriptionId={isActive ? current.id : null} />
            )}
            {uid && <PaymentSection uid={uid} payable={payable} />}
            <SupportCard name={profile?.name} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <RequireRole roles={["customer"]}>
      <Content />
    </RequireRole>
  );
}
