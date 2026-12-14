const STATS = [
  { label: "Projects Shipped", value: "10+" },
  { label: "Years Experience", value: "3+" },
  { label: "Technologies", value: "15+" },
  { label: "Users Reached", value: "6,000+" },
];

export default function StatsPanel() {
  return (
    <div className="grid grid-cols-2 divide-x divide-y divide-line border border-line sm:grid-cols-4 sm:divide-y-0">
      {STATS.map((s) => (
        <div key={s.label} className="flex flex-col gap-1 px-4 py-4 sm:px-5">
          <span className="font-display text-2xl font-bold leading-none text-accent sm:text-3xl">
            {s.value}
          </span>
          <span className="text-[10px] uppercase tracking-[0.15em] text-muted">
            {s.label}
          </span>
        </div>
      ))}
    </div>
  );
}
