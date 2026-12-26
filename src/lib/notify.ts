import "server-only";
import { adminDb } from "./firebase-admin";
import { esc, layout, sendEmail } from "./email";
import { notifyUser } from "./notifications-server";

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
const dashboardCta = () => (siteUrl() ? { label: "View my clothes", url: `${siteUrl()}/dashboard` } : undefined);
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

async function customerContact(customerId: string) {
  const d = await adminDb().doc(`users/${customerId}`).get();
  const email = d.data()?.email as string | undefined;
  const name = ((d.data()?.name as string | undefined) ?? "there").split(" ")[0];
  return email ? { email, name } : null;
}

const itemMessages: Record<string, { subject: (n: number) => string; heading: string; text: (n: number) => string }> = {
  received: {
    subject: (n) => `We've collected your ${n} item${n === 1 ? "" : "s"}`,
    heading: "We have your laundry",
    text: (n) => `We've collected ${n} item${n === 1 ? "" : "s"} from you. Each one is tagged and you can follow it from your account.`,
  },
  ready: {
    subject: (n) => `${n} item${n === 1 ? " is" : "s are"} ready`,
    heading: "Your clothes are ready",
    text: (n) => `${n} item${n === 1 ? " is" : "s are"} washed, folded and ready. We'll deliver soon.`,
  },
  out_for_delivery: {
    subject: () => "Your clothes are on the way",
    heading: "Out for delivery",
    text: (n) => `${n} item${n === 1 ? " is" : "s are"} on the way to you now.`,
  },
  delivered: {
    subject: () => "Your clothes have been delivered",
    heading: "Delivered. Enjoy fresh clothes!",
    text: (n) => `${n} item${n === 1 ? " has" : "s have"} been delivered. Thank you for choosing Lux-Wash.`,
  },
};

/** Titles for the bell. Each one says what just happened to the clothes. */
const bellTitle: Record<string, string> = {
  received: "Clothes picked up",
  ready: "Your clothes are ready",
  out_for_delivery: "Your clothes are on the way",
  delivered: "Your clothes have been delivered",
};

/** Emails each affected customer once, summarising the items that just reached `status`. */
export async function notifyItems(itemIds: string[], status: string) {
  const msg = itemMessages[status];
  if (!msg || itemIds.length === 0) return;
  const db = adminDb();
  const snaps = await db.getAll(...itemIds.slice(0, 400).map((id) => db.doc(`items/${id}`)));

  const byCustomer = new Map<string, { tag: string; type: string }[]>();
  for (const s of snaps) {
    const d = s.data();
    if (!d || d.current_status !== status) continue;
    const list = byCustomer.get(d.customer_id) ?? [];
    list.push({ tag: d.tag_code, type: d.type });
    byCustomer.set(d.customer_id, list);
  }

  for (const [customerId, list] of byCustomer) {
    await notifyUser(customerId, {
      kind: "items",
      title: bellTitle[status] ?? msg.heading,
      body: msg.text(list.length),
      href: "/clothes",
    });
    const c = await customerContact(customerId);
    if (!c) continue;
    const rows = list
      .slice(0, 30)
      .map((i) => `<li>${esc(i.type)} <span style="color:#5a6a8f">(${esc(i.tag)})</span></li>`)
      .join("");
    const more = list.length > 30 ? `<p>…and ${list.length - 30} more.</p>` : "";
    const html = layout(
      msg.heading,
      `<p>Hi ${esc(c.name)},</p><p>${msg.text(list.length)}</p><ul>${rows}</ul>${more}`,
      dashboardCta(),
    );
    await sendEmail(c.email, msg.subject(list.length), html);
  }
}

/** Emails the customer after a payment is confirmed or rejected. */
export async function notifyPayment(paymentId: string) {
  const db = adminDb();
  const p = (await db.doc(`payments/${paymentId}`).get()).data();
  if (!p) return;
  const c = await customerContact(p.customer_id);

  if (p.status === "confirmed") {
    const sub = (await db.doc(`subscriptions/${p.subscription_id}`).get()).data();
    const until = sub?.end_date?.toDate?.().toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });
    await notifyUser(p.customer_id, {
      kind: "payment",
      title: "Payment confirmed",
      body: `Your ${p.plan_name} plan is active${until ? ` until ${until}` : ""}.`,
      href: "/plan",
    });
    if (!c) return;
    await sendEmail(
      c.email,
      "Payment confirmed",
      layout(
        "Payment confirmed",
        `<p>Hi ${esc(c.name)},</p><p>We received your payment of <strong>${naira(p.amount)}</strong> for the <strong>${esc(p.plan_name)}</strong> plan.${until ? ` Your plan is active until <strong>${until}</strong>.` : ""}</p><p>Thank you!</p>`,
        siteUrl() ? { label: "Go to my account", url: `${siteUrl()}/dashboard` } : undefined,
      ),
    );
  } else if (p.status === "rejected") {
    await notifyUser(p.customer_id, {
      kind: "payment",
      title: "Payment not confirmed",
      body: p.reject_reason ? `Reason: ${p.reject_reason}` : "Please check your transfer and try again.",
      href: "/plan",
    });
    if (!c) return;
    await sendEmail(
      c.email,
      "We could not confirm your payment",
      layout(
        "Payment not confirmed",
        `<p>Hi ${esc(c.name)},</p><p>We could not confirm your payment of <strong>${naira(p.amount)}</strong> for the <strong>${esc(p.plan_name)}</strong> plan.</p>${p.reject_reason ? `<p>Reason: ${esc(p.reject_reason)}</p>` : ""}<p>Please check and try again, or contact us on 0701 407 3457.</p>`,
      ),
    );
  }
}
