"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import type { PlanetHabitability } from "@/lib/life/types";
import type { PlanetType } from "@/lib/types";
import { PlanetOrb } from "@/components/planets/PlanetOrb";
import { deriveEnvironment } from "@/lib/life/environment-engine";
import HabitabilityScore from "./HabitabilityScore";
import EnvironmentCard from "./EnvironmentCard";
import BiosignatureCard from "./BiosignatureCard";
import AccordionExpert from "./AccordionExpert";
import SourceRef from "./SourceRef";

// Three.js/WebGL — client-only. /life/[planet] is statically prerendered (SSG),
// so a direct import would try to create a WebGL canvas during the Node build;
// ssr:false skips that and the PlanetOrb loading state avoids layout shift.
const Planet3D = dynamic(
  () => import("@/components/planets/Planet3D").then((m) => m.Planet3D),
  { ssr: false, loading: () => <PlanetOrb type="sub-earth" size={220} context="detail" /> }
);

// PlanetHabitability worlds are all small icy moons or rocky bodies, not the
// ocean/land or gas-giant archetypes Planet3D's other types imply — "sub-earth"
// (cratered, cold/warm-tinted by real temperature) is the least-overclaiming
// stylized fit for all of them without inventing continents or oceans.
const HERO_PLANET_TYPE: PlanetType = "sub-earth";

const statusColors: Record<string, string> = {
  active: "#22c55e",
  completed: "#94a3b8",
  planned: "#f59e0b",
};

const confidenceBadge: Record<string, string> = {
  high: "High Confidence",
  medium: "Medium Confidence",
  low: "Low Confidence",
};

export default function PlanetProfile({ planet }: { planet: PlanetHabitability }) {
  const heroTempK = (planet.conditions.surfaceTemp.min + planet.conditions.surfaceTemp.max) / 2;
  const env = deriveEnvironment(planet.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-8 text-center bg-[image:var(--life-gradient-hero)] border border-life-border shadow-[var(--life-glow-strong)]"
      >
        <h1
          className="text-4xl sm:text-5xl font-bold mb-2 text-life-text-primary"
        >
          {planet.name}
        </h1>
        <p className="text-lg mb-2 text-life-text-secondary">
          {planet.subtitle}
        </p>

        <div className="flex justify-center mb-2">
          <Planet3D
            name={planet.name}
            type={HERO_PLANET_TYPE}
            temperature={heroTempK}
            size={220}
            animate={true}
            showStars={false}
          />
        </div>
        <p className="text-[11px] text-life-text-secondary/70 mb-6">
          Artist&apos;s impression — a stylized visualization, not a real photograph or scientific rendering.
        </p>

        <HabitabilityScore score={planet.habitability.score} size={200} />
        <div className="mt-4">
          <span
            className="inline-block text-xs px-3 py-1 rounded-full bg-life-bg-tertiary text-life-accent-secondary border border-life-border"
          >
            {confidenceBadge[planet.habitability.confidence]}
          </span>
        </div>

        {/* Factor bars */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 max-w-lg mx-auto">
          {(Object.entries(planet.habitability.factors) as [string, number][]).map(([key, val]) => (
            <div key={key}>
              <div className="text-xs uppercase tracking-wider mb-1 text-life-text-secondary">
                {key}
              </div>
              <div className="h-2 rounded-full overflow-hidden bg-life-bg-tertiary">
                <motion.div
                  className="h-full rounded-full bg-life-accent-primary"
                  initial={{ width: 0 }}
                  animate={{ width: `${val}%` }}
                  transition={{ duration: 0.8, delay: 0.3 }}
                />
              </div>
              <div className="text-xs mt-0.5 text-life-text-secondary">{val}</div>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Environment */}
      <section>
        <h2
          className="text-xl font-bold mb-4 text-life-accent-primary"
        >
          Environment
        </h2>
        <EnvironmentCard env={env} />
      </section>

      {/* Biosignatures */}
      <section>
        <h2
          className="text-xl font-bold mb-4 text-life-accent-primary"
        >
          Biosignatures
        </h2>
        <BiosignatureCard
          detected={planet.biosignatures.detected}
          theoretical={planet.biosignatures.theoretical}
        />
      </section>

      {/* Speculative Biology */}
      <section>
        <h2
          className="text-xl font-bold mb-2 text-life-accent-primary"
        >
          Speculative Biology
        </h2>
        <p className="text-sm mb-4 text-life-text-secondary">
          {planet.speculativeBiology.mostLikely}
        </p>
        <div className="space-y-3">
          {planet.speculativeBiology.scenarios.map((scenario) => (
            <AccordionExpert key={scenario.name} title={`${scenario.name} — ${scenario.plausibility}% plausible`}>
              <p className="text-sm mb-3 text-life-text-primary">
                {scenario.description}
              </p>
              <p className="text-sm mb-3 text-life-text-secondary">
                {scenario.expertDetail}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="text-life-accent-secondary">
                  🌍 Earth Analog: {scenario.earthAnalog}
                </span>
                <SourceRef sources={scenario.sources} />
              </div>
              {/* Plausibility bar */}
              <div className="mt-3">
                <div className="h-1.5 rounded-full overflow-hidden bg-life-bg-tertiary">
                  <div
                    className="h-full rounded-full bg-life-accent-primary shadow-[var(--life-glow)]"
                    style={{
                      width: `${scenario.plausibility}%`,
                    }}
                  />
                </div>
              </div>
            </AccordionExpert>
          ))}
        </div>
      </section>

      {/* Missions Timeline */}
      <section>
        <h2
          className="text-xl font-bold mb-4 text-life-accent-primary"
        >
          Missions
        </h2>
        <div className="space-y-3">
          {planet.missions
            .sort((a, b) => a.year - b.year)
            .map((mission, i) => (
              <motion.div
                key={mission.name}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex items-start gap-4 rounded-xl p-4 bg-[image:var(--life-gradient-card)] border border-life-border"
              >
                <div className="shrink-0 text-center">
                  <div className="text-lg font-bold text-life-text-primary">
                    {mission.year}
                  </div>
                  <div
                    className="text-xs px-2 py-0.5 rounded-full mt-1"
                    style={{
                      background: `${statusColors[mission.status]}22`,
                      color: statusColors[mission.status],
                    }}
                  >
                    {mission.status}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-sm text-life-text-primary">
                    {mission.name}
                    <span className="ml-2 text-xs font-normal text-life-text-secondary">
                      {mission.agency}
                    </span>
                  </div>
                  <p className="text-xs mt-1 text-life-text-secondary">
                    {mission.relevance}
                  </p>
                </div>
              </motion.div>
            ))}
        </div>
      </section>

      {/* Related Articles */}
      {planet.articles.length > 0 && (
        <section>
          <h2
            className="text-xl font-bold mb-4 text-life-accent-primary"
          >
            Related Articles
          </h2>
          <div className="space-y-2">
            {planet.articles.map((article) => (
              <div
                key={article}
                className="rounded-lg px-4 py-3 text-sm bg-life-bg-tertiary border border-life-border text-life-text-primary"
              >
                📄 {article}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
