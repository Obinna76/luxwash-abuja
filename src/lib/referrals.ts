/** Shared by the browser and the server. */

export const FREE_PER_REFERRAL = 3;

export type ReferralSummary = {
  code: string;
  balance: number; // free clothes left
  earned: number;
  used: number;
  referredBy: string | null;
  referred: { name: string; status: "pending" | "rewarded"; joined: number | null }[];
};

export const cleanCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);

/** "Ada Okafor" -> "Ada O." so customers never see each other's full names. */
export function shortName(name: string) {
  const [first = "", ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last[0].toUpperCase()}.` : first || "A customer";
}

/**
 * How many of the clothes being logged are covered by free ones. Free clothes only pay for
 * the part of this collection that goes over the weekly limit.
 */
export function freeToApply(usedThisWeek: number, adding: number, weeklyMax: number, balance: number) {
  const over = Math.max(0, usedThisWeek + adding - weeklyMax) - Math.max(0, usedThisWeek - weeklyMax);
  return Math.max(0, Math.min(balance, over));
}
