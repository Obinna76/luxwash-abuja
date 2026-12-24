import { NextResponse } from "next/server";
import { claimReferral } from "@/lib/referrals-server";
import { HttpError, requireUser } from "@/lib/server-auth";

export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const body = await req.json();
    await claimReferral(user.uid, String(body.code ?? ""));
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("referral claim failed", err);
    return NextResponse.json({ error: "Could not apply the code." }, { status: 500 });
  }
}
