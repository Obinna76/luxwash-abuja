"use client";

import Link from "next/link";
import { ChevronRight, Megaphone, MessageCircle, MessageSquare } from "lucide-react";
import { Logo } from "./Logo";
import { InstallButton } from "./InstallButton";
import { Avatar } from "./Avatar";
import { useAuth } from "./AuthProvider";
import { whatsappLink } from "@/lib/site";
import { useCustomerIssues } from "@/lib/hooks";
import { useHasLivePromotion, useSupportAlert } from "@/lib/headerAlerts";

export { initials } from "./Avatar";

const iconLink = (active: boolean) =>
  `relative grid h-10 w-10 place-items-center rounded-xl transition ${
    active ? "bg-brand-50 text-brand-700 hover:bg-brand-100" : "text-brand-900/70 hover:bg-brand-50 hover:text-brand-900"
  }`;

const Dot = () => <span aria-hidden className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />;

export function DashboardHeader({ wide = false }: { wide?: boolean }) {
  const { user, profile } = useAuth();
  const { data: issues } = useCustomerIssues(profile?.role === "customer" ? user?.uid : undefined);
  const openReports = issues.filter((i) => i.status === "open").length;
  const hasPromotion = useHasLivePromotion(profile?.role === "customer");
  const chat = useSupportAlert(profile?.role === "customer" ? user?.uid : undefined);
  const chatLabel = [
    "Support chat and reports",
    chat === "unread" && "new reply",
    chat === "waiting" && "chat in progress",
    openReports > 0 && `${openReports} ${openReports === 1 ? "report needs" : "reports need"} your reply`,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <header className="sticky top-0 z-30 border-b border-brand-900/[0.06] bg-white/90 backdrop-blur">
      <div className={`mx-auto flex h-16 ${wide ? "max-w-7xl" : "max-w-6xl"} items-center justify-between gap-4 px-4 sm:px-6`}>
        <Link href={profile ? (profile.role === "customer" ? "/dashboard" : "/admin") : "/"} aria-label="Go to dashboard">
          <Logo size={40} />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <InstallButton />
          {profile?.role === "customer" && (
            <Link
              href="/promotions"
              aria-label={hasPromotion ? "Promotions, offers on now" : "Promotions"}
              className={iconLink(hasPromotion)}
            >
              <Megaphone size={20} />
              {hasPromotion && <Dot />}
            </Link>
          )}
          {profile?.role === "customer" && (
            <Link
              href="/reports"
              aria-label={chatLabel}
              className={iconLink(!!chat || openReports > 0)}
            >
              <MessageSquare size={20} />
              {openReports === 0 && chat && <Dot />}
              {openReports > 0 && (
                <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold leading-5 text-white ring-2 ring-white">
                  {openReports}
                </span>
              )}
            </Link>
          )}
          {profile?.role === "customer" && (
            <a
              href={whatsappLink(`Hello Lux-Wash, this is ${profile.name}. I need help with my account.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-brand-900/70 transition hover:bg-brand-50 hover:text-brand-900 md:inline-flex"
            >
              <MessageCircle size={16} /> Support
            </a>
          )}
          <Link
            href="/account"
            aria-label="My profile"
            className="group flex items-center gap-3 rounded-full p-0.5 transition hover:bg-brand-50 sm:rounded-xl sm:py-1 sm:pl-1 sm:pr-2"
          >
            <Avatar uid={user?.uid} name={profile?.name} size={38} className="ring-brand-100" />
            <span className="hidden leading-tight sm:block">
              <span className="block text-sm font-semibold text-brand-900">{profile?.name}</span>
              <span className="block text-xs capitalize text-brand-900/50">
                {profile?.role === "customer" ? "My profile" : profile?.role}
              </span>
            </span>
            <ChevronRight size={16} className="hidden text-brand-900/30 transition group-hover:translate-x-0.5 sm:block" />
          </Link>
        </div>
      </div>
    </header>
  );
}
