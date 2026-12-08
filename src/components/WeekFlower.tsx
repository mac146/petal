const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const SHADES = ["#d9785f", "#e08a6a", "#d46f58", "#e49a7b", "#d9785f", "#cf6a54", "#e08a6a"];

/**
 * The week flower. Each day with a check-in opens one petal.
 * Empty days stay quiet; nothing ever wilts. A new flower starts each Monday.
 */
export default function WeekFlower({
  done,
  today,
  justBloomed,
  size = 132,
}: {
  done: boolean[];
  today: number;
  justBloomed?: number | null;
  size?: number;
}) {
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} role="img" aria-label={`${done.filter(Boolean).length} petals open this week`}>
      {DAYS.map((d, i) => {
        const angle = (i * 360) / 7;
        const open = done[i];
        return (
          <g key={i} transform={`rotate(${angle} 80 80)`}>
            {open ? (
              <ellipse
                cx="80"
                cy="45"
                rx="15"
                ry="29"
                fill={SHADES[i]}
                className={justBloomed === i ? "petal-bloom" : undefined}
              />
            ) : (
              <ellipse
                cx="80"
                cy="45"
                rx="14"
                ry="27"
                fill="none"
                stroke={i === today ? "#e39b2d" : "#dccdb8"}
                strokeWidth={i === today ? 1.8 : 1.3}
                strokeDasharray={i === today ? "0" : "3 4"}
              />
            )}
          </g>
        );
      })}
      <circle cx="80" cy="80" r="15" fill="#e39b2d" />
      <circle cx="75" cy="76" r="2" fill="#fbeccf" />
      <circle cx="84" cy="79" r="1.6" fill="#fbeccf" />
      <circle cx="78" cy="85" r="1.4" fill="#fbeccf" />
    </svg>
  );
}

export function WeekDots({ done, today }: { done: boolean[]; today: number }) {
  return (
    <div className="flex gap-1.5">
      {DAYS.map((d, i) => (
        <div key={i} className="flex flex-col items-center gap-1">
          <span
            className={`h-1.5 w-1.5 rounded-full ${done[i] ? "bg-petal" : i === today ? "bg-marigold" : "bg-line"}`}
          />
          <span className={`text-[10px] ${i === today ? "font-semibold text-ink" : "text-ink-3"}`}>{d}</span>
        </div>
      ))}
    </div>
  );
}
