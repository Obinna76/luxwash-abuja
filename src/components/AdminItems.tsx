"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Inbox,
  Layers,
  List,
  Loader2,
  RotateCcw,
  ScanLine,
  Search,
  X,
} from "lucide-react";
import { EmptyState, Skeleton, primaryBtn, secondaryBtn, segBtn } from "./dashboard/ui";
import { useAuth } from "./AuthProvider";
import { applyItemChanges, itemErrorMessage, notifyChanges, type ItemChange } from "@/lib/itemActions";
import { useOpenItems, useRecentItems } from "@/lib/hooks";
import {
  ITEM_STATUSES,
  formatTag,
  nextStatus,
  statusIndex,
  statusName,
  statusTone,
  type Item,
  type ItemStatus,
} from "@/lib/items";
import { fmtDate } from "@/lib/subscriptions";

type Filter = "open" | ItemStatus;
type View = "bags" | "list";
type Request = { changes: ItemChange[]; label: string; note: string };

/** How long the "Undo" option stays available. Customer emails are sent after this. */
const UNDO_MS = 7000;

const isBackward = (c: ItemChange) => !!c.from && statusIndex(c.to) < statusIndex(c.from);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Six small segments showing how far an item has moved through the workflow. */
function StageTrack({ status }: { status: ItemStatus }) {
  const at = statusIndex(status);
  return (
    <span className="flex w-24 gap-0.5" aria-hidden="true">
      {ITEM_STATUSES.map((s, i) => (
        <span key={s.key} className={`h-1.5 flex-1 rounded-full ${i <= at ? (at === 5 ? "bg-leaf-500" : "bg-brand-600") : "bg-brand-100"}`} />
      ))}
    </span>
  );
}

const pillTone = {
  blue: "bg-brand-50 text-brand-700 ring-brand-500/20 hover:bg-brand-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-500/20 hover:bg-amber-100",
  green: "bg-leaf-50 text-leaf-600 ring-leaf-500/20 hover:bg-leaf-100",
};

/**
 * The status badge is the control: tapping it opens the native picker
 * (a sheet on phones, a menu on desktop) with the next stage listed first.
 */
