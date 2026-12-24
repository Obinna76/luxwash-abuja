import { connection, NextResponse } from "next/server";
import { shortName } from "@/lib/referrals";
import { findReferrer } from "@/lib/referrals-server";

/** Public: used by the sign-up page to confirm a code before the account is created. */
export async function GET(req: Request) {
  await connection();
  try {
    const referrer = await findReferrer(new URL(req.url).searchParams.get("code") ?? "");
    return NextResponse.json(referrer ? { valid: true, name: shortName(referrer.name) } : { valid: false });
  } catch (err) {
    console.error("referral check failed", err);
    return NextResponse.json({ error: "Could not check the code." }, { status: 500 });
  }
}
