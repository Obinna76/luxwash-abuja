import { AlertTriangle, CalendarDays } from "lucide-react";
import { fmtDate, itemsUsed, statusLabel, type Subscription } from "@/lib/subscriptions";
import { business, naira } from "@/lib/site";

export function SubscriptionCard({ sub, onUpgrade }: { sub: Subscription; onUpgrade?: () => void }) {
  const used = itemsUsed(sub);
  const pct = Math.min(100, Math.round((used / sub.max_items) * 100));
  const over = used > sub.max_items;
  const tone =
    sub.status === "active" ? "bg-leaf-50 text-leaf-600" : sub.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-brand-50 text-brand-700";

  return (
    <div className="rounded-3xl bg-white p-6 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-900/45">Your plan</p>
          <h2 className="text-2xl font-extrabold text-brand-900">{sub.plan_name}</h2>
          <p className="text-sm font-semibold text-brand-700">
            {naira(sub.price)} / month · {sub.min_items}–{sub.max_items} items / week
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${tone}`}>{statusLabel[sub.status]}</span>
      </div>

      {sub.status === "pending" ? (
        <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-bold">Complete payment to activate your plan</p>
          <p className="mt-1">
            Transfer {naira(sub.price)} to <strong>{business.bank.accountNumber}</strong> ({business.bank.bankName},{" "}
            {business.bank.accountName}), then send proof on WhatsApp.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5">
            <div className="flex justify-between text-sm font-bold text-brand-900">
              <span>Items this week</span>
              <span>
                {used} / {sub.max_items}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-brand-100">
              <div
                className={`h-full rounded-full ${over ? "bg-red-500" : "bg-leaf-500"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-brand-900/65">
            <CalendarDays size={16} /> Started {fmtDate(sub.start_date)} · Renews {fmtDate(sub.end_date)}
          </p>
        </>
      )}

      {over && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-red-50 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-red-700">
            <AlertTriangle size={18} /> You&apos;ve gone over your weekly items. Start a new plan to continue.
          </p>
          {onUpgrade && (
            <button onClick={onUpgrade} className="rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white">
              Start a new plan
            </button>
          )}
        </div>
      )}
    </div>
  );
}
