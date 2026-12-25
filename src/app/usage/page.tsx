"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, BarChart3, Gauge, RefreshCw, Shirt } from "lucide-react";
import { CustomerPage, HeroPanel } from "@/components/CustomerPage";
import { ItemRow } from "@/components/MyClothes";
import { useAuth } from "@/components/AuthProvider";
import { Card, CardHeader, EmptyState, Skeleton, primaryBtn } from "@/components/dashboard/ui";
import { useMyItemsSince } from "@/lib/hooks";
import { itemsUsed, shortDate, weekWindow, weeklyCounts } from "@/lib/subscriptions";
import { useMyPlan } from "@/lib/useMyPlan";

/** Circular gauge for this week's allowance. */
function Ring({ used, max }: { used: number; max: number }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, used / max) : 0;
  const over = used > max;
  const colour = over ? "#f87171" : pct >= 0.8 ? "#fcd34d" : "#4cd96e";
  return (
    <div className="relative h-24 w-24 shrink-0 sm:h-28 sm:w-28">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="64" cy="64" r={r} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth="10" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke={colour}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-2xl font-extrabold tabular-nums leading-none">{used}</p>
          <p className="mt-0.5 text-[10px] font-medium text-white/70">of {max}</p>
        </div>
      </div>
    </div>
  );
}

function Content() {
  const { user } = useAuth();
  const { current, isActive, loading } = useMyPlan(user?.uid);
  // The chart covers six weekly windows, so nothing older is loaded.
  const [since] = useState(() => Date.now() - 6 * 7 * 24 * 60 * 60 * 1000);
  const { data: items, loading: itemsLoading } = useMyItemsSince(user?.uid, since);

  if (loading || itemsLoading) {
    return (
      <>
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </>
    );
  }

  if (!current || !isActive) {
    return (
      <Card>
        <EmptyState
          icon={Gauge}
          title="Your weekly allowance starts when your plan is active"
          text="Once your payment is confirmed, you can track how many items you've sent each week here."
        />
        <div className="flex justify-center pb-8">
          <Link href="/plan" className={primaryBtn}>
            Go to my plan
          </Link>
        </div>
      </Card>
    );
  }

  const used = itemsUsed(current);
  const max = current.max_items;
  const left = Math.max(0, max - used);
  const over = used > max;
  const win = weekWindow(current);
  const thisWeek = win ? items.filter((i) => i.created_at && i.created_at.toMillis() >= win.from.getTime()) : [];
  const weeks = weeklyCounts(items.map((i) => i.created_at), current, 6);
  const peak = Math.max(max, ...weeks.map((w) => w.count), 1);

  const byType = Object.entries(
    thisWeek.reduce<Record<string, number>>((acc, i) => ((acc[i.type] = (acc[i.type] ?? 0) + 1), acc), {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <>
      <HeroPanel>
        <div className="flex items-center gap-4 sm:gap-5">
          <Ring used={used} max={max} />
          <div className="min-w-0">
            <p className="text-xs font-medium text-white/60">Items this week · {current.plan_name}</p>
            <h2 className="mt-0.5 text-xl font-extrabold leading-tight tracking-tight sm:text-3xl">
              {over ? `${used - max} over your limit` : `${left} item${left === 1 ? "" : "s"} left`}
            </h2>
            {win && (
              <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] leading-4 font-semibold ring-1 ring-inset ring-white/15">
                <RefreshCw size={10} />
                Resets {win.daysLeft <= 1 ? "tomorrow" : `in ${win.daysLeft} days`}
              </p>
            )}
            {win && (
              <p className="mt-1.5 text-[11px] text-white/70">
                Week of {shortDate(win.from)} – {shortDate(new Date(win.to.getTime() - 1))}
              </p>
            )}
          </div>
        </div>
      </HeroPanel>

      {over && (
        <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <p className="flex items-start gap-2 text-sm font-semibold text-red-700">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" /> You&apos;ve gone over this week&apos;s allowance. A bigger plan gives you more room.
          </p>
          <Link href="/plan" className="whitespace-nowrap shrink-0 rounded-lg bg-red-600 px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-red-700">
            Upgrade plan
          </Link>
        </div>
      )}

      <Card>
        <CardHeader
          icon={BarChart3}
          title="Recent weeks"
          subtitle="Items logged in each 7-day window"
          action={
            <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-brand-900/55">
              <span aria-hidden className="w-4 border-t-2 border-dashed border-brand-900/30" />
              Limit {max}
            </span>
          }
        />
        {weeks.length === 0 ? (
          <EmptyState icon={BarChart3} title="No weeks yet" text="Your weekly history will build up here." />
        ) : (
          <div className="px-4 pb-4 pt-9 sm:px-6 sm:pb-5">
            <div className="relative flex h-40 gap-2 border-b border-brand-900/10 sm:h-44 sm:gap-5">
              {/* Weekly limit reference line */}
              <div aria-hidden className="pointer-events-none absolute inset-x-0 border-t border-dashed border-brand-900/25" style={{ bottom: `${(max / peak) * 100}%` }} />
              {weeks.map((w) => (
                <div key={w.from.getTime()} className="relative flex h-full flex-1 items-end justify-center">
                  <span
                    className={`absolute rounded bg-white px-1 text-xs font-bold tabular-nums ${w.count > max ? "text-red-600" : w.current ? "text-brand-900" : "text-brand-900/55"}`}
                    style={{ bottom: `calc(${(w.count / peak) * 100}% + 4px)` }}
                  >
                    {w.count}
                  </span>
                  <div
                    className={`relative w-full max-w-10 rounded-t-md ${w.count > max ? "bg-red-400" : w.current ? "bg-brand-700" : "bg-brand-200"}`}
                    style={{ height: `${Math.max(w.count ? 3 : 0, (w.count / peak) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2 sm:gap-5">
              {weeks.map((w) => (
                <p key={w.from.getTime()} className={`flex-1 text-center text-[11px] leading-tight ${w.current ? "font-bold text-brand-900" : "text-brand-900/50"}`}>
                  {w.current ? "This week" : shortDate(w.from)}
                </p>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader
          icon={Shirt}
          title="Logged this week"
          subtitle={thisWeek.length ? `${thisWeek.length} item${thisWeek.length === 1 ? "" : "s"} · tap one to see its progress` : "Nothing logged yet"}
        />
        {thisWeek.length === 0 ? (
          <>
            <EmptyState icon={Shirt} title="No items this week" text="Book a pickup and your items will appear here once we log them." />
            <div className="-mt-4 flex justify-center pb-8">
              <Link href="/pickups" className={primaryBtn}>
                Book a pickup
              </Link>
            </div>
          </>
        ) : (
          <>
            <ul aria-label="This week by type" className="flex flex-wrap gap-2 border-b border-brand-900/[0.06] px-4 py-3 sm:px-5">
              {byType.map(([type, n]) => (
                <li key={type} className="inline-flex items-center gap-2 rounded-full bg-brand-50 py-1 pl-3 pr-1 text-sm font-medium text-brand-900">
                  {type}
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-bold tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
            <ul className="divide-y divide-brand-900/[0.06]">
              {thisWeek.map((i) => (
                <ItemRow key={i.id} item={i} />
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
}

export default function UsagePage() {
  return (
    <CustomerPage title="Items this week">
      <Content />
    </CustomerPage>
  );
}
