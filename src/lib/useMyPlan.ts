"use client";

import { useMyPayments, useMySubscriptions } from "./hooks";
import { isLive, renewalDue } from "./subscriptions";

/**
 * The customer's plan state, worked out the same way everywhere:
 * the current plan, a requested change waiting for payment, and what is payable now.
 */
export function useMyPlan(uid: string | undefined) {
  const { data: subs, loading } = useMySubscriptions(uid);
  const { data: payments } = useMyPayments(uid);
  const live = subs.filter(isLive);
  const current = live.find((s) => s.status !== "pending") ?? live[0];
  const waiting = live.find((s) => s.status === "pending" && s.id !== current?.id);
  const payable = waiting ?? (current && (current.status === "pending" || renewalDue(current)) ? current : null);
  const paymentNoticeSent = !!payable && payments.some((p) => p.subscription_id === payable.id && p.status === "pending");
  return { subs, live, current, waiting, payable, payments, paymentNoticeSent, loading, isActive: current?.status === "active" };
}
