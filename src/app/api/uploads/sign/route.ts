import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { HttpError, requireUser } from "@/lib/server-auth";

const ALLOWED_FORMATS = "jpg,png,webp,heic";

/**
 * Issues a short-lived signature so the browser can upload straight to Cloudinary.
 * The folder is decided here, never by the browser:
 *  - profile photos go to luxwash/avatars/<own uid> (any signed-in user)
 *  - problem-report photos go to luxwash/issues/<report id> (staff only)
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
    let folder: string;
    if (body.purpose === "avatar") {
      folder = `luxwash/avatars/${user.uid}`;
    } else if (body.purpose === "issue") {
      if (user.role !== "admin" && user.role !== "accountant") throw new HttpError("Staff only.", 403);
      if (typeof body.issueId !== "string" || !/^[A-Za-z0-9_-]{6,40}$/.test(body.issueId)) {
        throw new HttpError("Invalid report.", 400);
      }
      folder = `luxwash/issues/${body.issueId}`;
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
