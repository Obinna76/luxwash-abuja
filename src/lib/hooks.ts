"use client";

import { useEffect, useState } from "react";
import { collection, doc, getCountFromServer, limit, onSnapshot, orderBy, query, Timestamp, where, type FirestoreError, type Query } from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "./firebase";
import { OPEN_STATUSES, type Item, type ItemStatus } from "./items";
import type { Payment } from "./payments";
import type { Issue, IssueMessage } from "./issues";
import type { SupportThread } from "./support";
import type { Profile } from "./roles";
import type { PlanDoc, Subscription } from "./subscriptions";

/** `withoutIndex` is a slower version of the query, used while its Firestore index doesn't exist yet. */
function useQuery<T>(build: () => Query | null, deps: unknown[], withoutIndex?: () => Query) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  useEffect(() => {
    const q = isFirebaseConfigured ? build() : null;
    if (!q) return;
    const listen = (target: Query, onError: (err: FirestoreError) => void) =>
      onSnapshot(
        target,
        (snap) => {
          setData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T));
          setLoading(false);
        },
        onError,
      );
    let stop = listen(q, (err) => {
      if (err.code === "failed-precondition" && withoutIndex) stop = listen(withoutIndex(), () => setLoading(false));
      else setLoading(false);
    });
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, loading };
}

export function usePlans() {
  const r = useQuery<PlanDoc>(() => collection(getDb(), "plans"), []);
  return { ...r, data: [...r.data].sort((a, b) => a.sort - b.sort) };
}

export function useMySubscriptions(uid: string | undefined) {
  const r = useQuery<Subscription>(
    () => (uid ? query(collection(getDb(), "subscriptions"), where("customer_id", "==", uid)) : null),
    [uid],
  );
  const sorted = [...r.data].sort((a, b) => (b.created_at?.toMillis() ?? 0) - (a.created_at?.toMillis() ?? 0));
  return { ...r, data: sorted };
}

export function useAllSubscriptions() {
  const r = useQuery<Subscription>(() => collection(getDb(), "subscriptions"), []);
  const sorted = [...r.data].sort((a, b) => (b.created_at?.toMillis() ?? 0) - (a.created_at?.toMillis() ?? 0));
  return { ...r, data: sorted };
}

export function useRecentItems() {
  return useQuery<Item>(
    () => query(collection(getDb(), "items"), orderBy("created_at", "desc"), limit(300)),
    [],
  );
}

export type Customer = Profile & { id: string };

export function useCustomers() {
  return useQuery<Customer>(() => query(collection(getDb(), "users"), where("role", "==", "customer")), []);
}

const itemsOf = (uid: string) => query(collection(getDb(), "items"), where("customer_id", "==", uid));
const newestFirst = (items: Item[]) => [...items].sort((a, b) => (b.created_at?.toMillis() ?? 0) - (a.created_at?.toMillis() ?? 0));

/** The customer's items that haven't been delivered yet, however old. */
export function useMyOpenItems(uid: string | undefined) {
  const r = useQuery<Item>(
    () => (uid ? query(itemsOf(uid), where("current_status", "in", OPEN_STATUSES)) : null),
    [uid],
    () => itemsOf(uid!),
  );
  return { ...r, data: newestFirst(r.data).filter((i) => i.current_status !== "delivered") };
}

/** The customer's newest `max` items, delivered or not. */
export function useMyRecentItems(uid: string | undefined, max: number) {
  const r = useQuery<Item>(
    () => (uid ? query(itemsOf(uid), orderBy("created_at", "desc"), limit(max)) : null),
    [uid, max],
    () => itemsOf(uid!),
  );
  return { ...r, data: newestFirst(r.data).slice(0, max) };
}

/** The customer's items logged since `sinceMs` (epoch ms). Keep `sinceMs` stable across renders. */
export function useMyItemsSince(uid: string | undefined, sinceMs: number) {
  const r = useQuery<Item>(
    () => (uid ? query(itemsOf(uid), where("created_at", ">=", Timestamp.fromMillis(sinceMs)), orderBy("created_at", "desc")) : null),
    [uid, sinceMs],
    () => itemsOf(uid!),
  );
  return { ...r, data: newestFirst(r.data).filter((i) => (i.created_at?.toMillis() ?? 0) >= sinceMs) };
}

/**
 * How many items the customer has ever sent, counted by the server without loading them.
 * Null until known. Counts again when `openCount` changes, since that is when items are added.
 */
export function useMyItemTotal(uid: string | undefined, openCount: number) {
  const [total, setTotal] = useState<number | null>(null);
  useEffect(() => {
    if (!uid || !isFirebaseConfigured) return;
    let current = true;
    getCountFromServer(itemsOf(uid)).then(
      (s) => current && setTotal(s.data().count),
      () => {}, // offline: the pages leave the total out
    );
    return () => {
      current = false;
    };
  }, [uid, openCount]);
  return total;
}

export type Pickup = {
  id: string;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  subscription_id?: string;
  address?: string;
  location?: import("./location").Location;
  note?: string;
  requested_date?: import("firebase/firestore").Timestamp | null;
  item_count: number;
  status: "requested" | "collected" | "cancelled" | string;
  created_at: import("firebase/firestore").Timestamp | null;
};

export function useOpenPickups() {
  const r = useQuery<Pickup>(() => query(collection(getDb(), "pickups"), where("status", "==", "requested")), []);
  const sorted = [...r.data].sort(
    (a, b) => (a.requested_date?.toMillis() ?? 0) - (b.requested_date?.toMillis() ?? 0),
  );
  return { ...r, data: sorted };
}

