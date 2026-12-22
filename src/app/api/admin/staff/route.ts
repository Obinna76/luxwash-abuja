import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return fail("Not signed in.", 401);

  try {
    const caller = await adminAuth().verifyIdToken(token);
    const callerDoc = await adminDb().doc(`users/${caller.uid}`).get();
    if (callerDoc.data()?.role !== "admin") return fail("Only an admin can do this.", 403);

    const { name, email, password, role } = await req.json();
    if (typeof name !== "string" || !name.trim()) return fail("Name is required.", 400);
    if (typeof email !== "string" || !email.includes("@")) return fail("Valid email is required.", 400);
    if (typeof password !== "string" || password.length < 8) return fail("Password must be at least 8 characters.", 400);
    if (role !== "admin" && role !== "accountant") return fail("Invalid role.", 400);

    const created = await adminAuth().createUser({ email: email.trim(), password, displayName: name.trim() });
    await adminDb().doc(`users/${created.uid}`).set({
      name: name.trim(),
      phone: "",
      email: email.trim(),
      role,
      created_at: FieldValue.serverTimestamp(),
    });
    return NextResponse.json({ uid: created.uid });
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "auth/email-already-exists") return fail("That email is already in use.", 409);
    if (code?.startsWith("auth/id-token") || code === "auth/argument-error") return fail("Session expired. Log in again.", 401);
    console.error("create staff failed", err);
    return fail("Could not create the account.", 500);
  }
}
