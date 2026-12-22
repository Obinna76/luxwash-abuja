import { AlertTriangle, CalendarDays, Package, RefreshCw } from "lucide-react";
import { fmtDate, itemsUsed, renewalDue, statusLabel, type Subscription } from "@/lib/subscriptions";
import { naira } from "@/lib/site";
import { Badge, Card, CardHeader, type BadgeTone } from "./dashboard/ui";

const statusTone: Record<Subscription["status"], BadgeTone> = {
  active: "green",
  pending: "amber",
  paused: "gray",
  ended: "gray",
};

export function SubscriptionCard({
  sub,
  onUpgrade,
  onChange,
}: {
  sub: Subscription;
  onUpgrade?: () => void;
  onChange?: () => void;
}) {
  const used = itemsUsed(sub);
  const pct = Math.min(100, Math.round((used / sub.max_items) * 100));
  const over = used > sub.max_items;
  const near = !over && pct >= 80;
  const renew = renewalDue(sub);

  return (
    <Card id="plan">
      <CardHeader
        icon={Package}
        title="My plan"
        subtitle="Your current laundry subscription"
        action={
          onChange && (
            <button onClick={onChange} className="text-sm font-semibold text-brand-700 hover:text-brand-800">
              Change plan
            </button>
          )
        }
      />

      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-2xl font-extrabold tracking-tight text-brand-900">{sub.plan_name}</h3>
            <p className="mt-1 text-sm text-brand-900/60">
              <span className="font-semibold text-brand-900">{naira(sub.price)}</span> / month · {sub.min_items}–
              {sub.max_items} items per week
            </p>
          </div>
          <Badge tone={statusTone[sub.status]}>{statusLabel[sub.status]}</Badge>
        </div>

        {sub.status === "pending" ? (
          <div className="mt-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Complete payment to activate this plan</p>
              <p className="mt-0.5 text-amber-900/80">
                Use the payment details on this page. Your plan starts as soon as we confirm your transfer.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold text-brand-900">Items used this week</span>
                <span className="tabular-nums text-brand-900/60">
                  <span className="text-base font-bold text-brand-900">{used}</span> of {sub.max_items}
                </span>
              </div>
              <div
                className="mt-2.5 h-2 overflow-hidden rounded-full bg-brand-100/70"
                role="progressbar"
                aria-valuenow={used}
                aria-valuemin={0}
                aria-valuemax={sub.max_items}
                aria-label="Items used this week"
              >
                <div
                  className={`h-full rounded-full transition-all ${over ? "bg-red-500" : near ? "bg-amber-500" : "bg-leaf-500"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-brand-900/50">
                {over
                  ? "You are over this week's allowance."
                  : `${Math.max(0, sub.max_items - used)} items left this week. Your allowance resets every 7 days.`}
              </p>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-brand-900/[0.06] bg-brand-900/[0.06]">
              <div className="bg-white p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-brand-900/50">
                  <CalendarDays size={14} /> Started
                </dt>
                <dd className="mt-1 text-sm font-semibold text-brand-900">{fmtDate(sub.start_date)}</dd>
              </div>
              <div className="bg-white p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-brand-900/50">
                  <RefreshCw size={14} /> Renews
                </dt>
                <dd className={`mt-1 text-sm font-semibold ${renew ? "text-amber-700" : "text-brand-900"}`}>
                  {fmtDate(sub.end_date)}
                  {renew && <span className="ml-1.5 text-xs font-medium">· due soon</span>}
                </dd>
              </div>
            </dl>
          </>
        )}

        {over && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-red-700">
              <AlertTriangle size={18} /> You&apos;ve gone over your weekly items. Move to a bigger plan to continue.
            </p>
            {onUpgrade && (
              <button
                onClick={onUpgrade}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Upgrade plan
              </button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
