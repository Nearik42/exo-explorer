"use client";

import { motion } from "framer-motion";

interface BiosignatureCardProps {
  detected: string[];
  theoretical: string[];
}

export default function BiosignatureCard({ detected, theoretical }: BiosignatureCardProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Detected */}
      <div
        className="rounded-xl p-5 bg-[image:var(--life-gradient-card)] border border-life-border"
      >
        <h3 className="text-sm font-semibold uppercase tracking-wider mb-4 text-life-accent-primary">
          ✓ Detected
        </h3>
        <ul className="space-y-2">
          {detected.map((item, i) => (
            <motion.li
              key={item}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="flex items-center gap-2 text-sm text-life-text-primary"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0 bg-life-accent-primary shadow-[var(--life-glow)]"
              />
              {item}
            </motion.li>
          ))}
        </ul>
      </div>

      {/* Theoretical */}
      <div
        className="rounded-xl p-5 bg-life-bg-tertiary border border-life-border"
      >
        <h3 className="text-sm font-semibold uppercase tracking-wider mb-4 text-life-accent-secondary">
          ◇ Theoretical
        </h3>
        <ul className="space-y-2">
          {theoretical.map((item, i) => (
            <motion.li
              key={item}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 + 0.3 }}
              className="flex items-center gap-2 text-sm text-life-text-primary"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0 bg-life-accent-secondary"
                style={{ opacity: 0.7 }}
              />
              {item}
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}
