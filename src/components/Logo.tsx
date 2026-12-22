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
