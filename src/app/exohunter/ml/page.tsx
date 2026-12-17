"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Telescope, Waves, Cog, Bot, Star, Rocket,
  ChevronDown, ExternalLink, Github, Brain,
  Activity, Target, FlaskConical, Zap,
  ArrowUpDown, BookOpen,
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";
import Link from "next/link";

// - Types -

interface TopCandidate {
  toi: string;
  tic_id?: number;
  ml_score: number;
  tls_sde: number | null;
  period_days: number | null;
  run_quality?: string;
}

interface MLSummary {
  pipeline: {
    name: string;
    training_targets: number;
    candidate_pool: number;
  };
  model: {
    type: string;
    final_val_auc: number;
    final_test_auc: number;
    threshold: number;
    recall: number;
    precision: number;
    total_experiments: number;
    best_experiment: number;
    notes: string;
  };
  features: string[];
  experiment_history: {
    experiment: number;
    val_auc: number;
    model: string;
    note: string;
    hypothesis: string | null;
  }[];
  approach: {
    phases: { name: string; desc: string }[];
  };
  status: string;
  inference_summary?: {
    total_pc_scored: number;
    predicted_planets: number;
    tls_analyzed: number;
    tls_strong_sde50: number;
    tls_exceptional_sde100: number;
  };
  top_candidates?: TopCandidate[];
}

// - Fallback data (used if ml-summary.json is unavailable) -

const FALLBACK: MLSummary = {
  pipeline: { name: "Gooper-1", training_targets: 2441, candidate_pool: 19711 },
  model: {
    type: "XGBoost",
    final_val_auc: 0.966, final_test_auc: 0.961,
    threshold: 0.32, recall: 0.921, precision: 0.878,
    total_experiments: 40, best_experiment: 40,
    notes: "Threshold 0.32 chosen for recall",
  },
  features: ["transit_depth", "transit_snr", "transit_duration", "transit_period", "odd_even_ratio",
    "secondary_depth", "v_shape", "oot_variability", "lc_mad", "n_transits_observed",
    "stellar_radius", "stellar_teff", "stellar_mag", "pca_noise_1", "pca_noise_2",
    "stellar_density", "rank_transit_depth", "rank_transit_snr", "depth_x_snr",
    "secondary_ratio", "period_over_duration", "depth_over_radius2", "crowd_x_depth", "rank_v_shape"],
  experiment_history: [
    { experiment: 1, val_auc: 89.1, model: "XGBClassifier", note: "Baseline", hypothesis: null },
    { experiment: 2, val_auc: 86.5, model: "XGBClassifier", note: "Dropped leaky feature", hypothesis: null },
    { experiment: 3, val_auc: 88.2, model: "Ensemble", note: "First ensemble", hypothesis: null },
    { experiment: 5, val_auc: 92.0, model: "Ensemble", note: "AutoResearch begins", hypothesis: "H003" },
    { experiment: 13, val_auc: 92.1, model: "Ensemble", note: "Feature engineering", hypothesis: "H061" },
    { experiment: 20, val_auc: 92.2, model: "Ensemble", note: "Stellar features", hypothesis: "H067" },
    { experiment: 29, val_auc: 92.3, model: "XGBoost", note: "Regularization", hypothesis: "H033" },
    { experiment: 34, val_auc: 92.6, model: "4-Ensemble", note: "4-model ensemble", hypothesis: "H033" },
    { experiment: 35, val_auc: 92.8, model: "Ensemble+PCA", note: "PCA + stellar", hypothesis: "H067" },
    { experiment: 38, val_auc: 92.9, model: "Ensemble+All", note: "Best combo", hypothesis: "H033" },
    { experiment: 39, val_auc: 94.2, model: "Extended Dataset", note: "Extended: 2,392 targets (+41%)", hypothesis: null },
    { experiment: 40, val_auc: 96.6, model: "XGBoost Final", note: "Extended + threshold=0.32", hypothesis: null },
  ],
  approach: {
    phases: [
      { name: "Data Collection", desc: "Download TESS light curves from NASA S3 archive - 2,392 confirmed/false-positive targets" },
      { name: "Feature Engineering", desc: "Extract 24+ transit features: depth, SNR, duration, period ratios, odd/even asymmetry, secondary eclipse" },
      { name: "Experiment Loop", desc: "An AI agent runs 40 experiments: proposes a change, edits train.py, keeps it if validation AUC improves" },
      { name: "Inference", desc: "Apply best model to 4,629 unclassified Planet Candidates - score each by planet probability" },
    ],
  },
  status: "complete",
};

// - Animation variants -

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" as const },
  }),
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

// - Pipeline step icons -

const PIPELINE_ICONS = [Telescope, Waves, Cog, Bot, Star, Rocket];
const PIPELINE_STEPS = [
  { name: "NASA TESS Data", desc: "2,392 light curves from the Transiting Exoplanet Survey Satellite",
    detail: "Downloaded via STScI S3 archive (mast.stsci.edu). Each target has a pre-search light curve with ~20,000+ flux measurements." },
  { name: "Light Curves", desc: "Time-series brightness measurements - a planet crossing its star causes a tiny dip",
    detail: "TESS observes sectors of the sky for 27 days. A planet transit appears as a periodic dip of 0.01–1% in stellar brightness." },
  { name: "Feature Extraction", desc: "24+ engineered features capturing transit shape, depth, noise, and stellar properties",
    detail: "Features include: transit depth, SNR, duration, period, odd/even asymmetry, secondary eclipse depth, V-shape metric, out-of-transit variability, stellar radius/temperature, CROWDSAP, CDPP noise, PCA phase-fold profiles." },
  { name: "Experiment Loop", desc: "An AI coding agent ran 40 experiments on features, model types and hyperparameters",
    detail: "For each experiment the agent wrote down a hypothesis (e.g. 'adding PCA noise features will improve AUC'), edited train.py, ran the training and kept the change only if validation AUC improved." },
  { name: "Final Model", desc: "XGBoost classifier, ROC-AUC 0.966 on known TESS objects (see Model Performance)",
    detail: "Gradient-boosted trees on the engineered features. Decision threshold 0.32, chosen for recall rather than precision." },
  { name: "4,629 Candidates", desc: "Unclassified Planet Candidates scored by planet probability",
    detail: "TESS Objects of Interest (TOIs) with disposition 'PC' (Planet Candidate). Each gets a confidence score from our model." },
];


