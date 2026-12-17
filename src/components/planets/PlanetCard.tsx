"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Planet } from "@/lib/types";
import { PlanetOrb } from "./PlanetOrb";
import { generateMiniSummary } from "@/lib/descriptions";
import { Thermometer, Ruler, Weight, Calendar, Heart, Radio, FlaskConical, Microscope } from "lucide-react";
import { useFavorites } from "@/lib/useFavorites";
import { hasLightCurve } from "@/lib/lightcurve-data";
import { hasJwstData } from "@/lib/jwst-data";
import { formatTempCard, formatRadiusCard, formatMassCard } from "@/lib/format-utils";

interface PlanetCardProps {
  planet: Planet;
  index?: number;
}

export function PlanetCard({ planet, index = 0 }: PlanetCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorited = isFavorite(planet.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
      whileHover={{ scale: 1.03, y: -4 }}
    >
      <Link href={`/planet/${planet.id}`}>
        <div className="group relative bg-space-surface border border-space-border rounded-xl p-4 hover:border-space-accent/40 hover:bg-space-surface-light/50 hover:shadow-[0_0_25px_rgba(99,102,241,0.15)] transition-all duration-300 cursor-pointer">
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFavorite(planet.id); }}
            className={`absolute top-3 left-3 z-10 p-1 rounded-full transition-all ${
              favorited
                ? "text-red-400 hover:text-red-300"
                : "text-space-text-dim/30 hover:text-red-400/70 opacity-0 group-hover:opacity-100"
            }`}
          >
            <Heart className={`h-4 w-4 ${favorited ? "fill-current" : ""}`} />
          </button>
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            {hasJwstData(planet.id) && (
              <div className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/20 flex items-center gap-1">
                <Microscope className="h-3 w-3" />
                JWST
              </div>
            )}
            {hasLightCurve(planet.id) && (
              <div className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-space-accent/15 text-space-accent border border-space-accent/20 flex items-center gap-1">
                <Radio className="h-3 w-3" />
                Light Curve
              </div>
            )}
            {planet.habScore !== null && planet.habScore > 0 && (
              <div className="text-xs font-mono px-2 py-0.5 rounded-full bg-space-success/15 text-space-success border border-space-success/20">
                {planet.habScore}
              </div>
            )}
            {planet.researchScore !== null && planet.researchScore >= 50 && (
              <div className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-space-accent/10 text-space-accent border border-space-accent/20 flex items-center gap-0.5" title={`Research Score: ${planet.researchScore}`}>
                <FlaskConical className="h-2.5 w-2.5" />
                {planet.researchScore}
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 mb-3">
            <PlanetOrb
              type={planet.type}
              temperature={planet.temperature}
              radius={planet.radius}
              period={planet.period}
              semiMajorAxis={planet.semiMajorAxis}
              context="list"
            />
            <div className="min-w-0">
              <h3 className="font-semibold text-space-text truncate group-hover:text-space-cyan transition-colors">
                {planet.name}
              </h3>
              <p className="text-xs text-space-text-dim truncate">
                {generateMiniSummary(planet)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {planet.temperature && (
              <div className="flex items-center gap-1.5 min-w-0">
                <Thermometer className="h-3 w-3 text-space-text-dim shrink-0" />
                <span className="text-space-text-dim">Temp:</span>
                <span className="text-space-text truncate">{formatTempCard(planet.temperature)}</span>
              </div>
            )}
            {planet.radius && (
              <div className="flex items-center gap-1.5 min-w-0">
                <Ruler className="h-3 w-3 text-space-text-dim shrink-0" />
                <span className="text-space-text-dim">Radius:</span>
                <span className="text-space-text truncate">{formatRadiusCard(planet.radius)}</span>
              </div>
            )}
            {planet.mass && (
              <div className="flex items-center gap-1.5 min-w-0">
                <Weight className="h-3 w-3 text-space-text-dim shrink-0" />
                <span className="text-space-text-dim">Mass:</span>
                <span className="text-space-text truncate">{formatMassCard(planet.mass)}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 min-w-0">
              <Calendar className="h-3 w-3 text-space-text-dim shrink-0" />
              <span className="text-space-text-dim">Year:</span>
              <span className="text-space-text">{planet.discoveryYear}</span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
