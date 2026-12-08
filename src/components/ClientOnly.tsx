"use client";

import type { ReactNode } from "react";
import { useMounted } from "@/lib/store";

/** Renders children only on the device, for screens that read the local clock or storage. */
export default function ClientOnly({ children }: { children: ReactNode }) {
  const mounted = useMounted();
  if (!mounted) return <div className="h-[80dvh]" aria-busy />;
  return <>{children}</>;
}
