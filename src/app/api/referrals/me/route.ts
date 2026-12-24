import { connection, NextResponse } from "next/server";
import { referralSummary } from "@/lib/referrals-server";
import { HttpError, requireUser } from "@/lib/server-auth";

export async function GET(req: Request) {
  await connection();
  try {
    const user = await requireUser(req);
    if (user.role !== "customer") throw new HttpError("Customers only.", 403);
    return NextResponse.json(await referralSummary(user.uid), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("referral summary failed", err);
    return NextResponse.json({ error: "Could not load your referrals." }, { status: 500 });
  }
}
