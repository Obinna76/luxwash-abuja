"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bell, CheckCheck, CreditCard, MessageSquare, PackageCheck, Repeat } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { markAllRead, markRead, useNotifications, type AppNotification, type NotificationKind } from "@/lib/notifications";

const KIND: Record<NotificationKind, { icon: LucideIcon; tile: string }> = {
  items: { icon: PackageCheck, tile: "bg-leaf-50 text-leaf-600" },
  payment: { icon: CreditCard, tile: "bg-emerald-50 text-emerald-600" },
  plan: { icon: Repeat, tile: "bg-brand-50 text-brand-700" },
  report: { icon: AlertTriangle, tile: "bg-amber-50 text-amber-600" },
  support: { icon: MessageSquare, tile: "bg-brand-50 text-brand-700" },
};

/** "Just now", "12 min ago", "3 h ago", "Yesterday", then the date. */
function ago(n: AppNotification) {
  const t = n.created_at?.toDate();
  if (!t) return "Just now";
  const mins = Math.floor((Date.now() - t.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  if (hours < 48) return "Yesterday";
  return t.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

/**
 * The customer's notification bell. It sits in the top bar and lists everything the team
 * has sent them: item updates, payments, reports and support replies.
 * `tone` matches the bar it sits in: "dark" on the dashboard, "light" on sub-pages.
 */
export function NotificationBell({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const { user, profile } = useAuth();
  const items = useNotifications(user?.uid);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const unread = items.filter((n) => !n.read).length;

  // Close on outside click or Escape, and hand focus back to the bell.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Only customers have a bell for now.
  if (!user || profile?.role !== "customer") return null;

  const trigger =
    tone === "dark"
      ? "relative grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      : "relative grid h-10 w-10 place-items-center rounded-full border border-white/70 bg-white/55 text-brand-700 shadow-[0_2px_10px_rgb(11_27_63/0.08)] backdrop-blur-xl transition hover:bg-white/80 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500";

  async function openItem(n: AppNotification) {
    setOpen(false);
    if (!n.read) void markRead(n.id).catch(() => {});
    router.push(n.href);
  }

  async function readAll() {
    setBusy(true);
    try {
      await markAllRead(user!.uid);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={wrap} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={trigger}
      >
        <Bell size={tone === "dark" ? 15 : 17} strokeWidth={2.2} />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-4 text-white ring-2 ring-brand-700"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 top-[calc(100%+10px)] z-50 flex max-h-[min(32rem,70vh)] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl bg-white text-left shadow-lift ring-1 ring-brand-900/10"
        >
          <div className="flex items-center justify-between gap-3 border-b border-brand-900/[0.06] px-4 py-3">
            <div>
              <p className="text-sm font-bold text-brand-900">Notifications</p>
              <p className="text-xs text-brand-900/55">{unread ? `${unread} unread` : "All caught up"}</p>
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={readAll}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50 disabled:opacity-50"
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-700">
                <Bell size={20} />
              </span>
              <p className="text-sm font-semibold text-brand-900">Nothing new right now</p>
              <p className="text-xs leading-relaxed text-brand-900/55">Updates about your clothes, plan, payments and reports will appear here.</p>
            </div>
          ) : (
            <ul className="overflow-y-auto divide-y divide-brand-900/[0.05]">
              {items.map((n) => {
                const { icon: Icon, tile } = KIND[n.kind] ?? KIND.support;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => openItem(n)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-brand-50/70 ${n.read ? "" : "bg-brand-50/40"}`}
                    >
                      <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${tile}`}>
                        <Icon size={17} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className={`text-sm leading-snug ${n.read ? "font-medium text-brand-900/80" : "font-bold text-brand-900"}`}>{n.title}</span>
                          {!n.read && <span aria-label="Unread" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-brand-900/65">{n.body}</span>
                        <span className="mt-1 block text-[11px] font-medium text-brand-900/45">{ago(n)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
