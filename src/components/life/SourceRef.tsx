"use client";

import { useState } from "react";

interface SourceRefProps {
  sources: string[];
}

export default function SourceRef({ sources }: SourceRefProps) {
  const [show, setShow] = useState(false);

  if (sources.length === 0) return null;

  return (
    <span className="relative inline-block">
      <button
        onClick={() => setShow(!show)}
        className="text-xs px-1.5 py-0.5 rounded cursor-pointer transition-colors text-life-accent-secondary bg-life-bg-tertiary border border-life-border"
      >
        [{sources.length}]
      </button>
      {show && (
        <div
          className="absolute bottom-full left-0 mb-2 p-3 rounded-lg text-xs z-50 min-w-[250px] bg-life-bg-secondary border border-life-border shadow-[var(--life-glow)]"
        >
          <div className="font-semibold mb-1.5 text-life-accent-secondary">
            Sources
          </div>
          <ul className="space-y-1">
            {sources.map((s) => (
              <li key={s} className="text-life-text-secondary">
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </span>
  );
}
