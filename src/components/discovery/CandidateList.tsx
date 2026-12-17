"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  TOICandidate,
  SortOption,
  sortCandidates,
  filterCandidates,
  getTemperatureColor,
  classifySize,
} from "@/lib/discovery-data";
import { kelvinToCelsius, formatPeriodCard } from "@/lib/format-utils";
import { ArrowUpDown, Radio, ChevronLeft, ChevronRight } from "lucide-react";

interface CandidateListProps {
  candidates: TOICandidate[];
  cachedTOIs: Set<string>;
  assessedTOIs: Set<string>;
  onSelect: (candidate: TOICandidate) => void;
  selectedTOI: string | null;
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "earth-like", label: "Most Earth-like first" },
  { value: "deepest-transit", label: "Deepest transit" },
  { value: "shortest-period", label: "Shortest period" },
  { value: "brightest-star", label: "Brightest star" },
  { value: "not-assessed", label: "Not yet assessed" },
];

const PAGE_SIZE = 30;

export function CandidateList({
  candidates,
  cachedTOIs,
  assessedTOIs,
  onSelect,
  selectedTOI,
}: CandidateListProps) {
  const [sort, setSort] = useState<SortOption>("earth-like");
  const [tempRange, setTempRange] = useState<[number, number]>([-300, 5000]);
  const [radiusRange, setRadiusRange] = useState<[number, number]>([0, 30]);
  const [showAll, setShowAll] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);

  const cachedFiltered = useMemo(
    () => showAll ? candidates : candidates.filter((c) => cachedTOIs.has(c.toi)),
    [candidates, cachedTOIs, showAll]
  );

  const filtered = useMemo(
    () => filterCandidates(cachedFiltered, tempRange, radiusRange),
    [cachedFiltered, tempRange, radiusRange]
  );

  const sorted = useMemo(
    () => sortCandidates(filtered, sort, assessedTOIs),
    [filtered, sort, assessedTOIs]
  );

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const pageItems = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4 text-space-text-dim" />
          <select
            value={sort}
            onChange={(e) => { setSort(e.target.value as SortOption); setPage(0); }}
            className="bg-space-surface border border-space-border rounded-lg px-3 py-1.5 text-sm text-space-text focus:outline-none focus:border-space-accent"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-1.5 text-xs text-space-text-dim cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showAll}
            onChange={(e) => { setShowAll(e.target.checked); setPage(0); }}
            className="accent-space-cyan"
          />
          Show all candidates
        </label>

        <button
          onClick={() => setShowFilters(!showFilters)}
          className="text-xs text-space-text-dim hover:text-space-text transition-colors bg-space-surface border border-space-border rounded-lg px-3 py-1.5"
        >
          {showFilters ? "Hide filters" : "Show filters"}
        </button>

        <span className="text-xs text-space-text-dim ml-auto">
          {sorted.length} candidates
        </span>
      </div>

      {/* Filters */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-space-surface border border-space-border rounded-xl p-4 space-y-4"
        >
          <div>
            <label className="text-xs text-space-text-dim block mb-2">
              Temperature: {tempRange[0]}°C to {tempRange[1]}°C
            </label>
            <div className="flex gap-3 items-center">
              <input
                type="range"
                min={-300}
                max={5000}
                value={tempRange[0]}
                onChange={(e) => { setTempRange([+e.target.value, tempRange[1]]); setPage(0); }}
                className="flex-1 accent-space-cyan"
              />
              <input
                type="range"
                min={-300}
                max={5000}
                value={tempRange[1]}
                onChange={(e) => { setTempRange([tempRange[0], +e.target.value]); setPage(0); }}
                className="flex-1 accent-space-cyan"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-space-text-dim block mb-2">
              Planet Radius: {radiusRange[0]}× to {radiusRange[1]}× Earth
            </label>
            <div className="flex gap-3 items-center">
              <input
                type="range"
                min={0}
                max={30}
                step={0.5}
                value={radiusRange[0]}
                onChange={(e) => { setRadiusRange([+e.target.value, radiusRange[1]]); setPage(0); }}
                className="flex-1 accent-space-cyan"
              />
              <input
                type="range"
                min={0}
                max={30}
                step={0.5}
                value={radiusRange[1]}
                onChange={(e) => { setRadiusRange([radiusRange[0], +e.target.value]); setPage(0); }}
                className="flex-1 accent-space-cyan"
              />
            </div>
          </div>
        </motion.div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-space-border text-space-text-dim text-xs">
              <th className="text-left py-2 px-2">TOI</th>
              <th className="text-right py-2 px-2 hidden sm:table-cell">Period</th>
              <th className="text-right py-2 px-2 hidden md:table-cell">Transit Depth</th>
              <th className="text-right py-2 px-2">Radius</th>
              <th className="text-right py-2 px-2 hidden sm:table-cell">Temperature</th>
              <th className="text-right py-2 px-2 hidden lg:table-cell">Star Brightness</th>
              <th className="text-center py-2 px-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((c) => {
              const tempC = c.pl_eqt != null ? kelvinToCelsius(c.pl_eqt) : null;
              const isSelected = selectedTOI === c.toi;
              const isAssessed = assessedTOIs.has(c.toi);
              const isCached = cachedTOIs.has(c.toi);
              const tempColor = getTemperatureColor(c.pl_eqt);

              return (
                <tr
                  key={c.toi}
                  onClick={() => onSelect(c)}
                  className={`border-b border-space-border/50 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-space-accent/15"
                      : "hover:bg-space-surface-light/30"
                  }`}
                  style={{ borderLeftWidth: 3, borderLeftColor: tempColor }}
                >
                  <td className="py-2.5 px-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-space-text font-medium">
                        TOI-{c.toi}
                      </span>
                      {isCached && (
                        <span title="Light curve ready" className="text-[10px]">
                          <Radio className="h-3 w-3 text-space-cyan" />
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono text-space-text-dim hidden sm:table-cell">
                    {formatPeriodCard(c.pl_orbper)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono text-space-text-dim hidden md:table-cell">
                    {c.pl_trandep != null
                      ? `${Math.round(c.pl_trandep).toLocaleString()} ppm`
                      : "—"}
                  </td>
                  <td className="py-2.5 px-2 text-right">
                    <span className="font-mono text-space-text">
                      {c.pl_rade != null ? `${c.pl_rade.toFixed(1)}×` : "—"}
                    </span>
                    {c.pl_rade != null && (
                      <span className="text-[10px] text-space-text-dim ml-1 hidden md:inline">
                        {classifySize(c.pl_rade)}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-right hidden sm:table-cell">
                    <span className="font-mono" style={{ color: tempColor }}>
                      {tempC != null ? `${Math.round(tempC)}°C` : "—"}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono text-space-text-dim hidden lg:table-cell">
                    {c.st_tmag != null ? `${c.st_tmag.toFixed(1)} mag` : "—"}
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    {isAssessed ? (
                      <span className="text-[10px] bg-space-success/20 text-space-success px-2 py-0.5 rounded-full">
                        Assessed
                      </span>
                    ) : (
                      <span className="text-[10px] bg-space-surface-light text-space-text-dim px-2 py-0.5 rounded-full">
                        New
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
            className="p-1.5 rounded-lg text-space-text-dim hover:text-space-text disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-space-text-dim text-xs">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
            disabled={page >= totalPages - 1}
            className="p-1.5 rounded-lg text-space-text-dim hover:text-space-text disabled:opacity-30 transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
