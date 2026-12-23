import "server-only";
import { adminAuth, adminDb } from "./firebase-admin";

export class HttpError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Verifies the caller's Firebase ID token and returns their profile if they are admin or accountant. */
export async function requireStaff(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) throw new HttpError("Not signed in.", 401);
  let uid: string;
  try {
    uid = (await adminAuth().verifyIdToken(token)).uid;
  } catch {
    throw new HttpError("Session expired. Log in again.", 401);
  }
  const doc = await adminDb().doc(`users/${uid}`).get();
  const role = doc.data()?.role;
  if (role !== "admin" && role !== "accountant") throw new HttpError("Staff only.", 403);
  return { uid, name: (doc.data()?.name as string) ?? "Staff", role: role as string };
}

/** Verifies any signed-in user and returns their uid and role. */
export async function requireUser(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) throw new HttpError("Not signed in.", 401);
  let uid: string;
  try {
    uid = (await adminAuth().verifyIdToken(token)).uid;
  } catch {
    throw new HttpError("Session expired. Log in again.", 401);
  }
  const doc = await adminDb().doc(`users/${uid}`).get();
  const role = (doc.data()?.role as string) ?? "customer";
  return { uid, role };
}
