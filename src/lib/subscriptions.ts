import type { Timestamp } from "firebase/firestore";

export type PlanDoc = {
  id: string;
  name: string;
  price: number;
  min_items: number;
  max_items: number;
  active: boolean;
  popular: boolean;
  sort: number;
  blurb: string;
};

export type SubStatus = "pending" | "active" | "paused" | "ended";

export type Subscription = {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  plan_id: string;
  plan_name: string;
  price: number;
  min_items: number;
  max_items: number;
  status: SubStatus;
  start_date: Timestamp | null;
  end_date: Timestamp | null;
  week_start: Timestamp | null;
  items_this_week: number;
  created_at: Timestamp | null;
};

export const statusLabel: Record<SubStatus, string> = {
  pending: "Awaiting payment",
  active: "Active",
  paused: "Paused",
  ended: "Ended",
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Weekly windows run in 7-day blocks counted from the subscription's start date. */
export function currentWeek(start: Date, now = new Date()) {
  const n = Math.max(0, Math.floor((now.getTime() - start.getTime()) / WEEK_MS));
  const from = new Date(start.getTime() + n * WEEK_MS);
  return { from, to: new Date(from.getTime() + WEEK_MS) };
}

/** Items used in the current week (counter resets automatically when a new week begins). */
export function itemsUsed(sub: Subscription, now = new Date()) {
  if (!sub.start_date || !sub.week_start) return 0;
  const w = currentWeek(sub.start_date.toDate(), now);
  return sub.week_start.toDate() >= w.from ? sub.items_this_week : 0;
}

export const isLive = (s: Subscription) => s.status === "pending" || s.status === "active" || s.status === "paused";

export const fmtDate = (t: Timestamp | null | undefined) =>
  t ? t.toDate().toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "—";

/** True when an active plan ends within 7 days (or has already passed its end date). */
export function renewalDue(sub: Subscription, now = new Date()) {
  return sub.status === "active" && !!sub.end_date && sub.end_date.toMillis() - now.getTime() < 7 * 864e5;
}

const DAY_MS = 864e5;

/** Whole days from now until `t` (0 when it is today or already past). */
export function daysUntil(t: Timestamp | Date | null | undefined, now = new Date()) {
  if (!t) return null;
  const d = t instanceof Date ? t : t.toDate();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.max(0, Math.round((end - start) / DAY_MS));
}

/** The current 7-day allowance window for a plan, or null before it starts. */
export function weekWindow(sub: Subscription, now = new Date()) {
  if (!sub.start_date) return null;
  const w = currentWeek(sub.start_date.toDate(), now);
  return { ...w, daysLeft: Math.max(0, Math.ceil((w.to.getTime() - now.getTime()) / DAY_MS)) };
}

/** Share (0–100) of the billing period already used, and days left in it. */
export function periodProgress(sub: Subscription, now = new Date()) {
  if (!sub.start_date || !sub.end_date) return null;
  const a = sub.start_date.toMillis();
  const b = sub.end_date.toMillis();
  const pct = b > a ? Math.min(100, Math.max(0, ((now.getTime() - a) / (b - a)) * 100)) : 100;
  return { pct: Math.round(pct), daysLeft: Math.max(0, Math.ceil((b - now.getTime()) / DAY_MS)) };
}

/** Items logged in each of the last `weeks` allowance windows, oldest first. */
export function weeklyCounts(
  createdAt: (Timestamp | null)[],
  sub: Subscription,
  weeks = 6,
  now = new Date(),
) {
  if (!sub.start_date) return [];
  const start = sub.start_date.toDate();
  const cur = currentWeek(start, now);
  const out: { from: Date; to: Date; count: number; current: boolean }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const from = new Date(cur.from.getTime() - i * WEEK_MS);
    if (from < start) continue;
    const to = new Date(from.getTime() + WEEK_MS);
    const count = createdAt.filter((t) => t && t.toMillis() >= from.getTime() && t.toMillis() < to.getTime()).length;
    out.push({ from, to, count, current: i === 0 });
  }
  return out;
}

export const shortDate = (d: Date) => d.toLocaleDateString("en-NG", { day: "numeric", month: "short" });

/** "Today", "Tomorrow", "In 3 days"… from daysUntil(). */
export const countdown = (days: number | null) =>
  days === null ? "" : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
