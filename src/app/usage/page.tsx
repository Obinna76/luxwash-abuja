"use client";

import Link from "next/link";
import { AlertTriangle, BarChart3, Gauge, Layers, RefreshCw, Shirt } from "lucide-react";
import { CustomerPage, HeroPanel } from "@/components/CustomerPage";
import { ItemRow } from "@/components/MyClothes";
import { useAuth } from "@/components/AuthProvider";
import { Card, CardHeader, EmptyState, Skeleton, primaryBtn } from "@/components/dashboard/ui";
import { useMyItems } from "@/lib/hooks";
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
    <div className="relative h-40 w-40 shrink-0">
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
          <p className="text-4xl font-extrabold tabular-nums leading-none">{used}</p>
          <p className="mt-1 text-xs font-medium text-white/60">of {max} items</p>
        </div>
      </div>
    </div>
  );
}

function Content() {
  const { user } = useAuth();
  const { current, isActive, loading } = useMyPlan(user?.uid);
  const { data: items, loading: itemsLoading } = useMyItems(user?.uid);

  if (loading) return <Skeleton className="h-56 rounded-3xl" />;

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
  const typePeak = byType[0]?.[1] ?? 1;

  return (
    <>
      <HeroPanel>
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
          <Ring used={used} max={max} />
          <div className="text-center sm:text-left">
            <p className="text-sm font-medium text-white/60">Items this week · {current.plan_name}</p>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {over ? `${used - max} over your limit` : `${left} item${left === 1 ? "" : "s"} left`}
            </h2>
            {win && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ring-white/15">
                <RefreshCw size={13} />
                Resets {win.daysLeft <= 1 ? "tomorrow" : `in ${win.daysLeft} days`} · {shortDate(win.from)} – {shortDate(new Date(win.to.getTime() - 1))}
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
          <Link href="/plan" className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-red-700">
            Upgrade plan
          </Link>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader icon={BarChart3} title="Recent weeks" subtitle="Items logged in each 7-day window" />
          {weeks.length === 0 ? (
            <EmptyState icon={BarChart3} title="No weeks yet" text="Your weekly history will build up here." />
          ) : (
            <div className="px-5 pb-5 pt-8 sm:px-6">
              <div className="relative flex h-44 items-end gap-3 border-b border-brand-900/10 sm:gap-5">
                {/* Weekly limit reference line */}
                <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-brand-900/25" style={{ bottom: `${(max / peak) * 100}%` }}>
                  <span className="absolute -top-5 right-0 text-[11px] font-semibold text-brand-900/45">Limit {max}</span>
                </div>
                {weeks.map((w) => (
                  <div key={w.from.getTime()} className="group relative flex h-full flex-1 items-end justify-center">
                    <span className="pointer-events-none absolute bottom-full mb-1 hidden whitespace-nowrap rounded-md bg-brand-900 px-2 py-1 text-[11px] font-semibold text-white shadow-lg group-hover:block">
                      {w.count} item{w.count === 1 ? "" : "s"} · {shortDate(w.from)}
                    </span>
                    {w.current && w.count > 0 && (
                      <span className="absolute text-xs font-bold tabular-nums text-brand-900" style={{ bottom: `calc(${(w.count / peak) * 100}% + 4px)` }}>
                        {w.count}
                      </span>
                    )}
                    <div
                      className={`w-full max-w-10 rounded-t-[4px] transition-colors ${w.current ? "bg-brand-700" : "bg-brand-200 group-hover:bg-brand-500"}`}
                      style={{ height: `${Math.max(w.count ? 3 : 0, (w.count / peak) * 100)}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-3 sm:gap-5">
                {weeks.map((w) => (
                  <p key={w.from.getTime()} className={`flex-1 text-center text-[11px] ${w.current ? "font-bold text-brand-900" : "text-brand-900/50"}`}>
                    {w.current ? "This week" : shortDate(w.from)}
                  </p>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader icon={Layers} title="This week by type" subtitle={`${thisWeek.length} item${thisWeek.length === 1 ? "" : "s"} logged`} />
          {byType.length === 0 ? (
            <EmptyState icon={Layers} title="Nothing logged yet" text="Items we collect this week will be grouped here." />
          ) : (
            <ul className="space-y-3.5 p-5 sm:p-6">
              {byType.map(([type, n]) => (
                <li key={type}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-medium text-brand-900">{type}</span>
                    <span className="font-bold tabular-nums text-brand-900">{n}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-50">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${(n / typePeak) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader icon={Shirt} title="Logged this week" subtitle="Tap an item to see its progress" />
        {itemsLoading ? (
          <div className="space-y-3 p-5 sm:p-6">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : thisWeek.length === 0 ? (
          <EmptyState icon={Shirt} title="No items this week" text="Book a pickup and your items will appear here once we log them." />
        ) : (
          <ul className="divide-y divide-brand-900/[0.06]">
            {thisWeek.map((i) => (
              <ItemRow key={i.id} item={i} />
            ))}
          </ul>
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
