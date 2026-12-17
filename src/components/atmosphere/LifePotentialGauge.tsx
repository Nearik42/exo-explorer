"use client";

import { LifePotentialResult } from "@/lib/life-potential";

interface LifePotentialGaugeProps {
  result: LifePotentialResult;
  size?: number;
}

export function LifePotentialGauge({ result, size = 80 }: LifePotentialGaugeProps) {
  const { score, label, color, emoji } = result;

  return (
    <div className="flex items-center gap-4">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          className="-rotate-90"
          viewBox="0 0 36 36"
          width={size}
          height={size}
        >
          <path
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            fill="none"
            stroke="#1e293b"
            strokeWidth="3"
          />
          <path
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeDasharray={`${score}, 100`}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-bold font-mono" style={{ color }}>
            {score}
          </span>
        </div>
      </div>
      <div>
        <p className="text-sm font-medium text-space-text">
          {emoji} {label}
        </p>
        <p className="text-xs text-space-text-dim">
          Life Potential: {score}/100
        </p>
      </div>
    </div>
  );
}
