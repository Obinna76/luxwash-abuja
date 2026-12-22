"use client";

import { useState } from "react";
import { addDoc, collection, doc, serverTimestamp, Timestamp, updateDoc } from "firebase/firestore";
import { CalendarPlus } from "lucide-react";
import { getDb } from "@/lib/firebase";
import { useMyPickups } from "@/lib/hooks";
import type { Profile } from "@/lib/roles";
import { fmtDate } from "@/lib/subscriptions";

const input = "w-full rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:bg-white";
const today = () => new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd, local time

const label: Record<string, string> = { requested: "Requested", collected: "Collected", cancelled: "Cancelled" };

export function PickupSection({ uid, profile, subscriptionId }: { uid: string; profile: Profile; subscriptionId: string }) {
  const { data: pickups } = useMyPickups(uid);
  const [date, setDate] = useState("");
  const [address, setAddress] = useState(profile.address ?? "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const open = pickups.find((p) => p.status === "requested");

  async function request(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!date || date < today()) return setError("Choose today or a future date.");
    setBusy(true);
    try {
      await addDoc(collection(getDb(), "pickups"), {
        customer_id: uid,
        customer_name: profile.name,
        customer_phone: profile.phone,
        subscription_id: subscriptionId,
        address: address.trim(),
        note: note.trim(),
        requested_date: Timestamp.fromDate(new Date(`${date}T00:00:00`)),
        status: "requested",
        item_count: 0,
        created_at: serverTimestamp(),
      });
      setDate("");
      setNote("");
    } catch {
      setError("Could not send your request. Please try again.");
    }
    setBusy(false);
  }

  async function cancel(id: string) {
    try {
      await updateDoc(doc(getDb(), "pickups", id), { status: "cancelled" });
    } catch {
      setError("Could not cancel. Please try again.");
    }
  }

  return (
    <section>
      <h2 className="text-xl font-extrabold text-brand-900">Pickups</h2>

      {open ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-leaf-50 p-5">
          <div>
            <p className="font-bold text-leaf-600">Pickup requested for {fmtDate(open.requested_date)}</p>
            <p className="text-sm text-brand-900/65">{open.address}</p>
          </div>
          <button onClick={() => cancel(open.id)} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-red-600 shadow-card">
            Cancel request
          </button>
        </div>
      ) : (
        <form onSubmit={request} className="mt-4 space-y-4 rounded-3xl bg-white p-6 shadow-card">
          <p className="flex items-center gap-2 font-bold text-brand-900">
            <CalendarPlus size={18} className="text-brand-700" /> Request a pickup
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold text-brand-900">
              Pickup date
              <input type="date" min={today()} required className={`${input} mt-1`} value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="text-sm font-bold text-brand-900">
              Pickup address
              <input required className={`${input} mt-1`} value={address} onChange={(e) => setAddress(e.target.value)} />
            </label>
          </div>
          <label className="block text-sm font-bold text-brand-900">
            Note (optional)
            <input className={`${input} mt-1`} placeholder="e.g. call when you arrive" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}
          <button disabled={busy} className="rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white disabled:opacity-60">
            {busy ? "Sending…" : "Request pickup"}
          </button>
        </form>
      )}
      {open && error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}

      {pickups.some((p) => p.status !== "requested") && (
        <ul className="mt-4 divide-y divide-brand-100/70 rounded-2xl bg-white shadow-card">
          {pickups.filter((p) => p.status !== "requested").slice(0, 8).map((p) => (
            <li key={p.id} className="flex items-center justify-between p-4 text-sm">
              <span className="font-bold text-brand-900">{fmtDate(p.requested_date ?? p.created_at)}</span>
              <span className="text-brand-900/65">
                {label[p.status] ?? p.status}
                {p.status === "collected" && ` · ${p.item_count} items`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
