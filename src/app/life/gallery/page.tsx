"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Dna, SlidersHorizontal, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { alienSteps } from "@/data/life/alien-config";
import { THEME_MAP, ACCENT_BRIGHT } from "@/data/life/themes";
import { formatWorldLabel } from "@/lib/life/world-display";

interface AlienCard {
  id: string;
  world: string;
  biochemistry: string;
  energy: string;
  complexity: string;
  locomotion: string;
  senses: string;
  plausibility: number;
  plausibility_label: string;
  image_filename: string;
  description: string;
  source_type?: "generated" | "recovered";
  metadata_complete?: number;
  created_at: string;
}

function getLabel(stepId: string, value: string): string {
  const step = alienSteps.find((s) => s.paramKey === stepId);
  const opt = step?.options.find((o) => o.id === value);
  return opt?.label || value;
}

function ScoreColor({ score, label }: { score: number; label: string }) {
  if (label.toLowerCase().includes("metadata unavailable")) {
    return <span className="font-bold text-slate-300">N/A</span>;
  }
  const color = score >= 65 ? "text-emerald-400" : score >= 45 ? "text-amber-400" : "text-rose-400";
  return <span className={`font-bold font-mono ${color}`}>{score}%</span>;
}

const WORLDS = ["europa", "enceladus", "titan", "mars", "trappist-1e"];
const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "score_high", label: "Highest Score" },
  { value: "score_low", label: "Lowest Score" },
];

function GalleryContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [aliens, setAliens] = useState<AlienCard[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const world = searchParams.get("world") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = parseInt(searchParams.get("page") || "1");
  const perPage = 12;

  const fetchAliens = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (world) params.set("world", world);
    params.set("sort", sort);
    params.set("limit", String(perPage));
    params.set("offset", String((page - 1) * perPage));

    try {
      const res = await fetch(`/api/life/aliens?${params}`);
      if (!res.ok) {
        setAliens([]);
        setTotal(0);
        setApiError(`Gallery data is temporarily unavailable (HTTP ${res.status}).`);
        return;
      }
      const data = await res.json();
      setAliens(data.aliens || []);
      setTotal(data.total || 0);
      setApiError(null);
    } catch {
      setAliens([]);
      setTotal(0);
      setApiError("Gallery data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [world, sort, page]);

  useEffect(() => { fetchAliens(); }, [fetchAliens]);

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value); else params.delete(key);
    if (key !== "page") params.delete("page");
    router.push(`/life/gallery?${params}`);
  };

  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="min-h-screen p-6 md:p-10 bg-life-bg-primary text-life-text-primary">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2 flex items-center gap-3">
            <Dna className="h-8 w-8 text-life-accent-primary" />
            Alien Gallery
          </h1>
          <p className="text-lg opacity-70">
            {total} hypothetical organisms discovered
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6 items-center">
          <SlidersHorizontal className="h-4 w-4 opacity-50" />

          {/* World filter */}
          <select
            value={world}
            onChange={(e) => setParam("world", e.target.value)}
            className="px-3 py-1.5 rounded-lg text-sm border bg-life-bg-secondary border-life-border text-life-text-primary"
          >
            <option value="">All Worlds</option>
            {WORLDS.map((w) => (
              <option key={w} value={w}>{w.charAt(0).toUpperCase() + w.slice(1).replace(/-/g, " ")}</option>
            ))}
          </select>

          {/* Sort */}
          <div className="flex items-center gap-1">
            <ArrowUpDown className="h-4 w-4 opacity-50" />
            <select
              value={sort}
              onChange={(e) => setParam("sort", e.target.value)}
              className="px-3 py-1.5 rounded-lg text-sm border bg-life-bg-secondary border-life-border text-life-text-primary"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          {/* Count */}
          <span className="ml-auto text-sm opacity-50">{total} results</span>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-xl animate-pulse bg-life-bg-secondary" />
            ))}
          </div>
        ) : aliens.length === 0 ? (
          <div className="text-center py-20 opacity-60">
            <Dna className="h-16 w-16 mx-auto mb-4 opacity-30" />
            <p className="text-xl mb-2">{apiError ? "Gallery unavailable" : "No aliens discovered yet"}</p>
            <p className="mb-6">{apiError || "Be the first to design a hypothetical organism!"}</p>
            <Link
              href="/life/design-your-alien"
              className="px-6 py-3 rounded-lg font-medium bg-life-accent-primary text-life-bg-primary"
            >
              Design Your Alien
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {aliens.map((alien) => {
              const theme = THEME_MAP[alien.world] || "ocean";
              const accent = ACCENT_BRIGHT[theme];
              const isRecovered = alien.source_type === "recovered" || alien.metadata_complete === 0;
              return (
                <Link
                  key={alien.id}
                  href={`/life/alien/${alien.id}`}
                  className="group relative rounded-xl overflow-hidden border transition-all hover:scale-[1.02] hover:shadow-xl bg-life-bg-secondary"
                  style={{ borderColor: `${accent}30` }}
                >
                  <div className="aspect-square relative">
                    <img
                      src={`/api/life/aliens/${alien.id}/image`}
                      alt={`Alien on ${alien.world}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    {/* Score badge */}
                    <div className="absolute top-2 right-2 px-2 py-1 rounded-md text-xs font-mono font-bold backdrop-blur-md"
                      style={{ background: "rgba(0,0,0,0.7)", color: accent }}>
                      <ScoreColor score={alien.plausibility} label={alien.plausibility_label} />
                    </div>
                    {/* World badge */}
                    <div className="absolute top-2 left-2 px-2 py-1 rounded-md text-[10px] uppercase tracking-wider backdrop-blur-md font-semibold"
                      style={{ background: "rgba(0,0,0,0.7)", color: accent }}>
                      {theme === "ocean" ? "🌊" : "✨"} {formatWorldLabel(alien.world)}
                    </div>
                    {isRecovered && (
                      <div className="absolute bottom-2 left-2 px-2 py-1 rounded-md text-[10px] font-semibold"
                        style={{ background: "rgba(0,0,0,0.7)", color: "#fbbf24" }}>
                        Recovered
                      </div>
                    )}
                  </div>
                  {/* Info */}
                  <div className="p-3 space-y-1">
                    <div className="flex flex-wrap gap-1">
                      <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: `${accent}15`, color: accent }}>
                        {getLabel("biochemistry", alien.biochemistry)}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: `${accent}15`, color: accent }}>
                        {getLabel("complexity", alien.complexity)}
                      </span>
                    </div>
                    <p className="text-[10px] opacity-40">
                      {new Date(alien.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-8">
            <button
              onClick={() => setParam("page", String(Math.max(1, page - 1)))}
              disabled={page <= 1}
              className="p-2 rounded-lg border disabled:opacity-30 border-life-border"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="text-sm opacity-60">Page {page} of {totalPages}</span>
            <button
              onClick={() => setParam("page", String(Math.min(totalPages, page + 1)))}
              disabled={page >= totalPages}
              className="p-2 rounded-lg border disabled:opacity-30 border-life-border"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GalleryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center opacity-50">Loading gallery...</div>}>
      <GalleryContent />
    </Suspense>
  );
}
