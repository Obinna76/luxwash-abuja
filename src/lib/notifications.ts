"use client";

import { useEffect, useState } from "react";
import { addDoc, collection, doc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where, writeBatch, type Timestamp } from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "./firebase";

/** What the notification is about. Decides the icon. */
export type NotificationKind = "items" | "payment" | "plan" | "report" | "support";

/** One entry in a customer's bell. Stored at notifications/{id}. */
export type AppNotification = {
  id: string;
  uid: string; // recipient
  kind: NotificationKind;
  title: string;
  body: string;
  href: string; // where tapping it goes, e.g. "/clothes"
  read: boolean;
  created_at: Timestamp | null;
};

export type NewNotification = Pick<AppNotification, "kind" | "title" | "body" | "href">;

const LIMIT = 30;

/** The signed-in customer's newest notifications, live. */
export function useNotifications(uid: string | undefined) {
  const [state, setState] = useState<{ uid: string; items: AppNotification[] } | null>(null);

  useEffect(() => {
    if (!uid || !isFirebaseConfigured) return;
    return onSnapshot(
      query(collection(getDb(), "notifications"), where("uid", "==", uid), orderBy("created_at", "desc"), limit(LIMIT)),
      (snap) => setState({ uid, items: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AppNotification) }),
      () => setState({ uid, items: [] }),
    );
  }, [uid]);

  return uid && state?.uid === uid ? state.items : [];
}

/** Marks one notification as read. Called when the customer opens it. */
export function markRead(id: string) {
  return updateDoc(doc(getDb(), "notifications", id), { read: true });
}

/** Marks every unread notification for this customer as read. */
export async function markAllRead(uid: string) {
  const snap = await getDocs(query(collection(getDb(), "notifications"), where("uid", "==", uid), where("read", "==", false)));
  if (snap.empty) return;
  const batch = writeBatch(getDb());
  snap.docs.forEach((d) => batch.update(d.ref, { read: true }));
  await batch.commit();
}

/**
 * Staff use this to notify a customer about something they just did in the app
 * (a new report, a support reply). Best effort: the action itself never waits on it.
 */
export function notifyCustomer(uid: string, n: NewNotification) {
  return addDoc(collection(getDb(), "notifications"), { uid, ...n, read: false, created_at: serverTimestamp() }).catch(() => {});
}
