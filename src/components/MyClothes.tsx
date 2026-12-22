"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Shirt } from "lucide-react";
import { useItemHistory, useMyItems } from "@/lib/hooks";
import { ITEM_STATUSES, statusName, type Item } from "@/lib/items";
import { whatsappLink } from "@/lib/site";

const stepOf = (k: string) => ITEM_STATUSES.findIndex((s) => s.key === k);
const when = (t: { toDate(): Date } | null) =>
  t ? t.toDate().toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

function Timeline({ itemId }: { itemId: string }) {
  const { data, loading } = useItemHistory(itemId);
  if (loading) return <p className="text-sm text-brand-900/55">Loading timeline…</p>;
  if (!data.length) return <p className="text-sm text-brand-900/55">No updates yet.</p>;
  return (
    <ol className="space-y-4">
      {data.map((h, i) => (
        <li key={h.id} className="flex gap-3">
          <span className="flex flex-col items-center">
            <span className={`grid h-6 w-6 place-items-center rounded-full ${i === data.length - 1 ? "bg-leaf-500 text-white" : "bg-brand-100 text-brand-700"}`}>
              <Check size={14} strokeWidth={3} />
            </span>
            {i < data.length - 1 && <span className="mt-1 w-px flex-1 bg-brand-100" />}
          </span>
          <div className="pb-1">
            <p className="text-sm font-bold text-brand-900">{statusName(h.status)}</p>
            <p className="text-xs text-brand-900/55">{when(h.changed_at)}</p>
            {h.note && <p className="mt-0.5 text-sm text-brand-900/70">{h.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function ItemCard({ item }: { item: Item }) {
  const [open, setOpen] = useState(false);
  const step = stepOf(item.current_status);
  const done = item.current_status === "delivered";
  return (
    <li className="rounded-2xl bg-white shadow-card">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="w-full p-4 text-left">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <Shirt size={20} />
            </span>
            <div>
              <p className="font-extrabold text-brand-900">{item.type}</p>
              <p className="text-xs font-semibold text-brand-900/50">{item.tag_code}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${done ? "bg-leaf-50 text-leaf-600" : "bg-brand-700 text-white"}`}>
              {statusName(item.current_status)}
            </span>
            <ChevronDown size={18} className={`text-brand-900/40 transition ${open ? "rotate-180" : ""}`} />
          </div>
        </div>
        <div className="mt-3 flex gap-1" aria-hidden="true">
          {ITEM_STATUSES.map((s, i) => (
            <span key={s.key} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-leaf-500" : "bg-brand-100"}`} />
          ))}
        </div>
      </button>
      {open && (
        <div className="border-t border-brand-100/70 p-4">
          {item.notes && <p className="mb-3 text-sm text-brand-900/70">Note: {item.notes}</p>}
          <Timeline itemId={item.id} />
          <a
            href={whatsappLink(`Hello Lux-Wash, I have a question about my ${item.type} (${item.tag_code}).`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block text-sm font-bold text-leaf-600"
          >
            Ask about this item on WhatsApp
          </a>
        </div>
      )}
    </li>
  );
}

type Filter = "all" | "progress" | "ready" | "delivered";

export function MyClothes({ uid }: { uid: string }) {
  const { data: items, loading } = useMyItems(uid);
  const [filter, setFilter] = useState<Filter>("progress");
  const [search, setSearch] = useState("");

  const counts = useMemo(
    () => ({
      progress: items.filter((i) => !["ready", "out_for_delivery", "delivered"].includes(i.current_status)).length,
      ready: items.filter((i) => i.current_status === "ready" || i.current_status === "out_for_delivery").length,
      delivered: items.filter((i) => i.current_status === "delivered").length,
    }),
    [items],
  );

  const shown = items.filter((i) => {
    const okFilter =
      filter === "all" ||
      (filter === "progress" && !["ready", "out_for_delivery", "delivered"].includes(i.current_status)) ||
      (filter === "ready" && (i.current_status === "ready" || i.current_status === "out_for_delivery")) ||
      (filter === "delivered" && i.current_status === "delivered");
    const q = search.trim().toLowerCase();
    return okFilter && (!q || i.tag_code.toLowerCase().includes(q) || i.type.toLowerCase().includes(q));
  });

  const tabs: { key: Filter; label: string; n?: number }[] = [
    { key: "progress", label: "Being cleaned", n: counts.progress },
    { key: "ready", label: "Ready", n: counts.ready },
    { key: "delivered", label: "Delivered", n: counts.delivered },
    { key: "all", label: "All", n: items.length },
  ];

  return (
    <section>
      <h2 className="text-xl font-extrabold text-brand-900">My clothes</h2>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {[
          ["Being cleaned", counts.progress],
          ["Ready", counts.ready],
          ["Delivered", counts.delivered],
        ].map(([label, n]) => (
          <div key={label} className="rounded-2xl bg-white p-4 text-center shadow-card">
            <p className="text-2xl font-extrabold text-brand-700">{n}</p>
            <p className="text-xs font-bold text-brand-900/55">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-bold ${filter === t.key ? "bg-brand-700 text-white" : "bg-white text-brand-700 shadow-card"}`}
          >
            {t.label} · {t.n}
          </button>
        ))}
        <input
          className="w-full rounded-full border border-brand-100 bg-white px-4 py-2 text-sm sm:ml-auto sm:w-56"
          placeholder="Search tag or item"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-brand-900/60">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-white p-6 text-sm text-brand-900/60 shadow-card">
          {items.length === 0
            ? "No clothes yet. Once we collect your laundry, every item will show up here."
            : "Nothing in this view."}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {shown.map((i) => (
            <ItemCard key={i.id} item={i} />
          ))}
        </ul>
      )}

    </section>
  );
}
