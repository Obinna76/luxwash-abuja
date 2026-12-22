import type { Timestamp } from "firebase/firestore";

export type PaymentStatus = "pending" | "confirmed" | "rejected";

export type Payment = {
  id: string;
  customer_id: string;
  customer_name: string;
  subscription_id: string;
  plan_name: string;
  amount: number;
  method: "transfer" | "cash" | "card";
  reference: string;
  status: PaymentStatus;
  kind: "new" | "renewal";
  reject_reason?: string;
  confirmed_by_name?: string;
  created_at: Timestamp | null;
  paid_at?: Timestamp | null;
};

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  rejected: "Rejected",
};
