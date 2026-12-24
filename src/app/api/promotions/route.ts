import { connection, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { promotionProblem } from "@/lib/promotions";
import { livePromotions, onPromotionPublished, promotions, readFields, requireAdmin, toPromotion } from "@/lib/promotions-server";
import { HttpError } from "@/lib/server-auth";

const noStore = { headers: { "Cache-Control": "no-store" } };

function failure(err: unknown) {
  if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
  console.error("promotions request failed", err);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

/** Public: live promotions only. With ?all=1, an admin gets everything, drafts included. */
export async function GET(req: Request) {
  await connection(); // always run per request: what is live depends on today's date
  try {
    if (new URL(req.url).searchParams.get("all") !== "1") {
      return NextResponse.json({ promotions: await livePromotions() }, noStore);
    }
    await requireAdmin(req);
    const snap = await promotions().orderBy("created_at", "desc").get();
    return NextResponse.json({ promotions: snap.docs.map((d) => toPromotion(d.id, d.data())) }, noStore);
  } catch (err) {
    return failure(err);
  }
}

/** Admin: create. The browser picks the id so the image can be uploaded into its folder first. */
export async function POST(req: Request) {
  try {
    await requireAdmin(req);
    const body = await req.json();
    if (typeof body.id !== "string" || !/^[A-Za-z0-9]{20}$/.test(body.id)) throw new HttpError("Invalid promotion.", 400);
    const fields = readFields(body);
    const problem = promotionProblem(fields);
    if (problem) throw new HttpError(problem, 400);

    const published = fields.status === "published";
    await promotions()
      .doc(body.id)
      .create({
        ...fields,
        created_at: FieldValue.serverTimestamp(),
        updated_at: FieldValue.serverTimestamp(),
        ...(published && { first_published_at: FieldValue.serverTimestamp() }),
      });
    if (published) await onPromotionPublished({ id: body.id, ...fields });
    return NextResponse.json({ id: body.id });
  } catch (err) {
    return failure(err);
  }
}
