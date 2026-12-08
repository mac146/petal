/**
 * A lab value drawn against the lab's own range, Apple-Health style:
 * the shaded band is the lab's range, the dot is the person's value.
 */
export default function RangeBar({
  value,
  low,
  high,
}: {
  value: number;
  low: number | null;
  high: number | null;
}) {
  const lo = low ?? 0;
  const hi = high ?? lo * 2;
  const span = hi - lo || 1;
  const min = Math.max(0, lo - span * 0.6);
  const max = hi + span * 0.6;
  const pct = (v: number) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100));
  const inRange = (low === null || value >= low) && (high === null || value <= high);

  const bandLeft = low === null ? 0 : pct(lo);
  const bandRight = high === null ? 100 : pct(hi);

  return (
    <div className="relative h-5" aria-hidden>
      <div className="absolute inset-x-0 top-1/2 h-[6px] -translate-y-1/2 rounded-full bg-paper-2" />
      <div
        className="absolute top-1/2 h-[6px] -translate-y-1/2 rounded-full bg-leaf-soft"
        style={{ left: `${bandLeft}%`, width: `${bandRight - bandLeft}%` }}
      />
      <div
        className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-card shadow-[0_0_0_1px_rgba(60,40,20,0.12)] ${
          inRange ? "bg-leaf" : "bg-marigold"
        }`}
        style={{ left: `${pct(value)}%` }}
      />
    </div>
  );
}
