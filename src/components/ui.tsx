import type { ReactNode } from "react";

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`rounded-card border border-line bg-card p-5 shadow-[0_1px_0_rgba(60,40,20,0.04)] ${className}`}>
      {children}
    </section>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink-3">{children}</p>;
}

export function PageTitle({ eyebrow, title, sub }: { eyebrow?: string; title: string; sub?: string }) {
  return (
    <header className="mb-6 mt-2">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1 className="mt-1 font-display text-[34px] font-medium leading-[1.05] tracking-[-0.01em] [font-variation-settings:'SOFT'_100,'opsz'_72]">
        {title}
      </h1>
      {sub && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{sub}</p>}
    </header>
  );
}

export function Chip({
  selected,
  onClick,
  children,
  tone = "marigold",
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
  tone?: "marigold" | "leaf" | "petal";
}) {
  const on = {
    marigold: "border-marigold bg-marigold-soft text-marigold-deep",
    leaf: "border-leaf bg-leaf-soft text-leaf",
    petal: "border-petal bg-petal-soft text-[#8f3f2b]",
  }[tone];
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-[14.5px] font-medium transition-all active:scale-[0.97] ${
        selected ? on : "border-line bg-card text-ink-2 hover:border-ink-3"
      }`}
    >
      {children}
    </button>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange?: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange?.(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-leaf" : "bg-line"}`}
    >
      <span
        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-6" : "left-1"}`}
      />
    </button>
  );
}

export function SourceTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md bg-paper-2 px-2 py-0.5 text-[11.5px] text-ink-2">
      {children}
    </span>
  );
}