// - Components -

/** Metrics are stored as fractions; tolerate older percent values (e.g. 96.6). */
function asFraction(v: number): number {
  return v > 1 ? v / 100 : v;
}

function GlowingStat({ value, label, color = "cyan" }: { value: string; label: string; color?: string }) {
  const colorMap: Record<string, string> = {
    cyan: "text-space-cyan shadow-space-cyan/30",
    accent: "text-space-accent shadow-space-accent/30",
    green: "text-space-success shadow-space-success/30",
  };

  return (
    <div className="text-center">
      <div className={`text-4xl sm:text-5xl font-mono font-bold ${colorMap[color]} drop-shadow-lg`}>
        {value}
      </div>
      <div className="text-space-text-dim text-sm mt-1">{label}</div>
    </div>
  );
}

function GlowingStatCard({ value, label, color = "cyan" }: { value: string; label: string; color?: string }) {
  const colorMap: Record<string, { text: string; glow: string; border: string }> = {
    cyan:   { text: "text-space-cyan",    glow: "shadow-space-cyan/20",    border: "border-space-cyan/20" },
    accent: { text: "text-space-accent",  glow: "shadow-space-accent/20",  border: "border-space-accent/20" },
    green:  { text: "text-space-success", glow: "shadow-space-success/20", border: "border-space-success/20" },
    gold:   { text: "text-amber-400",     glow: "shadow-amber-400/20",     border: "border-amber-400/20" },
  };
  const c = colorMap[color] || colorMap.cyan;

  return (
    <div className={`bg-space-surface/60 border ${c.border} rounded-xl p-5 text-center shadow-lg ${c.glow}`}>
      <div className={`text-3xl sm:text-4xl font-mono font-bold ${c.text} drop-shadow-lg`}>
        {value}
      </div>
      <div className="text-space-text-dim text-xs mt-2">{label}</div>
    </div>
  );
}

