"use client";

import { motion } from "framer-motion";

interface HabitabilityScoreProps {
  score: number;
  size?: number;
  label?: string;
}

export default function HabitabilityScore({ score, size = 180, label = "Habitability" }: HabitabilityScoreProps) {
  const strokeWidth = size * 0.08;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const center = size / 2;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {/* Background ring */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--color-life-bg-tertiary)"
            strokeWidth={strokeWidth}
          />
          {/* Score ring */}
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--color-life-accent-primary)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="drop-shadow-[0_0_8px_var(--color-life-accent-primary)]"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="font-bold text-life-accent-primary"
            style={{ fontSize: size * 0.28 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            {score}
          </motion.span>
          <span
            className="text-xs uppercase tracking-wider text-life-text-secondary"
          >
            / 100
          </span>
        </div>
      </div>
      <span className="text-sm font-medium text-life-text-secondary">
        {label}
      </span>
    </div>
  );
}
