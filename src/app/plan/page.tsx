"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeftRight, CalendarDays, CheckCircle2, Clock, History, Info, Receipt, Shirt, Truck, X } from "lucide-react";
import { CustomerPage, HeroPanel } from "@/components/CustomerPage";
import { LogoIcon } from "@/components/Logo";
import { HeroToggle, PromoImageCard } from "@/components/PromoImageCard";
import { PaymentSection } from "@/components/PaymentSection";
import { PlanPicker } from "@/components/PlanPicker";
import { useAuth } from "@/components/AuthProvider";
import { Badge, Card, CardHeader, EmptyState, Skeleton, secondaryBtn, type BadgeTone } from "@/components/dashboard/ui";
import { paymentStatusLabel, type PaymentStatus } from "@/lib/payments";
import { naira } from "@/lib/site";
import { fmtDate, periodProgress, renewalDue, statusLabel, type SubStatus } from "@/lib/subscriptions";
import { useMyPlan } from "@/lib/useMyPlan";

const subTone: Record<SubStatus, BadgeTone> = { active: "green", pending: "amber", paused: "gray", ended: "gray" };
const payTone: Record<PaymentStatus, BadgeTone> = { confirmed: "green", pending: "amber", rejected: "red" };

const PERKS = [
  { icon: Truck, text: "Free pickup and delivery" },
  { icon: LogoIcon, text: "Washed, dried and ironed" },
  { icon: CheckCircle2, text: "Every item tagged and tracked" },
];

