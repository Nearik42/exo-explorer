"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Planet } from "@/lib/types";
import { PlanetCard } from "@/components/planets/PlanetCard";
import { useFavorites } from "@/lib/useFavorites";
import { Heart, Loader2, Telescope } from "lucide-react";
import Link from "next/link";

export default function FavoritesPage() {
  const { favorites } = useFavorites();
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (favorites.length === 0) {
      setPlanets([]);
      setLoading(false);
      return;
    }

    // Fetch all planets and filter to favorites
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/planets?limit=200&page=1`);
        const json = await res.json();
        let all = json.planets as Planet[];

        // If there are more pages, fetch remaining
        if (json.totalPages > 1) {
          const pages = Array.from({ length: json.totalPages - 1 }, (_, i) => i + 2);
          const results = await Promise.all(
            pages.map((p) => fetch(`/api/planets?limit=200&page=${p}`).then((r) => r.json()))
          );
          for (const r of results) {
            all = all.concat(r.planets);
          }
        }

        setPlanets(all.filter((p) => favorites.includes(p.id)));
      } catch {
        setPlanets([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [favorites]);

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-space-text flex items-center gap-3">
          <Heart className="h-7 w-7 text-red-400 fill-current" />
          Favorites
        </h1>
        <p className="text-space-text-dim mt-1 text-sm sm:text-base">
          {planets.length > 0
            ? `${planets.length} favorited planet${planets.length !== 1 ? "s" : ""}`
            : "Your collection of interesting exoplanets"}
        </p>
      </motion.div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Loader2 className="h-12 w-12 text-space-accent animate-spin" />
          <p className="text-space-text-dim">Loading favorites...</p>
        </div>
      ) : planets.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center min-h-[40vh] gap-4 text-center"
        >
          <Heart className="h-16 w-16 text-space-text-dim/20" />
          <p className="text-space-text-dim text-lg">
            No favorites yet
          </p>
          <p className="text-space-text-dim/70 text-sm max-w-md">
            Explore and star planets you find interesting! Your favorites will appear here.
          </p>
          <Link
            href="/explorer"
            className="inline-flex items-center gap-2 mt-2 px-4 py-2 bg-space-accent/15 border border-space-accent/30 rounded-lg text-sm text-space-cyan hover:bg-space-accent/25 transition-all"
          >
            <Telescope className="h-4 w-4" />
            Explore Planets
          </Link>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {planets.map((planet, i) => (
            <PlanetCard key={planet.id} planet={planet} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
