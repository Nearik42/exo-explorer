"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";

interface FeaturedAlien {
  id: string;
  lore_name?: string;
  world?: string;
  plausibility_score?: number;
}

// Signature destinations (WP 4C.1) — a curated spread of story types rather
// than an undifferentiated catalog. Hooks are written from each world's real
// derived conditions (see src/data/life/planets/*.json and
// src/lib/life/environment-engine.ts) — truth-first, no overclaiming.
//
// Europa/Titan/Mars/TRAPPIST-1e have full PlanetHabitability data and their
// own /life/{id} page. K2-18b does NOT (no src/data/life/planets/k2-18b.json)
// — its "Explore" link goes to the alien designer with the world pre-selected
// instead, which works for every curated world id without needing new data.
interface SignatureWorld {
  id: string;
  name: string;
  subtitle: string;
  hook: string;
  stat1: string;
  stat2: string;
  emoji: string;
  href: string;
}

const SIGNATURE_WORLDS: SignatureWorld[] = [
  {
    id: "europa",
    name: "Europa",
    subtitle: "Jupiter's Ocean Moon",
    hook: "An ocean twice the volume of Earth's, sealed beneath kilometers of ice.",
    stat1: "82 Habitability",
    stat2: "💧 Confirmed water",
    emoji: "🧊",
    href: "/life/europa",
  },
  {
    id: "titan",
    name: "Titan",
    subtitle: "Saturn's Methane World",
    hook: "Rain, rivers, and lakes — but of liquid methane, not water.",
    stat1: "55 Habitability",
    stat2: "🧪 Complex atmospheric chemistry",
    emoji: "🌫️",
    href: "/life/titan",
  },
  {
    id: "mars",
    name: "Mars",
    subtitle: "The Red Planet",
    hook: "Dry riverbeds and ancient lakebeds hint at a wetter, warmer world now long gone.",
    stat1: "45 Habitability",
    stat2: "🏜️ Ancient rivers, now dry",
    emoji: "🔴",
    href: "/life/mars",
  },
  {
    id: "trappist-1e",
    name: "TRAPPIST-1e",
    subtitle: "Earth-Sized World in the Habitable Zone",
    hook: "Earth-sized and tidally locked — one face in permanent day, the other in eternal night.",
    stat1: "68 Habitability",
    stat2: "🌗 Tidally locked",
    emoji: "🌍",
    href: "/life/trappist-1e",
  },
  {
    id: "k2-18b",
    name: "K2-18 b",
    subtitle: "Hycean World",
    hook: "JWST measured its atmosphere directly — and glimpsed a disputed, unconfirmed hint of a possible biosignature.",
    stat1: "🔭 JWST-measured atmosphere",
    stat2: "🌊 Deep global ocean (Hycean)",
    emoji: "🔭",
    href: "/life/design-your-alien?world=k2-18b",
  },
];

interface MoreWorld {
  id: string;
  name: string;
  label: string;
  emoji: string;
  href: string;
}

// None of these four have a src/data/life/planets/*.json file either — same
// pre-selected-designer link pattern as k2-18b above, except Enceladus, which
// does have one.
const MORE_WORLDS: MoreWorld[] = [
  { id: "enceladus", name: "Enceladus", label: "Icy ocean moon with active geysers", emoji: "🧊", href: "/life/enceladus" },
  { id: "ganymede", name: "Ganymede", label: "Ice moon with its own magnetosphere", emoji: "🪐", href: "/life/design-your-alien?world=ganymede" },
  { id: "kepler-442b", name: "Kepler-442 b", label: "Super-Earth in a calm K-dwarf system", emoji: "🟠", href: "/life/design-your-alien?world=kepler-442b" },
  { id: "proxima-b", name: "Proxima Centauri b", label: "Rocky world orbiting the nearest star to the Sun", emoji: "🔴", href: "/life/design-your-alien?world=proxima-b" },
];

