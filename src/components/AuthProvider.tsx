"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { clearLocalData, getDb, getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import type { Profile } from "@/lib/roles";

type AuthState = {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
};

const AuthContext = createContext<AuthState>({ user: null, profile: null, loading: true });

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    profile: null,
    loading: isFirebaseConfigured,
  });

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let stopProfile: (() => void) | undefined;
    let wasSignedIn = false;

    const stopAuth = onAuthStateChanged(getFirebaseAuth(), (user) => {
      stopProfile?.();
      if (!user) {
        setState({ user: null, profile: null, loading: false });
        if (wasSignedIn) clearLocalData();
        wasSignedIn = false;
        return;
      }
      wasSignedIn = true;
      setState((s) => ({ ...s, user, loading: true }));
      stopProfile = onSnapshot(
        doc(getDb(), "users", user.uid),
        (snap) =>
          setState({ user, profile: snap.exists() ? (snap.data() as Profile) : null, loading: false }),
        () => setState({ user, profile: null, loading: false }),
      );
    });

    return () => {
      stopAuth();
      stopProfile?.();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
