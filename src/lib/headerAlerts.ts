"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { getDb } from "./firebase";
import type { SupportThread } from "./support";

/** True while there is at least one live promotion, even if the banner was closed. */
export function useHasLivePromotion(enabled: boolean) {
  const [has, setHas] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    fetch("/api/promotions")
      .then((r) => (r.ok ? r.json() : { promotions: [] }))
      .then((d) => setHas(d.promotions.length > 0))
      .catch(() => {}); // no dot if offers can't be checked
  }, [enabled]);
  return enabled && has;
}

// When the customer last saw their chat, remembered on this device.
const seenKey = (uid: string) => `lw-support-seen-${uid}`;
const SEEN_EVENT = "lw-support-seen";

function readSeen(uid: string) {
  try {
    return Number(localStorage.getItem(seenKey(uid))) || 0;
  } catch {
    return 0;
  }
}

/** Call with the time of the newest message the customer has on screen. */
export function markSupportSeen(uid: string, at: number) {
  if (at <= readSeen(uid)) return;
  try {
    localStorage.setItem(seenKey(uid), String(at));
    window.dispatchEvent(new Event(SEEN_EVENT));
  } catch {
    /* storage unavailable: the dot stays until it is */
  }
}

function subscribeSeen(onChange: () => void) {
  window.addEventListener(SEEN_EVENT, onChange);
  window.addEventListener("storage", onChange); // seen in another tab
  return () => {
    window.removeEventListener(SEEN_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * "waiting": the customer wrote last and the team hasn't answered.
 * "unread": the team replied and the customer hasn't opened it.
 */
export function useSupportAlert(uid: string | undefined): "unread" | "waiting" | null {
  const [state, setState] = useState<{ uid: string; thread: SupportThread | null } | null>(null);
  const seen = useSyncExternalStore(subscribeSeen, () => (uid ? readSeen(uid) : 0), () => 0);

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(getDb(), "support", uid),
      (snap) => setState({ uid, thread: snap.exists() ? (snap.data() as SupportThread) : null }),
      () => setState(null),
    );
  }, [uid]);

  const thread = uid && state?.uid === uid ? state.thread : null;
  if (!thread) return null;
  if (thread.needs_reply) return "waiting";
  return (thread.updated_at?.toMillis() ?? 0) > seen ? "unread" : null;
}
