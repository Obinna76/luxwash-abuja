"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Download } from "lucide-react";
import { ColumnChart } from "./charts/ColumnChart";
import { useAllSubscriptions, useCustomers, useItemsSince, usePaymentsSince } from "@/lib/hooks";
import { ITEM_STATUSES } from "@/lib/items";
import { bucketize, csvEscape, startOfMonth, windowStart, type Granularity } from "@/lib/reports";
import { naira } from "@/lib/site";
import { fmtDate, itemsUsed, renewalDue } from "@/lib/subscriptions";

function Tile({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="rounded-2xl border border-brand-900/[0.06] bg-white p-4 shadow-card">
      <p className="text-xs font-bold text-brand-900/55">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-brand-900">{value}</p>
      {note && <p className="mt-0.5 text-xs font-semibold text-brand-900/45">{note}</p>}
    </div>
  );
}

const H = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mb-3 mt-8 text-base font-bold text-brand-900 first:mt-0">{children}</h2>
);

function Finance() {
  const [since] = useState(() => windowStart("month").getTime());
  const { data: payments } = usePaymentsSince(since);
  const { data: subs } = useAllSubscriptions();
  const [g, setG] = useState<Granularity>("month");

  const confirmed = useMemo(
    () =>
      payments
        .filter((p) => p.status === "confirmed")
        .map((p) => ({ p, date: (p.paid_at ?? p.created_at)?.toDate() ?? new Date(0) })),
    [payments],
  );
  const series = bucketize(confirmed.map((c) => ({ date: c.date, value: c.p.amount })), g);

  const monthStart = startOfMonth(new Date());
  const lastMonthStart = new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1);
  const thisMonth = confirmed.filter((c) => c.date >= monthStart).reduce((n, c) => n + c.p.amount, 0);
  const lastMonth = confirmed.filter((c) => c.date >= lastMonthStart && c.date < monthStart).reduce((n, c) => n + c.p.amount, 0);
  const activeValue = subs.filter((s) => s.status === "active").reduce((n, s) => n + s.price, 0);

  const pendingPayments = payments.filter((p) => p.status === "pending");
  const noticeFor = new Set(pendingPayments.map((p) => p.subscription_id));
  const outstanding = subs.filter((s) => s.status === "pending" || renewalDue(s));
  const outstandingTotal = outstanding.reduce((n, s) => n + s.price, 0);

  function exportCsv() {
    const rows = [["Date", "Customer", "Plan", "Amount", "Method", "Reference", "Confirmed by"]];
    confirmed
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .forEach(({ p, date }) =>
        rows.push([date.toISOString().slice(0, 10), p.customer_name, p.plan_name, String(p.amount), p.method, p.reference, p.confirmed_by_name ?? ""]),
      );
    const blob = new Blob([rows.map((r) => r.map(csvEscape).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "luxwash-payments.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const seg = (k: Granularity, label: string) => (
    <button
      key={k}
      onClick={() => setG(k)}
      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${g === k ? "bg-brand-700 text-white" : "bg-white text-brand-900/70 ring-1 ring-inset ring-brand-900/10 hover:bg-brand-50"}`}
    >
      {label}
    </button>
  );

  return (
    <>
      <H>Money</H>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Received this month" value={naira(thisMonth)} />
        <Tile label="Received last month" value={naira(lastMonth)} />
        <Tile label="Value of active plans" value={naira(activeValue)} note="per month" />
        <Tile label="Awaiting confirmation" value={pendingPayments.length} note={naira(pendingPayments.reduce((n, p) => n + p.amount, 0))} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {seg("day", "Daily")}
        {seg("week", "Weekly")}
        {seg("month", "Monthly")}
        <button onClick={exportCsv} className="ml-auto inline-flex items-center gap-1.5 text-sm font-bold text-brand-700">
          <Download size={16} /> Export CSV
        </button>
      </div>
      <div className="mt-3">
        <ColumnChart
          title="Payments received"
          subtitle={g === "day" ? "Last 14 days" : g === "week" ? "Last 8 weeks (Mon–Sun)" : "Last 6 months"}
          data={series}
          format={naira}
          axisPrefix="₦"
        />
      </div>

      <H>Outstanding · {naira(outstandingTotal)}</H>
      {outstanding.length === 0 ? (
        <p className="rounded-2xl border border-brand-900/[0.06] bg-white p-4 text-sm text-brand-900/60 shadow-card">Nothing outstanding.</p>
      ) : (
        <ul className="divide-y divide-brand-900/[0.06] rounded-2xl border border-brand-900/[0.06] bg-white shadow-card">
          {outstanding.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
              <div>
                <p className="font-bold text-brand-900">{s.customer_name}</p>
                <p className="text-xs text-brand-900/55">
                  {s.plan_name} · {s.status === "pending" ? "New plan, not yet paid" : `Renewal due ${fmtDate(s.end_date)}`}
                </p>
              </div>
              <div className="text-right">
                <p className="font-extrabold text-brand-700">{naira(s.price)}</p>
                {noticeFor.has(s.id) && <p className="text-xs font-bold text-leaf-600">Customer says paid</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Operations() {
  const [since] = useState(() => windowStart("week").getTime());
  const { data: items } = useItemsSince(since);
  const { data: subs } = useAllSubscriptions();
  const { data: customers } = useCustomers();

  const logged = bucketize(
    items.filter((i) => i.created_at).map((i) => ({ date: i.created_at!.toDate(), value: 1 })),
    "week",
  );
  const thisWeek = logged[logged.length - 1]?.value ?? 0;

  const count = (st: string) => subs.filter((s) => s.status === st).length;
  const active = subs.filter((s) => s.status === "active");
  const mix = ["Basic", "Standard", "Premium"].map((n) => [n, active.filter((s) => s.plan_name === n).length] as const);

  const pipeline = ITEM_STATUSES.filter((s) => s.key !== "delivered").map((s) => ({
    label: s.label,
    n: items.filter((i) => i.current_status === s.key).length,
  }));
  const pipelineMax = Math.max(...pipeline.map((p) => p.n), 1);

  const limits = active
    .map((s) => ({ s, used: itemsUsed(s) }))
    .filter(({ s, used }) => used >= s.max_items * 0.8)
    .sort((a, b) => b.used / b.s.max_items - a.used / a.s.max_items);

  return (
    <>
      <H>Business</H>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Active plans" value={count("active")} note={`${count("pending")} awaiting payment · ${count("paused")} paused`} />
        <Tile label="Customers" value={customers.length} />
        <Tile label="Items logged this week" value={thisWeek} />
        <Tile label="Items in progress" value={pipeline.reduce((n, p) => n + p.n, 0)} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ColumnChart title="Items logged per week" subtitle="Last 8 weeks (Mon–Sun)" data={logged} format={(n) => `${n} items`} />

        <div className="rounded-2xl border border-brand-900/[0.06] bg-white p-4 shadow-card sm:p-5">
          <h3 className="text-base font-bold text-brand-900">Where the clothes are now</h3>
          <p className="text-xs font-semibold text-brand-900/50">Items not yet delivered</p>
          <ul className="mt-4 space-y-3">
            {pipeline.map((p) => (
              <li key={p.label} className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-3 text-sm">
                <span className="font-semibold text-brand-900/70">{p.label}</span>
                <span className="h-5">
                  <span className="block h-full rounded-r-[4px] bg-brand-700" style={{ width: `${(p.n / pipelineMax) * 100}%`, minWidth: p.n > 0 ? 4 : 0 }} />
                </span>
                <span className="text-right font-bold text-brand-900">{p.n}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs font-bold uppercase tracking-wider text-brand-900/45">Active plans by type</p>
          <p className="mt-1 text-sm font-semibold text-brand-900">
            {mix.map(([n, c]) => `${n} ${c}`).join(" · ")}
          </p>
        </div>
      </div>

      <H>Customers near or over their weekly limit</H>
      {limits.length === 0 ? (
        <p className="rounded-2xl border border-brand-900/[0.06] bg-white p-4 text-sm text-brand-900/60 shadow-card">Nobody is close to their limit this week.</p>
      ) : (
        <ul className="divide-y divide-brand-900/[0.06] rounded-2xl border border-brand-900/[0.06] bg-white shadow-card">
          {limits.map(({ s, used }) => {
            const over = used > s.max_items;
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                <div>
                  <p className="font-bold text-brand-900">{s.customer_name}</p>
                  <p className="text-xs text-brand-900/55">{s.plan_name} plan</p>
                </div>
                <p className={`inline-flex items-center gap-1.5 font-extrabold ${over ? "text-red-600" : "text-amber-700"}`}>
                  {over && <AlertTriangle size={16} />}
                  {used} / {s.max_items} {over ? "· over, suggest a new plan" : "· near limit"}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export function AdminReports({ role }: { role: "admin" | "accountant" }) {
  return (
    <section>
      {role === "admin" && <Operations />}
      <Finance />
    </section>
  );
}
