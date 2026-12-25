import "server-only";
import { adminDb } from "./firebase-admin";
import { HttpError, requireUser } from "./server-auth";
import { promotionState, type Promotion, type PromotionFields } from "./promotions";

export const promotions = () => adminDb().collection("promotions");

/** Picks only the public fields, so internal ones (timestamps etc.) never leave the server. */
export function toPromotion(id: string, d: FirebaseFirestore.DocumentData): Promotion {
  return {
    id,
    headline: d.headline ?? "",
    description: d.description ?? "",
    image: d.image ?? "",
    button_label: d.button_label ?? "",
    button_link: d.button_link ?? "",
    start_date: d.start_date ?? "",
    end_date: d.end_date ?? "",
    status: d.status === "published" ? "published" : "draft",
    show_on_referrals: d.show_on_referrals === true,
    show_on_plan: d.show_on_plan === true,
  };
}

/** What customers may see: published and inside its dates. Ending soonest first. */
export async function livePromotions() {
  const snap = await promotions().where("status", "==", "published").get();
  return snap.docs
    .map((d) => toPromotion(d.id, d.data()))
    .filter((p) => promotionState(p) === "live")
    .sort((a, b) => a.end_date.localeCompare(b.end_date));
}

export async function requireAdmin(req: Request) {
  const user = await requireUser(req);
  if (user.role !== "admin") throw new HttpError("Only an admin can do this.", 403);
}

/** Reads the editable fields from a request body, ignoring anything else. */
export function readFields(body: Record<string, unknown>): PromotionFields {
  const text = (k: string) => (typeof body[k] === "string" ? (body[k] as string).trim() : "");
  return {
    headline: text("headline"),
    description: text("description"),
    image: text("image"),
    button_label: text("button_label"),
    button_link: text("button_link"),
    start_date: text("start_date"),
    end_date: text("end_date"),
    status: body.status === "published" ? "published" : "draft",
    show_on_referrals: body.show_on_referrals === true,
    show_on_plan: body.show_on_plan === true,
  };
}

/**
 * Runs once, the first time a promotion is published.
 *
 * EMAIL GOES HERE (not built yet). A promotion can be published before its start date,
 * so check promotionState(promotion) === "live" or schedule the send for start_date.
 */
export async function onPromotionPublished(promotion: Promotion) {
  void promotion;
}