function ExpandableCard({ title, children, detail }: {
  title: React.ReactNode; children: React.ReactNode; detail?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-space-surface/60 border border-space-border rounded-xl p-5 hover:border-space-accent/30 transition-colors">
      {title}
      <div className="mt-2 text-space-text-dim text-sm leading-relaxed">{children}</div>
      {detail && (
        <>
          <button
            onClick={() => setOpen(!open)}
            className="mt-3 text-xs text-space-accent hover:text-space-cyan transition-colors flex items-center gap-1"
          >
            <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
            {open ? "Hide" : "Technical"} detail
          </button>
          {open && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2 text-xs text-space-text-dim/80 leading-relaxed border-t border-space-border/50 pt-2"
            >
              {detail}
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}

function InfoTooltip({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative inline-block ml-1">
      <span
        className="text-space-text-dim/50 hover:text-space-text-dim cursor-help text-xs"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
      >
        ⓘ
      </span>
      {show && (
        <span className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 text-xs text-space-text bg-space-surface border border-space-border rounded-lg px-3 py-2 shadow-xl leading-relaxed">
          {text}
        </span>
      )}
    </span>
  );
}

const GLOSSARY = [
  { term: "AUC", def: "Area under the ROC curve: the probability that the model scores a randomly chosen real planet higher than a randomly chosen false positive. 0.5 is chance, 1.0 is perfect ranking. It is not the share of correct classifications." },
  { term: "SDE", def: "Signal Detection Efficiency. How clearly a transit signal stands out from noise. SDE > 50 is a strong detection, > 100 is exceptional." },
  { term: "TESS", def: "Transiting Exoplanet Survey Satellite — NASA's space telescope launched 2018, surveys the sky for transiting exoplanets." },
  { term: "TOI", def: "TESS Object of Interest — a star identified by NASA as potentially hosting a planet based on TESS data." },
  { term: "TLS", def: "Transit Least Squares — a statistical algorithm that searches light curves for the characteristic U-shaped dip of a planetary transit." },
  { term: "XGBoost", def: "A machine learning algorithm (eXtreme Gradient Boosting). Excellent at pattern recognition in structured data like our transit features." },
  { term: "Recall", def: "The share of real planets in a test set that the model flags. A recall of 0.92 means 92 of every 100 planets in that set are flagged." },
  { term: "Precision", def: "The share of flagged signals that are real planets. A precision of 0.88 means about 88 of every 100 flagged signals in that set are planets." },
  { term: "Transit", def: "When a planet passes in front of its star, blocking a tiny fraction of the starlight — creating a brief, repeating dip in brightness." },
  { term: "Light Curve", def: "A chart showing a star's brightness over time. The 'dip' in a light curve is the signature of a transiting planet." },
  { term: "False Positive", def: "A signal that looks like a planet but isn't — could be a binary star, background noise, or instrument artifacts." },
  { term: "ML Score", def: "Our model's confidence that a candidate is a real planet (0.0 to 1.0). Higher = more likely a real planet." },
  { term: "M-Dwarf", def: "Small, cool red stars (2700-3600K). Ideal for finding Earth-sized planets because transits create deeper dips relative to the star's small size." },
  { term: "ExoMiner", def: "NASA JPL's deep learning classifier — the gold standard for transit vetting. Uses pixel-level data and 20+ diagnostic signals." },
  { term: "TLS", def: "Transit Least Squares — an algorithm that searches light curves for the characteristic U-shaped dip of a planetary transit, using a physically realistic model." },
  { term: "CTOI", def: "Community TOI — planet candidates discovered by independent researchers and submitted to NASA's ExoFOP platform for follow-up." },
];

const METRIC_TOOLTIPS: Record<string, string> = {
  "Validation AUC": "Probability that the model ranks a random known planet above a random known false positive. 0.5 is chance, 1.0 is perfect ranking.",
  "Recall": "Share of known planets in the validation set that the model flags at threshold 0.32.",
  "Precision": "Share of flagged objects in the validation set that are known planets.",
};

function AUCChart({ experiments }: { experiments: MLSummary["experiment_history"] }) {
  // Phase 1: experiments on original dataset (val_auc < 95)
  // Phase 2: extended dataset result (96.6%)
  // We separate them to show the story clearly
  const phase1 = experiments.filter(e => {
    const auc = e.val_auc < 2 ? e.val_auc * 100 : e.val_auc;
    return auc < 95;
  }).map(e => ({
    exp: e.experiment,
    phase1_auc: +(e.val_auc < 2 ? e.val_auc * 100 : e.val_auc).toFixed(1),
    note: e.note,
  }));

  const phase2 = experiments.filter(e => {
    const auc = e.val_auc < 2 ? e.val_auc * 100 : e.val_auc;
    return auc >= 95;
  });

  // Combine into one data array: phase1 has phase1_auc, the final point has extended_auc
  const lastPhase1Exp = phase1.length > 0 ? phase1[phase1.length - 1].exp : 38;
  const extendedExp = lastPhase1Exp + 2; // show extended result 2 steps later

  const data = [
    ...phase1,
    // Bridge point — shows gap
    { exp: lastPhase1Exp + 1, phase1_auc: null, extended_auc: null, note: "Dataset expansion" },
    // Extended dataset result
    { exp: extendedExp, phase1_auc: null, extended_auc: phase2.length > 0 ? +(phase2[phase2.length - 1].val_auc < 2 ? phase2[phase2.length - 1].val_auc * 100 : phase2[phase2.length - 1].val_auc).toFixed(1) : 96.6, note: "Extended dataset (2,392 targets)" },
  ];

  return (
    <>
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 16, right: 60, left: 0, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis
          dataKey="exp"
          stroke="#94a3b8"
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          label={{ value: "Experiment #", position: "insideBottom", offset: -8, fill: "#94a3b8", fontSize: 11 }}
        />
        <YAxis
          stroke="#94a3b8"
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          domain={[85, 100]}
          tickFormatter={(v) => `${Number(v).toFixed(0)}%`}
          label={{ value: "Validation AUC", angle: -90, position: "insideLeft", offset: 10, fill: "#94a3b8", fontSize: 11 }}
        />
        <Tooltip
          contentStyle={{ backgroundColor: "#12122a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 12 }}
          labelFormatter={(v) => `Experiment ${v}`}
          formatter={(v, name) => {
            if (v === null || v === undefined) return ["-", name];
            const label = name === "phase1_auc" ? "Phase 1 AUC" : "Extended Dataset AUC";
            return [`${Number(v).toFixed(1)}%`, label];
          }}
        />
        {/* Vertical separator */}
        <ReferenceLine x={lastPhase1Exp + 1} stroke="rgba(251,191,36,0.4)" strokeDasharray="4 3"
          label={{ value: "Dataset\nExpanded", fill: "rgba(251,191,36,0.6)", fontSize: 8, position: "insideTopRight" }}
        />
        {/* Phase 1 line */}
        <Line
          type="monotone" dataKey="phase1_auc"
          stroke="#22d3ee" strokeWidth={2}
          dot={{ r: 3, fill: "#22d3ee", stroke: "#0a0a1a", strokeWidth: 2 }}
          activeDot={{ r: 5, fill: "#6366f1" }}
          connectNulls={false}
          name="phase1_auc"
        />
        {/* Phase 2 — single dot, different color */}
        <Line
          type="monotone" dataKey="extended_auc"
          stroke="#f59e0b" strokeWidth={0}
          dot={{ r: 8, fill: "#f59e0b", stroke: "#0a0a1a", strokeWidth: 2 }}
          activeDot={{ r: 10, fill: "#f59e0b" }}
          connectNulls={false}
          name="extended_auc"
        />
      </LineChart>
    </ResponsiveContainer>
    {/* Two-phase explanation */}
    <div className="mt-5 grid sm:grid-cols-2 gap-4 text-xs">
      <div className="rounded-lg border border-space-cyan/20 bg-space-cyan/5 p-3">
        <div className="text-space-cyan font-semibold mb-1">Phase 1 — Algorithm Optimization</div>
        <div className="text-space-text-dim leading-relaxed">
          40 experiments on 1,693 training targets: feature engineering, model types, hyperparameters.
          Validation AUC levelled off at about 0.93.
        </div>
      </div>
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
        <div className="text-amber-400 font-semibold mb-1">Phase 2 — Extended Dataset (+41%)</div>
        <div className="text-space-text-dim leading-relaxed">
          Dataset expanded to 2,392 targets via NASA S3. Same model type, more training data.
          Validation AUC rose to <span className="text-amber-400 font-semibold">0.966</span>. Later tests showed that this figure did not carry over to stars outside the training catalogue.
        </div>
      </div>
    </div>
    </>
  );
}

// - Main Page -

type SortKey = "ml_score" | "tls_sde";

export default function MLDiscoveriesPage() {
  const [data, setData] = useState<MLSummary>(FALLBACK);
  const [sortBy, setSortBy] = useState<SortKey>("tls_sde");

  useEffect(() => {
    fetch("/data/ml-summary.json")
      .then((r) => { if (r.ok) return r.json(); throw new Error("not found"); })
      .then((d: MLSummary) => setData(d))
      .catch(() => {});
  }, []);

  const m = data.model;
  const inf = data.inference_summary;
  const candidates = data.top_candidates ?? [];
  const isRunning = data.status === "discovery_running";

  // Sort candidates
  const sorted = [...candidates].sort((a, b) => {
    if (sortBy === "ml_score") return b.ml_score - a.ml_score;
    const aVal = a.tls_sde ?? -1;
    const bVal = b.tls_sde ?? -1;
    return bVal - aVal;
  });

  // Find highlights
  const topSignal = [...candidates].sort((a, b) => (b.tls_sde ?? 0) - (a.tls_sde ?? 0))[0];
  const topConfidence = [...candidates].sort((a, b) => b.ml_score - a.ml_score)[0];

  return (
    <div className="min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16 sm:space-y-24">

        {/* - A) Hero - */}
        <motion.section
          initial="hidden" animate="visible" variants={stagger}
          className="text-center space-y-6 pt-8"
        >
          <motion.div variants={fadeUp} custom={0} className="space-y-2">
            <div className="text-xs text-space-text-dim font-mono">
              <Link href="/exohunter/ml" className="text-space-accent hover:text-space-cyan transition-colors">ExoHunter</Link>
              <span className="mx-2 text-space-border">/</span>
              <span className="text-space-text">ML Hunter</span>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-space-accent/30 bg-space-accent/10 text-space-accent text-xs font-medium">
              <Brain className="h-3.5 w-3.5" />
              Machine Intelligence
            </div>
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border border-space-success/40 bg-space-success/10 text-space-success text-xs font-medium ${isRunning ? "animate-pulse" : ""}`}>
              <Telescope className="h-3 w-3" />
              {isRunning ? "Phase 3: Discovery — Blind Search Running" : "v1 prototype · record of March 2026"}
            </div>
          </motion.div>

          <motion.h1 variants={fadeUp} custom={1}
            className="text-3xl sm:text-5xl font-bold bg-gradient-to-r from-space-accent via-space-cyan to-space-accent bg-clip-text text-transparent leading-tight"
          >
            Hunting New Exoplanets with Machine Learning
          </motion.h1>

          <motion.p variants={fadeUp} custom={2}
            className="text-space-text-dim text-base sm:text-lg max-w-2xl mx-auto leading-relaxed"
          >
            The first machine-learning prototype of an open search for exoplanets in NASA TESS data.
            {` After ${m.total_experiments} training experiments it scored ${data.pipeline.candidate_pool.toLocaleString()} unclassified TESS Planet Candidates.`}
          </motion.p>

          <motion.div variants={fadeUp} custom={3}
            className="flex justify-center gap-12 pt-4"
          >
            <GlowingStat value={`${m.total_experiments}`} label="Experiments" color="accent" />
            <GlowingStat value={data.pipeline.candidate_pool.toLocaleString()} label="Candidates Scored" color="cyan" />
            <GlowingStat value="0" label="Planets Confirmed" color="green" />
          </motion.div>
        </motion.section>

        {/* - Status note (December 2026) - */}
        <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 text-sm text-space-text-dim leading-relaxed space-y-2">
          <div className="font-semibold text-amber-400">Status, December 2026</div>
          <p>
            This page records the v1 prototype as it stood in March 2026. The next steps it planned
            (an ExoMiner check of every candidate, submission to ExoFOP, a methods paper) were not
            carried out in this form. A later injection-recovery test showed that the March search
            could not have found most real planets. No planet has been confirmed.
          </p>
          <p>
            The current state of the search, including its negative results, is documented in{" "}
            <a
              href="https://github.com/Nearik42/exoplanet-search-tess"
              className="text-space-cyan hover:underline"
            >
              exoplanet-search-tess
            </a>
            .
          </p>
        </section>

        {/* - B) Pipeline Story - */}
        <motion.section
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="space-y-6"
        >
          <motion.h2 variants={fadeUp} custom={0} className="text-xl sm:text-2xl font-bold text-space-text">
            How It Works
          </motion.h2>

          {/* Desktop: 3-column grid */}
          <div className="hidden lg:grid lg:grid-cols-3 gap-5">
            {PIPELINE_STEPS.map((step, i) => {
              const Icon = PIPELINE_ICONS[i];
              return (
                <motion.div key={step.name} variants={fadeUp} custom={i + 1} className="flex items-start">
                  <ExpandableCard
                    title={
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-lg bg-space-accent/15 flex items-center justify-center shrink-0">
                          <Icon className="h-4.5 w-4.5 text-space-cyan" />
                        </div>
                        <span className="text-sm font-semibold text-space-text">{step.name}</span>
                      </div>
                    }
                    detail={step.detail}
                  >
                    {step.desc}
                  </ExpandableCard>
                  {i < PIPELINE_STEPS.length - 1 && (
                    <div className="flex items-center h-9 px-1 shrink-0 mt-5">
                      <div className="w-4 h-px bg-space-accent/40" />
                      <div className="w-0 h-0 border-t-[4px] border-b-[4px] border-l-[6px] border-transparent border-l-space-accent/40" />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Mobile: vertical flow */}
          <div className="lg:hidden space-y-3">
            {PIPELINE_STEPS.map((step, i) => {
              const Icon = PIPELINE_ICONS[i];
              return (
                <motion.div key={step.name} variants={fadeUp} custom={i + 1}>
                  <ExpandableCard
                    title={
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-space-accent/15 flex items-center justify-center shrink-0">
                          <Icon className="h-5 w-5 text-space-cyan" />
                        </div>
                        <span className="font-semibold text-space-text">{step.name}</span>
                      </div>
                    }
                    detail={step.detail}
                  >
                    {step.desc}
                  </ExpandableCard>
                  {i < PIPELINE_STEPS.length - 1 && (
                    <div className="flex justify-center py-1">
                      <div className="w-px h-4 bg-space-accent/30" />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </motion.section>


        {/* - B2) Research Journey Timeline - */}
        <motion.section
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="space-y-6"
        >
          <motion.h2 variants={fadeUp} custom={0} className="text-xl sm:text-2xl font-bold text-space-text">
            The Research Journey
          </motion.h2>
          <motion.p variants={fadeUp} custom={1} className="text-space-text-dim text-sm leading-relaxed">
            The first three days of the prototype, 14 to 16 March 2026. AUC values here are validation AUC on known TESS objects.
          </motion.p>
          <motion.div variants={fadeUp} custom={2} className="relative pl-6 space-y-4 border-l-2 border-space-accent/30">
            {[
              { date: "Mar 14", title: "First Training", desc: "Baseline model: 0.882 AUC on 1,693 targets", color: "text-space-text-dim" },
              { date: "Mar 14", title: "Crowding feature", desc: "The CROWDSAP value from the FITS header adds 0.040 AUC, the largest single gain", color: "text-space-cyan" },
              { date: "Mar 14", title: "Experiment loop", desc: "An AI agent runs 40 experiments. Feature engineering levels off at 0.929 AUC", color: "text-space-accent" },
              { date: "Mar 15", title: "Extended dataset", desc: "2,441 targets (41 % more data). AUC 0.966", color: "text-space-success" },
              { date: "Mar 15", title: "CNN attempt", desc: "A small CNN reaches 0.625 AUC; too few samples. XGBoost is kept.", color: "text-space-danger" },
              { date: "Mar 16", title: "ExoMiner comparison", desc: "NASA's classifier scores our top candidates near 0. Correlation between the two models: 8.3 %.", color: "text-amber-400" },
              { date: "Mar 16", title: "Physics features", desc: "depth_vs_jupiter and duration_ratio, the first features with a physical difference between planets and false positives", color: "text-space-cyan" },
              { date: "Mar 16", title: "Switch to a blind search", desc: "From re-classifying known candidates to searching M-dwarf stars without known candidates", color: "text-space-success font-semibold" },
            ].map((item, i) => (
              <div key={i} className="relative">
                <div className="absolute -left-[29px] top-1 w-3 h-3 rounded-full bg-space-surface border-2 border-space-accent/50" />
                <div className="text-xs text-space-text-dim/60 font-mono">{item.date}</div>
                <div className={`text-sm font-medium ${item.color}`}>{item.title}</div>
                <div className="text-xs text-space-text-dim leading-relaxed">{item.desc}</div>
              </div>
            ))}
          </motion.div>
        </motion.section>

        {/* - C) Model Performance - */}
        <motion.section
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="space-y-6"
        >
          <motion.h2 variants={fadeUp} custom={0} className="text-xl sm:text-2xl font-bold text-space-text">
            Model Performance
          </motion.h2>
          <motion.p variants={fadeUp} custom={0} className="text-space-text-dim text-sm leading-relaxed">
            v1 prototype, March 2026. Measured on known TESS Objects of Interest (confirmed planets
            against false positives) from the same catalogue as the training data. These figures say
            nothing about how well the model finds new planets; the tests described under
            &quot;What Happened Next&quot; showed that it did not.
          </motion.p>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Left: stat cards */}
            <motion.div variants={fadeUp} custom={1} className="grid grid-cols-2 gap-4">
              {[
                { value: asFraction(m.final_val_auc).toFixed(3), label: "Validation AUC", icon: Activity, color: "cyan" },
                { value: asFraction(m.recall).toFixed(3), label: "Recall", icon: Target, color: "green" },
                { value: asFraction(m.precision).toFixed(3), label: "Precision", icon: FlaskConical, color: "accent" },
                { value: String(m.total_experiments), label: "Experiments", icon: Zap, color: "cyan" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-space-surface/60 border border-space-border rounded-xl p-4 flex flex-col items-center gap-2 text-center"
                >
                  <stat.icon className="h-5 w-5 text-space-text-dim" />
                  <div className={`text-2xl sm:text-3xl font-mono font-bold ${
                    stat.color === "cyan" ? "text-space-cyan" :
                    stat.color === "green" ? "text-space-success" : "text-space-accent"
                  }`}>
                    {stat.value}
                  </div>
                  <div className="text-space-text-dim text-xs">
                    {stat.label}
                    {METRIC_TOOLTIPS[stat.label] && <InfoTooltip text={METRIC_TOOLTIPS[stat.label]} />}
                  </div>
                </div>
              ))}
            </motion.div>

            {/* Right: AUC chart */}
            <motion.div variants={fadeUp} custom={2}
              className="bg-space-surface/60 border border-space-border rounded-xl p-4"
            >
              <h3 className="text-sm font-semibold text-space-text mb-3">Experiment Journey</h3>
              <AUCChart experiments={data.experiment_history} />
            </motion.div>
          </div>

          {/* What is AUC? */}
          <motion.div variants={fadeUp} custom={3}>
            <ExpandableCard
              title={<span className="text-sm font-semibold text-space-text">What is AUC?</span>}
              detail="AUC is the area under the ROC curve, which plots the true-positive rate against the false-positive rate over all thresholds. It does not depend on the chosen threshold and is not the share of correct classifications. A high AUC on objects from the training catalogue does not show that a model will find planets around other stars: there the mix of signals and the noise are different."
            >
              AUC is the probability that the model scores a randomly chosen known planet higher than a
              randomly chosen false positive. 0.5 is chance, 1.0 is perfect ranking. The v1 model reached
              0.966 on known objects from its training catalogue.
            </ExpandableCard>
          </motion.div>
        </motion.section>


        {/* - C2) ExoMiner Validation - */}
        <motion.section
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="space-y-6"
        >
          <motion.h2 variants={fadeUp} custom={0} className="text-xl sm:text-2xl font-bold text-space-text">
            Comparison with NASA&apos;s ExoMiner
          </motion.h2>
          <motion.div variants={fadeUp} custom={1} className="grid sm:grid-cols-2 gap-4">
            <div className="bg-space-surface/60 border border-space-border rounded-xl p-5 space-y-3">
              <div className="text-sm font-semibold text-space-text">What is ExoMiner?</div>
              <div className="text-xs text-space-text-dim leading-relaxed">
                ExoMiner is NASA JPL&apos;s deep learning classifier — the gold standard for transit vetting.
                It uses centroid shifts, pixel-level difference images, and 20+ diagnostic signals that go far beyond
                light curve analysis alone. It has validated 301+ new exoplanets.
              </div>
            </div>
            <div className="bg-space-surface/60 border border-amber-500/20 rounded-xl p-5 space-y-3">
              <div className="text-sm font-semibold text-amber-400">Our Comparison</div>
              <div className="text-xs text-space-text-dim leading-relaxed">
                We ran ExoMiner on 2,228 Planet Candidates alongside our model. The correlation was just 8.3% —
                because ExoMiner sees spatial information we can&apos;t access. This taught us where our model&apos;s
                blind spots are and led to our pivot toward discovery.
              </div>
            </div>
          </motion.div>
          <motion.div variants={fadeUp} custom={2}
            className="bg-gradient-to-r from-space-accent/5 to-space-cyan/5 border border-space-accent/20 rounded-xl p-5"
          >
            <div className="text-sm text-space-text leading-relaxed">
              <span className="text-space-cyan font-medium">The plan at the time:</span>{" "}
              run every candidate from the blind M-Dwarf search through ExoMiner before any submission.
              That step was not carried out; see the status note at the top of this page.
            </div>
          </motion.div>
        </motion.section>

        {/* - D) Threshold Decision - */}
        <motion.section
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="space-y-6"
        >
          <motion.h2 variants={fadeUp} custom={0} className="text-xl sm:text-2xl font-bold text-space-text">
            The Threshold Decision
          </motion.h2>

          <motion.div variants={fadeUp} custom={1}
            className="bg-space-surface/60 border border-space-border rounded-xl p-6 space-y-5"
          >
            <p className="text-space-text-dim text-sm leading-relaxed">
              A model doesn&apos;t just say &quot;planet&quot; or &quot;not planet&quot; - it outputs a probability.
              The <span className="text-space-text font-medium">threshold</span> is where we draw the line.
            </p>

            <div className="space-y-4">
              {/* Standard threshold */}
              <div className="relative">
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-space-text-dim">Threshold 0.50 <span className="text-space-text-dim/60">(standard)</span></span>
                  <span className="text-space-text-dim font-mono text-xs">Recall 0.86</span>
                </div>
                <div className="h-3 rounded-full bg-space-surface-light overflow-hidden">
                  <div className="h-full rounded-full bg-space-text-dim/40" style={{ width: "86%" }} />
                </div>
                <div className="text-xs text-space-danger/70 mt-1">Misses 14 % of the known planets in the validation set</div>
              </div>

              {/* Our threshold */}
              <div className="relative">
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-space-cyan font-medium">Threshold 0.32 <span className="text-space-cyan/60">(our choice)</span></span>
                  <span className="text-space-cyan font-mono text-xs">Recall 0.92</span>
                </div>
                <div className="h-3 rounded-full bg-space-surface-light overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-space-accent to-space-cyan" style={{ width: "92.1%" }} />
                </div>
                <div className="text-xs text-space-success/70 mt-1">Misses 7.9 % of the known planets in the validation set</div>
              </div>
            </div>

            <div className="border-t border-space-border/50 pt-4">
              <p className="text-space-text text-sm leading-relaxed">
                <span className="text-space-cyan font-medium">Why lower?</span>{" "}
                In planet hunting, missing a real signal is worse than investigating a false one.
                A false positive costs follow-up time; a missed planet is not looked at again.
                The threshold was therefore set for recall.
              </p>
            </div>
          </motion.div>
        </motion.section>

        {/* - D2) Inference Results - */}
        {inf && (
          <motion.section
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
            variants={stagger}
            className="space-y-6"
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-xl sm:text-2xl font-bold text-space-text">
              Inference Results
            </motion.h2>
            <motion.p variants={fadeUp} custom={0} className="text-space-text-dim text-sm leading-relaxed">
              We applied the trained model to {inf.total_pc_scored.toLocaleString()} unclassified Planet Candidates,
              then checked the top 50 with Transit Least Squares (TLS), an independent transit search. None of them has been confirmed as a planet.
            </motion.p>

            {/* Stats row */}
            <motion.div variants={fadeUp} custom={1} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <GlowingStatCard
                value={inf.total_pc_scored.toLocaleString()}
                label="Candidates Scored"
                color="accent"
              />
              <GlowingStatCard
                value={`${inf.predicted_planets} (${Math.round(inf.predicted_planets / inf.total_pc_scored * 100)}%)`}
                label="Above Threshold"
                color="cyan"
              />
              <GlowingStatCard
                value={String(inf.tls_strong_sde50)}
                label="Strong Signals (SDE ≥ 50)"
                color="green"
              />
              <GlowingStatCard
                value={String(inf.tls_exceptional_sde100)}
                label="Exceptional (SDE ≥ 100)"
                color="gold"
              />
            </motion.div>

            {/* Key findings */}
            {topSignal && topConfidence && (
              <motion.div variants={fadeUp} custom={2} className="grid sm:grid-cols-2 gap-4">
                <div className="bg-space-surface/60 border border-amber-500/20 rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="h-5 w-5 text-amber-400" />
                    <span className="text-sm font-semibold text-amber-400">Top Signal</span>
                  </div>
                  <div className="text-lg font-mono font-bold text-space-text mb-2">TOI {topSignal.toi}</div>
                  <div className="space-y-1 text-xs text-space-text-dim">
                    <div>ML Score: <span className="text-space-success font-mono">{topSignal.ml_score.toFixed(3)}</span></div>
                    <div>Transit Signal: <span className="text-amber-400 font-mono">SDE {topSignal.tls_sde?.toFixed(1)}</span></div>
                    <div>Period: <span className="font-mono">{topSignal.period_days?.toFixed(3)}d</span></div>
                  </div>
                  <div className="mt-3 text-xs text-space-text-dim/80 italic">
                    Strongest transit signal in our analysis
                  </div>
                </div>

                <div className="bg-space-surface/60 border border-space-cyan/20 rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Star className="h-5 w-5 text-space-cyan" />
                    <span className="text-sm font-semibold text-space-cyan">Highest ML Confidence</span>
                  </div>
                  <div className="text-lg font-mono font-bold text-space-text mb-2">TOI {topConfidence.toi}</div>
                  <div className="space-y-1 text-xs text-space-text-dim">
                    <div>ML Score: <span className="text-space-success font-mono">{topConfidence.ml_score.toFixed(3)}</span></div>
                    <div>Transit Signal: <span className="text-space-cyan font-mono">SDE {topConfidence.tls_sde?.toFixed(1)}</span></div>
                    <div>Period: <span className="font-mono">{topConfidence.period_days?.toFixed(3)}d</span></div>
                  </div>
                  <div className="mt-3 text-xs text-space-text-dim/80 italic">
                    Highest ML confidence in our dataset
                  </div>
                </div>
              </motion.div>
            )}
          </motion.section>
        )}

        {/* - E) Discovery Pipeline Status - */}
        {data.status === "discovery_running" ? (
          <motion.section
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
            variants={stagger}
            className="space-y-6"
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-xl sm:text-2xl font-bold text-space-text">
              Discovery Pipeline Status
            </motion.h2>
            <motion.div variants={fadeUp} custom={1}
              className="bg-space-surface/60 border border-space-success/20 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-space-success animate-pulse" />
                <span className="text-space-success font-medium">Blind Search Running</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-2xl font-mono font-bold text-space-cyan">19,711</div>
                  <div className="text-xs text-space-text-dim">M-Dwarf Targets</div>
                </div>
                <div>
                  <div className="text-2xl font-mono font-bold text-space-accent">TLS</div>
                  <div className="text-xs text-space-text-dim">Transit Search Active</div>
                </div>
              </div>
              <div className="text-xs text-space-text-dim leading-relaxed border-t border-space-border/50 pt-3">
                The pipeline is searching 19,711 M-Dwarf stars that have never been individually analyzed for transiting planets.
                Using Transit Least Squares on 6 CPU cores.
              </div>
            </motion.div>
          </motion.section>
        ) : candidates.length > 0 && (
          <motion.section
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
            variants={stagger}
            className="space-y-6"
          >
            <motion.div variants={fadeUp} custom={0} className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-bold text-space-text">
                Top {candidates.length} Candidates
              </h2>
              <button
                onClick={() => setSortBy(sortBy === "tls_sde" ? "ml_score" : "tls_sde")}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-space-border bg-space-surface/40 text-space-text-dim hover:border-space-accent/30 transition-colors"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                Sort by {sortBy === "tls_sde" ? "Signal (SDE)" : "ML Score"}
              </button>
            </motion.div>

            <motion.div variants={fadeUp} custom={1} className="space-y-1">
              {/* Table header */}
              <div className="hidden sm:grid sm:grid-cols-[1fr_90px_100px_80px_80px] gap-3 px-4 py-2 text-xs text-space-text-dim font-medium">
                <span>TOI <InfoTooltip text="TESS Object of Interest — a star flagged by NASA as potentially hosting a transiting planet." /></span>
                <span className="text-right">ML Score <InfoTooltip text="How confident our model is that this is a real planet (0.0 to 1.0). Threshold: 0.32." /></span>
                <span className="text-right">Signal (SDE) <InfoTooltip text="Signal Detection Efficiency — measures how clearly a transit signal stands out from noise. SDE ≥ 50 is strong, ≥ 100 is exceptional." /></span>
                <span className="text-right">Period</span>
                <span className="text-right">Quality</span>
              </div>

              {/* Rows */}
              {sorted.map((cand) => (
                <div key={cand.toi} className="grid sm:grid-cols-[1fr_90px_100px_80px_80px] gap-3 px-4 py-2.5 rounded-lg bg-space-surface/40 border border-space-border/50 text-xs items-center hover:border-space-accent/20 transition-colors">
                  <span className="text-space-cyan font-mono font-medium">TOI {cand.toi}</span>
                  <span className="text-right font-mono text-space-success">{cand.ml_score.toFixed(3)}</span>
                  <span className={`text-right font-mono ${
                    (cand.tls_sde ?? 0) >= 100 ? "text-amber-400 font-semibold" :
                    (cand.tls_sde ?? 0) >= 50 ? "text-space-success" : "text-space-text-dim"
                  }`}>
                    {cand.tls_sde?.toFixed(1) ?? "—"}
                  </span>
                  <span className="text-right font-mono text-space-text-dim">
                    {cand.period_days ? `${cand.period_days.toFixed(2)}d` : "—"}
                  </span>
                  <span className="text-right text-space-text-dim capitalize">
                    {cand.run_quality ?? "—"}
                  </span>
                </div>
              ))}
            </motion.div>

            {/* Explanation */}
            <motion.div variants={fadeUp} custom={2}
              className="bg-space-surface/60 border border-space-border rounded-xl p-5 text-sm text-space-text-dim leading-relaxed space-y-2"
            >
              <p>
                {inf ? inf.predicted_planets.toLocaleString() : "714"} candidates passed our ML classifier (threshold: {m.threshold.toFixed(2)}).
                We validated the top {inf ? inf.tls_analyzed : 50} by searching for transit signals using TLS.
              </p>
              <p>
                {inf ? inf.tls_strong_sde50 : 26} showed strong signals (SDE ≥ 50), {inf ? inf.tls_exceptional_sde100 : 4} showed
                exceptional signals (SDE ≥ 100). The remaining ~{inf ? (inf.predicted_planets - inf.tls_analyzed).toLocaleString() : "664"} candidates
                were not analysed further.
              </p>
            </motion.div>

            <motion.div variants={fadeUp} custom={3} className="pt-2">
              <Link
                href="/exohunter/toi-scout"
                className="inline-flex items-center gap-2 text-sm text-space-accent hover:text-space-cyan transition-colors"
              >
                <Telescope className="h-4 w-4" />
                Explore the full TOI catalog
                <ExternalLink className="h-3 w-3" />
              </Link>
            </motion.div>
          </motion.section>
        )}


        {/* - What\'s Next - */}
        <motion.section
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="space-y-6"
        >
          <motion.h2 variants={fadeUp} custom={0} className="text-xl sm:text-2xl font-bold text-space-text">
            What Happened Next
          </motion.h2>
          <motion.div variants={fadeUp} custom={1} className="grid sm:grid-cols-2 gap-4">
            {[
              { title: "Blind search", when: "March 2026", desc: "Candidates listed above, unvetted. None of them has been confirmed as a planet." },
              { title: "Injection-recovery test", when: "March 2026", desc: "720 synthetic transits injected into real light curves; 4 of 639 valid injections recovered. The search missed most planets it should have found." },
              { title: "Vetting classifier", when: "April to July 2026", desc: "Planets against eclipsing binaries on a real TESS holdout: ROC-AUC 0.94, recall at 95 % precision 0.52, below the preset bar." },
              { title: "Second transits of single-transit events", when: "Oct to Nov 2026", desc: "About 100 fainter stars with one published transit. No confirmed planet; analysis ongoing." },
            ].map((item, i) => (
              <motion.div key={i} variants={fadeUp} custom={i + 2}
                className="bg-space-surface/60 border border-space-border rounded-xl p-5"
              >
                <div className="text-xs text-space-text-dim mb-2">{item.when}</div>
                <div className="text-sm font-medium text-space-text mb-1">{item.title}</div>
                <div className="text-xs text-space-text-dim leading-relaxed">{item.desc}</div>
              </motion.div>
            ))}
          </motion.div>
        </motion.section>

        {/* - Glossary - */}
        <motion.section
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
        >
          <motion.div variants={fadeUp} custom={0}>
            <details className="bg-space-surface/40 border border-space-border rounded-xl p-5">
              <summary className="text-sm font-medium text-space-text cursor-pointer flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-space-text-dim" />
                Glossary — what do these terms mean?
              </summary>
              <div className="mt-4 grid sm:grid-cols-2 gap-3 text-xs">
                {GLOSSARY.map(({ term, def }) => (
                  <div key={term} className="border border-space-border/50 rounded-lg p-3">
                    <div className="text-space-cyan font-semibold mb-1">{term}</div>
                    <div className="text-space-text-dim leading-relaxed">{def}</div>
                  </div>
                ))}
              </div>
            </details>
          </motion.div>
        </motion.section>

        {/* - F) Contribute - */}
        <motion.section
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="space-y-6 pb-12"
        >
          <motion.div variants={fadeUp} custom={0}
            className="bg-gradient-to-br from-space-accent/10 to-space-cyan/10 border border-space-accent/20 rounded-xl p-6 sm:p-8 text-center space-y-4"
          >
            <Github className="h-10 w-10 text-space-text mx-auto" />
            <h3 className="text-lg sm:text-xl font-bold text-space-text">
              Source Code
            </h3>
            <p className="text-space-text-dim text-sm max-w-lg mx-auto leading-relaxed">
              The code of this site and of the research pipeline is public.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <a
                href="https://github.com/Nearik42/exoplanet-search-tess"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-space-surface border border-space-border text-space-text text-sm font-medium hover:border-space-accent/50 transition-colors"
              >
                <Github className="h-4 w-4" />
                Research pipeline on GitHub
              </a>
              <Link
                href="/exohunter/toi-scout"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-space-accent/15 border border-space-accent/30 text-space-accent text-sm font-medium hover:bg-space-accent/25 transition-colors"
              >
                <Telescope className="h-4 w-4" />
                Explore Candidates
              </Link>
            </div>
          </motion.div>
        </motion.section>
      </div>
    </div>
  );
}
