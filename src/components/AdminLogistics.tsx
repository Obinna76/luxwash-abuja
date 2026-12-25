"use client";

import { useMemo, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { MapPin, MessageCircle, Navigation, Phone, Truck } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { getDb } from "@/lib/firebase";
import { useCustomers, useOpenItems, useOpenPickups } from "@/lib/hooks";
import { updateItemStatuses } from "@/lib/itemActions";
import { fmtDate } from "@/lib/subscriptions";
import { mapLink, type Location } from "@/lib/location";
import { whatsappTo } from "@/lib/site";

const OpenMap = ({ to }: { to: Location }) => (
  <a href={mapLink(to)} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-2 text-sm font-semibold text-brand-700">
    <Navigation size={14} /> Open in Maps
  </a>
);

const dayKey = (d: Date) => d.toLocaleDateString("en-CA");

export function AdminLogistics({ onLogItems }: { onLogItems: (customerName: string) => void }) {
  const { user, profile } = useAuth();
  const { data: pickups, loading: pLoading } = useOpenPickups();
  const { data: items } = useOpenItems();
  const { data: customers } = useCustomers();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const todayKey = dayKey(new Date());
  const groups = { overdue: [] as typeof pickups, today: [] as typeof pickups, upcoming: [] as typeof pickups };
  for (const p of pickups) {
    const k = p.requested_date ? dayKey(p.requested_date.toDate()) : todayKey;
    (k < todayKey ? groups.overdue : k === todayKey ? groups.today : groups.upcoming).push(p);
  }

  const deliveries = useMemo(() => {
    const by = new Map<string, { id: string; name: string; ready: string[]; out: string[] }>();
    for (const i of items) {
      if (i.current_status !== "ready" && i.current_status !== "out_for_delivery") continue;
      const g = by.get(i.customer_id) ?? { id: i.customer_id, name: i.customer_name, ready: [], out: [] };
      (i.current_status === "ready" ? g.ready : g.out).push(i.id);
      by.set(i.customer_id, g);
    }
    return [...by.values()];
  }, [items]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError("");
    try {
      await fn();
    } catch {
      setError("Update failed. Please try again.");
    }
    setBusy("");
  }

  const actor = user && profile ? { uid: user.uid, name: profile.name } : null;

  function PickupCard({ p }: { p: (typeof pickups)[number] }) {
    return (
      <li className="rounded-2xl border border-brand-900/[0.06] bg-white p-4 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-bold text-brand-900">{p.customer_name}</p>
            <p className="mt-1 flex items-center gap-2 text-sm text-brand-900/65"><MapPin size={14} /> {p.address || "No address"}</p>
            {p.location && <OpenMap to={p.location} />}
            {p.customer_phone && (
              <a href={`tel:${p.customer_phone}`} className="mt-1 flex items-center gap-2 text-sm font-semibold text-brand-700">
                <Phone size={14} /> {p.customer_phone}
              </a>
            )}
            {p.note && <p className="mt-1 text-sm text-brand-900/70">“{p.note}”</p>}
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-brand-900">{fmtDate(p.requested_date)}</p>
            <div className="mt-2 flex gap-2">
              {p.customer_phone && (
                <a
                  href={whatsappTo(p.customer_phone, `Hello ${p.customer_name}, this is Lux-Wash. We will pick up your laundry on ${fmtDate(p.requested_date)}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whitespace-nowrap inline-flex items-center gap-1 rounded-lg bg-leaf-50 px-3 py-1.5 text-xs font-bold text-leaf-600"
                >
                  <MessageCircle size={12} /> WhatsApp
                </a>
              )}
              <button onClick={() => onLogItems(p.customer_name ?? "")} className="whitespace-nowrap rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-brand-800">
                Log items
              </button>
              <button
                disabled={busy === p.id}
                onClick={() => run(p.id, () => updateDoc(doc(getDb(), "pickups", p.id), { status: "cancelled" }))}
                className="whitespace-nowrap rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </li>
    );
  }

  const section = (title: string, list: typeof pickups, tone = "text-brand-900") =>
    list.length > 0 && (
      <div className="mt-5">
        <h3 className={`mb-2 text-sm font-extrabold uppercase tracking-wider ${tone}`}>{title} · {list.length}</h3>
        <ul className="space-y-3">{list.map((p) => <PickupCard key={p.id} p={p} />)}</ul>
      </div>
    );

  return (
    <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div>
        <h2 className="text-base font-bold text-brand-900">Pickups to collect</h2>
        {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
        {pLoading ? (
          <p className="mt-3 text-sm text-brand-900/60">Loading…</p>
        ) : pickups.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-brand-900/[0.06] bg-white p-5 text-sm text-brand-900/60 shadow-card">No pickup requests right now.</p>
        ) : (
          <>
            {section("Overdue", groups.overdue, "text-red-600")}
            {section("Today", groups.today, "text-leaf-600")}
            {section("Upcoming", groups.upcoming)}
          </>
        )}
      </div>

      <div>
        <h2 className="text-base font-bold text-brand-900">Deliveries</h2>
        {deliveries.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-brand-900/[0.06] bg-white p-5 text-sm text-brand-900/60 shadow-card">No clothes are ready for delivery.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {deliveries.map((d) => {
              const c = customers.find((x) => x.id === d.id);
              return (
                <li key={d.id} className="rounded-2xl border border-brand-900/[0.06] bg-white p-4 shadow-card">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-brand-900">{d.name}</p>
                      {c?.address && <p className="mt-1 flex items-center gap-2 text-sm text-brand-900/65"><MapPin size={14} /> {c.address}</p>}
                      {c?.location && <OpenMap to={c.location} />}
                      {c?.phone && (
                        <a href={`tel:${c.phone}`} className="mt-1 flex items-center gap-2 text-sm font-semibold text-brand-700">
                          <Phone size={14} /> {c.phone}
                        </a>
                      )}
                      <p className="mt-2 text-xs font-bold text-brand-900/55">
                        {d.ready.length} ready · {d.out.length} out for delivery
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      {c?.phone && (
                        <a
                          href={whatsappTo(c.phone, `Hello ${d.name}, your Lux-Wash laundry (${d.ready.length + d.out.length} items) is ${d.out.length ? "on the way" : "ready for delivery"}.`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-lg bg-leaf-50 px-3 py-2 text-xs font-bold text-leaf-600"
                        >
                          <MessageCircle size={14} /> WhatsApp customer
                        </a>
                      )}
                      {d.ready.length > 0 && actor && (
                        <button
                          disabled={busy === d.id}
                          onClick={() => run(d.id, () => updateItemStatuses(d.ready, "out_for_delivery", "", actor))}
                          className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-800 disabled:opacity-50"
                        >
                          <Truck size={14} /> Out for delivery ({d.ready.length})
                        </button>
                      )}
                      {d.out.length > 0 && actor && (
                        <button
                          disabled={busy === d.id}
                          onClick={() => run(d.id, () => updateItemStatuses(d.out, "delivered", "", actor))}
                          className="whitespace-nowrap rounded-lg bg-leaf-500 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                        >
                          Mark delivered ({d.out.length})
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
