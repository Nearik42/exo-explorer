"use client";

import { motion } from "framer-motion";
import type { EnvironmentConstraints } from "@/lib/life/environment-engine";
import {
  temperatureAnchor,
  pressureAnchor,
  gravityAnchor,
  lightAnchor,
  mediumLabel,
} from "@/lib/life/earth-anchors";

interface EnvironmentCardProps {
  env: EnvironmentConstraints;
}

interface Section {
  icon: string;
  label: string;
  value: string;
  anchor: string;
}

export default function EnvironmentCard({ env }: EnvironmentCardProps) {
  const [minK, maxK] = env.surfaceTempK;
  const atmosphere = env.atmosphere ?? [];

  const sections: Section[] = [
    {
      icon: "🌡️",
      label: "Temperature",
      value: `${minK}–${maxK} K (${Math.round(minK - 273)}°C to ${Math.round(maxK - 273)}°C)`,
      anchor: temperatureAnchor(minK, maxK),
    },
    {
      icon: "⚖️",
      label: "Pressure",
      value: env.pressureAtm < 0.001 ? `${env.pressureAtm.toExponential(1)} atm` : `${env.pressureAtm} atm`,
      anchor: pressureAnchor(env.pressureAtm),
    },
    {
      icon: "🪐",
      label: "Gravity",
      value: `${env.gravity}g`,
      anchor: gravityAnchor(env.gravity),
    },
    {
      icon: "☀️",
      label: "Light",
      value: env.lightLevel,
      anchor: lightAnchor(env.lightLevel),
    },
    {
      icon: "🌫️",
      label: "Medium / Surface",
      value: mediumLabel(env.medium),
      anchor: env.tidalLockingInfo ?? "Conditions are roughly uniform across the surface.",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {sections.map((section, i) => (
          <motion.div
            key={section.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="rounded-xl p-4 bg-[image:var(--life-gradient-card)] border border-life-border"
          >
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider mb-2 font-medium text-life-text-secondary">
              <span aria-hidden="true">{section.icon}</span>
              {section.label}
            </div>
            <div className="text-sm font-semibold text-life-text-primary">
              {section.value}
            </div>
            <div className="text-xs mt-1.5 leading-relaxed text-life-text-secondary">
              {section.anchor}
            </div>
          </motion.div>
        ))}

        {/* Atmosphere — separate card since composition is a list, not a single value */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: sections.length * 0.06 }}
          className="rounded-xl p-4 bg-[image:var(--life-gradient-card)] border border-life-border sm:col-span-2"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium text-life-text-secondary">
              <span aria-hidden="true">💨</span>
              Atmosphere
            </div>
            {env.atmosphereSource === "jwst-measured" && (
              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border border-life-accent-secondary/40 bg-life-accent-secondary/10 text-life-accent-secondary font-medium">
                🔭 JWST-measured
              </span>
            )}
          </div>
          <div className="text-sm font-semibold text-life-text-primary">
            {atmosphere.length > 0 ? atmosphere.join(", ") : "No known atmosphere composition"}
          </div>
        </motion.div>
      </div>

      {/* Extreme phenomena — the wow factor from WP 4A.1's derivation, only shown when present */}
      {env.extremePhenomena.length > 0 && (
        <div className="space-y-3">
          {env.extremePhenomena.map((phenomenon, i) => (
            <motion.div
              key={phenomenon.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (sections.length + 1) * 0.06 + i * 0.08 }}
              className="rounded-xl p-4 border border-amber-500/30 bg-amber-500/10"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-400 mb-1">
                <span aria-hidden="true">⚠️</span>
                {phenomenon.label}
              </div>
              <p className="text-sm text-life-text-primary mb-1.5">
                {phenomenon.description}
              </p>
              <p className="text-xs text-life-text-secondary">
                {phenomenon.cause}
              </p>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
