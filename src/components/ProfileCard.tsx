"use client";

import { useState } from "react";
import { deleteField, doc, updateDoc } from "firebase/firestore";
import { Loader2, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { getDb } from "@/lib/firebase";
import type { Profile } from "@/lib/roles";
import { mapLink, type Location } from "@/lib/location";
import { LocationButton } from "./LocationButton";
import { Card, CardHeader, inputClass, labelClass, primaryBtn, secondaryBtn } from "./dashboard/ui";

/** Lets a customer view and update their contact details (role is never touched). */
export function ProfileCard({ uid, profile }: { uid: string; profile: Profile }) {
  const isCustomer = profile.role === "customer";
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address ?? "");
  const [location, setLocation] = useState<Location | null>(profile.location ?? null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function startEdit() {
    setName(profile.name);
    setPhone(profile.phone);
    setAddress(profile.address ?? "");
    setLocation(profile.location ?? null);
    setMsg(null);
    setEditing(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (isCustomer && phone.replace(/\D/g, "").length < 10) return setMsg({ ok: false, text: "Enter a valid phone number." });
    setBusy(true);
    setMsg(null);
    try {
      await updateDoc(doc(getDb(), "users", uid), {
        name: name.trim(),
        phone: phone.trim(),
        ...(isCustomer ? { address: address.trim(), location: location ?? deleteField() } : {}),
      });
      setEditing(false);
      setMsg({ ok: true, text: "Your details have been updated." });
    } catch {
      setMsg({ ok: false, text: "Could not save your details. Please try again." });
    }
    setBusy(false);
  }

  const rows = [
    { icon: UserRound, label: "Name", value: profile.name },
    { icon: Phone, label: "Phone", value: profile.phone || "Not set" },
    { icon: Mail, label: "Email", value: profile.email },
    ...(isCustomer ? [{ icon: MapPin, label: "Address", value: profile.address || "Not set" }] : []),
  ];

  return (
    <Card id="profile">
      <CardHeader
        icon={UserRound}
        title="Personal details"
        subtitle={isCustomer ? "Used for pickups and delivery" : "Your contact details"}
        action={
          !editing && (
            <button onClick={startEdit} className="text-sm font-semibold text-brand-700 hover:text-brand-800">
              Edit
            </button>
          )
        }
      />
      {editing ? (
        <form onSubmit={save} className="space-y-4 p-4 sm:p-5">
          <label className={labelClass}>
            Full name
            <input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className={labelClass}>
            Phone number
            <input required={isCustomer} type="tel" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          {isCustomer && (
          <label className={labelClass}>
            Home address
            <textarea
              rows={2}
              className={`${inputClass} resize-none`}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </label>
          )}
          {isCustomer && <LocationButton value={location} onChange={setLocation} />}
          {msg && !msg.ok && (
            <p role="alert" className="text-sm font-semibold text-red-600">
              {msg.text}
            </p>
          )}
          <div className="flex gap-2">
            <button disabled={busy} className={`${primaryBtn} flex-1`}>
              {busy && <Loader2 size={16} className="animate-spin" />} Save changes
            </button>
            <button type="button" onClick={() => setEditing(false)} className={secondaryBtn}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <dl className="divide-y divide-brand-900/[0.06]">
          {rows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3 px-4 py-3 sm:px-5">
              <Icon size={16} className="mt-0.5 shrink-0 text-brand-900/40" />
              <dt className="w-20 shrink-0 text-sm text-brand-900/55">{label}</dt>
              <dd className="min-w-0 flex-1 break-words text-sm font-medium text-brand-900">{value}</dd>
            </div>
          ))}
          {isCustomer && profile.location && (
            <p className="px-4 py-3 text-sm sm:px-5">
              <a href={mapLink(profile.location)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">
                See your saved location on the map
              </a>
            </p>
          )}
          {msg?.ok && <p className="px-4 py-3 text-sm font-semibold text-leaf-600 sm:px-5">{msg.text}</p>}
        </dl>
      )}
    </Card>
  );
}
