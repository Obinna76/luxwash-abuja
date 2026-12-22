import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { getDb, getFirebaseAuth } from "./firebase";
import type { ItemStatus } from "./items";

/** Sets the status of many items and records a history entry for each. */
export async function updateItemStatuses(
  ids: string[],
  status: ItemStatus,
  note: string,
  by: { uid: string; name: string },
) {
  const db = getDb();
  // 2 writes per item; keep each batch under Firestore's 500-write limit.
  for (let i = 0; i < ids.length; i += 200) {
    const batch = writeBatch(db);
    ids.slice(i, i + 200).forEach((id) => {
      const ref = doc(db, "items", id);
      batch.update(ref, { current_status: status, updated_at: serverTimestamp() });
      batch.set(doc(collection(ref, "history")), {
        status,
        note: note.trim(),
        changed_by: by.uid,
        changed_by_name: by.name,
        changed_at: serverTimestamp(),
      });
    });
    await batch.commit();
  }
  void notifyItemsChanged(ids, status);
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
