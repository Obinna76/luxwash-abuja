import { connection, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { promotionProblem, promotionState } from "@/lib/promotions";
import { onPromotionPublished, promotions, readFields, requireAdmin, toPromotion } from "@/lib/promotions-server";
import { HttpError } from "@/lib/server-auth";

type Context = RouteContext<"/api/promotions/[id]">;

function failure(err: unknown) {
  if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
  console.error("promotion request failed", err);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

async function find(context: Context) {
  const { id } = await context.params;
  const ref = promotions().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpError("This offer isn't available.", 404);
  return { ref, data: snap.data()!, promotion: toPromotion(id, snap.data()!) };
}

/** Public. Drafts, scheduled and ended offers look exactly like ones that don't exist. */
export async function GET(_req: Request, context: Context) {
  await connection();
  try {
    const { promotion } = await find(context);
    if (promotionState(promotion) !== "live") throw new HttpError("This offer isn't available.", 404);
    return NextResponse.json({ promotion }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return failure(err);
  }
}

/** Admin: edit, publish or unpublish. */
export async function PATCH(req: Request, context: Context) {
  try {
    await requireAdmin(req);
    const { ref, data, promotion } = await find(context);
    const body = await req.json();
    // Unpublishing must always work, even if the saved details would no longer pass the checks.
    const unpublish = body.status === "draft" && Object.keys(body).length === 1;
    const fields = readFields(unpublish ? { ...promotion, status: "draft" } : { ...promotion, ...body });
    const problem = unpublish ? null : promotionProblem(fields);
    if (problem) throw new HttpError(problem, 400);

    const firstPublish = fields.status === "published" && !data.first_published_at;
    await ref.update({
      ...fields,
      updated_at: FieldValue.serverTimestamp(),
      ...(firstPublish && { first_published_at: FieldValue.serverTimestamp() }),
    });
    if (firstPublish) await onPromotionPublished({ id: ref.id, ...fields });
    return NextResponse.json({ id: ref.id });
  } catch (err) {
    return failure(err);
  }
}

export async function DELETE(req: Request, context: Context) {
  try {
    await requireAdmin(req);
    const { ref } = await find(context);
    await ref.delete();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return failure(err);
  }
}
