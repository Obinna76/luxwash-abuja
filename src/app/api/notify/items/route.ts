import { NextResponse } from "next/server";
import { HttpError, requireStaff } from "@/lib/server-auth";
import { notifyItems } from "@/lib/notify";

export async function POST(req: Request) {
  try {
    await requireStaff(req);
    const { itemIds, status } = await req.json();
    if (!Array.isArray(itemIds) || itemIds.some((i) => typeof i !== "string") || typeof status !== "string") {
      throw new HttpError("Invalid request.", 400);
    }
    await notifyItems(itemIds, status);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("item notification failed", err);
    return NextResponse.json({ error: "Could not send notifications." }, { status: 500 });
  }
}
