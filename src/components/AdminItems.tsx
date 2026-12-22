"use client";

import { useMemo, useState } from "react";
import { useAuth } from "./AuthProvider";
import { updateItemStatuses } from "@/lib/itemActions";
import { useRecentItems } from "@/lib/hooks";
import { ITEM_STATUSES, statusName, type ItemStatus } from "@/lib/items";
import { fmtDate } from "@/lib/subscriptions";

export function AdminItems() {
  const { user, profile } = useAuth();
  const { data: items, loading } = useRecentItems();
  const [filter, setFilter] = useState<ItemStatus | "open">("open");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState<ItemStatus>("washing");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (i) =>
        (filter === "open" ? i.current_status !== "delivered" : i.current_status === filter) &&
        (!q || i.tag_code.toLowerCase().includes(q) || i.customer_name.toLowerCase().includes(q)),
    );
  }, [items, filter, search]);

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  async function apply() {
    if (!user || !profile || selected.size === 0) return;
    setBusy(true);
    setError("");
    try {
      await updateItemStatuses([...selected], target, note, { uid: user.uid, name: profile.name });
      setSelected(new Set());
      setNote("");
    } catch {
      setError("Update failed. Please try again.");
    }
    setBusy(false);
  }

  const pill = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-bold ${active ? "bg-brand-700 text-white" : "bg-white text-brand-700 shadow-card"}`;

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center gap-2">
        <button className={pill(filter === "open")} onClick={() => setFilter("open")}>In progress</button>
        {ITEM_STATUSES.map((s) => (
          <button key={s.key} className={pill(filter === s.key)} onClick={() => setFilter(s.key)}>
            {s.label}
          </button>
        ))}
        <input
          className="ml-auto w-full rounded-full border border-brand-100 bg-white px-4 py-2 text-sm sm:w-64"
          placeholder="Search tag or customer"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {selected.size > 0 && (
        <div className="sticky top-2 z-10 mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-brand-900 p-4 text-white shadow-lift">
          <span className="text-sm font-bold">{selected.size} selected</span>
          <select value={target} onChange={(e) => setTarget(e.target.value as ItemStatus)} className="rounded-xl px-3 py-2 text-sm text-brand-900">
            {ITEM_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" className="min-w-0 flex-1 rounded-xl px-3 py-2 text-sm text-brand-900" />
          <button onClick={apply} disabled={busy} className="rounded-full bg-leaf-500 px-5 py-2 text-sm font-bold disabled:opacity-60">
            {busy ? "Updating…" : "Update status"}
          </button>
          <button onClick={() => setSelected(new Set())} className="text-sm font-semibold text-white/70">Clear</button>
        </div>
      )}
      {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}

      {loading ? (
        <p className="mt-4 text-sm text-brand-900/60">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-white p-6 text-sm text-brand-900/60 shadow-card">No items to show.</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-3xl bg-white shadow-card">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-brand-900/45">
              <tr>
                <th className="p-4">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={shown.length > 0 && shown.every((i) => selected.has(i.id))}
                    onChange={(e) => setSelected(e.target.checked ? new Set(shown.map((i) => i.id)) : new Set())}
                  />
                </th>
                <th className="p-4">Tag</th>
                <th className="p-4">Item</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Status</th>
                <th className="p-4">Received</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i.id} className="border-t border-brand-100/70">
                  <td className="p-4"><input type="checkbox" checked={selected.has(i.id)} onChange={() => toggle(i.id)} aria-label={`Select ${i.tag_code}`} /></td>
                  <td className="p-4 font-bold text-brand-900">{i.tag_code}</td>
                  <td className="p-4">
                    {i.type}
                    {i.notes && <p className="text-xs text-brand-900/50">{i.notes}</p>}
                  </td>
                  <td className="p-4">{i.customer_name}</td>
                  <td className="p-4"><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{statusName(i.current_status)}</span></td>
                  <td className="p-4">{fmtDate(i.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-brand-900/45">Showing the 300 most recent items.</p>
    </section>
  );
}
