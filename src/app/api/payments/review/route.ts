import { NextResponse } from "next/server";
import { FieldValue, Timestamp, type DocumentReference, type Firestore, type Transaction } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { HttpError, requireStaff } from "@/lib/server-auth";
import { notifyPayment } from "@/lib/notify";
import { prepareReferralReward } from "@/lib/referrals-server";

const DAY = 864e5;

/** Reads the subscription (and, for a new plan, the customer's other live plans). All reads must precede writes. */
async function loadSubscription(tx: Transaction, db: Firestore, subId: string) {
  const ref = db.doc(`subscriptions/${subId}`);
  const snap = await tx.get(ref);
  if (!snap.exists) throw new HttpError("Subscription not found.", 404);
  const sub = snap.data()!;
  if (sub.status === "ended") throw new HttpError("This subscription has ended.", 409);
  let others: DocumentReference[] = [];
  if (sub.status === "pending") {
    const all = await tx.get(db.collection("subscriptions").where("customer_id", "==", sub.customer_id));
    others = all.docs
      .filter((d) => d.id !== subId && (d.data().status === "active" || d.data().status === "paused"))
      .map((d) => d.ref);
  }
  return { ref, sub, others };
}

/** Activates a pending plan (ending the customer's other live plans), or extends an active/paused one by 30 days. */
function applyToSubscription(tx: Transaction, loaded: Awaited<ReturnType<typeof loadSubscription>>) {
  const { ref, sub, others } = loaded;
  const now = new Date();
  if (sub.status === "pending") {
    others.forEach((o) => tx.update(o, { status: "ended" }));
    tx.update(ref, {
      status: "active",
      start_date: Timestamp.fromDate(now),
      end_date: Timestamp.fromDate(new Date(now.getTime() + 30 * DAY)),
      week_start: Timestamp.fromDate(now),
      items_this_week: 0,
      activated_at: FieldValue.serverTimestamp(),
    });
  } else {
    const end = (sub.end_date as Timestamp | null)?.toDate() ?? now;
    const base = end > now ? end : now;
    tx.update(ref, { end_date: Timestamp.fromDate(new Date(base.getTime() + 30 * DAY)) });
  }
}

export async function POST(req: Request) {
  try {
    const actor = await requireStaff(req);
    const body = await req.json();
    const db = adminDb();

    let notifyId = "";
    if (body.action === "confirm") {
      notifyId = String(body.paymentId);
      await db.runTransaction(async (tx) => {
        const pRef = db.doc(`payments/${String(body.paymentId)}`);
        const p = await tx.get(pRef);
        if (!p.exists) throw new HttpError("Payment not found.", 404);
        if (p.data()!.status !== "pending") throw new HttpError("This payment was already reviewed.", 409);
        const loaded = await loadSubscription(tx, db, p.data()!.subscription_id);
        const reward = await prepareReferralReward(tx, db, loaded.sub.customer_id);
        applyToSubscription(tx, loaded);
        reward();
        tx.update(pRef, {
          status: "confirmed",
          confirmed_by: actor.uid,
          confirmed_by_name: actor.name,
          paid_at: FieldValue.serverTimestamp(),
        });
      });
    } else if (body.action === "reject") {
      notifyId = String(body.paymentId);
      const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 200) : "";
      await db.runTransaction(async (tx) => {
        const pRef = db.doc(`payments/${String(body.paymentId)}`);
        const p = await tx.get(pRef);
        if (!p.exists) throw new HttpError("Payment not found.", 404);
        if (p.data()!.status !== "pending") throw new HttpError("This payment was already reviewed.", 409);
        tx.update(pRef, {
          status: "rejected",
          reject_reason: reason,
          confirmed_by: actor.uid,
          confirmed_by_name: actor.name,
        });
      });
    } else if (body.action === "record") {
      const method = body.method === "cash" ? "cash" : "transfer";
      const reference = typeof body.reference === "string" ? body.reference.trim().slice(0, 100) : "";
      await db.runTransaction(async (tx) => {
        const loaded = await loadSubscription(tx, db, String(body.subscriptionId));
        const { sub } = loaded;
        const reward = await prepareReferralReward(tx, db, sub.customer_id);
        const payRef = db.collection("payments").doc();
        notifyId = payRef.id;
        tx.set(payRef, {
          customer_id: sub.customer_id,
          customer_name: sub.customer_name,
          subscription_id: String(body.subscriptionId),
          plan_name: sub.plan_name,
          amount: sub.price,
          method,
          reference,
          status: "confirmed",
          kind: sub.status === "pending" ? "new" : "renewal",
          recorded_by_staff: true,
          confirmed_by: actor.uid,
          confirmed_by_name: actor.name,
          created_at: FieldValue.serverTimestamp(),
          paid_at: FieldValue.serverTimestamp(),
        });
        applyToSubscription(tx, loaded);
        reward();
      });
    } else {
      throw new HttpError("Unknown action.", 400);
    }
    if (notifyId) await notifyPayment(notifyId).catch((e) => console.error("payment email failed", e));
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("payment review failed", err);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
