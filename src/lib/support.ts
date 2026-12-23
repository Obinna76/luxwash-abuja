import type { Timestamp } from "firebase/firestore";

/** One support conversation per customer, stored at support/{customerId}. */
export type SupportThread = {
  id: string; // customer uid
  customer_id: string;
  customer_name: string;
  needs_reply: boolean; // true when the customer wrote last
  last_text: string;
  updated_at: Timestamp | null;
};

export const MAX_SUPPORT_MESSAGE = 1000;
