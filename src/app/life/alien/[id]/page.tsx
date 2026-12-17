"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronDown, ChevronUp, Dna, FlaskConical, Globe, Zap, Footprints, Eye, Brain, Sparkles, Star as StarIcon, Download, Share2, FileJson, Trash2, X } from "lucide-react";
import AlienCard from "@/components/life/AlienCard";
import { type AlienParams, alienSteps } from "@/data/life/alien-config";
import { THEME_MAP, ACCENT_BRIGHT, ACCENT_TEAL } from "@/data/life/themes";
import { deriveEnvironment, type EnvironmentConstraints } from "@/lib/life/environment-engine";
import { cleanDynamicText, formatWorldLabel, isArchiveWorld, isDynamicWorld, stripDynamicPrefix } from "@/lib/life/world-display";
import type { TraitCompatibility } from "@/lib/life/adaptation-engine";
import { calculatePlausibility } from "@/lib/life/alien-plausibility";
import { PlanetOrb } from "@/components/planets/PlanetOrb";
import type { Planet, PlanetType } from "@/lib/types";
import AlienDossierPanels, { type AlienScienceFeedback } from "@/components/life/AlienDossierPanels";
import { deriveHabitatNiche, type HabitatNiche } from "@/lib/life/habitat-niche";

/* ─── Types ────────────────────────────────────────────────────────────── */

interface AlienDetail {
  id: string;
  world: string;
  biochemistry: string;
  energy: string;
  complexity: string;
  locomotion: string;
  senses: string;
  plausibility: number;
  plausibility_label: string;
  image_filename: string | null;
  description: string | null;
  lore_name: string | null;
  lore_nickname: string | null;
  lore_summary: string | null;
  lore_habitat: string | null;
  lore_biology: string | null;
  lore_behavior: string | null;
  lore_fun_fact: string | null;
  environment_json: string | null;
  creature_spec_json: string | null;
  science_feedback_json: string | null;
  source_type: "generated" | "recovered";
  metadata_complete: number;
  generation_version: number;
  deleted_at: string | null;
  created_at: string;
}

interface CreatureSpecPayload {
  traitCompatibility?: TraitCompatibility[];
}

interface JwstMolecule { detected: boolean; confidence: string; note: string; }
interface JwstPlanet {
  id: string; name: string; hostname: string; key_finding: string;
  molecules: Record<string, JwstMolecule>; biosignature_relevant: boolean;
  observation_date: string | null; jwst_instruments: string[];
}

/* ─── Constants ────────────────────────────────────────────────────────── */

const TRAIT_COLORS: Record<string, string> = {
  carbon: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  silicon: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  ammonia: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  chemosynthesis: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  photosynthesis: "text-green-400 bg-green-500/10 border-green-500/20",
  radiation: "text-red-400 bg-red-500/10 border-red-500/20",
  thermal: "text-rose-400 bg-rose-500/10 border-rose-500/20",
  "single-cell": "text-slate-400 bg-slate-500/10 border-slate-500/20",
  colony: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  multicellular: "text-violet-400 bg-violet-500/10 border-violet-500/20",
  complex: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  swimming: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  crawling: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  floating: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  sessile: "text-stone-400 bg-stone-500/10 border-stone-500/20",
  chemoreception: "text-teal-400 bg-teal-500/10 border-teal-500/20",
  echolocation: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
  thermosensing: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  electroreception: "text-violet-400 bg-violet-500/10 border-violet-500/20",
};

const MOLECULE_PILL_COLORS: Record<string, string> = {
  H2O: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  CO2: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  CH4: "bg-green-500/20 text-green-300 border-green-500/30",
  SO2: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  DMS: "bg-pink-500/20 text-pink-300 border-pink-500/30",
  N2: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  CO: "bg-gray-500/20 text-gray-300 border-gray-500/30",
  Na: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  K: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  Fe: "bg-red-500/20 text-red-300 border-red-500/30",
  H2S: "bg-lime-500/20 text-lime-300 border-lime-500/30",
  VO: "bg-teal-500/20 text-teal-300 border-teal-500/30",
  Cr: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  TiO: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  SiO2: "bg-stone-500/20 text-stone-300 border-stone-500/30",
  NH3: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  O2: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  O3: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
};

const RADAR_EXPLANATIONS: Record<string, string> = {
  Biochemistry: "How well the organism's chemical basis (carbon, silicon, ammonia) matches the available elements and conditions on this world.",
  Energy: "Whether the chosen energy source (photosynthesis, chemosynthesis, radiation harvesting) is viable given the planet's light, heat, and chemical environment.",
  Structure: "How well the organism's complexity level (single cell → complex multicellular) fits the planet's gravity, pressure, and available energy.",
  Locomotion: "Whether the movement method (swimming, crawling, floating, sessile) makes sense for the planet's medium, gravity, and surface conditions.",
  Senses: "How appropriate the sensory system (chemoreception, echolocation, etc.) is for the world's atmosphere, light levels, and medium.",
};

const SOLAR_SYSTEM_WORLDS = ["europa", "enceladus", "titan", "mars", "ganymede"];

interface SolarBodyInfo {
  radius: string; mass: string; orbitalPeriod: string; eqTemp: string;
  discoveryYear: string; discoveryMethod: string; parentBody: string;
  planetType: PlanetType; tempK: number; radiusEarth: number;
  starType: string; starTemp: number; starRadius: number; starMass: number;
}

