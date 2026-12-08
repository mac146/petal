"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { JournalIcon, LeafIcon, PersonIcon, ReportIcon, SunIcon } from "./Icons";

const tabs = [
  { href: "/", label: "Today", Icon: SunIcon },
  { href: "/plan", label: "Plan", Icon: LeafIcon },
  { href: "/reports", label: "Reports", Icon: ReportIcon },
  { href: "/log", label: "Log", Icon: JournalIcon },
  { href: "/me", label: "Me", Icon: PersonIcon },
];

export default function TabBar() {
  const path = usePathname();
  if (path.startsWith("/ask") || path.startsWith("/welcome")) return null;

  return (
    <nav
      aria-label="Main"
      className="print:hidden fixed bottom-0 left-1/2 z-20 w-full max-w-[440px] -translate-x-1/2 border-t border-line bg-paper/92 pb-[max(env(safe-area-inset-bottom),8px)] backdrop-blur-md"
    >
      <ul className="grid grid-cols-5">
        {tabs.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11.5px] font-medium tracking-wide transition-colors ${
                  active ? "text-ink" : "text-ink-3 hover:text-ink-2"
                }`}
              >
                <span
                  className={`grid h-8 w-12 place-items-center rounded-full transition-colors ${
                    active ? "bg-marigold-soft text-marigold-deep" : ""
                  }`}
                >
                  <Icon width={21} height={21} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
