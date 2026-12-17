"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Planet } from "@/lib/types";

interface DiscoveryTimelineProps {
  planets: Planet[];
}

const METHOD_COLORS: Record<string, string> = {
  Transit: "#3b82f6",
  "Radial Velocity": "#22c55e",
  Imaging: "#a855f7",
  Microlensing: "#f59e0b",
  "Transit Timing Variations": "#ec4899",
  "Pulsar Timing": "#ef4444",
  Astrometry: "#06b6d4",
  Other: "#64748b",
};

const KNOWN_METHODS = new Set(Object.keys(METHOD_COLORS).filter((m) => m !== "Other"));

export function DiscoveryTimeline({ planets }: DiscoveryTimelineProps) {
  // Build year -> method -> count
  const yearMethodCounts: Record<number, Record<string, number>> = {};
  const methodSet = new Set<string>();

  planets.forEach((p) => {
    if (!p.discoveryYear) return;
    const method = KNOWN_METHODS.has(p.discoveryMethod) ? p.discoveryMethod : "Other";
    methodSet.add(method);
    if (!yearMethodCounts[p.discoveryYear]) yearMethodCounts[p.discoveryYear] = {};
    yearMethodCounts[p.discoveryYear][method] = (yearMethodCounts[p.discoveryYear][method] || 0) + 1;
  });

  // Sort methods by total count (most common first in stack)
  const methodTotals: Record<string, number> = {};
  Object.values(yearMethodCounts).forEach((methods) => {
    Object.entries(methods).forEach(([m, c]) => {
      methodTotals[m] = (methodTotals[m] || 0) + c;
    });
  });
  const sortedMethods = Array.from(methodSet).sort((a, b) => (methodTotals[b] || 0) - (methodTotals[a] || 0));

  const data = Object.entries(yearMethodCounts)
    .map(([year, methods]) => ({ year: +year, ...methods }))
    .sort((a, b) => a.year - b.year);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis
          dataKey="year"
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          label={{ value: "Year", position: "bottom", fill: "#94a3b8", fontSize: 12 }}
        />
        <YAxis
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          label={{ value: "Planets Discovered", angle: -90, position: "insideLeft", fill: "#94a3b8", fontSize: 12 }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "#12122a",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            fontSize: 12,
            color: "#e2e8f0",
          }}
          labelFormatter={(label) => `Year ${label}`}
        />
        <Legend
          wrapperStyle={{ fontSize: 11, color: "#94a3b8" }}
          iconType="circle"
          iconSize={8}
        />
        {sortedMethods.map((method) => (
          <Bar
            key={method}
            dataKey={method}
            stackId="methods"
            fill={METHOD_COLORS[method] || METHOD_COLORS.Other}
            radius={0}
            opacity={0.85}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
