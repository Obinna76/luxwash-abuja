"use client";

import { useState } from "react";
import { Loader2, LocateFixed, MapPin } from "lucide-react";
import { mapLink, type Location } from "@/lib/location";
import { secondaryBtn } from "./dashboard/ui";

const round = (n: number) => Math.round(n * 1e6) / 1e6;

/** Saves where the phone is now. It sits beside the typed address and never replaces it. */
export function LocationButton({ value, onChange }: { value?: Location | null; onChange: (l: Location | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function locate() {
    if (!navigator.geolocation) return setMessage("This browser can't share your location. Your typed address is enough.");
    setBusy(true);
    setMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        onChange({ lat: round(coords.latitude), lng: round(coords.longitude) });
        if (coords.accuracy > 100) setMessage("This spot may be rough. Check it on the map, or try again outdoors.");
        setBusy(false);
      },
      (err) => {
        setMessage(
          err.code === err.PERMISSION_DENIED
            ? "Location is blocked. Allow it for this site in your browser settings, then try again."
            : "Couldn't find your location. Please try again.",
        );
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={locate} disabled={busy} className={`${secondaryBtn} w-full`}>
        {busy ? <Loader2 size={16} className="animate-spin" /> : <LocateFixed size={16} />}
        {busy ? "Finding you…" : value ? "Update my location" : "Use my current location"}
      </button>
      {value ? (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-leaf-600">
            <MapPin size={13} /> Location saved
          </span>
          <a href={mapLink(value)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">
            Check on map
          </a>
          <button type="button" onClick={() => onChange(null)} className="font-semibold text-brand-900/55 hover:underline">
            Remove
          </button>
        </p>
      ) : (
        <p className="text-xs text-brand-900/50">Optional. Tap it while you&apos;re at the pickup address.</p>
      )}
      {message && (
        <p role="status" className="text-xs font-semibold text-amber-700">
          {message}
        </p>
      )}
    </div>
  );
}
