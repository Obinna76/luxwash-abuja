/** Shared by the browser and the server, so both apply the same rules. */

export type PromotionStatus = "draft" | "published";

export type PromotionFields = {
  headline: string;
  description: string;
  image: string; // Cloudinary link, or "" for none
  button_label: string;
  button_link: string;
  start_date: string; // yyyy-mm-dd, first day it shows
  end_date: string; // yyyy-mm-dd, last day it shows
  status: PromotionStatus;
  // Pages whose top card uses the image while the promotion is live.
  show_on_referrals: boolean;
  show_on_plan: boolean;
};

export type PromotionPlacement = "show_on_referrals" | "show_on_plan";

export type Promotion = PromotionFields & { id: string };

export const MAX_HEADLINE = 80;
export const MAX_DESCRIPTION = 600;
export const MAX_BUTTON_LABEL = 30;

/** Today in Nigeria, as yyyy-mm-dd. Promotion dates are Nigerian calendar days. */
export const todayInLagos = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(now);

export type PromotionState = "draft" | "scheduled" | "live" | "ended";

export function promotionState(p: PromotionFields, today = todayInLagos()): PromotionState {
  if (p.status !== "published") return "draft";
  if (today < p.start_date) return "scheduled";
  return today > p.end_date ? "ended" : "live";
}

/** A page on this site ("/plan") or a full https address. Blocks "javascript:" and similar. */
export const isSafeLink = (link: string) => /^\/(?![/\\])\S*$/.test(link) || /^https:\/\/\S+$/i.test(link);

const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

/** The first problem with a promotion, or null. Drafts only need a headline; publishing needs everything but the image. */
export function promotionProblem(p: PromotionFields, today = todayInLagos()): string | null {
  if (!p.headline) return "Add a headline.";
  if (p.headline.length > MAX_HEADLINE) return `Keep the headline under ${MAX_HEADLINE} characters.`;
  if (p.description.length > MAX_DESCRIPTION) return `Keep the description under ${MAX_DESCRIPTION} characters.`;
  if (p.button_label.length > MAX_BUTTON_LABEL) return `Keep the button label under ${MAX_BUTTON_LABEL} characters.`;
  if (p.button_link && !isSafeLink(p.button_link)) return "The button link must start with / or https://";
  if (p.image && !/^https:\/\/res\.cloudinary\.com\/.+\/luxwash\/promotions\//.test(p.image)) return "Upload the image again.";
  if ((p.start_date && !isDay(p.start_date)) || (p.end_date && !isDay(p.end_date))) return "Enter valid dates.";
  if (p.start_date && p.end_date && p.end_date < p.start_date) return "The end date is before the start date.";

  if (p.status !== "published") return null;
  if (!p.description) return "Add a short description before publishing.";
  if (!p.button_label || !p.button_link) return "Add a button label and link before publishing.";
  if (!p.start_date || !p.end_date) return "Add a start and end date before publishing.";
  if (p.end_date < today) return "The end date has passed. Choose a later date to publish.";
  return null;
}
