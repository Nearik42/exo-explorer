"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Microscope } from "lucide-react";
import {
  getAllJwstPlanets,
  FEATURED_JWST_IDS,
  MOLECULE_NAMES,
} from "@/lib/jwst-data";
import { calculateLifePotential } from "@/lib/life-potential";

export function JwstHighlights() {
  const allJwst = getAllJwstPlanets();

  const featured = FEATURED_JWST_IDS.map((id) =>
    allJwst.find((p) => p.id === id)
  ).filter(Boolean) as NonNullable<(typeof allJwst)[number]>[];

  if (featured.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.35 }}
    >
      <h2 className="text-lg font-semibold text-space-text mb-4 flex items-center gap-2">
        <Microscope className="h-5 w-5 text-purple-400" />
        JWST Atmosphere Discoveries
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {featured.map((planet, i) => {
          const moleculeCount = Object.values(planet.molecules).filter(
            (m) => m.detected
          ).length;
          const lifePotential = calculateLifePotential(planet, null);

          return (
            <Link key={planet.id} href={`/planet/${planet.id}`}>
              <motion.div
                whileHover={{ scale: 1.03, y: -4 }}
                className="bg-space-surface border border-space-border rounded-xl p-4 hover:border-purple-500/40 hover:shadow-[0_0_25px_rgba(168,85,247,0.15)] transition-all duration-300 cursor-pointer h-full"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold text-space-text truncate">
                    {planet.name}
                  </p>
                  <span
                    className="text-xs font-mono px-2 py-0.5 rounded-full border"
                    style={{
                      color: lifePotential.color,
                      borderColor: `${lifePotential.color}40`,
                      backgroundColor: `${lifePotential.color}10`,
                    }}
                  >
                    {lifePotential.emoji} {lifePotential.score}
                  </span>
                </div>
                <p className="text-xs text-space-text-dim line-clamp-2 leading-relaxed mb-3">
                  {planet.key_finding}
                </p>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-space-text-dim">
                    {moleculeCount} molecule{moleculeCount !== 1 ? "s" : ""}{" "}
                    detected
                  </span>
                  {planet.biosignature_relevant && (
                    <span className="text-green-400 font-medium">
                      🌱 Biosignature
                    </span>
                  )}
                </div>
              </motion.div>
            </Link>
          );
        })}
      </div>
    </motion.div>
  );
}
