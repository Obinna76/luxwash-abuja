import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { fmtDate, itemsUsed, renewalDue, statusLabel, type Subscription } from "@/lib/subscriptions";
import { naira } from "@/lib/site";
import { Badge, Card, type BadgeTone } from "./dashboard/ui";

const statusTone: Record<Subscription["status"], BadgeTone> = {
  active: "green",
  pending: "amber",
  paused: "gray",
  ended: "gray",
};

/** Compact plan summary for the dashboard. The plan page has the full details and plan changes. */
export function SubscriptionCard({ sub, onUpgrade }: { sub: Subscription; onUpgrade?: () => void }) {
  const used = itemsUsed(sub);
  const pct = Math.min(100, Math.round((used / sub.max_items) * 100));
  const over = used > sub.max_items;
  const near = !over && pct >= 80;
  const renew = renewalDue(sub);

  return (
    <Card id="plan">
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 truncate text-xl font-extrabold tracking-tight text-brand-900">{sub.plan_name}</h2>
          <Badge tone={statusTone[sub.status]}>{statusLabel[sub.status]}</Badge>
        </div>
        <p className="mt-0.5 text-sm text-brand-900/60">
          <span className="font-semibold text-brand-900">{naira(sub.price)}</span> / month · {sub.min_items}–{sub.max_items} items per week
        </p>

        {sub.status === "pending" ? (
          <div className="mt-4 flex gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-sm text-amber-900">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Complete payment to activate this plan</p>
              <p className="mt-0.5 text-amber-900/80">
                Use the payment details on this page. Your plan starts as soon as we confirm your transfer.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-brand-900">Items used this week</span>
              <span className="tabular-nums text-brand-900/60">
                <span className="text-base font-bold text-brand-900">{used}</span> of {sub.max_items}
              </span>
            </div>
            <div
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-100/70"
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
            <p className="mt-1.5 text-xs text-brand-900/50">
              {over
                ? "You are over this week's allowance."
                : `${Math.max(0, sub.max_items - used)} items left. Resets every 7 days.`}
            </p>
          </div>
        )}

        {over && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 p-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-red-700">
              <AlertTriangle size={18} /> You&apos;ve gone over your weekly items. Move to a bigger plan to continue.
            </p>
            {onUpgrade && (
              <button
                onClick={onUpgrade}
                className="whitespace-nowrap rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
              >
                Upgrade plan
              </button>
            )}
          </div>
        )}

        <div className="mt-3 flex items-end justify-between gap-3 border-t border-brand-900/[0.06] pt-3">
          {sub.status !== "pending" && (
            <dl className="flex min-w-0 gap-4 text-xs sm:gap-6">
              <div>
                <dt className="text-brand-900/50">Started</dt>
                <dd className="mt-0.5 font-semibold text-brand-900">{fmtDate(sub.start_date)}</dd>
              </div>
              <div>
                <dt className="text-brand-900/50">{renew ? "Renews soon" : "Renews"}</dt>
                <dd className={`mt-0.5 font-semibold ${renew ? "text-amber-700" : "text-brand-900"}`}>{fmtDate(sub.end_date)}</dd>
              </div>
            </dl>
          )}
          <Link
            href="/plan?change=1"
            className="whitespace-nowrap ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
          >
            Change plan <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </Card>
  );
}