const SOLAR_SYSTEM_INFO: Record<string, SolarBodyInfo> = {
  europa: {
    radius: "0.245× Earth", mass: "0.008× Earth", orbitalPeriod: "3.55 days (around Jupiter)",
    eqTemp: "-160°C", discoveryYear: "1610", discoveryMethod: "Galilean telescope",
    parentBody: "Jupiter", planetType: "sub-earth", tempK: 110, radiusEarth: 0.245,
    starType: "G2V", starTemp: 5778, starRadius: 1, starMass: 1,
  },
  enceladus: {
    radius: "0.040× Earth", mass: "0.00002× Earth", orbitalPeriod: "1.37 days (around Saturn)",
    eqTemp: "-198°C", discoveryYear: "1789", discoveryMethod: "Telescope (William Herschel)",
    parentBody: "Saturn", planetType: "sub-earth", tempK: 75, radiusEarth: 0.04,
    starType: "G2V", starTemp: 5778, starRadius: 1, starMass: 1,
  },
  titan: {
    radius: "0.404× Earth", mass: "0.023× Earth", orbitalPeriod: "15.95 days (around Saturn)",
    eqTemp: "-179°C", discoveryYear: "1655", discoveryMethod: "Telescope (Christiaan Huygens)",
    parentBody: "Saturn", planetType: "sub-earth", tempK: 94, radiusEarth: 0.404,
    starType: "G2V", starTemp: 5778, starRadius: 1, starMass: 1,
  },
  mars: {
    radius: "0.532× Earth", mass: "0.107× Earth", orbitalPeriod: "687 days (around the Sun)",
    eqTemp: "-63°C", discoveryYear: "Ancient", discoveryMethod: "Naked eye",
    parentBody: "Sun", planetType: "sub-earth", tempK: 210, radiusEarth: 0.532,
    starType: "G2V", starTemp: 5778, starRadius: 1, starMass: 1,
  },
  ganymede: {
    radius: "0.413× Earth", mass: "0.025× Earth", orbitalPeriod: "7.15 days (around Jupiter)",
    eqTemp: "-163°C", discoveryYear: "1610", discoveryMethod: "Galilean telescope",
    parentBody: "Jupiter", planetType: "sub-earth", tempK: 110, radiusEarth: 0.413,
    starType: "G2V", starTemp: 5778, starRadius: 1, starMass: 1,
  },
};

const SPECTRAL_COLORS: Record<string, string> = {
  O: "text-blue-300", B: "text-blue-200", A: "text-cyan-200", F: "text-yellow-100",
  G: "text-yellow-300", K: "text-orange-400", M: "text-red-400", L: "text-red-600",
};

/* ─── Helpers ──────────────────────────────────────────────────────────── */

function parseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
}

function deriveScienceFeedbackFromTC(tc: TraitCompatibility[]): AlienScienceFeedback | null {
  if (tc.length === 0) return null;
  let cp = 0;
  for (const t of tc) { if (t.compatible === "unusual") cp += 1; if (t.compatible === "implausible") cp += 2; }
  const level: AlienScienceFeedback["level"] = cp >= 7 ? "highly-speculative" : cp >= 3 ? "speculative" : "grounded";
  const warnings = tc.filter(t => t.compatible === "unusual" || t.compatible === "implausible")
    .map(t => `${t.trait}: ${t.value} is ${t.compatible} (${t.explanation})`);
  const recommendations = tc.filter(t => t.compatible === "unusual" || t.compatible === "implausible")
    .map(t => ({ trait: t.trait, suggested: [t.adaptation], reason: "Derived from stored analysis." }));
  const summary = level === "grounded" ? "Mostly grounded organism design." :
    level === "speculative" ? "Partial conflicts with planetary constraints." :
    "Major conflicts with planetary constraints.";
  return { level, conflictPoints: cp, summary, warnings, recommendations, dynamicWorldType: null, hasJwstContext: false };
}

function computeRadarScores(params: AlienParams, traitCompat: TraitCompatibility[]): { label: string; value: number }[] {
  const cats = ["biochemistry", "energy", "complexity", "locomotion", "senses"];
  const labels: Record<string, string> = { biochemistry: "Biochemistry", energy: "Energy", complexity: "Structure", locomotion: "Locomotion", senses: "Senses" };
  return cats.map(cat => {
    const tc = traitCompat.find(t => t.trait === cat);
    if (tc) {
      const s: Record<string, number> = { ideal: 90, plausible: 70, unusual: 40, implausible: 15 };
      return { label: labels[cat], value: s[tc.compatible] ?? 50 };
    }
    const step = alienSteps.find(s => s.paramKey === cat);
    if (!step) return { label: labels[cat], value: 50 };
    const opt = step.options.find(o => o.id === params[cat as keyof AlienParams]);
    if (!opt) return { label: labels[cat], value: 50 };
    const mods = step.options.map(o => o.plausibilityModifier);
    const range = Math.max(...mods) - Math.min(...mods) || 1;
    return { label: labels[cat], value: Math.round(((opt.plausibilityModifier - Math.min(...mods)) / range) * 70 + 20) };
  });
}

function getSpectralColor(type: string | null): string {
  if (!type) return "text-gray-400";
  const letter = type.charAt(0).toUpperCase();
  return SPECTRAL_COLORS[letter] || "text-gray-400";
}

/* ─── Sub-components ───────────────────────────────────────────────────── */

