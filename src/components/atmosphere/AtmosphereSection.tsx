"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  getJwstData,
  MOLECULE_NAMES,
  JwstPlanet,
  JwstMolecule,
} from "@/lib/jwst-data";
import { calculateLifePotential } from "@/lib/life-potential";
import { LifePotentialGauge } from "./LifePotentialGauge";
import { SpectrumChart } from "./SpectrumChart";
import {
  Microscope,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react";

interface AtmosphereSectionProps {
  planetId: string;
  planetRadius: number | null;
}

export function AtmosphereSection({
  planetId,
  planetRadius,
}: AtmosphereSectionProps) {
  const jwst = getJwstData(planetId);
  const [showSpectrum, setShowSpectrum] = useState(false);

  if (!jwst) {
    return <NoJwstData />;
  }

  const lifePotential = calculateLifePotential(jwst, planetRadius);
  const moleculeEntries = Object.entries(jwst.molecules) as [
    string,
    JwstMolecule,
  ][];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.36 }}
      className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
    >
      <h2 className="text-lg font-semibold text-space-text px-6 py-4 border-b border-space-border flex items-center gap-2">
        <Microscope className="h-5 w-5 text-purple-400" />
        JWST Atmosphere Analysis
      </h2>

      <div className="p-4 sm:p-6 space-y-5">
        {/* 1. Atmosphere Type Banner */}
        <AtmosphereTypeBanner
          type={jwst.atmosphere_type}
          temperature={jwst.temperature_k}
        />

        {/* 2. Molecule Detection Grid */}
        {moleculeEntries.length > 0 && (
          <div>
            <p className="text-xs text-space-text-dim uppercase tracking-wider mb-3">
              Molecule Detections
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {moleculeEntries.map(([formula, mol]) => (
                <MoleculeCard key={formula} formula={formula} molecule={mol} />
              ))}
            </div>
          </div>
        )}

        {/* 3. Key Finding */}
        <div className="flex items-start gap-3 bg-space-accent/5 border border-space-accent/20 rounded-xl p-4">
          <span className="text-xl shrink-0 mt-0.5">🔬</span>
          <div>
            <p className="text-xs text-space-accent font-medium uppercase tracking-wider mb-1">
              Key Finding
            </p>
            <p className="text-sm text-space-text leading-relaxed">
              {jwst.key_finding}
            </p>
          </div>
        </div>

        {/* 4. Life Potential Assessment */}
        <LifePotentialCard
          jwst={jwst}
          lifePotential={lifePotential}
        />

        {/* 5. JWST Instruments & Papers */}
        <InstrumentsAndPapers jwst={jwst} />

        {/* 6. Spectrum Toggle */}
        {jwst.spectrum_summary.length > 0 && (
          <div>
            <button
              onClick={() => setShowSpectrum(!showSpectrum)}
              className="flex items-center gap-2 text-sm text-space-accent hover:text-space-cyan transition-colors"
            >
              {showSpectrum ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              {showSpectrum ? "Hide Spectrum" : "Show Spectrum"}
            </button>
            {showSpectrum && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                transition={{ duration: 0.3 }}
                className="mt-3"
              >
                <SpectrumChart
                  data={jwst.spectrum_summary}
                  wavelengthRange={jwst.spectrum_wavelength_range}
                  planetName={jwst.name}
                  molecules={jwst.molecules}
                />
                <p className="text-[10px] text-space-text-dim/70 mt-1 text-center italic">
                  Simplified visualization — real spectra are much more complex.
                  Hover over peaks for details.
                </p>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function AtmosphereTypeBanner({
  type,
  temperature,
}: {
  type: string;
  temperature: number;
}) {
  // Color gradient based on temperature
  let gradientFrom: string, gradientTo: string;
  if (temperature < 300) {
    gradientFrom = "#1e40af";
    gradientTo = "#3b82f6"; // blue — cold
  } else if (temperature < 800) {
    gradientFrom = "#92400e";
    gradientTo = "#f59e0b"; // orange — warm
  } else {
    gradientFrom = "#991b1b";
    gradientTo = "#ef4444"; // red — hot
  }

  return (
    <div
      className="rounded-xl px-5 py-4"
      style={{
        background: `linear-gradient(135deg, ${gradientFrom}20, ${gradientTo}20)`,
        borderLeft: `3px solid ${gradientTo}`,
      }}
    >
      <p className="text-sm font-medium text-space-text">{type}</p>
      <p className="text-xs text-space-text-dim mt-1">
        Surface temperature: ~{temperature.toLocaleString()} K (
        {(temperature - 273).toLocaleString()}°C)
      </p>
    </div>
  );
}

function MoleculeCard({
  formula,
  molecule,
}: {
  formula: string;
  molecule: JwstMolecule;
}) {
  const humanName = MOLECULE_NAMES[formula] || formula;
  const isTentative = molecule.confidence === "tentative";

  let icon: string, borderColor: string, bgColor: string;
  if (molecule.detected && !isTentative) {
    icon = "✅";
    borderColor = "border-green-500/30";
    bgColor = "bg-green-500/5";
  } else if (molecule.detected && isTentative) {
    icon = "⚠️";
    borderColor = "border-yellow-500/30";
    bgColor = "bg-yellow-500/5";
  } else {
    icon = "❌";
    borderColor = "border-space-border/50";
    bgColor = "bg-space-bg/40";
  }

  return (
    <div
      className={`${bgColor} border ${borderColor} rounded-lg p-3 group relative`}
    >
      <div className="flex items-center gap-2">
        <span className="text-sm">{icon}</span>
        <div className="min-w-0">
          <p className="text-sm font-mono text-space-text">{formula}</p>
          <p className="text-xs text-space-text-dim truncate">{humanName}</p>
          {isTentative && (
            <p className="text-[10px] text-yellow-400">(tentative)</p>
          )}
        </div>
      </div>
      {/* Tooltip */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-space-bg border border-space-border rounded-lg text-xs text-space-text-dim max-w-[200px] opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-10 shadow-lg">
        {molecule.note}
      </div>
    </div>
  );
}

function LifePotentialCard({
  jwst,
  lifePotential,
}: {
  jwst: JwstPlanet;
  lifePotential: ReturnType<typeof calculateLifePotential>;
}) {
  return (
    <div
      className={`rounded-xl p-4 border ${
        jwst.biosignature_relevant
          ? "border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.1)]"
          : "border-space-border"
      } bg-space-bg/60`}
    >
      {jwst.biosignature_relevant && (
        <p className="text-sm font-medium text-green-400 mb-3 flex items-center gap-2">
          🌱 Biosignature Relevant
        </p>
      )}
      <p className="text-sm text-space-text-dim leading-relaxed mb-4">
        {jwst.life_potential_notes}
      </p>
      <LifePotentialGauge result={lifePotential} />
      <p className="text-[10px] text-space-text-dim/70 mt-3 italic">
        Speculative score based on available data. This does NOT indicate the
        presence of life.
      </p>
    </div>
  );
}

function InstrumentsAndPapers({ jwst }: { jwst: JwstPlanet }) {
  if (
    jwst.jwst_instruments.length === 0 &&
    jwst.papers.length === 0 &&
    !jwst.observation_date
  ) {
    return null;
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-space-text-dim uppercase tracking-wider">
        Observations & References
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {jwst.jwst_instruments.length > 0 && (
          <div className="bg-space-bg/60 border border-space-border/50 rounded-lg p-3">
            <p className="text-xs text-space-text-dim mb-1">
              JWST Instruments
            </p>
            <div className="flex flex-wrap gap-1.5">
              {jwst.jwst_instruments.map((inst) => (
                <span
                  key={inst}
                  className="text-xs font-mono bg-purple-500/10 text-purple-300 border border-purple-500/20 rounded px-2 py-0.5"
                >
                  {inst}
                </span>
              ))}
            </div>
          </div>
        )}
        {jwst.observation_date && (
          <div className="bg-space-bg/60 border border-space-border/50 rounded-lg p-3">
            <p className="text-xs text-space-text-dim mb-1">Observed</p>
            <p className="text-sm text-space-text">{jwst.observation_date}</p>
          </div>
        )}
      </div>
      {jwst.papers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {jwst.papers.map((paper) => (
            <span
              key={paper}
              className="inline-flex items-center gap-1 text-xs text-space-text-dim bg-space-bg/60 border border-space-border/50 rounded-lg px-2.5 py-1.5"
            >
              <FileText className="h-3 w-3" />
              {paper}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function NoJwstData() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.36 }}
      className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
    >
      <h2 className="text-lg font-semibold text-space-text px-6 py-4 border-b border-space-border flex items-center gap-2">
        <Microscope className="h-5 w-5 text-purple-400" />
        JWST Atmosphere Analysis
      </h2>
      <div className="p-4 sm:p-6">
        <p className="text-sm text-space-text-dim leading-relaxed">
          No JWST atmospheric data available yet. This planet has not been
          observed by the James Webb Space Telescope.
        </p>
        <a
          href="https://mast.stsci.edu/search/ui/#/jwst"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-space-accent hover:text-space-cyan mt-3 transition-colors"
        >
          <ExternalLink className="h-3 w-3" />
          Browse JWST observations on MAST Archive
        </a>
      </div>
    </motion.div>
  );
}
