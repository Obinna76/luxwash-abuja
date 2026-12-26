import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebase-admin";
import type { NewNotification } from "./notifications";

/** Puts a notification in a customer's bell. Never throws: a failure must not stop the action that caused it. */
export async function notifyUser(uid: string, n: NewNotification) {
  try {
    await adminDb().collection("notifications").add({ uid, ...n, read: false, created_at: FieldValue.serverTimestamp() });
  } catch (err) {
    console.error("in-app notification failed", err);
  }
}