export function useMyPickups(uid: string | undefined) {
  const r = useQuery<Pickup>(
    () => (uid ? query(collection(getDb(), "pickups"), where("customer_id", "==", uid)) : null),
    [uid],
  );
  const sorted = [...r.data].sort((a, b) => (b.created_at?.toMillis() ?? 0) - (a.created_at?.toMillis() ?? 0));
  return { ...r, data: sorted };
}

export type HistoryEntry = {
  id: string;
  status: ItemStatus;
  note: string;
  changed_at: import("firebase/firestore").Timestamp | null;
};

export function useItemHistory(itemId: string) {
  const r = useQuery<HistoryEntry>(
    () => query(collection(getDb(), "items", itemId, "history"), orderBy("changed_at", "asc")),
    [itemId],
  );
  return r;
}

export function useMyPayments(uid: string | undefined) {
  const r = useQuery<Payment>(
    () => (uid ? query(collection(getDb(), "payments"), where("customer_id", "==", uid)) : null),
    [uid],
  );
  const sorted = [...r.data].sort((a, b) => (b.created_at?.toMillis() ?? 0) - (a.created_at?.toMillis() ?? 0));
  return { ...r, data: sorted };
}

export function useAllPayments() {
  return useQuery<Payment>(
    () => query(collection(getDb(), "payments"), orderBy("created_at", "desc"), limit(200)),
    [],
  );
}

/** Payments created since `sinceMs` (epoch ms). Keep `sinceMs` stable across renders. */
export function usePaymentsSince(sinceMs: number) {
  return useQuery<Payment>(
    () => query(collection(getDb(), "payments"), where("created_at", ">=", Timestamp.fromMillis(sinceMs)), limit(2000)),
    [sinceMs],
  );
}

export function useItemsSince(sinceMs: number) {
  return useQuery<Item>(
    () => query(collection(getDb(), "items"), where("created_at", ">=", Timestamp.fromMillis(sinceMs)), limit(5000)),
    [sinceMs],
  );
}

export function usePendingPayments() {
  return useQuery<Payment>(() => query(collection(getDb(), "payments"), where("status", "==", "pending")), []);
}

/** Items waiting to go out (ready or out for delivery). */
export function useDeliveryItems() {
  return useQuery<Item>(
    () => query(collection(getDb(), "items"), where("current_status", "in", ["ready", "out_for_delivery"])),
    [],
  );
}

export type UserRow = Profile & { id: string; disabled?: boolean; created_at?: Timestamp | null };

export function useAllUsers() {
  const r = useQuery<UserRow>(() => collection(getDb(), "users"), []);
  const sorted = [...r.data].sort((a, b) => a.name.localeCompare(b.name));
  return { ...r, data: sorted };
}

/** The user's profile photo (a small JPEG data URL stored in avatars/{uid}), or null. */
export function useAvatar(uid: string | undefined) {
  const [image, setImage] = useState<string | null>(null);
  useEffect(() => {
    if (!uid || !isFirebaseConfigured) return;
    return onSnapshot(
      doc(getDb(), "avatars", uid),
      (snap) => setImage((snap.data()?.image as string | undefined) ?? null),
      () => setImage(null),
    );
  }, [uid]);
  return uid ? image : null;
}

/** Every item that has not been delivered yet, however old. */
export function useOpenItems() {
  return useQuery<Item>(
    () => query(collection(getDb(), "items"), where("current_status", "in", ["received", "washing", "drying", "ready", "out_for_delivery"]), limit(3000)),
    [],
  );
}

export function useCustomerIssues(uid: string | undefined) {
  const r = useQuery<Issue>(
    () => (uid ? query(collection(getDb(), "issues"), where("customer_id", "==", uid)) : null),
    [uid],
  );
  const sorted = [...r.data].sort((a, b) => (b.created_at?.toMillis() ?? 0) - (a.created_at?.toMillis() ?? 0));
  return { ...r, data: sorted };
}

export function useAllIssues() {
  const r = useQuery<Issue>(() => collection(getDb(), "issues"), []);
  const sorted = [...r.data].sort((a, b) => (b.created_at?.toMillis() ?? 0) - (a.created_at?.toMillis() ?? 0));
  return { ...r, data: sorted };
}

export function useIssueMessages(issueId: string | null) {
  return useQuery<IssueMessage>(
    () => (issueId ? query(collection(getDb(), "issues", issueId, "messages"), orderBy("at", "asc")) : null),
    [issueId],
  );
}

/** Messages in one customer's support chat. */
export function useSupportMessages(customerId: string | undefined) {
  return useQuery<IssueMessage>(
    () => (customerId ? query(collection(getDb(), "support", customerId, "messages"), orderBy("at", "asc")) : null),
    [customerId],
  );
}

/** Every support thread, most recently active first (staff). */
export function useSupportThreads() {
  const r = useQuery<SupportThread>(() => collection(getDb(), "support"), []);
  const sorted = [...r.data].sort((a, b) => (b.updated_at?.toMillis() ?? 0) - (a.updated_at?.toMillis() ?? 0));
  return { ...r, data: sorted };
}

/** Items belonging to one customer (for choosing the item in a report). */
export function useItemsOf(customerId: string | undefined) {
  const r = useQuery<Item>(
    () => (customerId ? query(collection(getDb(), "items"), where("customer_id", "==", customerId)) : null),
    [customerId],
  );
  const sorted = [...r.data].sort((a, b) => (b.created_at?.toMillis() ?? 0) - (a.created_at?.toMillis() ?? 0));
  return { ...r, data: sorted };
}
