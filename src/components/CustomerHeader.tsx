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
import VerifiedBadge from "./VerifiedBadge";

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500";
const iconLink = `relative grid h-10 w-10 place-items-center rounded-full bg-brand-900/[0.06] text-brand-900 transition before:absolute before:-inset-x-[3px] before:-inset-y-2 hover:bg-brand-900/10 ${focusRing}`;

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
    // Light nav in the page's own colour, so the status-bar area (and iOS's blur over it) blends in.
    <header className="sticky top-0 z-50 bg-[#f6f8fc] pt-[calc(env(safe-area-inset-top)+0.5rem)] text-brand-900 shadow-[0_8px_24px_-16px_rgb(11_27_63/0.25)]">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="relative top-1.5 flex min-w-0 items-center gap-2">
          <Link href="/account" aria-label="My profile" className={`shrink-0 rounded-full transition hover:opacity-90 ${focusRing}`}>
            <span className="relative inline-flex">
              <Avatar uid={uid} name={name} size={40} className="block ring-brand-900/10" />
              <span className="absolute -bottom-1 -right-1">
                <VerifiedBadge size={18} color="#22b94c" />
              </span>
            </span>
          </Link>
          <h1 className="min-w-0 leading-tight">
            <span className="block truncate text-xs font-medium text-brand-900/60">
              {greeting()}
              <span className="sr-only">, </span>
            </span>
            <span className="block truncate text-base font-extrabold tracking-tight text-brand-900">{name.split(" ")[0]}</span>
          </h1>
        </div>

        <nav aria-label="Shortcuts" className="relative top-1.5 flex shrink-0 items-center gap-1.5">
          <InstallButton
            className={`inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-full bg-brand-900/[0.06] text-sm font-semibold text-brand-900 transition hover:bg-brand-900/10 sm:px-3 ${focusRing}`}
          />
          <a
            href={whatsappLink(`Hello Lux-Wash, this is ${name}. I need help with my account.`)}
            target="_blank"
            rel="noopener noreferrer"
            className={`hidden h-10 items-center gap-2 rounded-full bg-brand-900/[0.06] px-4 text-sm font-semibold text-brand-900 transition hover:bg-brand-900/10 md:inline-flex ${focusRing}`}
          >
            <MessageCircle size={14} /> Support
          </a>
          <NotificationBell tone="light" />
          <Link href="/promotions" aria-label={hasPromotion ? "Promotions, offers on now" : "Promotions"} className={iconLink}>
            <Megaphone size={18} />
            {hasPromotion && <Alert />}
          </Link>
          <Link href="/reports" aria-label={chatLabel} className={iconLink}>
            <MessageSquare size={18} />
            {openReports > 0 ? <Alert>{openReports}</Alert> : chat && <Alert />}
          </Link>
        </nav>
      </div>
    </header>
  );
}
