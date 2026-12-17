"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Planet, PlanetType } from "@/lib/types";
import { PlanetCard } from "@/components/planets/PlanetCard";
import { PLANET_TYPE_LABELS } from "@/lib/planet-types";
import { Search, Filter, Loader2, X, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";

const SORT_OPTIONS = [
  { value: "name", label: "Name" },
  { value: "researchScore", label: "Research Score", order: "desc" },
  { value: "habScore", label: "Hab Score", order: "desc" },
  { value: "esi", label: "ESI", order: "desc" },
  { value: "temperature", label: "Temperature", order: "desc" },
  { value: "radius", label: "Radius", order: "desc" },
  { value: "distance", label: "Distance" },
  { value: "discoveryYear", label: "Discovery Year", order: "desc" },
];

const METHODS = [
  "Transit",
  "Radial Velocity",
  "Imaging",
  "Microlensing",
  "Transit Timing Variations",
  "Eclipse Timing Variations",
  "Pulsar Timing",
  "Astrometry",
];

const PLANET_TYPES: PlanetType[] = [
  "earth-like",
  "super-earth",
  "neptune-like",
  "gas-giant",
  "hot-jupiter",
  "sub-earth",
];

const PAGE_SIZE = 50;

interface PaginatedResponse {
  planets: Planet[];
  total: number;
  page: number;
  totalPages: number;
}

export default function ExplorerPage() {
  const [data, setData] = useState<PaginatedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [yearRange, setYearRange] = useState<[number, number]>([1992, 2026]);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState("name");
  const [page, setPage] = useState(1);

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchPlanets = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (selectedMethod) params.set("method", selectedMethod);
    if (selectedType) params.set("type", selectedType);
    if (yearRange[0] !== 1992) params.set("yearFrom", String(yearRange[0]));
    if (yearRange[1] !== 2026) params.set("yearTo", String(yearRange[1]));
    if (sortBy !== "name") {
      params.set("sort", sortBy);
      const sortOption = SORT_OPTIONS.find((s) => s.value === sortBy);
      params.set("order", sortOption?.order || "asc");
    }

    try {
      const res = await fetch(`/api/planets?${params}`);
      const json = await res.json();
      setData(json);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, selectedMethod, selectedType, yearRange, sortBy]);

  useEffect(() => {
    fetchPlanets();
  }, [fetchPlanets]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedMethod, selectedType, yearRange, sortBy]);

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setSelectedMethod("");
    setSelectedType("");
    setYearRange([1992, 2026]);
    setSortBy("name");
    setPage(1);
  };

  const hasActiveFilters = search || selectedMethod || selectedType || yearRange[0] !== 1992 || yearRange[1] !== 2026;

  const planets = data?.planets ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-space-text">
          Planet Database
        </h1>
        <p className="text-space-text-dim mt-1 text-sm sm:text-base">
          Browse and filter {total.toLocaleString()} confirmed exoplanets
        </p>
      </motion.div>

      {/* Search + Filter Toggle */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="flex gap-2 sm:gap-3"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-space-text-dim" />
          <input
            type="text"
            placeholder="Search planets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 bg-space-surface border border-space-border rounded-lg text-sm sm:text-base text-space-text placeholder:text-space-text-dim/50 focus:outline-none focus:border-space-accent/50 focus:ring-1 focus:ring-space-accent/20 transition-all"
          />
          {search && (
            <button
              onClick={() => { setSearch(""); setDebouncedSearch(""); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-space-text-dim hover:text-space-text transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-lg border transition-all ${
            showFilters || hasActiveFilters
              ? "bg-space-accent/15 border-space-accent/40 text-space-cyan"
              : "bg-space-surface border-space-border text-space-text-dim hover:border-space-accent/30"
          }`}
        >
          <Filter className="h-4 w-4" />
          <span className="text-sm hidden sm:inline">Filters</span>
        </button>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1 px-2.5 sm:px-3 py-2.5 rounded-lg border border-space-border bg-space-surface text-space-text-dim hover:text-space-danger hover:border-space-danger/30 transition-all text-sm"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        )}
      </motion.div>

      {/* Filters Panel */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-space-surface border border-space-border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {/* Method */}
          <div>
            <label className="text-xs text-space-text-dim mb-1.5 block">
              Discovery Method
            </label>
            <select
              value={selectedMethod}
              onChange={(e) => setSelectedMethod(e.target.value)}
              className="w-full px-3 py-2 bg-space-bg border border-space-border rounded-lg text-sm text-space-text focus:outline-none focus:border-space-accent/50"
            >
              <option value="">All Methods</option>
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Planet Type */}
          <div>
            <label className="text-xs text-space-text-dim mb-1.5 block">
              Planet Type
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 bg-space-bg border border-space-border rounded-lg text-sm text-space-text focus:outline-none focus:border-space-accent/50"
            >
              <option value="">All Types</option>
              {PLANET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {PLANET_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          {/* Year Range */}
          <div>
            <label className="text-xs text-space-text-dim mb-1.5 block">
              Discovery Year: {yearRange[0]} - {yearRange[1]}
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min={1992}
                max={2026}
                value={yearRange[0]}
                onChange={(e) => setYearRange([+e.target.value, yearRange[1]])}
                className="w-full px-3 py-2 bg-space-bg border border-space-border rounded-lg text-sm text-space-text focus:outline-none focus:border-space-accent/50"
              />
              <input
                type="number"
                min={1992}
                max={2026}
                value={yearRange[1]}
                onChange={(e) => setYearRange([yearRange[0], +e.target.value])}
                className="w-full px-3 py-2 bg-space-bg border border-space-border rounded-lg text-sm text-space-text focus:outline-none focus:border-space-accent/50"
              />
            </div>
          </div>

          {/* Sort By */}
          <div>
            <label className="text-xs text-space-text-dim mb-1.5 block flex items-center gap-1">
              <ArrowUpDown className="h-3 w-3" />
              Sort By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2 bg-space-bg border border-space-border rounded-lg text-sm text-space-text focus:outline-none focus:border-space-accent/50"
            >
              {SORT_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </motion.div>
      )}

      {/* Results count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-space-text-dim">
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" /> Loading...
            </span>
          ) : (
            `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} of ${total.toLocaleString()} planets`
          )}
        </p>
      </div>

      {/* Planet Grid */}
      {loading && !data ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Loader2 className="h-12 w-12 text-space-accent animate-spin" />
          <p className="text-space-text-dim">Loading exoplanets...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {planets.map((planet, i) => (
            <PlanetCard
              key={planet.id}
              planet={planet}
              index={i}
            />
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="p-2 rounded-lg border border-space-border bg-space-surface text-space-text-dim hover:border-space-accent/30 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {/* Page numbers */}
          {(() => {
            const pages: number[] = [];
            const start = Math.max(1, page - 2);
            const end = Math.min(totalPages, page + 2);
            if (start > 1) pages.push(1);
            if (start > 2) pages.push(-1); // ellipsis
            for (let i = start; i <= end; i++) pages.push(i);
            if (end < totalPages - 1) pages.push(-2); // ellipsis
            if (end < totalPages) pages.push(totalPages);
            return pages.map((p, idx) =>
              p < 0 ? (
                <span key={`ellipsis-${idx}`} className="text-space-text-dim px-1">...</span>
              ) : (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                    p === page
                      ? "bg-space-accent/20 border border-space-accent/40 text-space-cyan font-medium"
                      : "border border-space-border bg-space-surface text-space-text-dim hover:border-space-accent/30"
                  }`}
                >
                  {p}
                </button>
              )
            );
          })()}

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="p-2 rounded-lg border border-space-border bg-space-surface text-space-text-dim hover:border-space-accent/30 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
