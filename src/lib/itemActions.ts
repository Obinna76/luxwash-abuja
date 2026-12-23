import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { getDb, getFirebaseAuth } from "./firebase";
import type { ItemStatus } from "./items";

/** One status move. `from` is the item's status before the change, used for history and undo. */
export type ItemChange = { id: string; from?: ItemStatus; to: ItemStatus };

const ITEMS_PER_BATCH = 200; // 2 writes per item, under Firestore's 500-write batch limit

/** Turns a Firestore error into a message an admin can act on. */
export function itemErrorMessage(err: unknown) {
  const code = (err as { code?: string })?.code ?? "";
  if (code === "permission-denied") return "You don't have permission to update items. Only the admin can do this.";
  if (code === "unavailable" || code === "deadline-exceeded") return "Connection problem. Check your internet and try again.";
  if (code === "not-found") return "One of these items no longer exists. Refresh the page and try again.";
  return "Could not update the items. Please try again.";
}

/**
 * Applies status changes and writes one history entry per item. Items already at their
 * target status are skipped, so repeated clicks never create duplicate history.
 * Returns the changes that were actually written.
 */
export async function applyItemChanges(
  changes: ItemChange[],
  note: string,
  by: { uid: string; name: string },
): Promise<ItemChange[]> {
  const real = changes.filter((c) => c.from !== c.to);
  const db = getDb();
  for (let i = 0; i < real.length; i += ITEMS_PER_BATCH) {
    const batch = writeBatch(db);
    real.slice(i, i + ITEMS_PER_BATCH).forEach((c) => {
      const ref = doc(db, "items", c.id);
      batch.update(ref, { current_status: c.to, updated_at: serverTimestamp() });
      batch.set(doc(collection(ref, "history")), {
        status: c.to,
        ...(c.from ? { from_status: c.from } : {}),
        note: note.trim(),
        changed_by: by.uid,
        changed_by_name: by.name,
        changed_at: serverTimestamp(),
      });
    });
    await batch.commit();
  }
  return real;
}

/** Emails customers about the changes, grouped by the status each item reached. */
export function notifyChanges(changes: ItemChange[]) {
  const byStatus = new Map<ItemStatus, string[]>();
  for (const c of changes) byStatus.set(c.to, [...(byStatus.get(c.to) ?? []), c.id]);
  byStatus.forEach((ids, status) => void notifyItemsChanged(ids, status));
}

/** Sets the status of many items and notifies customers straight away. */
export async function updateItemStatuses(
  ids: string[],
  status: ItemStatus,
  note: string,
  by: { uid: string; name: string },
) {
  const done = await applyItemChanges(ids.map((id) => ({ id, to: status })), note, by);
  notifyChanges(done);
}

const NOTIFY_STATUSES: string[] = ["received", "ready", "out_for_delivery", "delivered"];

/** Best-effort customer email. A failure here never affects the status update itself. */
export async function notifyItemsChanged(itemIds: string[], status: ItemStatus) {
  if (!NOTIFY_STATUSES.includes(status) || itemIds.length === 0) return;
  try {
    const token = await getFirebaseAuth().currentUser?.getIdToken();
    if (!token) return;
    await fetch("/api/notify/items", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ itemIds, status }),
    });
  } catch {
    // ignore: notifications are optional
  }
}
