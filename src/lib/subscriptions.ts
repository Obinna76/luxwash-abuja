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
