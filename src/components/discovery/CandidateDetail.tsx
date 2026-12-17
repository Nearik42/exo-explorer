"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  TOICandidate,
  TOILightCurve,
  loadTOILightCurve,
  classifySize,
  getTemperatureColor,
  getTemperatureZone,
} from "@/lib/discovery-data";
import { kelvinToCelsius, formatPeriodDetail, parsecToLy } from "@/lib/format-utils";
import { DiscoveryLightCurve } from "./DiscoveryLightCurve";
import { AssessmentPanel } from "./AssessmentPanel";
import { X, Loader2, Radio, Calendar, Layers } from "lucide-react";

interface CandidateDetailProps {
  candidate: TOICandidate;
  isCached: boolean;
  onClose: () => void;
  onNextCandidate?: () => void;
}

export function CandidateDetail({ candidate, isCached, onClose, onNextCandidate }: CandidateDetailProps) {
  const [lightCurve, setLightCurve] = useState<TOILightCurve | null>(null);
  const [lcLoading, setLcLoading] = useState(false);

  const c = candidate;
  const tempC = c.pl_eqt != null ? kelvinToCelsius(c.pl_eqt) : null;
  const tempColor = getTemperatureColor(c.pl_eqt);
  const tempZone = getTemperatureZone(c.pl_eqt);
  const sizeClass = classifySize(c.pl_rade);
  const distLy = c.st_dist != null ? parsecToLy(c.st_dist) : null;
  const depthPpm = c.pl_trandep != null ? Math.round(c.pl_trandep) : null;
  const depthPct = depthPpm != null ? (depthPpm / 10000).toFixed(2) : null;
  const sectorCount = c.sectors ? c.sectors.split(",").length : null;
  const createdDate = c.toi_created ? c.toi_created.split(" ")[0] : null;

  useEffect(() => {
    if (isCached) {
      setLcLoading(true);
      loadTOILightCurve(c.toi).then((data) => {
        setLightCurve(data);
        setLcLoading(false);
      });
    }
  }, [c.toi, isCached]);

  // lightCurve already matches TOILightCurve interface for DiscoveryLightCurve

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-space-border">
        <div className="flex items-center gap-3">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: tempColor, boxShadow: `0 0 8px ${tempColor}40` }}
          />
          <h2 className="text-lg font-bold text-space-text font-mono">
            TOI-{c.toi}
          </h2>
          <span className="text-xs bg-space-accent/15 text-space-accent px-2 py-0.5 rounded-full">
            {sizeClass}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-space-text-dim hover:text-space-text hover:bg-space-surface-light transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-4 space-y-6">
        {/* Light Curve Section */}
        <div>
          <h3 className="text-sm font-semibold text-space-text mb-3 flex items-center gap-2">
            <Radio className="h-4 w-4 text-space-cyan" />
            Light Curve
          </h3>
          {lcLoading ? (
            <div className="flex items-center justify-center py-12 gap-3">
              <Loader2 className="h-5 w-5 text-space-accent animate-spin" />
              <span className="text-sm text-space-text-dim">Loading light curve data...</span>
            </div>
          ) : lightCurve ? (
            <div className="bg-space-bg/40 rounded-lg p-3">
              <DiscoveryLightCurve data={lightCurve} />
            </div>
          ) : (
            <div className="flex items-center justify-center py-8 bg-space-bg/30 rounded-lg border border-dashed border-space-border">
              <p className="text-sm text-space-text-dim">
                {isCached
                  ? "Could not load light curve data"
                  : "Light curve not yet cached. On-demand loading coming soon."}
              </p>
            </div>
          )}
        </div>

        {/* Candidate Info Card */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InfoRow label="Orbital Period" value={formatPeriodDetail(c.pl_orbper)} />
          <InfoRow
            label="Transit Depth"
            value={
              depthPpm != null
                ? `${depthPpm.toLocaleString()} ppm (${depthPct}% of starlight blocked)`
                : "Unknown"
            }
          />
          <InfoRow
            label="Estimated Radius"
            value={c.pl_rade != null ? `${c.pl_rade.toFixed(2)}× Earth` : "Unknown"}
          />
          <InfoRow
            label="Estimated Temperature"
            value={
              tempC != null
                ? `${Math.round(tempC)}°C`
                : "Unknown"
            }
            valueColor={tempColor}
            badge={tempZone !== "unknown" ? (
              <span
                className="text-[10px] px-1.5 py-0.5 rounded-full ml-1"
                style={{
                  backgroundColor: `${tempColor}20`,
                  color: tempColor,
                }}
              >
                {tempZone === "habitable" ? "Habitable zone!" : tempZone === "cold" ? "Too cold" : "Too hot"}
              </span>
            ) : null}
          />
          <InfoRow
            label="Host Star"
            value={`TIC ${c.tid.toLocaleString()}${c.st_tmag != null ? ` (Brightness: ${c.st_tmag.toFixed(1)} mag)` : ""}`}
          />
          <InfoRow
            label="Distance"
            value={distLy != null ? `${distLy.toFixed(1)} light-years` : "Unknown"}
          />
          <InfoRow
            label="First detected"
            value={createdDate ?? "Unknown"}
            icon={<Calendar className="h-3 w-3" />}
          />
          <InfoRow
            label="Observed sectors"
            value={sectorCount != null ? `${sectorCount} TESS sectors` : "Unknown"}
            icon={<Layers className="h-3 w-3" />}
          />
        </div>

        {/* Assessment Panel */}
        <AssessmentPanel candidate={candidate} sizeClass={sizeClass} onNextCandidate={onNextCandidate} />
      </div>
    </motion.div>
  );
}

function InfoRow({
  label,
  value,
  valueColor,
  badge,
  icon,
}: {
  label: string;
  value: string;
  valueColor?: string;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="bg-space-bg/30 rounded-lg px-3 py-2">
      <p className="text-[10px] text-space-text-dim uppercase tracking-wider flex items-center gap-1">
        {icon}
        {label}
      </p>
      <p className="text-sm font-mono mt-0.5" style={{ color: valueColor }}>
        {value}
        {badge}
      </p>
    </div>
  );
}
