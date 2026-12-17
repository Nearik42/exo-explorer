"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  TOICandidate,
  loadTOICandidates,
  loadCachedTOIs,
} from "@/lib/discovery-data";
import { getAssessedTOIs, getAssessmentCount } from "@/lib/assessment-store";
import { CandidateList } from "@/components/discovery/CandidateList";
import { CandidateDetail } from "@/components/discovery/CandidateDetail";
import { Loader2, Telescope, Radio, ClipboardCheck } from "lucide-react";
import Link from "next/link";

export default function DiscoveryPage() {
  const [candidates, setCandidates] = useState<TOICandidate[]>([]);
  const [cachedTOIs, setCachedTOIs] = useState<Set<string>>(new Set());
  const [assessedTOIs, setAssessedTOIs] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<TOICandidate | null>(null);

  useEffect(() => {
    Promise.all([loadTOICandidates(), loadCachedTOIs()])
      .then(([cands, cached]) => {
        setCandidates(cands);
        setCachedTOIs(cached);
        setAssessedTOIs(getAssessedTOIs());
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  // Refresh assessed count when selecting/deselecting
  const refreshAssessed = useCallback(() => {
    setAssessedTOIs(getAssessedTOIs());
  }, []);

  const handleSelect = useCallback(
    (candidate: TOICandidate) => {
      setSelected((prev) => (prev?.toi === candidate.toi ? null : candidate));
      refreshAssessed();
    },
    [refreshAssessed]
  );

  const handleClose = useCallback(() => {
    setSelected(null);
    refreshAssessed();
  }, [refreshAssessed]);

  const handleNextCandidate = useCallback(() => {
    refreshAssessed();
    const currentAssessed = getAssessedTOIs();
    // Find next cached, unassessed candidate
    const next = candidates.find(
      (c) => cachedTOIs.has(c.toi) && !currentAssessed.has(c.toi) && c.toi !== selected?.toi
    );
    if (next) {
      setSelected(next);
    }
  }, [candidates, cachedTOIs, selected, refreshAssessed]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-12 w-12 text-space-accent animate-spin" />
        <p className="text-space-text-dim text-lg">Loading TOI candidates...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-space-danger text-lg">Failed to load candidates</p>
        <p className="text-space-text-dim text-sm">{error}</p>
      </div>
    );
  }

  const assessmentCount = assessedTOIs.size;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-space-accent via-space-cyan to-space-success bg-clip-text text-transparent flex items-center gap-3">
          <Telescope className="h-8 w-8 text-space-cyan" />
          TOI Scout
        </h1>
        <p className="text-space-text-dim mt-2 text-base sm:text-lg max-w-3xl">
          TESS Objects of Interest — unconfirmed planet candidates. These are real
          signals that haven&apos;t been verified yet — you could be looking at an
          undiscovered world.
        </p>
      </motion.div>

      {/* Stats Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="flex flex-wrap gap-3 sm:gap-6"
      >
        <StatBadge
          icon={<Telescope className="h-4 w-4 text-space-accent" />}
          value={candidates.length.toLocaleString()}
          label="candidates to explore"
        />
        <StatBadge
          icon={<Radio className="h-4 w-4 text-space-cyan" />}
          value={cachedTOIs.size.toString()}
          label="pre-cached lightcurves"
        />
        <StatBadge
          icon={<ClipboardCheck className="h-4 w-4 text-space-success" />}
          value={assessmentCount.toString()}
          label="assessed by you"
        />
        {assessmentCount > 0 && (
          <Link
            href="/exohunter/toi-scout/summary"
            className="text-xs text-space-accent hover:text-space-cyan transition-colors self-center ml-auto"
          >
            View summary &rarr;
          </Link>
        )}
      </motion.div>

      {/* Main content */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Candidate List */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <CandidateList
            candidates={candidates}
            cachedTOIs={cachedTOIs}
            assessedTOIs={assessedTOIs}
            onSelect={handleSelect}
            selectedTOI={selected?.toi ?? null}
          />
        </motion.div>

        {/* Detail Panel */}
        <div className="xl:sticky xl:top-20 xl:self-start">
          <AnimatePresence mode="wait">
            {selected ? (
              <CandidateDetail
                key={selected.toi}
                candidate={selected}
                isCached={cachedTOIs.has(selected.toi)}
                onClose={handleClose}
                onNextCandidate={handleNextCandidate}
              />
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-space-surface border border-space-border rounded-xl p-8 text-center"
              >
                <Telescope className="h-12 w-12 text-space-text-dim/30 mx-auto mb-4" />
                <p className="text-space-text-dim text-sm">
                  Select a candidate from the list to view its details and submit your assessment.
                </p>
                <p className="text-[10px] text-space-text-dim/60 mt-2">
                  Candidates with a{" "}
                  <Radio className="h-3 w-3 text-space-cyan inline" /> icon have
                  pre-cached light curves ready to view.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function StatBadge({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 bg-space-surface border border-space-border rounded-lg px-3 py-2">
      {icon}
      <span className="text-lg font-bold text-space-text font-mono">{value}</span>
      <span className="text-xs text-space-text-dim">{label}</span>
    </div>
  );
}