function PlausibilityMeter({ score, label, unavailable = false }: { score: number; label: string; unavailable?: boolean }) {
  if (unavailable) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-space-text-dim">Scientific Plausibility</span>
          <span className="text-lg font-bold text-space-text-dim">N/A</span>
        </div>
        <div className="h-2.5 bg-space-bg rounded-full overflow-hidden">
          <div className="h-full bg-space-border rounded-full" style={{ width: "100%" }} />
        </div>
        <p className="text-xs text-space-text-dim">{label}</p>
      </div>
    );
  }
  const color = score >= 65 ? "bg-emerald-500" : score >= 45 ? "bg-amber-500" : "bg-red-500";
  const textColor = score >= 65 ? "text-emerald-400" : score >= 45 ? "text-amber-400" : "text-red-400";
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm text-space-text-dim">Scientific Plausibility</span>
        <span className={`text-xl font-bold ${textColor}`}>{score}%</span>
      </div>
      <div className="h-2.5 bg-space-bg rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-1000`} style={{ width: `${score}%` }} />
      </div>
      <p className={`text-xs ${textColor}`}>{label}</p>
    </div>
  );
}

function PlausibilityBreakdown({ params }: { params: AlienParams }) {
  const [open, setOpen] = useState(false);
  const result = calculatePlausibility(params);
  const catScores = alienSteps.filter(s => s.id !== "world").map(step => {
    const val = params[step.paramKey as keyof AlienParams] as string;
    const opt = step.options.find(o => o.id === val);
    const mod = opt?.plausibilityModifier ?? 0;
    const mods = step.options.map(o => o.plausibilityModifier);
    const range = Math.max(...mods) - Math.min(...mods) || 1;
    return { label: step.paramKey.charAt(0).toUpperCase() + step.paramKey.slice(1), pct: Math.round(((mod - Math.min(...mods)) / range) * 100), modifier: mod, value: val };
  });
  return (
    <div className="space-y-2">
      <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1.5 text-xs text-space-text-dim hover:text-space-accent transition-colors">
        Why this score? {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </button>
      {open && (
        <div className="space-y-3 pt-1 animate-in fade-in duration-200">
          <div className="space-y-1">{result.reasoning.map((line, i) => {
            const hasPlus = /\+\d/.test(line); const hasMinus = /: -\d/.test(line);
            return <p key={i} className={`text-[11px] font-mono ${hasPlus ? "text-emerald-400" : hasMinus ? "text-red-400" : "text-space-text-dim"}`}>{hasPlus ? "+" : hasMinus ? "−" : " "} {line}</p>;
          })}</div>
          <div className="space-y-2 pt-1 border-t border-space-border/50">
            <p className="text-[10px] uppercase tracking-wider text-space-text-dim pt-1">Category Scores</p>
            {catScores.map(cat => (
              <div key={cat.label} className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-space-text-dim">{cat.label}</span>
                  <span className="text-space-text capitalize">{cat.value.replace(/-/g, " ")}</span>
                </div>
                <div className="h-1.5 bg-space-bg rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-700 ${cat.pct >= 70 ? "bg-emerald-500" : cat.pct >= 40 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${cat.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PlausibilityRadar({ scores }: { scores: { label: string; value: number }[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const sz = 220;
    canvas.width = sz * dpr; canvas.height = sz * dpr;
    canvas.style.width = `${sz}px`; canvas.style.height = `${sz}px`;
    ctx.scale(dpr, dpr);
    const center = sz / 2, radius = sz / 2 - 32, n = scores.length;
    ctx.clearRect(0, 0, sz, sz);
    for (const level of [0.33, 0.66, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) { const a = (Math.PI * 2 * (i % n)) / n - Math.PI / 2; const x = center + Math.cos(a) * radius * level; const y = center + Math.sin(a) * radius * level; i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.closePath(); ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1; ctx.stroke();
    }
    for (let i = 0; i < n; i++) { const a = (Math.PI * 2 * i) / n - Math.PI / 2; ctx.beginPath(); ctx.moveTo(center, center); ctx.lineTo(center + Math.cos(a) * radius, center + Math.sin(a) * radius); ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.stroke(); }
    ctx.beginPath();
    for (let i = 0; i <= n; i++) { const idx = i % n; const a = (Math.PI * 2 * idx) / n - Math.PI / 2; const v = scores[idx].value / 100; const x = center + Math.cos(a) * radius * v; const y = center + Math.sin(a) * radius * v; i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.closePath(); ctx.fillStyle = "rgba(0, 245, 212, 0.12)"; ctx.fill(); ctx.strokeStyle = "rgba(0, 245, 212, 0.7)"; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < n; i++) { const a = (Math.PI * 2 * i) / n - Math.PI / 2; const v = scores[i].value / 100; ctx.beginPath(); ctx.arc(center + Math.cos(a) * radius * v, center + Math.sin(a) * radius * v, 3, 0, Math.PI * 2); ctx.fillStyle = ACCENT_TEAL; ctx.fill(); }
    ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.font = "10px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = 0; i < n; i++) { const a = (Math.PI * 2 * i) / n - Math.PI / 2; ctx.fillText(scores[i].label, center + Math.cos(a) * (radius + 20), center + Math.sin(a) * (radius + 20)); }
  }, [scores]);
  return <canvas ref={canvasRef} style={{ width: 220, height: 220 }} className="mx-auto" />;
}

function TraitCard({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Dna }) {
  const cc = TRAIT_COLORS[value] || "text-space-text-dim bg-space-bg border-space-border";
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${cc}`}>
      <Icon className="w-5 h-5 flex-shrink-0" />
      <div>
        <p className="text-[10px] uppercase tracking-wider opacity-60">{label}</p>
        <p className="text-sm font-semibold capitalize">{value.replace(/-/g, " ")}</p>
      </div>
    </div>
  );
}

function ExportModal({ open, onClose, imageApiUrl, alienParams, alien, displayName, displayNickname }: {
  open: boolean; onClose: () => void; imageApiUrl: string;
  alienParams: AlienParams; alien: AlienDetail; displayName: string; displayNickname: string | null;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="relative max-w-md w-full mx-4 bg-space-surface border border-space-border rounded-2xl p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-space-text flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-space-accent" /> Collectible Card
          </h3>
          <button type="button" onClick={onClose} className="text-space-text-dim hover:text-space-text"><X className="w-5 h-5" /></button>
        </div>
        <AlienCard
          imageUrl={imageApiUrl}
          params={alienParams}
          plausibilityScore={alien.plausibility}
          plausibilityLabel={alien.plausibility_label}
          loreName={displayName}
          loreNickname={displayNickname || undefined}
          loreSummary={cleanDynamicText(alien.lore_summary || alien.description || "")}
        />
        <p className="text-[11px] text-space-text-dim text-center">Right-click the card to save as image</p>
      </div>
    </div>
  );
}

/* ─── Main Page ────────────────────────────────────────────────────────── */

export default function AlienDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [alien, setAlien] = useState<AlienDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [planetData, setPlanetData] = useState<Planet | null>(null);
  const [jwstData, setJwstData] = useState<JwstPlanet | null>(null);
  const [showExport, setShowExport] = useState(false);

  useEffect(() => {
    fetch(`/api/life/aliens/${id}`).then(r => r.ok ? r.json() : null).then(d => { setAlien(d); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!alien) return;
    const cw = stripDynamicPrefix(alien.world);
    if (SOLAR_SYSTEM_WORLDS.includes(cw) || isArchiveWorld(alien.world) || alien.world === "unknown") return;
    const wn = formatWorldLabel(alien.world);
    fetch(`/api/planets?search=${encodeURIComponent(wn)}&limit=1`).then(r => r.ok ? r.json() : null).then(d => { if (d?.planets?.length > 0) setPlanetData(d.planets[0]); }).catch(() => {});
  }, [alien]);

  useEffect(() => {
    if (!alien) return;
    const cw = stripDynamicPrefix(alien.world);
    const wl = formatWorldLabel(alien.world).toLowerCase();
    fetch("/data/jwst-atmospheres.json").then(r => r.json()).then(d => { const m = d.planets.find((p: JwstPlanet) => p.id === cw || p.name.toLowerCase() === wl); if (m) setJwstData(m); }).catch(() => {});
  }, [alien]);

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Dna className="w-8 h-8 text-space-accent animate-pulse" /></div>;
  if (!alien) return <div className="text-center py-20"><p className="text-space-text-dim">Alien not found</p><Link href="/life/gallery" className="text-space-accent hover:underline mt-4 inline-block">← Back to Gallery</Link></div>;

  const cleanWorld = stripDynamicPrefix(alien.world);
  const worldName = formatWorldLabel(alien.world);
  const theme = THEME_MAP[alien.world] || (isDynamicWorld(alien.world) ? "cosmic" : "ocean");
  const accent = ACCENT_BRIGHT[theme];
  const isMetadataComplete = alien.metadata_complete === 1;
  const isRecovered = alien.source_type === "recovered" || !isMetadataComplete;
  const displayName = cleanDynamicText(alien.lore_name || `${worldName} Organism`);
  const displayNickname = alien.lore_nickname ? cleanDynamicText(alien.lore_nickname) : null;
  const environment = isMetadataComplete ? parseJson<EnvironmentConstraints>(alien.environment_json) || deriveEnvironment(alien.world) : null;
  const spec = parseJson<CreatureSpecPayload>(alien.creature_spec_json);
  const traitCompat = isMetadataComplete ? (spec?.traitCompatibility || []) : [];
  const scienceFeedback = parseJson<AlienScienceFeedback>(alien.science_feedback_json) || deriveScienceFeedbackFromTC(traitCompat);
  const lorePanels = alien.lore_summary ? {
    name: displayName, nickname: displayNickname || "",
    summary: cleanDynamicText(alien.lore_summary || alien.description || ""),
    habitat: cleanDynamicText(alien.lore_habitat || ""), biology: cleanDynamicText(alien.lore_biology || ""),
    behavior: cleanDynamicText(alien.lore_behavior || ""), funFact: cleanDynamicText(alien.lore_fun_fact || ""),
  } : null;
  const imageApiUrl = `/api/life/aliens/${alien.id}/image`;
  const alienParams: AlienParams = { world: alien.world, biochemistry: alien.biochemistry, energy: alien.energy, complexity: alien.complexity, locomotion: alien.locomotion, senses: alien.senses };
  const canLinkPlanet = !isDynamicWorld(alien.world) && !isArchiveWorld(alien.world) && alien.world !== "unknown";
  const isSolarSystem = SOLAR_SYSTEM_WORLDS.includes(cleanWorld);
  const solarInfo = isSolarSystem ? SOLAR_SYSTEM_INFO[cleanWorld] : null;
  const hasPlanetContext = !!planetData || !!solarInfo;
  const radarScores = isMetadataComplete ? computeRadarScores(alienParams, traitCompat) : [];

  // Star info
  const SUN_TEMP = 5778;
  const starName = isSolarSystem ? "Sun (Sol)" : planetData?.hostname ?? null;
  const spectralType = isSolarSystem ? "G2V" : planetData?.starType ?? null;
  const starTemp = isSolarSystem ? SUN_TEMP : planetData?.starTemp ?? null;
  const starRadius = isSolarSystem ? 1 : planetData?.starRadius ?? null;
  const starMass = isSolarSystem ? 1 : planetData?.starMass ?? null;
  const starDistance = isSolarSystem ? null : planetData?.distance != null ? Math.round(planetData.distance * 3.262) : null;
  const starLink = !isSolarSystem && planetData?.hostname ? `/star/${encodeURIComponent(planetData.hostname)}` : null;

  // Planet facts
  const orbType: PlanetType = planetData?.type ?? solarInfo?.planetType ?? "earth-like";
  const orbTemp = planetData?.temperature ?? solarInfo?.tempK ?? null;
  const orbRadius = planetData?.radius ?? solarInfo?.radiusEarth ?? null;

  const planetRows: { icon: string; label: string; value: string }[] = isSolarSystem && solarInfo ? [
    { icon: "📏", label: "Radius", value: solarInfo.radius },
    { icon: "⚖️", label: "Mass", value: solarInfo.mass },
    { icon: "🔄", label: "Orbital Period", value: solarInfo.orbitalPeriod },
    { icon: "🌡️", label: "Temperature", value: solarInfo.eqTemp },
    { icon: "🔭", label: "Discovered", value: solarInfo.discoveryYear },
    { icon: "🔍", label: "Method", value: solarInfo.discoveryMethod },
  ] : planetData ? [
    { icon: "📏", label: "Radius", value: planetData.radius != null ? `${planetData.radius.toFixed(2)}× Earth` : "Unknown" },
    { icon: "⚖️", label: "Mass", value: planetData.mass != null ? `${planetData.mass.toFixed(2)}× Earth` : "Unknown" },
    { icon: "🔄", label: "Orbital Period", value: planetData.period != null ? `${Math.round(planetData.period)} days` : "Unknown" },
    { icon: "🌡️", label: "Temperature", value: planetData.temperature != null ? `${Math.round(planetData.temperature - 273.15)}°C` : "Unknown" },
    { icon: "🔭", label: "Discovered", value: String(planetData.discoveryYear) },
    { icon: "🔍", label: "Method", value: planetData.discoveryMethod },
  ] : [];

  // Habitat Niche — bridges planet-level data to organism conditions
  const habitatNiche = isMetadataComplete ? deriveHabitatNiche(alien.world, {
    biochemistry: alien.biochemistry, energy: alien.energy, complexity: alien.complexity,
    locomotion: alien.locomotion, senses: alien.senses,
  }) : null;

  // Species type labels
  const complexityLabel = { "single-cell": "Unicellular", "colony": "Colonial", "multicellular": "Multicellular", "complex": "Complex Multicellular" }[alien.complexity] || alien.complexity;
  const biochemLabel = { "carbon": "Carbon-based", "silicon": "Silicon-based", "ammonia": "Ammonia-based" }[alien.biochemistry] || alien.biochemistry;
  const energyLabel = { "chemosynthesis": "Chemosynthetic", "photosynthesis": "Photosynthetic", "radiation": "Radiotrophic", "thermal": "Thermotrophic" }[alien.energy] || alien.energy;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <Link href="/life/gallery" className="inline-flex items-center gap-2 text-sm text-space-text-dim hover:text-space-text transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Gallery
      </Link>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 1: HERO — Image + Identity + Plausibility + Actions
          ═══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="relative aspect-square rounded-2xl overflow-hidden bg-space-surface border border-space-border">
          {alien.image_filename ? (
            <>
              {!imgLoaded && <div className="absolute inset-0 flex items-center justify-center"><Dna className="w-12 h-12 text-space-accent/30 animate-pulse" /></div>}
              <img src={imageApiUrl} alt={displayName} className={`w-full h-full object-cover transition-opacity duration-500 ${imgLoaded ? "opacity-100" : "opacity-0"}`} onLoad={() => setImgLoaded(true)} />
            </>
          ) : (
            <div className="flex items-center justify-center h-full"><Dna className="w-16 h-16 text-space-text-dim/20" /></div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-space-text">{displayName}</h1>
            {displayNickname && <p className="text-lg text-space-accent/70 italic mt-1">&ldquo;{displayNickname}&rdquo;</p>}
            <div className="flex items-center gap-2 flex-wrap mt-2">
              {canLinkPlanet ? (
                <Link href={`/planet/${alien.world}`} className="inline-flex items-center gap-1.5 text-xs text-space-text-dim hover:text-space-accent transition-colors"><Globe className="w-3.5 h-3.5" />Native to {worldName}</Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-space-text-dim"><Globe className="w-3.5 h-3.5" />{isArchiveWorld(alien.world) || alien.world === "unknown" ? `Archive (${worldName})` : `Native to ${worldName}`}</span>
              )}
              {jwstData && <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold">🔭 JWST Observed</span>}
            </div>
            {isRecovered && <p className="mt-2 text-xs text-amber-300/90">Recovered from legacy storage. Some metadata unavailable.</p>}
          </div>

          {/* Species Datasheet */}
          {isMetadataComplete && habitatNiche && (
            <div className="rounded-xl border border-space-border/50 bg-space-bg/30 p-3 space-y-2">
              <p className="text-[10px] uppercase tracking-wider text-space-text-dim">Species Datasheet</p>
              <div className="space-y-1 text-[12px]">
                <div className="flex gap-2">
                  <span className="text-space-text-dim w-24 shrink-0">Type</span>
                  <span className="text-space-text font-medium">{complexityLabel} {energyLabel} {biochemLabel}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-space-text-dim w-24 shrink-0">Est. Size</span>
                  <span className="text-space-text">{habitatNiche.estimatedSize}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-space-text-dim w-24 shrink-0">Habitat</span>
                  <span className="text-space-text">{habitatNiche.icon} {habitatNiche.name}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-space-text-dim w-24 shrink-0">Earth Analogue</span>
                  <span className="text-space-text italic">{habitatNiche.earthAnalogue}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-space-text-dim w-24 shrink-0">Survival</span>
                  <span className="text-space-text">{habitatNiche.survivalStrategy}</span>
                </div>
              </div>
            </div>
          )}

          <PlausibilityMeter score={alien.plausibility} label={alien.plausibility_label} unavailable={!isMetadataComplete} />
          {isMetadataComplete && <PlausibilityBreakdown params={alienParams} />}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2">
            {alien.image_filename && (
              <a href={imageApiUrl} download={`${displayName.replace(/\s+/g, "-").toLowerCase()}.png`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-space-accent text-space-bg hover:opacity-90 transition-opacity">
                <Download className="w-3.5 h-3.5" />Download PNG
              </a>
            )}
            {alien.image_filename && (
              <button type="button" onClick={() => setShowExport(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-space-accent/50 text-space-accent hover:bg-space-accent/10 transition-colors">
                <Sparkles className="w-3.5 h-3.5" />Export Card
              </button>
            )}
            <button type="button" onClick={async () => { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1400); }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-space-border text-space-text-dim hover:text-space-text transition-colors">
              <Share2 className="w-3.5 h-3.5" />{copied ? "Copied!" : "Share"}
            </button>
            <a href={`/api/life/aliens/${alien.id}/metadata`} download={`${displayName.replace(/\s+/g, "-").toLowerCase()}-metadata.json`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-space-border text-space-text-dim hover:text-space-text transition-colors">
              <FileJson className="w-3.5 h-3.5" />JSON
            </a>
            <button type="button" disabled={deleting} onClick={async () => {
              const token = window.prompt("Owner delete token:"); if (!token) return;
              if (!window.confirm("Delete this alien?")) return;
              setDeleteError(null); setDeleting(true);
              try { const res = await fetch(`/api/life/aliens/${alien.id}`, { method: "DELETE", headers: { "x-alien-delete-token": token } }); if (!res.ok) { const b = await res.json().catch(() => ({})); setDeleteError(b.error || "Failed."); return; } window.location.href = "/life/gallery"; } catch { setDeleteError("Network error."); } finally { setDeleting(false); }
            }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-500/50 text-rose-300 hover:text-rose-200 transition-colors disabled:opacity-50">
              <Trash2 className="w-3.5 h-3.5" />{deleting ? "..." : "Delete"}
            </button>
          </div>
          {deleteError && <p className="text-xs text-rose-300">{deleteError}</p>}

          {/* Trait grid */}
          {isMetadataComplete ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <TraitCard label="Biochemistry" value={alien.biochemistry} icon={FlaskConical} />
              <TraitCard label="Energy" value={alien.energy} icon={Zap} />
              <TraitCard label="Complexity" value={alien.complexity} icon={Brain} />
              <TraitCard label="Locomotion" value={alien.locomotion} icon={Footprints} />
              <TraitCard label="Senses" value={alien.senses} icon={Eye} />
            </div>
          ) : (
            <div className="rounded-xl border border-space-border bg-space-bg/50 p-3 text-xs text-space-text-dim">Trait metadata unavailable for this recovered entry.</div>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 2: WORLD CONTEXT — Planet + Environment + Star + JWST
          ═══════════════════════════════════════════════════════════════ */}
      {hasPlanetContext && (
        <div className="bg-space-surface border border-space-border rounded-xl p-6 space-y-6">
          <h2 className="text-lg font-semibold text-space-text flex items-center gap-2">
            <Globe className="w-5 h-5 text-space-accent" />
            World Context
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Planet Facts */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <PlanetOrb type={orbType} size={90} temperature={orbTemp} radius={orbRadius} context="detail" />
                <div>
                  <h3 className="text-base font-bold text-space-text">🪐 {worldName}</h3>
                  {isSolarSystem && solarInfo && <p className="text-xs text-space-text-dim">Moon of {solarInfo.parentBody}</p>}
                  {canLinkPlanet && <Link href={`/planet/${alien.world}`} className="text-xs text-space-accent hover:underline">View planet →</Link>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {planetRows.map(r => (
                  <div key={r.label} className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                    <div className="text-[10px] text-gray-500">{r.icon} {r.label}</div>
                    <div className="text-sm font-mono text-white">{r.value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Host Star */}
            {starName && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{
                    background: `radial-gradient(circle, ${spectralType?.charAt(0) === "M" ? "#ff6b6b" : spectralType?.charAt(0) === "K" ? "#ffa94d" : "#ffd43b"} 0%, transparent 70%)`,
                  }}>
                    <StarIcon className={`w-6 h-6 ${getSpectralColor(spectralType)}`} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-yellow-400">☀️ Host Star</h3>
                    {starLink ? (
                      <Link href={starLink} className="text-base font-bold text-space-text hover:text-space-accent transition-colors">{starName} →</Link>
                    ) : (
                      <p className="text-base font-bold text-space-text">{starName}</p>
                    )}
                    <p className={`text-xs font-mono ${getSpectralColor(spectralType)}`}>{spectralType || "Unknown"} · {starDistance ? `${starDistance} light-years` : "Our solar system"}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                    <div className="text-[10px] text-gray-500">🌡️ Temperature</div>
                    <div className="text-sm font-mono text-white">{starTemp ? `${Math.round(starTemp - 273)}°C` : "?"}</div>
                    {starTemp && <div className="text-[10px] font-mono text-gray-500">({starTemp.toLocaleString()}K)</div>}
                    {starTemp && !isSolarSystem && <div className="text-[11px] text-amber-400">{starTemp < SUN_TEMP ? `${SUN_TEMP - starTemp}K cooler than Sun (${Math.round(SUN_TEMP - 273)}°C)` : `${starTemp - SUN_TEMP}K hotter than Sun`}</div>}
                  </div>
                  <div className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                    <div className="text-[10px] text-gray-500">📏 Radius</div>
                    <div className="text-sm font-mono text-white">{starRadius != null ? `${starRadius}× Sun` : "?"}</div>
                    {starRadius != null && starRadius < 1 && <div className="text-[11px] text-space-text-dim">{(starRadius * 100).toFixed(0)}% of Sun</div>}
                  </div>
                  <div className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                    <div className="text-[10px] text-gray-500">⚖️ Mass</div>
                    <div className="text-sm font-mono text-white">{starMass != null ? `${starMass}× Sun` : "?"}</div>
                    {starMass != null && starMass < 1 && <div className="text-[11px] text-space-text-dim">{(starMass * 100).toFixed(0)}% of Sun</div>}
                  </div>
                  <div className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                    <div className="text-[10px] text-gray-500">⭐ Type</div>
                    <div className={`text-sm font-mono ${getSpectralColor(spectralType)}`}>{spectralType || "?"}</div>
                    <div className="text-[11px] text-space-text-dim">{spectralType?.startsWith("M") ? "Red Dwarf" : spectralType?.startsWith("K") ? "Orange Dwarf" : spectralType?.startsWith("G") ? "Yellow Dwarf (Sun-like)" : spectralType?.startsWith("F") ? "Yellow-White" : "Star"}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Environment + Habitat Niche — full width below Planet/Star */}
          {environment && (
            <div className="border-t border-space-border/30 pt-4 space-y-4">
              {habitatNiche && habitatNiche.id !== "generic-surface" && (
                <div className="rounded-xl p-4 space-y-2" style={{ background: `${accent}06`, border: `1px solid ${accent}15` }}>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{habitatNiche.icon}</span>
                    <h3 className="text-sm font-bold" style={{ color: accent }}>Habitat Niche: {habitatNiche.name}</h3>
                  </div>
                  <p className="text-sm text-gray-300 leading-relaxed">{habitatNiche.description}</p>
                  <div className="rounded-lg p-3 mt-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                    <p className="text-[11px] text-amber-300/80 flex items-start gap-2">
                      <span className="mt-0.5">⚠️</span>
                      <span><strong>Why conditions differ from planet averages:</strong> {habitatNiche.whyDifferent}</span>
                    </p>
                  </div>
                </div>
              )}
              <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: accent }}>🌡️ Organism Environment</h3>
              <AlienDossierPanels
                accent={accent}
                worldLabel={worldName}
                lore={null}
                traitCompat={[]}
                scienceFeedback={null}
                environment={environment}
              />
            </div>
          )}

          {/* JWST Section */}
          {jwstData && (
            <div className="border-t border-space-border/30 pt-4 space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">🔭</span>
                <h3 className="text-sm font-bold text-cyan-300 uppercase tracking-wider">JWST Atmospheric Data</h3>
                {jwstData.biosignature_relevant && <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">Biosignature Relevant</span>}
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">{jwstData.key_finding}</p>
              {Object.entries(jwstData.molecules).filter(([,m]) => m.detected).length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] uppercase tracking-wider text-gray-500">Detected Molecules</p>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(jwstData.molecules).filter(([,m]) => m.detected).map(([name, mol]) => (
                      <span key={name} className={`text-xs px-2 py-1 rounded-full border font-mono font-semibold ${MOLECULE_PILL_COLORS[name] || "bg-space-bg text-space-text-dim border-space-border"}`} title={mol.note}>
                        {name} <span className="text-[9px] opacity-60">({mol.confidence})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[11px] text-gray-500">Instruments: {jwstData.jwst_instruments.join(", ")}{jwstData.observation_date && ` · ${jwstData.observation_date}`}</p>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 3: SCIENTIFIC ASSESSMENT — Radar + Trait Compatibility
          ═══════════════════════════════════════════════════════════════ */}
      {isMetadataComplete && radarScores.length > 0 && (
        <div className="bg-space-surface border border-space-border rounded-xl p-6 space-y-6">
          <h2 className="text-lg font-semibold text-space-text flex items-center gap-2">
            <Brain className="w-5 h-5 text-space-accent" />
            Scientific Assessment
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Radar */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-space-text-dim">Plausibility Radar</h3>
              <PlausibilityRadar scores={radarScores} />
            </div>

            {/* Dimension explanations + bars */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-space-text-dim">Trait Analysis</h3>
              {radarScores.map(s => (
                <div key={s.label} className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-space-text font-semibold w-28">{s.label}</span>
                    <div className="flex-1 h-2 bg-space-bg rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${s.value >= 70 ? "bg-emerald-500" : s.value >= 40 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${s.value}%` }} />
                    </div>
                    <span className={`text-xs font-mono w-8 text-right ${s.value >= 70 ? "text-emerald-400" : s.value >= 40 ? "text-amber-400" : "text-red-400"}`}>{s.value}</span>
                  </div>
                  <p className="text-[11px] text-space-text-dim pl-[7.5rem]">{RADAR_EXPLANATIONS[s.label] || ""}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Science Feedback */}
          {scienceFeedback && (
            <div className="border-t border-space-border/30 pt-4 space-y-2">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded-full font-semibold" style={{
                  background: scienceFeedback.level === "grounded" ? "rgba(16,185,129,0.15)" : scienceFeedback.level === "speculative" ? "rgba(245,158,11,0.15)" : "rgba(239,68,68,0.15)",
                  color: scienceFeedback.level === "grounded" ? "#10b981" : scienceFeedback.level === "speculative" ? "#f59e0b" : "#ef4444",
                }}>{scienceFeedback.level}</span>
                <span className="text-gray-400">{scienceFeedback.conflictPoints} conflict points</span>
                {scienceFeedback.hasJwstContext && <span className="text-cyan-300">JWST context</span>}
              </div>
              <p className="text-sm text-gray-300">{scienceFeedback.summary}</p>
              {scienceFeedback.warnings.length > 0 && (
                <div className="space-y-1">{scienceFeedback.warnings.map((w, i) => <p key={i} className="text-[11px] text-amber-300/90">⚠️ {w}</p>)}</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SECTION 4: XENOBIOLOGY DOSSIER — Full Lore + Extended Info
          ═══════════════════════════════════════════════════════════════ */}
      <div className="bg-space-surface border border-space-border rounded-xl p-6 space-y-6">
        <h2 className="text-lg font-semibold text-space-text flex items-center gap-2">
          <Dna className="w-5 h-5 text-space-accent" />
          Xenobiology Dossier
        </h2>

        {lorePanels && (
          <div className="space-y-6">
            {/* Summary — prominently displayed */}
            <div className={`rounded-xl p-5 space-y-3 bg-[image:linear-gradient(135deg,var(--color-life-bg-secondary),${accent}08)]`} style={{ border: `1px solid ${accent}25` }}>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-bold" style={{ color: accent }}>{lorePanels.name}</h3>
                  {lorePanels.nickname && <p className="text-sm text-gray-400 italic">&ldquo;{lorePanels.nickname}&rdquo;</p>}
                </div>
                <span className="text-3xl">🧬</span>
              </div>
              <p className="text-[15px] text-gray-300 leading-relaxed">{lorePanels.summary}</p>
            </div>

            {/* Habitat + Biology — two columns on desktop */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {lorePanels.habitat && (
                <div className="rounded-xl p-4 space-y-2 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
                  <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: accent }}>
                    <Globe className="w-4 h-4" /> Habitat &amp; Ecology
                  </h3>
                  <p className="text-sm text-gray-300 leading-relaxed">{lorePanels.habitat}</p>
                </div>
              )}
              {lorePanels.biology && (
                <div className="rounded-xl p-4 space-y-2 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
                  <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: accent }}>
                    <FlaskConical className="w-4 h-4" /> Biology &amp; Anatomy
                  </h3>
                  <p className="text-sm text-gray-300 leading-relaxed">{lorePanels.biology}</p>
                </div>
              )}
            </div>

            {/* Behavior — full width */}
            {lorePanels.behavior && (
              <div className="rounded-xl p-4 space-y-2 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
                <h3 className="text-base font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: accent }}>
                  <Footprints className="w-4 h-4" /> Behavior &amp; Survival Strategies
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed">{lorePanels.behavior}</p>
              </div>
            )}

            {/* Fun Fact — accent highlight */}
            {lorePanels.funFact && (
              <div className="rounded-xl p-4 flex gap-3 items-start" style={{ background: `${accent}08`, border: `1px solid ${accent}20` }}>
                <span className="text-2xl mt-0.5">💡</span>
                <div>
                  <p className="text-xs uppercase tracking-wider font-bold mb-1" style={{ color: accent }}>Did You Know?</p>
                  <p className="text-sm text-gray-300 italic leading-relaxed">{lorePanels.funFact}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {!isMetadataComplete && <p className="text-xs text-amber-300/90">Archived entry. Full scientific data unavailable.</p>}
        {isMetadataComplete && traitCompat.filter(t => t.compatible === "unusual" || t.compatible === "implausible").length > 0 && (
          <p className="text-xs text-amber-300/90">{traitCompat.filter(t => t.compatible === "unusual" || t.compatible === "implausible").length} trait(s) flagged as unusual or implausible.</p>
        )}
      </div>

      {/* Export Modal */}
      <ExportModal
        open={showExport} onClose={() => setShowExport(false)}
        imageApiUrl={imageApiUrl} alienParams={alienParams} alien={alien}
        displayName={displayName} displayNickname={displayNickname}
      />
    </div>
  );
}
