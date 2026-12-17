import dynamic from "next/dynamic";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gooper-1 Candidates | ExoHunter",
  description:
    "Unvalidated candidate signals from the Gooper-1 v1 prototype — published for transparency as part of an open research lab.",
};

const GooperCandidates = dynamic(
  () => import("@/components/discovery/GooperCandidates"),
  {
    loading: () => (
      <div className="text-center py-20 text-space-text-dim">
        Loading candidates…
      </div>
    ),
  }
);

export default function Gooper1Page() {
  return (
    <div className="min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        {/* Breadcrumb */}
        <div className="text-xs text-space-text-dim font-mono">
          <span className="text-space-accent">ExoHunter</span>
          <span className="mx-2 text-space-border">/</span>
          <span className="text-space-text">Gooper-1</span>
        </div>

        {/* Hero */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 text-xs font-medium mb-2">
            v1 Prototype · Frozen March 2026
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-space-accent via-space-cyan to-space-accent bg-clip-text text-transparent">
            Gooper-1 Planet Candidates
          </h1>
          <p className="text-space-text-dim text-sm sm:text-base max-w-2xl mx-auto">
            100 highest-scoring signals out of 3,129 TESS planet-candidate
            light curves, scored by the frozen v1 prototype. These are raw,
            unvetted model outputs — published for transparency, not claimed
            discoveries.
          </p>
        </div>

        <GooperCandidates />
      </div>
    </div>
  );
}
