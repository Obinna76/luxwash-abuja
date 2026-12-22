"use client";

import { useAvatar } from "@/lib/hooks";

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** Round profile picture with an initials fallback. Updates live when the photo changes. */
export function Avatar({
  uid,
  name,
  size = 36,
  src,
  className = "",
}: {
  uid?: string;
  name?: string;
  size?: number;
  /** Override the stored photo (e.g. a preview). */
  src?: string | null;
  className?: string;
}) {
  const stored = useAvatar(src === undefined ? uid : undefined);
  const image = src === undefined ? stored : src;
  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-brand-700 font-bold text-white ring-2 ring-white ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- small data URL, nothing for next/image to optimise
        <img src={image} alt="" className="h-full w-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}
