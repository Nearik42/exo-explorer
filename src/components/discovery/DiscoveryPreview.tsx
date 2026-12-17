"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { TOICandidate, loadTOICandidates, classifySize, getTemperatureColor } from "@/lib/discovery-data";
import { getAssessedTOIs } from "@/lib/assessment-store";
import { kelvinToCelsius, formatPeriodCard } from "@/lib/format-utils";
import { Telescope, ArrowRight } from "lucide-react";
import Link from "next/link";

export function DiscoveryPreview() {
  const [previews, setPreviews] = useState<TOICandidate[]>([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadTOICandidates()
      .then((cands) => {
        setTotal(cands.length);
        const assessed = getAssessedTOIs();
        // Pick 3 random unassessed candidates
        const unassessed = cands.filter((c) => !assessed.has(c.toi));
        const source = unassessed.length >= 3 ? unassessed : cands;
        const shuffled = [...source].sort(() => Math.random() - 0.5);
        setPreviews(shuffled.slice(0, 3));
      })
      .catch(() => {});
  }, []);

  if (previews.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.35 }}
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-space-text flex items-center gap-2">
          <Telescope className="h-5 w-5 text-space-cyan" />
          Unconfirmed Candidates — Help verify planet discoveries
        </h2>
        <Link
          href="/exohunter/toi-scout"
          className="text-xs text-space-accent hover:text-space-cyan transition-colors flex items-center gap-1"
        >
          Explore All <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {previews.map((c) => {
          const tempC = c.pl_eqt != null ? kelvinToCelsius(c.pl_eqt) : null;
          const tempColor = getTemperatureColor(c.pl_eqt);

          return (
            <Link key={c.toi} href="/exohunter/toi-scout">
              <motion.div
                whileHover={{ scale: 1.03, y: -4 }}
                className="bg-space-surface border border-space-border rounded-xl p-4 hover:border-space-accent/40 hover:shadow-[0_0_25px_rgba(99,102,241,0.15)] transition-all duration-300 cursor-pointer"
                style={{ borderLeftWidth: 3, borderLeftColor: tempColor }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono font-bold text-space-text">
                    TOI-{c.toi}
                  </span>
                  <span className="text-[10px] bg-space-accent/15 text-space-accent px-2 py-0.5 rounded-full">
                    {classifySize(c.pl_rade)}
                  </span>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-space-text-dim">Period:</span>
                    <span className="font-mono text-space-text">{formatPeriodCard(c.pl_orbper)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-space-text-dim">Radius:</span>
                    <span className="font-mono text-space-text">
                      {c.pl_rade != null ? `${c.pl_rade.toFixed(1)}× Earth` : "Unknown"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-space-text-dim">Temperature:</span>
                    <span className="font-mono" style={{ color: tempColor }}>
                      {tempC != null ? `${Math.round(tempC)}°C` : "Unknown"}
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-space-text-dim mt-2">
                  Click to assess this candidate
                </p>
              </motion.div>
            </Link>
          );
        })}
      </div>
      <p className="text-center text-xs text-space-text-dim mt-3">
        {total.toLocaleString()} unconfirmed TESS candidates waiting for your analysis
      </p>
    </motion.div>
  );
}
