export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`grid h-10 w-10 place-items-center rounded-xl text-sm font-extrabold tracking-tight shadow-card ${
          light ? "bg-white text-brand-700" : "bg-brand-700 text-white"
        }`}
      >
        LW
      </span>
      <span className="leading-none">
        <span
          className={`block text-lg font-extrabold tracking-tight ${
            light ? "text-white" : "text-brand-900"
          }`}
        >
          Lux-Wash
        </span>
        <span
          className={`block text-[11px] font-semibold uppercase tracking-[0.2em] ${
            light ? "text-leaf-400" : "text-leaf-600"
          }`}
        >
          Abuja
        </span>
      </span>
    </span>
  );
}
