"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, MessageCircle, Search, Shirt } from "lucide-react";
import { useItemHistory, useMyItemTotal, useMyOpenItems, useMyRecentItems } from "@/lib/hooks";
import { ITEM_STATUSES, statusName, type Item } from "@/lib/items";
import { whatsappLink } from "@/lib/site";
import { Badge, Card, CardHeader, EmptyState, Skeleton, secondaryBtn, type BadgeTone } from "./dashboard/ui";

const stepOf = (k: string) => ITEM_STATUSES.findIndex((s) => s.key === k);
const when = (t: { toDate(): Date } | null) =>
  t ? t.toDate().toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

const READY = ["ready", "out_for_delivery"];
const isProgress = (i: Item) => !READY.includes(i.current_status) && i.current_status !== "delivered";
const isReady = (i: Item) => READY.includes(i.current_status);
const isDelivered = (i: Item) => i.current_status === "delivered";

const toneFor = (i: Item): BadgeTone => (isDelivered(i) ? "green" : isReady(i) ? "amber" : "blue");

function Timeline({ itemId }: { itemId: string }) {
  const { data, loading } = useItemHistory(itemId);
  if (loading) return <Skeleton className="h-16" />;
  if (!data.length) return <p className="text-sm text-brand-900/55">No updates yet.</p>;
  return (
    <ol className="space-y-4">
      {data.map((h, i) => (
        <li key={h.id} className="flex gap-3">
          <span className="flex flex-col items-center">
            <span
              className={`grid h-6 w-6 place-items-center rounded-full ${
                i === data.length - 1 ? "bg-leaf-500 text-white" : "bg-brand-100 text-brand-700"
              }`}
            >
              <Check size={14} strokeWidth={3} />
            </span>
            {i < data.length - 1 && <span className="mt-1 w-px flex-1 bg-brand-100" />}
          </span>
          <div className="pb-1">
            <p className="text-sm font-semibold text-brand-900">{statusName(h.status)}</p>
            <p className="text-xs text-brand-900/55">{when(h.changed_at)}</p>
            {h.note && <p className="mt-0.5 text-sm text-brand-900/70">{h.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ItemRow({ item }: { item: Item }) {
  const [open, setOpen] = useState(false);
  const step = stepOf(item.current_status);
  return (
    <li>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full px-4 py-3 text-left transition hover:bg-brand-50/40 sm:px-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
              <Shirt size={18} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-brand-900">{item.type}</p>
              <p className="font-mono text-xs text-brand-900/50">{item.tag_code}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={toneFor(item)}>{statusName(item.current_status)}</Badge>
            <ChevronDown size={18} className={`text-brand-900/35 transition ${open ? "rotate-180" : ""}`} />
          </div>
        </div>
        <div className="mt-3 flex gap-1 pl-[3.25rem]" aria-hidden="true">
          {ITEM_STATUSES.map((s, i) => (
            <span key={s.key} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-leaf-500" : "bg-brand-100"}`} />
          ))}
        </div>
      </button>
      {open && (
        <div className="bg-brand-50/30 px-4 pb-5 pt-2 sm:px-5 sm:pl-[4.5rem]">
          {item.notes && <p className="mb-3 text-sm text-brand-900/70">Note: {item.notes}</p>}
          <Timeline itemId={item.id} />
          <a
            href={whatsappLink(`Hello Lux-Wash, I have a question about my ${item.type} (${item.tag_code}).`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-leaf-600 hover:text-leaf-500"
          >
            <MessageCircle size={16} /> Ask about this item
          </a>
        </div>
      )}
    </li>
  );
}

/** Joins two lists of items without repeats, newest first. */
export function mergeItems(a: Item[], b: Item[]) {
  const all = new Map([...a, ...b].map((i) => [i.id, i]));
  return [...all.values()].sort((x, y) => (y.created_at?.toMillis() ?? 0) - (x.created_at?.toMillis() ?? 0));
}

const PAGE = 50;

type Filter = "all" | "progress" | "ready" | "delivered";

export function MyClothes({ uid }: { uid: string }) {
  // Everything still with us, plus the newest items. Older delivered ones load on request.
  const [max, setMax] = useState(PAGE);
  const open = useMyOpenItems(uid);
  const recent = useMyRecentItems(uid, max);
  const total = useMyItemTotal(uid, open.data.length);
  const loading = open.loading || recent.loading;
  const items = useMemo(() => mergeItems(open.data, recent.data), [open.data, recent.data]);
  const [filter, setFilter] = useState<Filter>("progress");
  const [search, setSearch] = useState("");

  const counts = useMemo(
    () => ({
      progress: items.filter(isProgress).length,
      ready: items.filter(isReady).length,
      delivered: total === null ? items.filter(isDelivered).length : Math.max(0, total - open.data.length),
    }),
    [items, total, open.data.length],
  );

  const hasOlder = !loading && (filter === "all" || filter === "delivered") && (total === null ? recent.data.length >= max : items.length < total);

  const q = search.trim().toLowerCase();
  const shown = items.filter((i) => {
    const okFilter =
      filter === "all" ||
      (filter === "progress" && isProgress(i)) ||
      (filter === "ready" && isReady(i)) ||
      (filter === "delivered" && isDelivered(i));
    return okFilter && (!q || i.tag_code.toLowerCase().includes(q) || i.type.toLowerCase().includes(q));
  });

  const tabs: { key: Filter; label: string; n: number }[] = [
    { key: "progress", label: "In progress", n: counts.progress },
    { key: "ready", label: "Ready", n: counts.ready },
    { key: "delivered", label: "Delivered", n: counts.delivered },
    { key: "all", label: "All", n: Math.max(total ?? 0, items.length) },
  ];

  return (
    <Card id="clothes">
      <CardHeader icon={Shirt} title="My clothes" subtitle="Track every tagged item in real time" />

      <div className="flex flex-col gap-3 border-b border-brand-900/[0.06] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap gap-1" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={filter === t.key}
              onClick={() => setFilter(t.key)}
              className={`whitespace-nowrap inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === t.key ? "bg-brand-700 text-white" : "text-brand-900/65 hover:bg-brand-50 hover:text-brand-900"
              }`}
            >
              {t.label}
              <span
                className={`rounded-md px-1.5 text-xs tabular-nums ${
                  filter === t.key ? "bg-white/20" : "bg-brand-900/[0.06]"
                }`}
              >
                {t.n}
              </span>
            </button>
          ))}
        </div>
        <label className="relative sm:w-56">
          <span className="sr-only">Search clothes</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-900/35" />
          <input
            className="w-full rounded-lg border border-brand-900/10 bg-white py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-brand-900/35 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
            placeholder="Search tag or item"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>

      {loading ? (
        <div className="space-y-3 p-4 sm:p-5">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <EmptyState
          icon={Shirt}
          title={items.length === 0 ? "No clothes yet" : "Nothing here"}
          text={
            items.length === 0
              ? "Once we collect your laundry, every item will be tagged and appear here."
              : q
                ? hasOlder
                  ? "No match in your recent items. Load older ones to keep looking."
                  : "No items match your search."
                : "No items in this view right now."
          }
        />
      ) : (
        <ul className="divide-y divide-brand-900/[0.06]">
          {shown.map((i) => (
            <ItemRow key={i.id} item={i} />
          ))}
        </ul>
      )}
      {hasOlder && (
        <div className="border-t border-brand-900/[0.06] p-4 text-center">
          <button onClick={() => setMax(max + PAGE)} className={secondaryBtn}>
            Load older items
          </button>
        </div>
      )}
    </Card>
  );
}
