import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  clearIndexedDbPersistence,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
  type Firestore,
} from "firebase/firestore";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId);

function app(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(config);
}

// Lazy getters so the site still builds and renders before keys are added.
export const getFirebaseAuth = (): Auth => getAuth(app());

let db: Firestore | undefined;

/**
 * Firestore, keeping a copy of what was loaded in this browser. Reopening a page soon after then
 * only reads what changed, which keeps daily reads down.
 */
export function getDb(): Firestore {
  if (typeof window === "undefined") return getFirestore(app());
  if (!db) {
    try {
      db = initializeFirestore(app(), { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
    } catch {
      db = getFirestore(app()); // already started, e.g. after a hot reload in development
    }
  }
  return db;
}

/** Deletes the saved copy at sign-out, so the next person on this device can't see it. */
export async function clearLocalData() {
  const old = getDb();
  db = undefined; // the next getDb() starts afresh
  try {
    await terminate(old);
    await clearIndexedDbPersistence(old);
  } catch {
    /* another tab still has it open; that tab signs out too, and the last one to close it succeeds */
  }
}