function StatusPicker({ item, busy, onMove }: { item: Item; busy: boolean; onMove: (to: ItemStatus) => void }) {
  const next = nextStatus(item.current_status);
  const others = ITEM_STATUSES.filter((s) => s.key !== item.current_status && s.key !== next);
  return (
    <label
      className={`relative inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full py-0.5 pl-2 pr-1.5 text-[11px] leading-4 font-semibold ring-1 ring-inset transition focus-within:ring-2 focus-within:ring-brand-500 ${
        pillTone[statusTone(item.current_status)]
      } ${busy ? "pointer-events-none opacity-60" : ""}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {statusName(item.current_status)}
      <ChevronDown size={13} className="opacity-60" />
      <select
        value={item.current_status}
        disabled={busy}
        onChange={(e) => e.target.value !== item.current_status && onMove(e.target.value as ItemStatus)}
        aria-label={`Status of ${item.tag_code}: ${statusName(item.current_status)}. Change status`}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value={item.current_status}>{statusName(item.current_status)} (current)</option>
        {next && <option value={next}>{statusName(next)} (next stage)</option>}
        {others.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ItemRow({
  item,
  checked,
  flash,
  busy,
  showCustomer,
  onToggle,
  onMove,
}: {
  item: Item;
  checked: boolean;
  flash: boolean;
  busy: boolean;
  showCustomer: boolean;
  onToggle: () => void;
  onMove: (to: ItemStatus) => void;
}) {
  return (
    <li
      id={`item-${item.id}`}
      className={`flex items-center gap-3 px-4 py-3 transition ${
        flash ? "bg-amber-50" : checked ? "bg-brand-50/70" : "hover:bg-brand-50/40"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        aria-label={`Select ${item.tag_code}`}
        className="h-4 w-4 shrink-0 accent-brand-700"
      />
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-baseline gap-2">
          <span className="truncate text-sm font-semibold text-brand-900">{item.type}</span>
          <span className="shrink-0 font-mono text-[11px] text-brand-900/50">{item.tag_code}</span>
        </p>
        <p className="truncate text-xs text-brand-900/55">
          {showCustomer && <span className="font-medium text-brand-900/70">{item.customer_name} · </span>}
          {fmtDate(item.created_at)}
          {item.notes && <span className="text-amber-700"> · {item.notes}</span>}
        </p>
      </div>
      <span className="hidden lg:block">
        <StageTrack status={item.current_status} />
      </span>
      <StatusPicker item={item} busy={busy} onMove={onMove} />
    </li>
  );
}

export function AdminItems() {
  const { user, profile } = useAuth();
  const open = useOpenItems();
  const recent = useRecentItems();

  const [filter, setFilter] = useState<Filter>("open");
  const [view, setView] = useState<View>("bags");
  const [search, setSearch] = useState("");
  const [scan, setScan] = useState("");
  const [scanMsg, setScanMsg] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState<ItemStatus | "">("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<Request | null>(null);
  const [toast, setToast] = useState<{ text: string; changes: ItemChange[] } | null>(null);
  const [flashId, setFlashId] = useState("");
  const [openBags, setOpenBags] = useState<Set<string>>(new Set());

  const toggleBag = (id: string) =>
    setOpenBags((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  // Pending customer email for the last change; sent when the undo window closes.
  const pendingNotify = useRef<{ timer: ReturnType<typeof setTimeout>; send: () => void } | null>(null);

  function flushNotify() {
    const p = pendingNotify.current;
    if (!p) return;
    clearTimeout(p.timer);
    pendingNotify.current = null;
    p.send();
  }

  // Leaving this screen sends any email still waiting on the undo window.
  useEffect(() => () => flushNotify(), []);

  // Escape clears the selection.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(new Set());
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Open items (any age) plus recent delivered ones, without duplicates.
  const items = useMemo(() => {
    const byId = new Map<string, Item>();
    recent.data.forEach((i) => byId.set(i.id, i));
    open.data.forEach((i) => byId.set(i.id, i));
    return [...byId.values()].sort((a, b) => (a.created_at?.toMillis() ?? 0) - (b.created_at?.toMillis() ?? 0));
  }, [open.data, recent.data]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { open: 0 };
    for (const i of items) {
      c[i.current_status] = (c[i.current_status] ?? 0) + 1;
      if (i.current_status !== "delivered") c.open++;
    }
    return c;
  }, [items]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (i) =>
        (filter === "open" ? i.current_status !== "delivered" : i.current_status === filter) &&
        (!q || [i.tag_code, i.customer_name, i.type].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [items, filter, search]);

  // Only act on selected items that are currently visible.
  const chosen = shown.filter((i) => selected.has(i.id));

  const bags = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const i of shown) map.set(i.pickup_id || `none-${i.customer_id}`, [...(map.get(i.pickup_id || `none-${i.customer_id}`) ?? []), i]);
    return [...map.entries()].map(([id, list]) => ({ id, list, customer: list[0].customer_name, date: list[0].created_at }));
  }, [shown]);

  const actor = user && profile ? { uid: user.uid, name: profile.name } : null;

  function changeFilter(f: Filter) {
    setFilter(f);
    setSelected(new Set());
    setTarget("");
  }

  const toggle = (ids: string[], on: boolean) =>
    setSelected((s) => {
      const n = new Set(s);
      ids.forEach((id) => (on ? n.add(id) : n.delete(id)));
      return n;
    });

  /** A short message with no undo; it clears itself after a few seconds. */
  function info(text: string) {
    setToast({ text, changes: [] });
    setTimeout(() => setToast((t) => (t?.text === text && t.changes.length === 0 ? null : t)), 4000);
  }

  /** Entry point for every move: asks for confirmation before moving anything backwards. */
  function request(changes: ItemChange[], label: string, noteText = "") {
    const real = changes.filter((c) => c.from !== c.to);
    if (real.length === 0) {
      info("Nothing to change. Those items are already at that stage.");
      return;
    }
    const req = { changes: real, label, note: noteText };
    if (real.some(isBackward)) setConfirm(req);
    else void execute(req);
  }

  async function execute({ changes, label, note: noteText }: Request) {
    if (!actor) return;
    setConfirm(null);
    setBusy(true);
    setError("");
    flushNotify();
    try {
      const done = await applyItemChanges(changes, noteText, actor);
      setSelected(new Set());
      setNote("");
      setTarget("");
      setToast({ text: label, changes: done });
      pendingNotify.current = {
        timer: setTimeout(() => {
          pendingNotify.current = null;
          notifyChanges(done);
          setToast((t) => (t?.changes === done ? null : t));
        }, UNDO_MS),
        send: () => notifyChanges(done),
      };
    } catch (err) {
      setError(itemErrorMessage(err));
    }
    setBusy(false);
  }

  async function undo() {
    if (!actor || !toast) return;
    const p = pendingNotify.current;
    if (p) clearTimeout(p.timer); // the change is reversed, so no email goes out
    pendingNotify.current = null;
    const reverse = toast.changes.filter((c) => c.from).map((c) => ({ id: c.id, from: c.to, to: c.from! }));
    setBusy(true);
    try {
      await applyItemChanges(reverse, "Undone", actor);
      info("Change undone.");
    } catch (err) {
      setError(itemErrorMessage(err));
    }
    setBusy(false);
  }

  const moveOne = (i: Item, to: ItemStatus) =>
    request([{ id: i.id, from: i.current_status, to }], `${i.tag_code} moved to ${statusName(to)}.`);

  const advance = (list: Item[]) => {
    const changes = list.flatMap((i) => {
      const n = nextStatus(i.current_status);
      return n ? [{ id: i.id, from: i.current_status, to: n }] : [];
    });
    request(changes, `${plural(changes.length, "item")} moved to the next stage.`);
  };

  function onScan(e: React.FormEvent) {
    e.preventDefault();
    const raw = scan.trim().toUpperCase();
    if (!raw) return;
    // Accept "123", "LW123", "lw-000123" and so on: the number identifies the tag.
    const digits = raw.replace(/\D/g, "");
    const tag = digits ? formatTag(Number(digits)) : raw;
    const found = items.find((i) => i.tag_code === tag);
    setScan("");
    if (!found) {
      setScanMsg(`No item with tag ${tag}.`);
      return;
    }
    const fits = filter === "open" ? found.current_status !== "delivered" : found.current_status === filter;
    if (!fits) setFilter(found.current_status === "delivered" ? "delivered" : "open");
    setSearch("");
    toggle([found.id], true);
    setScanMsg(`${tag} selected · ${found.type} · ${statusName(found.current_status)}`);
    setFlashId(found.id);
    setTimeout(() => document.getElementById(`item-${found.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 60);
    setTimeout(() => setFlashId((f) => (f === found.id ? "" : f)), 1800);
  }

  function applyBulk() {
    if (!target) return;
    request(
      chosen.map((i) => ({ id: i.id, from: i.current_status, to: target })),
      `${plural(chosen.length, "item")} moved to ${statusName(target)}.`,
      note,
    );
  }

  const confirmBack = confirm ? confirm.changes.filter(isBackward) : [];
  const rowProps = (i: Item, showCustomer: boolean) => ({
    item: i,
    checked: selected.has(i.id),
    flash: flashId === i.id,
    busy,
    showCustomer,
    onToggle: () => toggle([i.id], !selected.has(i.id)),
    onMove: (to: ItemStatus) => moveOne(i, to),
  });

  return (
    <section className="pb-28">
      {/* Stage pipeline */}
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-2">
          <button className={segBtn(filter === "open")} onClick={() => changeFilter("open")}>
            In progress <span className="tabular-nums opacity-70">{counts.open}</span>
          </button>
          {ITEM_STATUSES.map((s) => (
            <button key={s.key} className={segBtn(filter === s.key)} onClick={() => changeFilter(s.key)}>
              {s.label} <span className="tabular-nums opacity-70">{counts[s.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tools */}
      <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1fr_auto]">
        <form onSubmit={onScan} className="relative">
          <ScanLine size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-700" />
          <input
            value={scan}
            onChange={(e) => {
              setScan(e.target.value);
              setScanMsg("");
            }}
            placeholder="Scan or type a tag, then Enter"
            aria-label="Scan or type a tag code"
            className="w-full rounded-lg border border-brand-900/10 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
          />
        </form>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-900/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, tag or item"
            aria-label="Search items"
            className="w-full rounded-lg border border-brand-900/10 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
          />
        </div>
        <div className="flex gap-1 rounded-lg bg-white p-1 ring-1 ring-inset ring-brand-900/10">
          {(
            [
              ["bags", "By bag", Layers],
              ["list", "List", List],
            ] as const
          ).map(([v, label, Icon]) => (
            <button
              key={v}
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={`whitespace-nowrap inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                view === v ? "bg-brand-700 text-white" : "text-brand-900/65 hover:bg-brand-50"
              }`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
      </div>
      {scanMsg && <p className="mt-2 text-sm font-medium text-brand-900/70">{scanMsg}</p>}
      {error && (
        <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {error}
        </p>
      )}

      {/* Items */}
      <div className="mt-4">
        {open.loading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((k) => (
              <Skeleton key={k} className="h-16" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-2xl border border-brand-900/[0.06] bg-white shadow-card">
            <EmptyState
              icon={Inbox}
              title={search ? "No matching items" : "Nothing at this stage"}
              text={search ? "Try a different name or tag." : "Items appear here as they move through the workflow."}
            />
          </div>
        ) : view === "bags" ? (
          <div className="space-y-4">
            {bags.map((b) => {
              const ids = b.list.map((i) => i.id);
              const picked = ids.filter((id) => selected.has(id)).length;
              const stages = ITEM_STATUSES.map((s) => [s.label, b.list.filter((i) => i.current_status === s.key).length] as const).filter(([, n]) => n);
              const canAdvance = b.list.some((i) => nextStatus(i.current_status));
              return (
                <div key={b.id} className="overflow-hidden rounded-2xl border border-brand-900/[0.06] bg-white shadow-card">
                  <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 bg-brand-50/50 px-4 py-3 ${openBags.has(b.id) ? "border-b border-brand-900/[0.06]" : ""}`}>
                    <input
                      type="checkbox"
                      aria-label={`Select all items for ${b.customer}`}
                      checked={picked === ids.length}
                      ref={(el) => {
                        if (el) el.indeterminate = picked > 0 && picked < ids.length;
                      }}
                      onChange={(e) => toggle(ids, e.target.checked)}
                      className="h-4 w-4 accent-brand-700"
                    />
                    <button
                      onClick={() => toggleBag(b.id)}
                      aria-expanded={openBags.has(b.id)}
                      aria-controls={`bag-${b.id}`}
                      className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left transition hover:opacity-80"
                    >
                      <ChevronDown size={18} className={`shrink-0 text-brand-900/50 transition ${openBags.has(b.id) ? "rotate-180" : ""}`} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-brand-900">{b.customer}</span>
                        <span className="block truncate text-xs text-brand-900/55">
                          Bag from {fmtDate(b.date)} · {plural(b.list.length, "item")} · {stages.map(([l, n]) => `${n} ${l}`).join(", ")}
                        </span>
                      </span>
                    </button>
                    {canAdvance && (
                      <button
                        onClick={() => advance(b.list)}
                        disabled={busy}
                        title="Move every item in this bag to its next stage"
                        className={`${secondaryBtn} shrink-0 px-3 py-1.5 text-xs`}
                      >
                        Next stage <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                  {openBags.has(b.id) && (
                    <ul id={`bag-${b.id}`} className="divide-y divide-brand-900/[0.06]">
                      {b.list.map((i) => (
                        <ItemRow key={i.id} {...rowProps(i, false)} />
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-brand-900/[0.06] bg-white shadow-card">
            <div className="flex items-center gap-4 border-b border-brand-900/[0.06] bg-brand-50/50 px-4 py-2.5 text-xs font-semibold text-brand-900/55">
              <input
                type="checkbox"
                aria-label="Select all shown"
                checked={shown.length > 0 && chosen.length === shown.length}
                ref={(el) => {
                  if (el) el.indeterminate = chosen.length > 0 && chosen.length < shown.length;
                }}
                onChange={(e) => toggle(shown.map((i) => i.id), e.target.checked)}
                className="h-4 w-4 accent-brand-700"
              />
              {plural(shown.length, "item")}
            </div>
            <ul className="divide-y divide-brand-900/[0.06]">
              {shown.map((i) => (
                <ItemRow key={i.id} {...rowProps(i, true)} />
              ))}
            </ul>
          </div>
        )}
        <p className="mt-3 text-xs text-brand-900/45">
          All unfinished items are shown. The Delivered stage shows the most recent deliveries.
        </p>
      </div>

      {/* Toast with undo */}
      {toast && (
        <div
          role="status"
          className={`fixed left-1/2 z-40 flex w-[min(100%-2rem,32rem)] -translate-x-1/2 items-center gap-3 rounded-xl bg-brand-900 px-4 py-3 text-sm text-white shadow-lift ${
            chosen.length ? "bottom-28 sm:bottom-24" : "bottom-5"
          }`}
        >
          <CheckCircle2 size={18} className="shrink-0 text-leaf-400" />
          <span className="min-w-0 flex-1">{toast.text}</span>
          {toast.changes.some((c) => c.from) && (
            <button onClick={undo} disabled={busy} className="inline-flex items-center gap-1 font-semibold text-leaf-400 hover:text-leaf-300 disabled:opacity-50">
              <RotateCcw size={14} /> Undo
            </button>
          )}
          <button onClick={() => setToast(null)} aria-label="Dismiss" className="text-white/60 hover:text-white">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Bulk action bar */}
      {chosen.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-30 w-[min(100%-1.5rem,56rem)] -translate-x-1/2 rounded-2xl border border-brand-900/10 bg-white p-3 shadow-lift">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-bold text-brand-900">{chosen.length} selected</span>
            <button onClick={() => advance(chosen)} disabled={busy || !chosen.some((i) => nextStatus(i.current_status))} className={`${primaryBtn} py-2`}>
              {busy ? <Loader2 size={15} className="animate-spin" /> : <ArrowRight size={15} />} Next stage
            </button>
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value as ItemStatus | "")}
              aria-label="Move selected items to"
              className="rounded-lg border border-brand-900/10 bg-white px-3 py-2 text-sm font-semibold text-brand-900 outline-none focus:border-brand-500"
            >
              <option value="">Move to…</option>
              {ITEM_STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
            {target && (
              <>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Note for the customer (optional)"
                  className="min-w-0 flex-1 rounded-lg border border-brand-900/10 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <button onClick={applyBulk} disabled={busy} className={`${secondaryBtn} py-2`}>
                  Apply
                </button>
              </>
            )}
            <button onClick={() => setSelected(new Set())} aria-label="Clear selection" className="ml-auto grid h-9 w-9 place-items-center rounded-lg text-brand-900/50 hover:bg-brand-50">
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Confirm moving items backwards */}
      {confirm && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="back-title">
          <button className="absolute inset-0 bg-brand-900/40" onClick={() => setConfirm(null)} aria-label="Cancel" />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-lift">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-amber-50 text-amber-600">
              <AlertTriangle size={20} />
            </span>
            <h3 id="back-title" className="mt-4 text-base font-bold text-brand-900">
              Move {plural(confirmBack.length, "item")} back?
            </h3>
            <p className="mt-1 text-sm text-brand-900/65">
              This moves {confirmBack.length === 1 ? "an item" : "items"} to an earlier stage. It is recorded in the history, and the customer sees
              the change.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setConfirm(null)} className={secondaryBtn}>
                Cancel
              </button>
              <button onClick={() => execute(confirm)} className="whitespace-nowrap inline-flex items-center rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700">
                Move back
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