function Content() {
  const { user } = useAuth();
  const { subs, current, waiting, payable, payments, loading } = useMyPlan(user?.uid);
  // "Change plan" on the dashboard links here with ?change=1, to land on the open plan chooser.
  const wantsChange = useSearchParams().get("change") === "1";
  const [choosing, setChoosing] = useState(wantsChange);

  useEffect(() => {
    if (wantsChange && !loading) document.getElementById("change")?.scrollIntoView();
  }, [wantsChange, loading]);

  if (loading) {
    return (
      <>
        <Skeleton className="h-44 rounded-3xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </>
    );
  }

  if (!current) {
    return (
      <Card>
        <CardHeader icon={LogoIcon} title="Choose your plan" subtitle="Monthly billing. Free pickup and delivery on every plan." />
        <div className="p-4 sm:p-5">
          <PlanPicker />
        </div>
      </Card>
    );
  }

  const period = periodProgress(current);
  const renew = renewalDue(current);
  const history = subs.filter((s) => s.id !== current.id);

  const status = (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] leading-4 font-semibold ring-1 ring-inset ring-white/20 backdrop-blur">
      <span className={`h-1 w-1 rounded-full ${current.status === "active" ? "bg-leaf-400" : "bg-amber-300"}`} />
      {statusLabel[current.status]}
    </span>
  );
  const price = (
    <p className="text-sm text-white/75">
      <span className="text-base font-bold text-white">{naira(current.price)}</span> / month
    </p>
  );
  const included = (
    <ul className="grid gap-2 text-xs text-white/80 sm:grid-cols-2">
      {[{ icon: Shirt, text: `${current.min_items}–${current.max_items} items a week` }, ...PERKS].map((p) => (
        <li key={p.text} className="flex items-center gap-2">
          <p.icon size={14} className="shrink-0 text-leaf-400" /> {p.text}
        </li>
      ))}
    </ul>
  );
  const billing = period && current.status !== "pending" && (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-white/70">Billing period</span>
        <span className="font-semibold">
          {period.daysLeft} day{period.daysLeft === 1 ? "" : "s"} left
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={period.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Billing period used">
        <div className={`h-full rounded-full ${renew ? "bg-amber-300" : "bg-leaf-400"}`} style={{ width: `${period.pct}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between gap-3 text-[11px] text-white/75">
        <span>Started {fmtDate(current.start_date)}</span>
        <span className={renew ? "font-semibold text-amber-300" : ""}>Renews {fmtDate(current.end_date)}</span>
      </div>
    </div>
  );

  return (
    <>
      <PromoImageCard
        placement="show_on_plan"
        toggleLabel="Plan details"
        footer={billing}
        badge={
          <>
            <p className="text-[11px] font-semibold text-white/80 sm:text-sm">Current plan</p>
            <h2 className="truncate text-xl font-extrabold leading-tight tracking-tight sm:text-3xl">{current.plan_name}</h2>
            <p className="whitespace-nowrap text-[11px] text-white/80 sm:text-sm">
              <span className="font-bold text-white">{naira(current.price)}</span> / month
            </p>
          </>
        }
        fallback={
          <HeroPanel>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-white/60">Current plan</p>
                <h2 className="my-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">{current.plan_name}</h2>
                {price}
              </div>
              {status}
            </div>
            <HeroToggle label="What's included">{included}</HeroToggle>
            {billing && <div className="mt-3 border-t border-white/10 pt-3">{billing}</div>}
          </HeroPanel>
        }
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-xs text-white/75">Status</p>
          {status}
        </div>
        {included}
      </PromoImageCard>

      {waiting && (
        <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-white p-4 text-sm shadow-card sm:p-5">
          <Info size={18} className="mt-0.5 shrink-0 text-brand-700" />
          <p className="text-brand-900/70">
            <span className="font-semibold text-brand-900">Plan change requested: {waiting.plan_name}.</span> It replaces your current
            plan once payment is confirmed.
          </p>
        </div>
      )}

      {payable && <PaymentSection uid={user!.uid} payable={payable} showHistory={false} />}

      <Card id="change" className={choosing && !waiting ? "" : "[&>div]:border-b-0"}>
        <CardHeader
          icon={ArrowLeftRight}
          title="Change plan"
          subtitle={waiting ? "A change is already waiting for payment" : "Move up or down at any time"}
          action={
            !waiting &&
            (choosing ? (
              <button onClick={() => setChoosing(false)} className={secondaryBtn} aria-label="Close plan chooser">
                <X size={16} /> <span className="hidden sm:inline">Cancel</span>
              </button>
            ) : (
              <button
                onClick={() => setChoosing(true)}
                className="shrink-0 whitespace-nowrap rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
              >
                Compare plans
              </button>
            ))
          }
        />
        {choosing && !waiting && (
          <div className="p-4 sm:p-5">
            <PlanPicker onDone={() => setChoosing(false)} currentPlanId={current.plan_id} />
          </div>
        )}
      </Card>

      <Card>
        <CardHeader icon={Receipt} title="Payments" subtitle="Every transfer you've told us about" />
        {payments.length === 0 ? (
          <EmptyState icon={Receipt} title="No payments yet" text="Payments you make for your plan will show up here." />
        ) : (
          <ul className="divide-y divide-brand-900/[0.06]">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                  <Receipt size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-brand-900">{p.plan_name}</p>
                  <p className="truncate text-xs text-brand-900/55">
                    {p.kind === "renewal" ? "Renewal" : "New plan"} · {fmtDate(p.paid_at ?? p.created_at)}
                  </p>
                  {p.reference && <p className="truncate font-mono text-xs text-brand-900/45">{p.reference}</p>}
                  {p.status === "rejected" && p.reject_reason && <p className="mt-0.5 text-xs text-red-600">{p.reject_reason}</p>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <p className="text-sm font-bold tabular-nums text-brand-900">{naira(p.amount)}</p>
                  <Badge tone={payTone[p.status]}>{paymentStatusLabel[p.status]}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {history.length > 0 && (
        <Card>
          <CardHeader icon={History} title="Plan history" subtitle="Plans you've had with us" />
          <ul className="divide-y divide-brand-900/[0.06]">
            {history.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-500">
                  {s.status === "pending" ? <Clock size={17} /> : <CalendarDays size={17} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-brand-900">{s.plan_name}</p>
                  <p className="truncate text-xs text-brand-900/55">
                    {naira(s.price)} / month · {s.start_date ? `${fmtDate(s.start_date)} – ${fmtDate(s.end_date)}` : `Requested ${fmtDate(s.created_at)}`}
                  </p>
                </div>
                <Badge tone={subTone[s.status]}>{statusLabel[s.status]}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

export default function PlanPage() {
  return (
    <CustomerPage title="My plan">
      <Content />
    </CustomerPage>
  );
}
