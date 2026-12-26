"use client";

import type { LucideIcon } from "lucide-react";
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, CreditCard, PackageCheck, RefreshCw, Truck, Users } from "lucide-react";
import { useAllSubscriptions, useDeliveryItems, useOpenPickups, usePendingPayments } from "@/lib/hooks";
import { naira } from "@/lib/site";
import { fmtDate, renewalDue } from "@/lib/subscriptions";
import { Badge, Card, CardHeader, EmptyState, StatTile } from "./dashboard/ui";

export type OverviewTarget = "payments" | "logistics" | "subscriptions" | "intake" | "items";

const dayKey = (d: Date) => d.toLocaleDateString("en-CA");

function Task({
  icon: Icon,
  tone,
  title,
  text,
  onClick,
}: {
  icon: LucideIcon;
  tone: "red" | "amber" | "brand";
  title: string;
  text: string;
  onClick: () => void;
}) {
  const ic = { red: "bg-red-50 text-red-600", amber: "bg-amber-50 text-amber-600", brand: "bg-brand-50 text-brand-700" }[tone];
  return (
    <li>
      <button onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-brand-50/50 sm:px-5">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${ic}`}>
          <Icon size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-brand-900">{title}</span>
          <span className="block truncate text-xs text-brand-900/55">{text}</span>
        </span>
        <ArrowRight size={16} className="shrink-0 text-brand-900/30" />
      </button>
    </li>
  );
}

export function AdminOverview({ isAdmin, go }: { isAdmin: boolean; go: (t: OverviewTarget) => void }) {
  const { data: pending, loading } = usePendingPayments();
  const { data: subs } = useAllSubscriptions();
  const { data: pickups } = useOpenPickups();
  const { data: deliveryItems } = useDeliveryItems();

  const today = dayKey(new Date());
  const overdue = pickups.filter((p) => p.requested_date && dayKey(p.requested_date.toDate()) < today);
  const dueToday = pickups.filter((p) => !p.requested_date || dayKey(p.requested_date.toDate()) === today);
  const deliveryCustomers = new Set(deliveryItems.map((d) => d.customer_id)).size;
  const active = subs.filter((s) => s.status === "active");
  const awaiting = subs.filter((s) => s.status === "pending");
  const renewals = subs.filter((s) => renewalDue(s));
  const pendingTotal = pending.reduce((n, p) => n + p.amount, 0);
  const mrr = active.reduce((n, s) => n + s.price, 0);

  const tasks: React.ComponentProps<typeof Task>[] = [];
  if (pending.length)
    tasks.push({ icon: CreditCard, tone: "amber", title: `Confirm ${pending.length} payment${pending.length > 1 ? "s" : ""}`, text: `${naira(pendingTotal)} waiting for review`, onClick: () => go("payments") });
  if (isAdmin && overdue.length)
    tasks.push({ icon: AlertTriangle, tone: "red", title: `${overdue.length} overdue pickup${overdue.length > 1 ? "s" : ""}`, text: overdue.map((p) => p.customer_name).join(", "), onClick: () => go("logistics") });
  if (isAdmin && dueToday.length)
    tasks.push({ icon: CalendarClock, tone: "brand", title: `${dueToday.length} pickup${dueToday.length > 1 ? "s" : ""} today`, text: dueToday.map((p) => p.customer_name).join(", "), onClick: () => go("logistics") });
  if (isAdmin && deliveryCustomers)
    tasks.push({ icon: Truck, tone: "brand", title: `Deliver to ${deliveryCustomers} customer${deliveryCustomers > 1 ? "s" : ""}`, text: `${deliveryItems.length} items ready or out for delivery`, onClick: () => go("logistics") });
  if (awaiting.length)
    tasks.push({ icon: Users, tone: "amber", title: `${awaiting.length} new plan${awaiting.length > 1 ? "s" : ""} awaiting payment`, text: awaiting.map((s) => s.customer_name).join(", "), onClick: () => go("subscriptions") });
  if (renewals.length)
    tasks.push({ icon: RefreshCw, tone: "amber", title: `${renewals.length} renewal${renewals.length > 1 ? "s" : ""} due within 7 days`, text: renewals.map((s) => s.customer_name).join(", "), onClick: () => go("subscriptions") });

  const upcoming = [...renewals].sort((a, b) => (a.end_date?.toMillis() ?? 0) - (b.end_date?.toMillis() ?? 0)).slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatTile icon={CreditCard} tone={pending.length ? "amber" : "brand"} label="Payments to confirm" value={pending.length} hint={naira(pendingTotal)} onClick={() => go("payments")} />
        {isAdmin ? (
          <StatTile icon={Truck} tone={overdue.length ? "red" : "brand"} label="Open pickups" value={pickups.length} hint={overdue.length ? `${overdue.length} overdue` : `${dueToday.length} today`} onClick={() => go("logistics")} />
        ) : (
          <StatTile icon={RefreshCw} tone={renewals.length ? "amber" : "brand"} label="Renewals due" value={renewals.length} hint="Within 7 days" onClick={() => go("subscriptions")} />
        )}
        <StatTile icon={PackageCheck} tone="green" label="Active plans" value={active.length} hint={`${awaiting.length} awaiting payment`} onClick={() => go("subscriptions")} />
        <StatTile icon={Users} label="Monthly plan value" value={naira(mrr)} hint="Active subscriptions" onClick={() => go("subscriptions")} />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader icon={CheckCircle2} title="Needs attention" subtitle="Your to-do list, updated live" />
          {loading ? null : tasks.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="All caught up" text="Nothing needs your attention right now." />
          ) : (
            <ul className="divide-y divide-brand-900/[0.06]">
              {tasks.map((t) => (
                <Task key={t.title} {...t} />
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader icon={RefreshCw} title="Upcoming renewals" subtitle="Plans ending in the next 7 days" />
          {upcoming.length === 0 ? (
            <EmptyState icon={RefreshCw} title="No renewals due" text="Plans that end soon will show here." />
          ) : (
            <ul className="divide-y divide-brand-900/[0.06]">
              {upcoming.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-brand-900">{s.customer_name}</p>
                    <p className="text-xs text-brand-900/55">
                      {s.plan_name} · {naira(s.price)}
                    </p>
                  </div>
                  <Badge tone="amber">{fmtDate(s.end_date)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
