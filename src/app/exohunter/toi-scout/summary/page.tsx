"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  getAllAssessments,
  Assessment,
  getAssessmentSummary,
} from "@/lib/assessment-store";
import { loadTOICandidates, TOICandidate, classifySize, toiEarthSimilarity } from "@/lib/discovery-data";
import { kelvinToCelsius } from "@/lib/format-utils";
import { BarChart3, Trophy, Telescope, ArrowLeft, Star } from "lucide-react";
import Link from "next/link";

export default function SummaryPage() {
  const [assessments, setAssessments] = useState<Record<string, Assessment>>({});
  const [candidates, setCandidates] = useState<Map<string, TOICandidate>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const all = getAllAssessments();
    setAssessments(all);

    loadTOICandidates().then((cands) => {
      const map = new Map<string, TOICandidate>();
      for (const c of cands) map.set(c.toi, c);
      setCandidates(map);
      setLoading(false);
    });
  }, []);

  const summary = getAssessmentSummary();
  const assessmentList = Object.values(assessments);

  // Find most earth-like among assessed
  const earthLikeTOI = assessmentList
    .map((a) => {
      const c = candidates.get(a.toi);
      return c ? { assessment: a, candidate: c, esi: toiEarthSimilarity(c) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b!.esi - a!.esi)[0];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="animate-spin h-8 w-8 border-2 border-space-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  if (summary.total === 0) {
    return (
      <div className="space-y-6">
        <Link
          href="/exohunter/toi-scout"
          className="inline-flex items-center gap-2 text-sm text-space-text-dim hover:text-space-text transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discovery
        </Link>
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Telescope className="h-16 w-16 text-space-text-dim/20" />
          <p className="text-space-text-dim text-lg">No assessments yet</p>
          <p className="text-space-text-dim text-sm">
            Head to Discovery Mode and start evaluating candidates!
          </p>
          <Link
            href="/exohunter/toi-scout"
            className="px-4 py-2 bg-space-accent hover:bg-space-accent/80 text-white rounded-lg text-sm transition-colors"
          >
            Start Exploring
          </Link>
        </div>
      </div>
    );
  }

  // Pie chart data as simple CSS segments
  const total = summary.total;
  const likelyPct = (summary.likely / total) * 100;
  const unlikelyPct = (summary.unlikely / total) * 100;
  const uncertainPct = (summary.uncertain / total) * 100;

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href="/exohunter/toi-scout"
        className="inline-flex items-center gap-2 text-sm text-space-text-dim hover:text-space-text transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Discovery
      </Link>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold bg-gradient-to-r from-space-accent via-space-cyan to-space-success bg-clip-text text-transparent flex items-center gap-3">
          <BarChart3 className="h-7 w-7 text-space-cyan" />
          Assessment Summary
        </h1>
        <p className="text-space-text-dim mt-1 text-sm">
          Your evaluation of {total} TOI candidate{total !== 1 ? "s" : ""}
        </p>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard value={total} label="Total Assessed" color="text-space-accent" />
        <StatCard value={summary.likely} label="Likely Planets" color="text-space-success" />
        <StatCard value={summary.uncertain} label="Uncertain" color="text-yellow-400" />
        <StatCard value={summary.unlikely} label="Unlikely" color="text-space-danger" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie chart */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-space-surface border border-space-border rounded-xl p-5"
        >
          <h2 className="text-base font-semibold text-space-text mb-4">Assessment Distribution</h2>
          <div className="flex items-center justify-center gap-8">
            {/* CSS conic gradient pie chart */}
            <div
              className="w-40 h-40 rounded-full"
              style={{
                background: `conic-gradient(
                  #22c55e 0% ${likelyPct}%,
                  #eab308 ${likelyPct}% ${likelyPct + uncertainPct}%,
                  #ef4444 ${likelyPct + uncertainPct}% 100%
                )`,
              }}
            />
            <div className="space-y-3">
              <LegendItem color="#22c55e" label="Likely planets" count={summary.likely} />
              <LegendItem color="#eab308" label="Uncertain" count={summary.uncertain} />
              <LegendItem color="#ef4444" label="Unlikely" count={summary.unlikely} />
            </div>
          </div>
        </motion.div>

        {/* Most Earth-like */}
        {earthLikeTOI && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-space-surface border border-space-border rounded-xl p-5"
          >
            <h2 className="text-base font-semibold text-space-text mb-4 flex items-center gap-2">
              <Star className="h-4 w-4 text-yellow-400" />
              Your Most Earth-like Discovery
            </h2>
            <div className="bg-space-bg/40 rounded-xl p-4 space-y-3">
              <p className="text-2xl font-bold font-mono text-space-cyan">
                TOI-{earthLikeTOI.candidate.toi}
              </p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-[10px] text-space-text-dim uppercase">Radius</p>
                  <p className="font-mono text-space-text">
                    {earthLikeTOI.candidate.pl_rade?.toFixed(2) ?? "?"}× Earth
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-space-text-dim uppercase">Temperature</p>
                  <p className="font-mono text-space-text">
                    {earthLikeTOI.candidate.pl_eqt != null
                      ? `${Math.round(kelvinToCelsius(earthLikeTOI.candidate.pl_eqt))}°C`
                      : "Unknown"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-space-text-dim uppercase">Earth Similarity</p>
                  <p className="font-mono text-space-accent">{earthLikeTOI.esi}/100</p>
                </div>
                <div>
                  <p className="text-[10px] text-space-text-dim uppercase">Your Score</p>
                  <p className="font-mono text-space-success">
                    {earthLikeTOI.assessment.score}/100
                  </p>
                </div>
              </div>
              <p className="text-xs text-space-text-dim">
                {classifySize(earthLikeTOI.candidate.pl_rade)} candidate
              </p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Top rated list */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-space-surface border border-space-border rounded-xl p-5"
      >
        <h2 className="text-base font-semibold text-space-text mb-4 flex items-center gap-2">
          <Trophy className="h-4 w-4 text-yellow-400" />
          Your Top-Rated Candidates
        </h2>
        <div className="space-y-2">
          {summary.topRated.map((a, i) => {
            const c = candidates.get(a.toi);
            return (
              <div
                key={a.toi}
                className="flex items-center gap-3 px-3 py-2 rounded-lg bg-space-bg/30 hover:bg-space-bg/50 transition-colors"
              >
                <span className="text-xs font-mono text-space-text-dim w-5">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-space-text font-mono">
                    TOI-{a.toi}
                  </p>
                  <p className="text-xs text-space-text-dim">
                    {c ? classifySize(c.pl_rade) : ""}{" "}
                    {c?.pl_eqt != null
                      ? `· ${Math.round(kelvinToCelsius(c.pl_eqt))}°C`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-16 bg-space-surface rounded-full h-1.5">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${a.score}%`,
                        backgroundColor:
                          a.score >= 70
                            ? "#22c55e"
                            : a.score >= 40
                            ? "#eab308"
                            : "#ef4444",
                      }}
                    />
                  </div>
                  <span className="text-sm font-mono font-bold text-space-text w-8 text-right">
                    {a.score}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

function StatCard({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-space-surface border border-space-border rounded-xl p-4 text-center"
    >
      <p className={`text-3xl font-bold font-mono ${color}`}>{value}</p>
      <p className="text-xs text-space-text-dim mt-1">{label}</p>
    </motion.div>
  );
}

function LegendItem({ color, label, count }: { color: string; label: string; count: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: color }} />
      <span className="text-xs text-space-text-dim">
        {label}: <span className="text-space-text font-mono">{count}</span>
      </span>
    </div>
  );
}
