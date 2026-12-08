"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMounted } from "@/lib/store";
import { useOnboarded } from "@/lib/profile";

/** Pages someone can open before setting up. */
const OPEN = ["/welcome", "/guide"];

/** Sends a new person to setup first, so no page shows someone else's details. */
export default function OnboardingGate() {
  const mounted = useMounted();
  const onboarded = useOnboarded();
  const path = usePathname();
  const router = useRouter();
  const needs = mounted && !onboarded && !OPEN.some((p) => path.startsWith(p));

  useEffect(() => {
    if (needs) router.replace("/welcome");
  }, [needs, router]);

  return needs ? <div className="fixed inset-0 z-40 bg-paper" aria-hidden /> : null;
}
