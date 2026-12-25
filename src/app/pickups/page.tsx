"use client";

import { useState } from "react";
import { CalendarClock, CalendarX, History, MapPin, StickyNote } from "lucide-react";
import { CustomerPage, HeroPanel } from "@/components/CustomerPage";
import { cancelPickup, PickupSection } from "@/components/PickupSection";
import { useAuth } from "@/components/AuthProvider";
import { Badge, Card, CardHeader, EmptyState, Skeleton, type BadgeTone } from "@/components/dashboard/ui";
import { useMyPickups } from "@/lib/hooks";
import { daysUntil, shortDate } from "@/lib/subscriptions";
import { useMyPlan } from "@/lib/useMyPlan";

const label: Record<string, [string, BadgeTone]> = {
  requested: ["Requested", "blue"],
  collected: ["Collected", "green"],
  cancelled: ["Cancelled", "gray"],
};

const countdown = (days: number | null) =>
  days === null ? "" : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;

function Content() {
  const { user, profile } = useAuth();
  const { current, isActive, loading } = useMyPlan(user?.uid);
  const { data: pickups, loading: pickupsLoading } = useMyPickups(user?.uid);
  const [error, setError] = useState("");

  if (loading || pickupsLoading) {
    return (
      <>
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </>
    );
  }

  const open = pickups.find((p) => p.status === "requested");
  const past = pickups.filter((p) => p !== open);
  const collected = pickups.filter((p) => p.status === "collected");
  const itemsCollected = collected.reduce((n, p) => n + (p.item_count ?? 0), 0);
  const last = collected[0];
  const date = open?.requested_date?.toDate() ?? null;
  const overdue = !!date && date < new Date(new Date().setHours(0, 0, 0, 0));
  const booking = !open && !!user && !!profile && !!current;

  async function cancel(id: string) {
    setError("");
    try {
      await cancelPickup(id);
    } catch {
      setError("Could not cancel. Please try again.");
    }
  }

  const stats = [
    { label: "Collections", value: collected.length },
    { label: "Items collected", value: itemsCollected },
    { label: "Last pickup", value: last ? shortDate((last.requested_date ?? last.created_at)!.toDate()) : "—" },
  ];

  return (
    <>
      <HeroPanel>
        {open ? (
          <>
            <div className="flex items-center gap-3 sm:gap-4">
              {date && (
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-white text-center text-brand-900 shadow-lg">
                  <div>
                    <p className="text-[10px] font-bold uppercase leading-tight tracking-wider text-brand-700">
                      {date.toLocaleDateString("en-NG", { month: "short" })}
                    </p>
                    <p className="text-2xl font-extrabold leading-none">{date.getDate()}</p>
                  </div>
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-white/60">Next pickup</p>
                <h2 className="text-xl font-extrabold leading-tight tracking-tight sm:text-3xl">
                  {overdue ? "Awaiting collection" : countdown(daysUntil(date))}
                </h2>
                {date && (
                  <p className="mt-0.5 text-xs text-white/70">
                    {date.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" })}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-3 border-t border-white/10 pt-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0 space-y-1.5 text-xs text-white/80">
                {open.address && (
                  <p className="flex items-start gap-2">
                    <MapPin size={15} className="mt-0.5 shrink-0 text-leaf-400" /> {open.address}
                  </p>
                )}
                {open.note && (
                  <p className="flex items-start gap-2">
                    <StickyNote size={15} className="mt-0.5 shrink-0 text-leaf-400" /> {open.note}
                  </p>
                )}
              </div>
              <button
                onClick={() => cancel(open.id)}
                className="whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-white ring-1 ring-inset ring-white/25 transition hover:bg-white/10"
              >
                Cancel request
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-3 text-sm font-semibold text-red-300">
                {error}
              </p>
            )}
          </>
        ) : (
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/15">
              <CalendarClock size={22} />
            </span>
            <div>
              <p className="text-xs font-medium text-white/60">Next pickup</p>
              <h2 className="text-xl font-extrabold leading-tight tracking-tight sm:text-3xl">Nothing booked</h2>
              <p className="mt-0.5 text-xs text-white/70">
                {isActive ? "Pick a date below and we'll collect from your door." : "Pickups open once your plan is active."}
              </p>
            </div>
          </div>
        )}
      </HeroPanel>

      <dl className="grid grid-cols-3 divide-x divide-brand-900/[0.06] rounded-2xl border border-brand-900/[0.06] bg-white py-3 text-center shadow-card">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse justify-end gap-1 px-2">
            <dt className="text-xs font-medium text-brand-900/55">{s.label}</dt>
            <dd className="text-xl font-extrabold tracking-tight text-brand-900 tabular-nums sm:text-2xl">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-5 lg:grid-cols-5">
        {!open && (
          <div className="lg:col-span-2">
            {booking ? (
              <PickupSection uid={user.uid} profile={profile} subscriptionId={isActive ? current.id : null} showHistory={false} />
            ) : (
              <Card>
                <EmptyState icon={CalendarX} title="No active plan" text="Choose a plan and complete payment to start booking pickups." />
              </Card>
            )}
          </div>
        )}

        <Card className={open ? "lg:col-span-5" : "lg:col-span-3"}>
          <CardHeader icon={History} title="Pickup history" subtitle={`${past.length} past request${past.length === 1 ? "" : "s"}`} />
          {past.length === 0 ? (
            <EmptyState icon={History} title="No past pickups" text="Your completed collections will be listed here." />
          ) : (
            <ul className="divide-y divide-brand-900/[0.06]">
              {past.map((p) => {
                const [text, tone] = label[p.status] ?? [p.status, "gray"];
                const d = (p.requested_date ?? p.created_at)?.toDate();
                return (
                  <li key={p.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-center text-brand-900">
                      {d && (
                        <div>
                          <p className="text-[10px] font-bold uppercase text-brand-700">{d.toLocaleDateString("en-NG", { month: "short" })}</p>
                          <p className="text-base font-extrabold leading-none">{d.getDate()}</p>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-brand-900">
                        {p.status === "collected" ? `${p.item_count} item${p.item_count === 1 ? "" : "s"}` : "Pickup"}
                        {d && <span className="font-normal text-brand-900/50"> · {d.getFullYear()}</span>}
                      </p>
                      <p className="truncate text-xs text-brand-900/55">{p.address || "—"}</p>
                    </div>
                    <Badge tone={tone}>{text}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function PickupsPage() {
  return (
    <CustomerPage title="Pickups">
      <Content />
    </CustomerPage>
  );
}
