import type { Timestamp } from "firebase/firestore";

export const ITEM_STATUSES = [
  { key: "received", label: "Received" },
  { key: "washing", label: "Washing" },
  { key: "drying", label: "Drying / Ironing" },
  { key: "ready", label: "Ready" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
] as const;

export type ItemStatus = (typeof ITEM_STATUSES)[number]["key"];

export const statusName = (k: string) => ITEM_STATUSES.find((s) => s.key === k)?.label ?? k;

export const CLOTHING_TYPES = [
  "Shirt", "T-shirt", "Trousers", "Jeans", "Dress", "Skirt", "Suit / Blazer", "Native wear",
  "Underwear", "Socks", "Bedsheet", "Duvet", "Pillowcase", "Towel", "Curtain", "Other",
];

export type Item = {
  id: string;
  tag_code: string;
  customer_id: string;
  customer_name: string;
  subscription_id: string;
  pickup_id: string;
  type: string;
  notes: string;
  current_status: ItemStatus;
  created_at: Timestamp | null;
  updated_at: Timestamp | null;
};

export const formatTag = (n: number) => `LW-${String(n).padStart(6, "0")}`;
