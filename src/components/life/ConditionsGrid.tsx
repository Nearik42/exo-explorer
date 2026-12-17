"use client";

import { motion } from "framer-motion";
import type { PlanetHabitability } from "@/lib/life/types";

const waterIcons: Record<string, string> = {
  confirmed: "💧",
  likely: "💦",
  possible: "🔹",
  none: "🚫",
};

const waterLabels: Record<string, string> = {
  confirmed: "Confirmed",
  likely: "Likely",
  possible: "Possible",
  none: "None",
};

interface ConditionsGridProps {
  conditions: PlanetHabitability["conditions"];
}

export default function ConditionsGrid({ conditions }: ConditionsGridProps) {
  const cards = [
    {
      label: "Temperature",
      value: `${conditions.surfaceTemp.min}–${conditions.surfaceTemp.max} K`,
      detail: `${(conditions.surfaceTemp.min - 273.15).toFixed(0)}°C to ${(conditions.surfaceTemp.max - 273.15).toFixed(0)}°C`,
    },
    {
      label: "Pressure",
      value: conditions.pressure.value < 0.001
        ? `${conditions.pressure.value.toExponential(1)} atm`
        : `${conditions.pressure.value} atm`,
      detail: conditions.pressure.value > 1 ? "Above Earth" : "Below Earth",
    },
    {
      label: "Gravity",
      value: `${conditions.gravity.value} g`,
      detail: `${(conditions.gravity.value * 100).toFixed(0)}% of Earth`,
    },
    {
      label: "Atmosphere",
      value: conditions.atmosphere.length > 0 ? conditions.atmosphere[0] : "None",
      detail: conditions.atmosphere.length > 1 ? `+${conditions.atmosphere.length - 1} more` : "",
    },
    {
      label: "Water",
      value: `${waterIcons[conditions.water]} ${waterLabels[conditions.water]}`,
      detail: "",
    },
    {
      label: "Energy Sources",
      value: conditions.energySources[0],
      detail: conditions.energySources.length > 1 ? `+${conditions.energySources.length - 1} more` : "",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {cards.map((card, i) => (
        <motion.div
          key={card.label}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08 }}
          className="rounded-xl p-4 bg-[image:var(--life-gradient-card)] border border-life-border"
        >
          <div
            className="text-xs uppercase tracking-wider mb-2 font-medium text-life-text-secondary"
          >
            {card.label}
          </div>
          <div className="text-sm font-semibold text-life-text-primary">
            {card.value}
          </div>
          {card.detail && (
            <div className="text-xs mt-1 text-life-text-secondary">
              {card.detail}
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}
