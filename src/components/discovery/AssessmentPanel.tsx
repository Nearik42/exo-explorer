"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { TOICandidate } from "@/lib/discovery-data";
import {
  Assessment,
  getAssessment,
  saveAssessment,
  computeScore,
} from "@/lib/assessment-store";
import { HelpCircle, CheckCircle2, RotateCcw, ArrowRight, Sparkles } from "lucide-react";

interface AssessmentPanelProps {
  candidate: TOICandidate;
  sizeClass: string;
  onNextCandidate?: () => void;
}

const TOOLTIP_DIP =
  "Repeated dips at regular intervals strongly suggest an orbiting body. A single dip could be noise or an instrument glitch.";
const TOOLTIP_SYMMETRIC =
  "Symmetric dips (V or U-shaped) suggest a planet transit. Asymmetric dips might be an eclipsing binary star or instrument noise.";
const TOOLTIP_CONFIDENCE =
  "Your overall feeling based on all the evidence. There's no wrong answer — this is about learning to read lightcurves.";

type RadioValue<T extends string> = T;

export function AssessmentPanel({ candidate, sizeClass, onNextCandidate }: AssessmentPanelProps) {
  const [clearDip, setClearDip] = useState<Assessment["clearDip"] | "">("");
  const [symmetric, setSymmetric] = useState<Assessment["symmetric"] | "">("");
  const [confidence, setConfidence] = useState<Assessment["confidence"] | "">("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);
  const [existingScore, setExistingScore] = useState<number | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  // Load existing assessment
  useEffect(() => {
    const existing = getAssessment(candidate.toi);
    if (existing) {
      setClearDip(existing.clearDip);
      setSymmetric(existing.symmetric);
      setConfidence(existing.confidence);
      setNotes(existing.notes);
      setExistingScore(existing.score);
      setSaved(true);
    } else {
      setClearDip("");
      setSymmetric("");
      setConfidence("");
      setNotes("");
      setExistingScore(null);
      setSaved(false);
    }
  }, [candidate.toi]);

  const canSubmit = clearDip !== "" && symmetric !== "" && confidence !== "";

  function handleSubmit() {
    if (!canSubmit) return;
    const score = computeScore(
      clearDip as Assessment["clearDip"],
      symmetric as Assessment["symmetric"],
      confidence as Assessment["confidence"]
    );
    saveAssessment({
      toi: candidate.toi,
      clearDip: clearDip as Assessment["clearDip"],
      symmetric: symmetric as Assessment["symmetric"],
      confidence: confidence as Assessment["confidence"],
      notes,
      timestamp: Date.now(),
      score,
    });
    setExistingScore(score);
    setSaved(true);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 3000);
  }

  function handleReset() {
    setClearDip("");
    setSymmetric("");
    setConfidence("");
    setNotes("");
    setSaved(false);
    setExistingScore(null);
  }

  const currentScore =
    canSubmit
      ? computeScore(
          clearDip as Assessment["clearDip"],
          symmetric as Assessment["symmetric"],
          confidence as Assessment["confidence"]
        )
      : null;

  return (
    <div className="border border-space-border rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-space-border bg-space-surface-light/30">
        <h3 className="text-sm font-semibold text-space-text">Your Assessment</h3>
        <p className="text-[10px] text-space-text-dim mt-0.5">
          Evaluate this candidate based on the evidence available
        </p>
      </div>

      <div className="p-4 space-y-5">
        {/* Question 1: Clear dip */}
        <QuestionGroup
          question="Does the lightcurve show a clear, repeated dip?"
          tooltip={TOOLTIP_DIP}
          value={clearDip}
          onChange={(v) => { setClearDip(v as Assessment["clearDip"]); setSaved(false); }}
          options={[
            { value: "yes", label: "Yes" },
            { value: "maybe", label: "Maybe" },
            { value: "no", label: "No" },
            { value: "cant-tell", label: "Can't tell" },
          ]}
        />

        {/* Question 2: Symmetric */}
        <QuestionGroup
          question="Is the dip shape symmetric (V or U shaped)?"
          tooltip={TOOLTIP_SYMMETRIC}
          value={symmetric}
          onChange={(v) => { setSymmetric(v as Assessment["symmetric"]); setSaved(false); }}
          options={[
            { value: "yes", label: "Yes" },
            { value: "somewhat", label: "Somewhat" },
            { value: "no", label: "No" },
            { value: "cant-tell", label: "Can't tell" },
          ]}
        />

        {/* Question 3: Confidence */}
        <QuestionGroup
          question="How confident are you this is a real planet?"
          tooltip={TOOLTIP_CONFIDENCE}
          value={confidence}
          onChange={(v) => { setConfidence(v as Assessment["confidence"]); setSaved(false); }}
          options={[
            { value: "very", label: "Very" },
            { value: "somewhat", label: "Somewhat" },
            { value: "not-very", label: "Not very" },
            { value: "not-at-all", label: "Not at all" },
          ]}
        />

        {/* Notes */}
        <div>
          <label className="text-xs text-space-text-dim block mb-1">Notes (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => { setNotes(e.target.value); setSaved(false); }}
            placeholder="Anything you noticed about this candidate..."
            className="w-full bg-space-bg/40 border border-space-border rounded-lg px-3 py-2 text-sm text-space-text placeholder:text-space-text-dim/50 focus:outline-none focus:border-space-accent resize-none"
            rows={2}
          />
        </div>

        {/* Submit */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-space-accent hover:bg-space-accent/80 text-white"
          >
            {saved ? "Update Assessment" : "Submit Assessment"}
          </button>
          {saved && (
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 text-xs text-space-text-dim hover:text-space-text transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        {/* Score display */}
        {(saved && existingScore != null) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-space-bg/40 border border-space-border rounded-xl p-4 space-y-4"
          >
            {/* Success message */}
            {justSaved && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-2 text-space-success"
              >
                <Sparkles className="h-4 w-4" />
                <span className="text-sm font-semibold">Assessment saved!</span>
              </motion.div>
            )}

            {/* Big score number */}
            <div className="text-center">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 200 }}
                className="text-4xl font-bold font-mono"
                style={{
                  color:
                    existingScore >= 70
                      ? "#22c55e"
                      : existingScore >= 40
                      ? "#eab308"
                      : "#ef4444",
                }}
              >
                {existingScore}
              </motion.div>
              <p className="text-xs text-space-text-dim mt-1">out of 100</p>
            </div>

            {/* Score bar */}
            <div className="w-full bg-space-surface rounded-full h-2.5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${existingScore}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{
                  backgroundColor:
                    existingScore >= 70
                      ? "#22c55e"
                      : existingScore >= 40
                      ? "#eab308"
                      : "#ef4444",
                }}
              />
            </div>

            {/* Verdict */}
            <p className="text-sm text-center">
              <span className="text-space-text-dim">Based on your assessment: </span>
              <span className="font-semibold" style={{
                color: existingScore >= 70 ? "#22c55e" : existingScore >= 40 ? "#eab308" : "#ef4444",
              }}>
                {existingScore >= 70
                  ? "Likely a real planet"
                  : existingScore >= 40
                  ? "Uncertain — needs more data"
                  : "Unlikely to be a planet"}
              </span>
            </p>

            {/* Size comparison */}
            <p className="text-xs text-space-text-dim text-center">
              NASA&apos;s transit depth suggests this is a{" "}
              <span className="text-space-text font-medium">{sizeClass}</span> candidate.
            </p>

            {/* Next candidate button */}
            {onNextCandidate && (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                onClick={onNextCandidate}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-space-accent hover:bg-space-accent/80 text-white transition-all"
              >
                Next candidate
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            )}
          </motion.div>
        )}

        {/* Live score preview before submit */}
        {!saved && currentScore != null && (
          <p className="text-xs text-space-text-dim">
            Preview score: <span className="font-mono text-space-text">{currentScore}/100</span>
          </p>
        )}
      </div>
    </div>
  );
}

function QuestionGroup({
  question,
  tooltip,
  value,
  onChange,
  options,
}: {
  question: string;
  tooltip: string;
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
}) {
  const [showTip, setShowTip] = useState(false);

  return (
    <div>
      <div className="flex items-start gap-1.5 mb-2">
        <p className="text-sm text-space-text">{question}</p>
        <div className="relative">
          <button
            onClick={() => setShowTip(!showTip)}
            className="text-space-text-dim hover:text-space-cyan transition-colors mt-0.5"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
          {showTip && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute left-0 top-5 z-20 w-64 bg-space-surface border border-space-border rounded-lg px-3 py-2 text-xs text-space-text-dim shadow-xl"
            >
              {tooltip}
              <button
                onClick={() => setShowTip(false)}
                className="block mt-1 text-space-cyan text-[10px]"
              >
                Got it
              </button>
            </motion.div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
              value === opt.value
                ? "bg-space-accent/20 border-space-accent text-space-accent"
                : "bg-space-bg/40 border-space-border text-space-text-dim hover:text-space-text hover:border-space-text-dim"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
