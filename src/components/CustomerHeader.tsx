"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Megaphone, MessageCircle, MessageSquare } from "lucide-react";
import { Avatar } from "./Avatar";
import { InstallButton } from "./InstallButton";
import { NotificationBell } from "./NotificationBell";
import { useHasLivePromotion, useSupportAlert } from "@/lib/headerAlerts";
import { useCustomerIssues } from "@/lib/hooks";
import { whatsappLink } from "@/lib/site";

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";
const iconLink = `relative grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white transition before:absolute before:-inset-x-[3px] before:-inset-y-2 hover:bg-white/20 ${focusRing}`;

const Alert = ({ children }: { children?: ReactNode }) => (
  <span
    aria-hidden
    className={`absolute rounded-full bg-red-500 ring-2 ring-brand-700 ${
      children ? "-right-1 -top-1 min-w-4 px-1 text-center text-[10px] font-bold leading-4" : "right-0 top-0 h-2 w-2"
    }`}
  >
    {children}
  </span>
);

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** Top bar of the customer dashboard: their photo and greeting on the left, shortcuts on the right. */
export function CustomerHeader({ uid, name = "" }: { uid?: string; name?: string }) {
  const { data: issues } = useCustomerIssues(uid);
  const openReports = issues.filter((i) => i.status === "open").length;
  const hasPromotion = useHasLivePromotion(!!uid);
  const chat = useSupportAlert(uid);
  const chatLabel = [
    "Support chat and reports",
    chat === "unread" && "new reply",
    chat === "waiting" && "chat in progress",
    openReports > 0 && `${openReports} ${openReports === 1 ? "report needs" : "reports need"} your reply`,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    // Starts at brand-700, the app's theme colour, so it runs into the phone's status bar.
    // One solid colour, no gradient or blur, so the status-bar area matches the nav exactly.
    <header className="sticky top-0 z-30 bg-brand-700 pt-[env(safe-area-inset-top)] text-white shadow-[0_8px_24px_-12px_rgb(11_27_63/0.6)]">
      {/* Soap bubbles, clipped here so they never cut off the alert dots and stay out of the status-bar area. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 top-[env(safe-area-inset-top)] overflow-hidden">
        <span className="absolute -top-10 right-[22%] h-28 w-28 rounded-full bg-white/[0.06]" />
        <span className="absolute -bottom-8 right-[42%] h-16 w-16 rounded-full bg-white/[0.05]" />
        <span className="absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-leaf-400/15 blur-2xl" />
      </div>

      <div className="relative mx-auto flex h-[52px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/account" aria-label="My profile" className={`shrink-0 rounded-full transition hover:opacity-90 ${focusRing}`}>
            <Avatar uid={uid} name={name} size={30} className="block ring-white/80" />
          </Link>
          <h1 className="min-w-0 leading-tight">
            <span className="block truncate text-[10px] font-medium text-white/75">
              {greeting()}
              <span className="sr-only">, </span>
            </span>
            <span className="block truncate text-sm font-extrabold tracking-tight">{name.split(" ")[0]}</span>
          </h1>
        </div>

        <nav aria-label="Shortcuts" className="flex shrink-0 items-center gap-1.5">
          <InstallButton
            className={`inline-flex h-8 min-w-8 items-center justify-center gap-2 rounded-full bg-white/10 text-xs font-semibold text-white transition hover:bg-white/20 sm:px-3 ${focusRing}`}
          />
          <a
            href={whatsappLink(`Hello Lux-Wash, this is ${name}. I need help with my account.`)}
            target="_blank"
            rel="noopener noreferrer"
            className={`hidden h-8 items-center gap-2 rounded-full bg-white/10 px-3 text-xs font-semibold transition hover:bg-white/20 md:inline-flex ${focusRing}`}
          >
            <MessageCircle size={14} /> Support
          </a>
          <NotificationBell tone="dark" />
          <Link href="/promotions" aria-label={hasPromotion ? "Promotions, offers on now" : "Promotions"} className={iconLink}>
            <Megaphone size={15} />
            {hasPromotion && <Alert />}
          </Link>
          <Link href="/reports" aria-label={chatLabel} className={iconLink}>
            <MessageSquare size={15} />
            {openReports > 0 ? <Alert>{openReports}</Alert> : chat && <Alert />}
          </Link>
        </nav>
      </div>
    </header>
  );
}
