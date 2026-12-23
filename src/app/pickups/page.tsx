"use client";

import { CalendarCheck, CalendarClock, CalendarX, History, MapPin, PackageCheck, StickyNote } from "lucide-react";
import { CustomerPage, HeroPanel } from "@/components/CustomerPage";
import { PickupSection } from "@/components/PickupSection";
import { useAuth } from "@/components/AuthProvider";
import { Badge, Card, CardHeader, EmptyState, Skeleton, StatTile, type BadgeTone } from "@/components/dashboard/ui";
import { useMyPickups } from "@/lib/hooks";
import { daysUntil, fmtDate } from "@/lib/subscriptions";
import { useMyPlan } from "@/lib/useMyPlan";

const label: Record<string, [string, BadgeTone]> = {
  requested: ["Upcoming", "blue"],
  collected: ["Collected", "green"],
  cancelled: ["Cancelled", "gray"],
};

const countdown = (days: number | null) =>
  days === null ? "" : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;

function Content() {
  const { user, profile } = useAuth();
  const { current, isActive, loading } = useMyPlan(user?.uid);
  const { data: pickups, loading: pickupsLoading } = useMyPickups(user?.uid);

  if (loading || pickupsLoading) {
    return (
      <>
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </>
    );
  }

  const open = pickups.find((p) => p.status === "requested");
  const collected = pickups.filter((p) => p.status === "collected");
  const itemsCollected = collected.reduce((n, p) => n + (p.item_count ?? 0), 0);
  const last = collected[0];
  const date = open?.requested_date ?? null;

  return (
    <>
      <HeroPanel>
        {open ? (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {date && (
                <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-white text-center text-brand-900 shadow-lg">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                      {date.toDate().toLocaleDateString("en-NG", { month: "short" })}
                    </p>
                    <p className="text-3xl font-extrabold leading-none">{date.toDate().getDate()}</p>
                  </div>
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-white/60">Next pickup</p>
                <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{countdown(daysUntil(date))}</h2>
                <p className="mt-1 text-sm text-white/70">
                  {date?.toDate().toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" })}
                </p>
              </div>
            </div>
            <div className="space-y-2 text-sm text-white/80 sm:max-w-xs">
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
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-inset ring-white/15">
              <CalendarClock size={28} />
            </span>
            <div>
              <p className="text-sm font-medium text-white/60">Next pickup</p>
              <h2 className="text-3xl font-extrabold tracking-tight">Nothing booked</h2>
              <p className="mt-1 text-sm text-white/70">
                {isActive ? "Pick a date below and we'll collect from your door." : "Pickups open once your plan is active."}
              </p>
            </div>
          </div>
        )}
      </HeroPanel>

      <div className="grid grid-cols-3 gap-3 lg:gap-4">
        <StatTile icon={CalendarCheck} label="Collections" value={collected.length} hint="All time" />
        <StatTile icon={PackageCheck} label="Items collected" value={itemsCollected} hint="All time" tone="green" />
        <StatTile icon={History} label="Last pickup" value={last ? fmtDate(last.requested_date ?? last.created_at) : "—"} hint={last ? `${last.item_count} items` : "None yet"} />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-5">
        <div className="lg:col-span-2">
          {user && profile && current ? (
            <PickupSection uid={user.uid} profile={profile} subscriptionId={isActive ? current.id : null} showHistory={false} />
          ) : (
            <Card>
              <EmptyState icon={CalendarX} title="No active plan" text="Choose a plan and complete payment to start booking pickups." />
            </Card>
          )}
        </div>

        <Card className="lg:col-span-3">
          <CardHeader icon={History} title="Pickup history" subtitle={`${pickups.length} request${pickups.length === 1 ? "" : "s"}`} />
          {pickups.length === 0 ? (
            <EmptyState icon={History} title="No pickups yet" text="Your collections will be listed here." />
          ) : (
            <ul className="divide-y divide-brand-900/[0.06]">
              {pickups.map((p) => {
                const [text, tone] = label[p.status] ?? [p.status, "gray"];
                const d = (p.requested_date ?? p.created_at)?.toDate();
                return (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-center text-brand-900">
                      {d && (
                        <div>
                          <p className="text-[9px] font-bold uppercase text-brand-700">{d.toLocaleDateString("en-NG", { month: "short" })}</p>
                          <p className="text-base font-extrabold leading-none">{d.getDate()}</p>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-brand-900">
                        {p.status === "collected" ? `${p.item_count} item${p.item_count === 1 ? "" : "s"} collected` : fmtDate(p.requested_date ?? p.created_at)}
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
