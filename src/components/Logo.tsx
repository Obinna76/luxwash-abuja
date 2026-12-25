import type { ComponentType } from "react";
import Image from "next/image";

/** The Lux-Wash logo (round badge with the name). `size` is the height in pixels. */
export function Logo({ size = 44 }: { light?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center">
      <Image
        src="/logo.png"
        alt="Lux-Wash Abuja"
        width={size}
        height={Math.round(size * (482 / 512))}
        style={{ height: size, width: "auto" }}
      />
    </span>
  );
}

/** Anything usable as an icon: a lucide icon or LogoIcon. */
export type IconType = ComponentType<{ size?: number; className?: string }>;

/**
 * The logo in place of a line icon. It takes the same space as an icon of that `size` but is drawn
 * larger, because the badge is too detailed to make out at icon size.
 */
export function LogoIcon({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt=""
      width={size * 2}
      height={size * 2}
      className={`shrink-0 object-contain ${className}`}
      style={{ width: size, height: size, transform: "scale(1.5)" }}
    />
  );
}
