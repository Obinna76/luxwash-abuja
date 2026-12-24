import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { HttpError, requireUser } from "@/lib/server-auth";

const ALLOWED_FORMATS = "jpg,png,webp,heic";

/**
 * Issues a short-lived signature so the browser can upload straight to Cloudinary.
 * The folder is decided here, never by the browser:
 *  - profile photos go to luxwash/avatars/<own uid> (any signed-in user)
 *  - problem-report photos go to luxwash/issues/<report id> (staff, or the customer while the report is open)
 *  - support chat photos go to luxwash/support/<customer uid> (that customer, or staff)
 *  - promotion images go to luxwash/promotions/<promotion id> (admin only)
 */
export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json({ error: "Photo uploads are not configured yet." }, { status: 503 });
    }

    const body = await req.json();
    const staff = user.role === "admin" || user.role === "accountant";
    const id = typeof body.id === "string" && /^[A-Za-z0-9_-]{6,128}$/.test(body.id) ? (body.id as string) : null;
    let folder: string;
    if (body.purpose === "avatar") {
      folder = `luxwash/avatars/${user.uid}`;
    } else if (body.purpose === "issue") {
      if (!id) throw new HttpError("Invalid report.", 400);
      if (!staff) {
        const issue = (await adminDb().doc(`issues/${id}`).get()).data();
        if (issue?.customer_id !== user.uid || issue?.status !== "open") {
          throw new HttpError("You can't add photos to this report.", 403);
        }
      }
      folder = `luxwash/issues/${id}`;
    } else if (body.purpose === "support") {
      if (!id) throw new HttpError("Invalid chat.", 400);
      if (!staff && id !== user.uid) throw new HttpError("You can't add photos to this chat.", 403);
      folder = `luxwash/support/${id}`;
    } else if (body.purpose === "promotion") {
      if (user.role !== "admin") throw new HttpError("Only an admin can do this.", 403);
      if (!id) throw new HttpError("Invalid promotion.", 400);
      folder = `luxwash/promotions/${id}`;
    } else {
      throw new HttpError("Unknown upload type.", 400);
    }

    const timestamp = Math.round(Date.now() / 1000);
    const params = { allowed_formats: ALLOWED_FORMATS, folder, timestamp: String(timestamp) };
    // Cloudinary signature: parameters sorted by name, joined, with the API secret appended, SHA-1.
    const toSign = Object.entries(params)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join("&");
    const signature = createHash("sha1").update(toSign + apiSecret).digest("hex");

    return NextResponse.json({ cloudName, apiKey, timestamp, signature, folder, allowed_formats: ALLOWED_FORMATS });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("upload signing failed", err);
    return NextResponse.json({ error: "Could not prepare the upload." }, { status: 500 });
  }
}
