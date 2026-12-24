import "server-only";
import { randomInt } from "node:crypto";
import { FieldValue, type Firestore, type Transaction } from "firebase-admin/firestore";
import { adminDb } from "./firebase-admin";
import { HttpError } from "./server-auth";
import { FREE_PER_REFERRAL, cleanCode, shortName, type ReferralSummary } from "./referrals";

// No 0/O or 1/I/L, so codes are easy to read out and type.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;

/** The customer's own code, created the first time it is needed. */
async function ensureCode(uid: string) {
  const db = adminDb();
  const account = db.doc(`referral_accounts/${uid}`);
  return db.runTransaction(async (tx) => {
    const current = (await tx.get(account)).data();
    if (current?.code) return current.code as string;
    const code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
    const codeRef = db.doc(`referral_codes/${code}`);
    if ((await tx.get(codeRef)).exists) throw new HttpError("Please try again.", 503);
    tx.create(codeRef, { uid });
    tx.set(account, { code, free_balance: current?.free_balance ?? 0, free_earned: current?.free_earned ?? 0, free_used: current?.free_used ?? 0 }, { merge: true });
    return code;
  });
}

/** Who owns a code, or null. */
export async function findReferrer(rawCode: string) {
  const code = cleanCode(rawCode);
  if (code.length < 6) return null;
  const db = adminDb();
  const uid = (await db.doc(`referral_codes/${code}`).get()).data()?.uid as string | undefined;
  if (!uid) return null;
  const user = (await db.doc(`users/${uid}`).get()).data();
  return user?.role === "customer" ? { uid, code, name: user.name as string } : null;
}

/** Records that a brand-new customer joined with someone's code. */
export async function claimReferral(uid: string, rawCode: string) {
  const db = adminDb();
  const referrer = await findReferrer(rawCode);
  if (!referrer) throw new HttpError("That referral code doesn't exist.", 404);
  if (referrer.uid === uid) throw new HttpError("You can't use your own code.", 400);

  await db.runTransaction(async (tx) => {
    const ref = db.doc(`referrals/${uid}`);
    const [existing, user, payments] = await Promise.all([
      tx.get(ref),
      tx.get(db.doc(`users/${uid}`)),
      tx.get(db.collection("payments").where("customer_id", "==", uid).limit(1)),
    ]);
    if (existing.exists) throw new HttpError("A referral code was already used on this account.", 409);
    const profile = user.data();
    const joined = profile?.created_at?.toMillis?.() ?? 0;
    if (profile?.role !== "customer" || Date.now() - joined > NEW_ACCOUNT_MS || !payments.empty) {
      throw new HttpError("Referral codes are for new customers only.", 403);
    }
    tx.create(ref, {
      referrer_id: referrer.uid,
      referrer_name: referrer.name,
      referred_id: uid,
      referred_name: profile.name ?? "",
      code: referrer.code,
      status: "pending",
      created_at: FieldValue.serverTimestamp(),
    });
  });
}

/**
 * For use inside the payment transaction. Reads now, and returns the writes to run afterwards
 * (Firestore needs every read first). Rewards the referrer once, on the friend's first payment.
 */
export async function prepareReferralReward(tx: Transaction, db: Firestore, customerId: string) {
  const ref = db.doc(`referrals/${customerId}`);
  const referral = (await tx.get(ref)).data();
  return () => {
    if (referral?.status !== "pending") return;
    tx.update(ref, { status: "rewarded", rewarded_at: FieldValue.serverTimestamp() });
    tx.set(
      db.doc(`referral_accounts/${referral.referrer_id}`),
      { free_balance: FieldValue.increment(FREE_PER_REFERRAL), free_earned: FieldValue.increment(FREE_PER_REFERRAL) },
      { merge: true },
    );
  };
}

export async function referralSummary(uid: string): Promise<ReferralSummary> {
  const db = adminDb();
  const code = await ensureCode(uid);
  const [account, mine, invited] = await Promise.all([
    db.doc(`referral_accounts/${uid}`).get(),
    db.doc(`referrals/${uid}`).get(),
    db.collection("referrals").where("referrer_id", "==", uid).get(),
  ]);
  const a = account.data() ?? {};
  return {
    code,
    balance: a.free_balance ?? 0,
    earned: a.free_earned ?? 0,
    used: a.free_used ?? 0,
    referredBy: mine.exists ? shortName(mine.data()!.referrer_name ?? "") : null,
    referred: invited.docs
      .map((d) => d.data())
      .map((r) => ({
        name: shortName(r.referred_name ?? ""),
        status: r.status === "rewarded" ? ("rewarded" as const) : ("pending" as const),
        joined: r.created_at?.toMillis?.() ?? null,
      }))
      .sort((x, y) => (y.joined ?? 0) - (x.joined ?? 0)),
  };
}
