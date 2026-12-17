import type { Metadata } from "next";
import Link from "next/link";
import { Brain, Sparkles, Telescope, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "ExoHunter",
  description:
    "An open research lab hunting for new exoplanets: a machine-learning prototype (Gooper-1), its raw candidate outputs, and a TOI Scout tool for exploring unconfirmed TESS signals yourself.",
};

const CARDS = [
  {
    href: "/exohunter/ml",
    icon: Brain,
    title: "ML Hunter",
    description:
      "The v1 prototype from March 2026: training, the comparison with NASA's ExoMiner, the blind M-Dwarf search, and what happened next.",
  },
  {
    href: "/exohunter/gooper1",
    icon: Sparkles,
    title: "Gooper-1 Candidates",
    description:
      "Raw, unvetted candidate signals from the frozen v1 prototype — published for transparency, not claimed discoveries.",
  },
  {
    href: "/exohunter/toi-scout",
    icon: Telescope,
    title: "TOI Scout",
    description:
      "Explore real, unconfirmed TESS Objects of Interest yourself and submit your own assessment of whether a signal looks like a planet.",
  },
];

export default function ExoHunterPage() {
  return (
    <div className="min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        <div className="text-center space-y-3">
          <h1 className="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-space-accent via-space-cyan to-space-accent bg-clip-text text-transparent">
            ExoHunter
          </h1>
          <p className="text-space-text-dim text-sm sm:text-base max-w-2xl mx-auto">
            ExoHunter is an open research lab, not a finished product. It publishes the results of
            an early ML prototype, including where it disagrees with NASA&apos;s own tools, and gives
            you a way to look at unconfirmed planet candidates yourself. No planet has been confirmed.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex flex-col gap-3 rounded-xl border border-space-border bg-space-surface p-6 hover:border-space-accent/40 hover:shadow-[0_0_25px_rgba(99,102,241,0.15)] transition-all duration-300"
              >
                <Icon className="h-6 w-6 text-space-cyan" />
                <h2 className="text-lg font-semibold text-space-text">{card.title}</h2>
                <p className="text-sm text-space-text-dim leading-relaxed flex-1">
                  {card.description}
                </p>
                <span className="inline-flex items-center gap-1 text-sm text-space-accent group-hover:text-space-cyan transition-colors">
                  Explore <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
