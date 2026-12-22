import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

let transporter: Transporter | null | undefined;

function getTransporter() {
  if (transporter !== undefined) return transporter;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  transporter = user && pass
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 465),
        secure: Number(process.env.SMTP_PORT || 465) === 465,
        auth: { user, pass },
      })
    : null;
  return transporter;
}

export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Wraps message content in a simple branded layout. */
export function layout(heading: string, bodyHtml: string, cta?: { label: string; url: string }) {
  return `<!doctype html><html><body style="margin:0;background:#f4f8ff;font-family:Arial,Helvetica,sans-serif;color:#0b1b3f">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
    <table width="100%" style="max-width:520px;background:#fff;border-radius:20px;overflow:hidden" cellpadding="0" cellspacing="0">
      <tr><td style="background:#0b3aa8;color:#fff;padding:20px 28px;font-size:20px;font-weight:800">Lux-Wash <span style="color:#4cd96e;font-size:12px;letter-spacing:2px">ABUJA</span></td></tr>
      <tr><td style="padding:28px">
        <h1 style="margin:0 0 14px;font-size:22px">${esc(heading)}</h1>
        <div style="font-size:15px;line-height:1.6">${bodyHtml}</div>
        ${cta ? `<p style="margin:24px 0 0"><a href="${esc(cta.url)}" style="background:#0b3aa8;color:#fff;text-decoration:none;padding:12px 24px;border-radius:999px;font-weight:700;display:inline-block">${esc(cta.label)}</a></p>` : ""}
      </td></tr>
      <tr><td style="padding:16px 28px;background:#eef4ff;font-size:12px;color:#5a6a8f">Lux-Wash Abuja · Fresh. Folded. Delivered.<br>Durumi New Site, Abuja · 0701 407 3457</td></tr>
    </table>
  </td></tr></table></body></html>`;
}

/** Sends an email. Never throws: returns false when email is not configured or sending fails. */
export async function sendEmail(to: string, subject: string, html: string) {
  const t = getTransporter();
  if (!t) {
    console.warn("Email not configured (SMTP_USER / SMTP_PASS missing). Skipping:", subject);
    return false;
  }
  try {
    await t.sendMail({
      from: process.env.EMAIL_FROM || `Lux-Wash Abuja <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
    return true;
  } catch (err) {
    console.error("Email send failed:", err);
    return false;
  }
}