export default function LifePage() {
  const [featuredAliens, setFeaturedAliens] = useState<FeaturedAlien[]>([]);

  useEffect(() => {
    fetch("/api/life/aliens?sort=score_high&limit=6")
      .then((r) => r.json())
      .then((data) => {
        if (data.aliens?.length) setFeaturedAliens(data.aliens);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Hero Section */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold mb-3 text-life-text-primary">
          ExoLife
        </h1>
        <p className="text-lg mb-6 max-w-2xl text-life-text-secondary">
          Explore habitable worlds and discover what alien life might look like — grounded in real planetary science.
        </p>

        {/* Quick-links */}
        <div className="flex flex-wrap gap-3 mb-6">
          <Link href="/life/design-your-alien"
            className="px-4 py-2 rounded-lg text-sm font-medium border transition-all bg-life-bg-tertiary text-life-text-primary border-life-border">
            🧬 Design Your Alien
          </Link>
          <Link href="/life/gallery"
            className="px-4 py-2 rounded-lg text-sm font-medium border transition-all bg-life-bg-tertiary text-life-text-primary border-life-border">
            🖼 View Gallery
          </Link>
          <Link href="/life/learn"
            className="px-4 py-2 rounded-lg text-sm font-medium border transition-all bg-life-bg-tertiary text-life-text-primary border-life-border">
            📚 Learn the Science
          </Link>
        </div>

        {/* Disclaimer */}
        <div className="rounded-lg px-4 py-3 text-sm border bg-life-bg-tertiary border-life-border text-life-text-secondary">
          <span className="text-life-text-primary" style={{ fontWeight: 600 }}>Science note: </span>
          All alien designs are AI-generated interpretations based on real planetary conditions.
          They are scientifically informed, not peer-reviewed biology.
          Think of them as &ldquo;best guesses&rdquo; — creative extrapolations, not established science.
        </div>
      </motion.div>

      {/* Signature Destinations */}
      <div className="mb-10">
        <h2 className="text-2xl font-bold mb-1 text-life-text-primary">
          🌌 Signature Destinations
        </h2>
        <p className="text-sm mb-5 text-life-text-secondary">
          Five worlds, five very different stories — a starting point before you dive into the full catalog.
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          {SIGNATURE_WORLDS.map((world, i) => (
            <motion.div
              key={world.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <Link href={world.href}>
                <div className="rounded-2xl p-6 h-full transition-all hover:scale-[1.01] bg-[image:var(--life-gradient-card)] border border-life-border shadow-[var(--life-glow)]">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="text-3xl mb-2">{world.emoji}</div>
                      <div className="font-bold text-xl text-life-text-primary">{world.name}</div>
                      <div className="text-xs text-life-text-secondary">{world.subtitle}</div>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed mb-4 text-life-text-primary">
                    {world.hook}
                  </p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="text-xs px-2 py-1 rounded-full bg-life-bg-tertiary text-life-accent-secondary border border-life-border">
                      {world.stat1}
                    </span>
                    <span className="text-xs px-2 py-1 rounded-full bg-life-bg-tertiary text-life-accent-secondary border border-life-border">
                      {world.stat2}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-life-accent-primary">
                    Explore →
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      {/* More worlds to explore */}
      <div className="mb-10">
        <h2 className="text-lg font-bold mb-3 text-life-text-primary">
          More worlds to explore
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {MORE_WORLDS.map((world) => (
            <Link key={world.id} href={world.href}>
              <div className="rounded-xl p-4 h-full transition-all hover:scale-[1.02] bg-life-bg-tertiary border border-life-border">
                <div className="text-xl mb-1">{world.emoji}</div>
                <div className="font-semibold text-sm text-life-text-primary">{world.name}</div>
                <div className="text-xs mt-0.5 text-life-text-secondary">{world.label}</div>
              </div>
            </Link>
          ))}
        </div>
        <Link
          href="/explorer"
          className="text-sm font-medium text-life-accent-primary hover:opacity-80 transition-all"
        >
          Or browse the full catalog of 6,000+ known exoplanets →
        </Link>
      </div>

      {/* Featured Creatures */}
      {featuredAliens.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-1 text-life-text-primary">
            👽 Featured Creatures
          </h2>
          <p className="text-sm mb-4 text-life-text-secondary">
            AI-generated life forms based on real planetary conditions
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredAliens.map((alien) => (
              <Link key={alien.id} href={`/life/alien/${alien.id}`}>
                <div
                  className="rounded-xl overflow-hidden transition-all hover:scale-[1.02] bg-[image:var(--life-gradient-card)] border border-life-border"
                >
                  <div className="relative aspect-square">
                    <Image
                      src={`/api/life/aliens/${alien.id}/image`}
                      alt={alien.lore_name || "Alien species"}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 50vw, 33vw"
                    />
                    {alien.plausibility_score !== undefined && (
                      <div
                        className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-xs font-bold text-life-accent-primary border border-life-accent-primary"
                        style={{
                          background: "rgba(0,0,0,0.7)",
                        }}
                      >
                        {alien.plausibility_score}%
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="font-semibold text-sm truncate text-life-text-primary">
                      {alien.lore_name || "Unknown Species"}
                    </p>
                    {alien.world && (
                      <p className="text-xs truncate text-life-text-secondary">
                        {alien.world}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <p className="text-xs italic mt-3 text-life-text-secondary">
            Speculative xenobiology — not peer-reviewed science
          </p>
        </div>
      )}

      {/* CTA — Design Your Alien */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.5 }}
      >
        <Link href="/life/design-your-alien">
          <div
            className="rounded-xl p-6 text-center transition-all hover:scale-[1.01] bg-[image:var(--life-gradient-hero)] border border-life-border shadow-[var(--life-glow-strong)]"
            style={{
              cursor: "pointer",
            }}
          >
            <div className="text-3xl mb-2">🧬</div>
            <div className="text-xl font-bold mb-1 text-life-accent-primary">
              Design Your Alien
            </div>
            <p className="text-sm text-life-text-secondary">
              Create speculative life forms based on real exoplanet conditions
            </p>
          </div>
        </Link>
      </motion.div>
    </div>
  );
}
