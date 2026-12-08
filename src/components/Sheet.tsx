"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/** A bottom sheet drawn on document.body, so a transformed parent can't trap it. */
export default function Sheet({ children, onClose, label, tall }: { children: ReactNode; onClose: () => void; label: string; tall?: boolean }) {
  return createPortal(
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-ink/40 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className={`animate-rise w-full max-w-[440px] overflow-y-auto rounded-t-[28px] bg-paper px-5 pt-6 ${tall ? "h-[92dvh]" : "max-h-[92dvh] pb-[max(env(safe-area-inset-bottom),20px)]"}`}
      >
        <div className="mx-auto -mt-2 mb-4 h-1.5 w-10 rounded-full bg-line" />
        {children}
      </div>
    </div>,
    document.body,
  );
}
