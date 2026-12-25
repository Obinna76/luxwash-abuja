"use client";

import { useState } from "react";
import Link from "next/link";
import { addDoc, collection, doc, serverTimestamp, Timestamp, updateDoc } from "firebase/firestore";
import { Loader2, MapPin, Truck } from "lucide-react";
import { getDb } from "@/lib/firebase";
import { useMyPickups } from "@/lib/hooks";
import type { Profile } from "@/lib/roles";
import type { Location } from "@/lib/location";
import { LocationButton } from "./LocationButton";
import { countdown, daysUntil, fmtDate } from "@/lib/subscriptions";
import { Badge, Card, CardHeader, inputClass, labelClass, primaryBtn, type BadgeTone } from "./dashboard/ui";

const today = () => new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd, local time

const label: Record<string, [string, BadgeTone]> = {
  requested: ["Requested", "blue"],
  collected: ["Collected", "green"],
  cancelled: ["Cancelled", "gray"],
};

/** Asks for confirmation, then cancels. Throws if the update fails. */
export async function cancelPickup(id: string) {
  if (!window.confirm("Cancel this pickup request?")) return;
  await updateDoc(doc(getDb(), "pickups", id), { status: "cancelled" });
}

export function PickupSection({
  uid,
  profile,
  subscriptionId,
  showHistory = true,
}: {
  uid: string;
  profile: Profile;
  /** Pickups can only be booked on an active plan. */
  subscriptionId: string | null;
  /** The pickups page shows its own full history, so it hides this short one. */
  showHistory?: boolean;
}) {
  const { data: pickups } = useMyPickups(uid);
  const [date, setDate] = useState("");
  const [address, setAddress] = useState(profile.address ?? "");
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState<Location | null | undefined>(undefined); // undefined: not touched
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const open = pickups.find((p) => p.status === "requested");
  // The profile's saved spot only belongs to the profile's address, so drop it if a different one is typed.
  const usingHome = address.trim() === (profile.address ?? "").trim();
  const location = picked !== undefined ? picked : usingHome ? profile.location : undefined;
  const openDate = open?.requested_date?.toDate();
  const overdue = !!openDate && openDate.toLocaleDateString("en-CA") < today();
  const day = (p: (typeof pickups)[number]) => (p.requested_date ?? p.created_at)?.toMillis() ?? 0;
  const past = pickups
    .filter((p) => p.status !== "requested")
    .sort((a, b) => day(b) - day(a))
    .slice(0, 3);

  async function request(e: React.FormEvent) {
    e.preventDefault();
    if (!subscriptionId) return;
    setError("");
    if (!date || date < today()) return setError("Choose today or a future date.");
    setBusy(true);
    try {
      const pickup = {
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
      };
      const pickups = collection(getDb(), "pickups");
      try {
        await addDoc(pickups, location ? { ...pickup, location } : pickup);
      } catch (err) {
        // Booking matters more than the pin: retry without it if the database refuses the field.
        if (!location) throw err;
        await addDoc(pickups, pickup);
      }
      setDate("");
      setNote("");
      setPicked(undefined);
    } catch {
      setError("Could not send your request. Please try again.");
    }
    setBusy(false);
  }

  async function cancel(id: string) {
    try {
      await cancelPickup(id);
    } catch {
      setError("Could not cancel. Please try again.");
    }
  }

  return (
    <Card id="pickups">
      <CardHeader
        icon={Truck}
        title={showHistory ? "Pickups" : "Book a pickup"}
        subtitle="We collect from your door"
        action={
          showHistory &&
          past.length > 0 && (
            <Link href="/pickups" className="shrink-0 whitespace-nowrap text-xs font-semibold text-brand-700 hover:text-brand-800">
              View all
            </Link>
          )
        }
      />

      <div className="p-4 sm:p-5">
        {open ? (
          <div className="flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/60 p-3">
            {openDate && (
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-brand-700 text-center text-white">
                <div>
                  <p className="text-[10px] font-bold uppercase leading-tight text-white/80">{openDate.toLocaleDateString("en-NG", { month: "short" })}</p>
                  <p className="text-lg font-extrabold leading-none">{openDate.getDate()}</p>
                </div>
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-brand-900/60">{overdue ? "Awaiting collection" : "Upcoming pickup"}</p>
              <p className="truncate text-sm font-bold text-brand-900">
                {overdue
                  ? openDate.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" })
                  : countdown(daysUntil(openDate))}
              </p>
              {open.address && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-brand-900/65">
                  <MapPin size={12} className="shrink-0" /> <span className="truncate">{open.address}</span>
                </p>
              )}
            </div>
            <button
              onClick={() => cancel(open.id)}
              aria-label="Cancel pickup request"
              className="shrink-0 whitespace-nowrap rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
            >
              Cancel
            </button>
          </div>
        ) : !subscriptionId ? (
          <p className="rounded-xl bg-brand-50/60 p-4 text-sm text-brand-900/65">
            Pickups open once your plan is active. Complete payment to start booking collections.
          </p>
        ) : (
          <form onSubmit={request} className="space-y-4">
            <label className={labelClass}>
              Pickup date
              <input
                type="date"
                min={today()}
                required
                className={inputClass}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label className={labelClass}>
              Pickup address
              <input required className={inputClass} value={address} onChange={(e) => setAddress(e.target.value)} />
            </label>
            <LocationButton value={location} onChange={setPicked} />
            <label className={labelClass}>
              Note <span className="font-normal text-brand-900/45">(optional)</span>
              <input
                className={inputClass}
                placeholder="e.g. Call when you arrive"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button disabled={busy} className={`${primaryBtn} w-full`}>
              {busy && <Loader2 size={16} className="animate-spin" />}
              {busy ? "Sending…" : "Request pickup"}
            </button>
          </form>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm font-semibold text-red-600">
            {error}
          </p>
        )}
      </div>

      {showHistory && past.length > 0 && (
        <div className="border-t border-brand-900/[0.06]">
          <p className="px-4 pt-3 text-[11px] font-semibold uppercase tracking-wider text-brand-900/55 sm:px-5">Recent</p>
          <ul className="divide-y divide-brand-900/[0.06]">
            {past.map((p) => {
              const [text, t] = label[p.status] ?? [p.status, "gray"];
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2 text-[13px] sm:px-5">
                  <span>
                    <span className="font-semibold text-brand-900">{fmtDate(p.requested_date ?? p.created_at)}</span>
                    {p.status === "collected" && <span className="text-brand-900/55"> · {p.item_count} {p.item_count === 1 ? "item" : "items"}</span>}
                  </span>
                  <Badge tone={t}>{text}</Badge>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
