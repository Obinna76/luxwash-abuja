import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { HttpError, requireStaff } from "@/lib/server-auth";

const ROLES = ["customer", "accountant", "admin"] as const;
type Role = (typeof ROLES)[number];
const isRole = (r: unknown): r is Role => ROLES.includes(r as Role);
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Admin-only user management: create any role, change roles, disable/enable, issue reset links. */
export async function POST(req: Request) {
  try {
    const caller = await requireStaff(req);
    if (caller.role !== "admin") throw new HttpError("Only the admin can manage users.", 403);

    const body = await req.json();
    const auth = adminAuth();
    const db = adminDb();

    switch (body.action) {
      case "create": {
        const name = str(body.name, 100);
        const email = str(body.email, 200);
        const password = typeof body.password === "string" ? body.password : "";
        const role = body.role;
        if (!name) throw new HttpError("Name is required.", 400);
        if (!email.includes("@")) throw new HttpError("Valid email is required.", 400);
        if (password.length < 8) throw new HttpError("Password must be at least 8 characters.", 400);
        if (!isRole(role)) throw new HttpError("Invalid role.", 400);
        const created = await auth.createUser({ email, password, displayName: name });
        await db.doc(`users/${created.uid}`).set({
          name,
          email,
          phone: str(body.phone, 30),
          address: str(body.address, 300),
          role,
          disabled: false,
          created_by: caller.uid,
          created_at: FieldValue.serverTimestamp(),
        });
        return NextResponse.json({ uid: created.uid });
      }

      case "setRole": {
        const uid = str(body.uid, 128);
        if (!isRole(body.role)) throw new HttpError("Invalid role.", 400);
        if (uid === caller.uid) throw new HttpError("You cannot change your own role.", 400);
        await db.doc(`users/${uid}`).update({ role: body.role });
        return NextResponse.json({ ok: true });
      }

      case "setDisabled": {
        const uid = str(body.uid, 128);
        const disabled = body.disabled === true;
        if (uid === caller.uid) throw new HttpError("You cannot disable your own account.", 400);
        await auth.updateUser(uid, { disabled });
        await db.doc(`users/${uid}`).update({ disabled });
        return NextResponse.json({ ok: true });
      }

      case "resetLink": {
        const email = str(body.email, 200);
        if (!email) throw new HttpError("Email is required.", 400);
        const link = await auth.generatePasswordResetLink(email);
        return NextResponse.json({ link });
      }

      default:
        throw new HttpError("Unknown action.", 400);
    }
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    const code = (err as { code?: string }).code;
    if (code === "auth/email-already-exists") return NextResponse.json({ error: "That email is already in use." }, { status: 409 });
    if (code === "auth/user-not-found") return NextResponse.json({ error: "No account with that email." }, { status: 404 });
    console.error("user admin failed", err);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
