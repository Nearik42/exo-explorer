"use client";

import { useState, useRef } from "react";

interface TooltipProps {
  children: React.ReactNode;
  explanation: string;
}

export function Tooltip({ children, explanation }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  return (
    <span
      ref={ref}
      className="relative inline-block cursor-help border-b border-dashed border-life-accent-primary text-life-accent-primary"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg text-sm whitespace-normal w-64 z-50 pointer-events-none bg-life-bg-secondary text-life-text-primary border border-life-border shadow-[var(--life-glow)]"
        >
          {explanation}
        </span>
      )}
    </span>
  );
}
