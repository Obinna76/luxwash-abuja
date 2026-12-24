"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { getDb } from "./firebase";

/** A customer's free clothes left, live. 0 if they have none or it can't be read. */
export function useFreeClothes(uid: string | undefined) {
  const [state, setState] = useState<{ uid: string; balance: number } | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(getDb(), "referral_accounts", uid),
      (snap) => setState({ uid, balance: snap.data()?.free_balance ?? 0 }),
      () => setState({ uid, balance: 0 }),
    );
  }, [uid]);
  return uid && state?.uid === uid ? state.balance : 0;
}
