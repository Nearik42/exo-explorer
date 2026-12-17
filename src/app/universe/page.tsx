"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { motion, useInView } from "framer-motion";
import { Telescope, Star, Orbit, ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import type { StarMapSystem } from "@/app/api/starmap/route";

const MilkyWayMapMini = dynamic(
  () => import("@/components/galaxy/MilkyWayMap").then(m => ({ default: m.MilkyWayMap })),
  { ssr: false }
);

// ─── Helpers ────────────────────────────────────────────────────────────────

const fmt = new Intl.NumberFormat("en-US");

function numberToWords(n: number): string {
  if (n >= 1_000_000_000) {
    const b = n / 1_000_000_000;
    const rounded = Math.round(b * 10) / 10;
    const word = rounded === 1 ? "One billion" : `${fmt.format(rounded)} billion`;
    return `${word} worlds`;
  }
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    const rounded = Math.round(m * 10) / 10;
    const word = rounded === 1 ? "One million" : `${fmt.format(rounded)} million`;
    return `${word} worlds`;
  }
  if (n >= 1_000) {
    const k = Math.round(n);
    return `${fmt.format(k)} worlds`;
  }
  return `${fmt.format(Math.round(n))} worlds`;
}

function useAnimatedCounter(end: number, duration: number = 1500, startOnView: boolean = true) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });
  const hasStarted = useRef(false);

  useEffect(() => {
    if (!startOnView || !isInView || hasStarted.current) return;
    hasStarted.current = true;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * end));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [isInView, end, duration, startOnView]);

  return { value, ref };
}

// ─── Section 1: Hero ────────────────────────────────────────────────────────

function HeroSection() {
  const c1 = useAnimatedCounter(6147);
  const c2 = useAnimatedCounter(4579);
  // For "~480 Billion" we animate to 480 and display with "Billion" suffix
  const c3 = useAnimatedCounter(480);

  const cards = [
    { ref: c1.ref, value: fmt.format(c1.value), icon: Telescope, color: "text-space-cyan", glow: "shadow-space-cyan/20", lines: ["Confirmed", "Exoplanets"] },
    { ref: c2.ref, value: fmt.format(c2.value), icon: Star, color: "text-purple-400", glow: "shadow-purple-400/20", lines: ["Star Systems", "With Planets"] },
    { ref: c3.ref, value: `~${c3.value} Billion`, icon: Orbit, color: "text-amber-400", glow: "shadow-amber-400/20", lines: ["Estimated Planets", "in Milky Way"], shimmer: true },
  ];

  return (
    <section className="relative py-20 sm:py-28 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {cards.map((card, i) => (
            <motion.div
              key={i}
              ref={card.ref}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15, duration: 0.6 }}
              className={`relative bg-space-surface rounded-2xl p-8 text-center border border-space-border hover:border-space-cyan/30 transition-all duration-300 hover:shadow-lg hover:${card.glow} overflow-hidden`}
            >
              {card.shimmer && (
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-400/5 to-transparent animate-shimmer" />
              )}
              <card.icon className={`h-8 w-8 mx-auto mb-4 ${card.color}`} />
              <div className={`text-3xl sm:text-4xl font-bold font-mono ${card.color} mb-2`}>
                {card.value}
              </div>
              {card.lines.map((line, j) => (
                <div key={j} className="text-space-text-dim text-sm">{line}</div>
              ))}
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="text-center text-xl sm:text-2xl italic text-space-text-dim mt-12 max-w-2xl mx-auto leading-relaxed"
        >
          &ldquo;We&apos;ve confirmed 6,147 planets. We&apos;ve barely looked.&rdquo;
        </motion.p>
      </div>
    </section>
  );
}

// ─── Section 2: Kepler Calculation ──────────────────────────────────────────

function KeplerCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isInView = useInView(canvasRef, { once: true, amount: 0.3 });
  const hasDrawn = useRef(false);

  useEffect(() => {
    if (!isInView || hasDrawn.current) return;
    hasDrawn.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.42;

    // Background
    ctx.fillStyle = "#050510";
    ctx.fillRect(0, 0, size, size);

    // Stars
    for (let i = 0; i < 300; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = Math.random() * 1.2;
      const alpha = 0.2 + Math.random() * 0.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fill();
    }

    // Full sky circle (faint)
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.02)";
    ctx.fill();

    // Kepler wedge — 0.25% of sky = ~0.9 degrees of a 360 circle
    // But for visibility, use a small but visible wedge
    const wedgeAngle = (105 / 41253) * Math.PI * 2; // true proportion
    // Make it at least visible: use 3x exaggeration for visual
    const visAngle = Math.max(wedgeAngle * 8, 0.04);
    const startAngle = -Math.PI / 2 - visAngle / 2;
    const endAngle = -Math.PI / 2 + visAngle / 2;

    // Glow behind wedge
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, "rgba(34, 211, 238, 0.15)");
    grad.addColorStop(1, "rgba(34, 211, 238, 0.02)");

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Wedge outline
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.strokeStyle = "rgba(34, 211, 238, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Label: "Kepler Field"
    const labelX = cx + Math.cos(-Math.PI / 2) * (radius * 0.55);
    const labelY = cy + Math.sin(-Math.PI / 2) * (radius * 0.55) - 15;

    // Arrow line
    ctx.beginPath();
    ctx.moveTo(labelX + 60, labelY + 4);
    ctx.lineTo(cx + 6, cy - radius * 0.3);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.5)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = "13px Inter, system-ui, sans-serif";
    ctx.fillStyle = "rgba(34, 211, 238, 0.9)";
    ctx.textAlign = "left";
    ctx.fillText("Kepler Field", labelX + 15, labelY + 8);
    ctx.font = "10px Inter, system-ui, sans-serif";
    ctx.fillStyle = "rgba(34, 211, 238, 0.6)";
    ctx.fillText("0.25% of sky", labelX + 15, labelY + 22);

    // Label: rest of sky
    ctx.font = "12px Inter, system-ui, sans-serif";
    ctx.fillStyle = "rgba(148, 163, 184, 0.5)";
    ctx.textAlign = "center";
    ctx.fillText("Rest of sky", cx, cy + radius + 24);
    ctx.fillText("(uncharted)", cx, cy + radius + 38);
  }, [isInView]);

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={400}
      className="w-full max-w-[400px] mx-auto rounded-xl"
      style={{ imageRendering: "auto" }}
    />
  );
}

const cascadeLines = [
  "Kepler watched 530,000 stars",
  "in 0.25% of the sky.",
  "",
  "Found 2,775 confirmed planets.",
  "",
  "If that patch is typical of the whole galaxy…",
  "",
  "↓",
  "",
  "Milky Way: 200–400 billion stars",
  "× 1.6 planets per star (average)",
  "",
  "= ~480 Billion Planets",
];

function KeplerSection() {
  return (
    <section className="py-20 px-4 border-t border-space-border/50">
      <div className="max-w-5xl mx-auto">
        <motion.h2
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-2xl sm:text-3xl font-bold text-center mb-16"
        >
          One Tiny Patch of Sky
        </motion.h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <KeplerCanvas />
          </motion.div>

          <div className="space-y-0">
            {cascadeLines.map((line, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ delay: i * 0.12, duration: 0.5 }}
                className={
                  line === ""
                    ? "h-3"
                    : line === "↓"
                      ? "text-2xl text-space-cyan text-center lg:text-left py-2"
                      : line.startsWith("=")
                        ? "text-xl sm:text-2xl font-bold text-space-cyan font-mono"
                        : line.startsWith("×") || line.startsWith("Milky")
                          ? "text-lg text-space-text-dim font-mono"
                          : "text-lg text-space-text leading-relaxed"
                }
              >
                {line}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Section 3: Milky Way Map ───────────────────────────────────────────────

function MilkyWaySection() {
  const [galSystems, setGalSystems] = useState<StarMapSystem[]>([]);

  useEffect(() => {
    fetch("/api/starmap")
      .then(r => r.json())
      .then(d => setGalSystems(d.systems || []))
      .catch(() => {});
  }, []);

  return (
    <section className="py-20 px-4 border-t border-space-border/50">
      <div className="max-w-5xl mx-auto">
        <motion.h2
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-2xl sm:text-3xl font-bold text-center mb-4"
        >
          Our Place in the Milky Way
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-space-text-dim text-center mb-3 max-w-xl mx-auto"
        >
          The Milky Way contains 200–400 billion stars spanning 100,000 light-years.
          The <span className="text-space-cyan">cyan cone</span> shows the Kepler mission&apos;s field of view —
          a thin slice of our galaxy where we found 2,775 confirmed planets.
        </motion.p>
        <p className="text-center text-sm text-space-text-dim mb-8 max-w-2xl mx-auto">
          ☀ <span className="text-amber-400">Sol</span> = our sun ·
          <span className="text-space-cyan"> Cyan cone</span> = Kepler Field ·
          Dashed rings = 2,000 and 5,000 light-year distance markers
        </p>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative mx-auto max-w-[1000px]"
        >
          <MilkyWayMapMini
            mode="full"
            systems={galSystems}
            interactive={true}
          />
        </motion.div>

        <p className="text-space-text-dim text-sm text-center mt-6">
          {galSystems.length > 0
            ? `${galSystems.length.toLocaleString()} known systems plotted — all within a thin slice of the galaxy`
            : "Loading exoplanet systems..."}
        </p>

        {/* Stat boxes below map */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8 max-w-[700px] mx-auto">
          <div className="bg-space-surface rounded-xl p-5 border border-space-border text-center">
            <div className="text-space-cyan font-mono text-lg font-semibold">530,000 stars</div>
            <div className="text-space-text-dim text-sm mt-1">Kepler coverage (0.26% of Milky Way)</div>
          </div>
          <div className="bg-space-surface rounded-xl p-5 border border-space-border text-center">
            <div className="text-amber-400 font-mono text-lg font-semibold">~53 Billion</div>
            <div className="text-space-text-dim text-sm mt-1">In the habitable zone</div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Section 4: Life Probability Slider ─────────────────────────────────────

function LifeSlider() {
  // Logarithmic slider: 0..1 maps to 0.001%..100%
  const [sliderVal, setSliderVal] = useState(0.4); // default ~0.1%
  const HABITABLE = 53_000_000_000;

  // Map slider 0..1 to log scale: 0.001% to 100%
  const logMin = Math.log10(0.001);
  const logMax = Math.log10(100);
  const percentage = Math.pow(10, logMin + sliderVal * (logMax - logMin));
  const lifeCount = (percentage / 100) * HABITABLE;

  const formatPct = (p: number) => {
    if (p < 0.01) return `${(p * 1000).toFixed(1)}‱`; // per ten-thousand
    if (p < 1) return `${p.toFixed(p < 0.1 ? 3 : 2)}%`;
    if (p >= 99.9) return "100%";
    return `${p.toFixed(1)}%`;
  };

  return (
    <section className="py-20 px-4 border-t border-space-border/50">
      <div className="max-w-4xl mx-auto">
        <motion.h2
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-2xl sm:text-3xl font-bold text-center mb-12"
        >
          How Many Worlds Have Life?
        </motion.h2>

        {/* Fixed stat cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12"
        >
          <div className="bg-space-surface rounded-xl p-6 border border-space-border text-center">
            <div className="text-2xl font-bold font-mono text-amber-400">~53 Billion</div>
            <div className="text-space-text-dim text-sm mt-1">Habitable zone planets<br />in Milky Way</div>
          </div>
          <div className="bg-space-surface rounded-xl p-6 border border-space-border text-center">
            <div className="text-2xl font-bold font-mono text-purple-400">11%</div>
            <div className="text-space-text-dim text-sm mt-1">Of surveyed planets<br />are habitable</div>
          </div>
          <div className="bg-space-surface rounded-xl p-6 border border-space-border text-center">
            <div className="text-2xl font-bold font-mono text-space-cyan">485</div>
            <div className="text-space-text-dim text-sm mt-1">In our catalog have<br />habitability score &gt; 30</div>
          </div>
        </motion.div>

        <p className="text-xs text-space-text-dim text-center mt-4 max-w-2xl mx-auto leading-relaxed">
          <strong className="text-space-text">How we get to 53 billion:</strong>{" "}
          ~480B estimated Milky Way planets × 11% in habitable zone (based on our survey: 485 habitable out of 4,579 systems) = ~53 billion potentially habitable worlds.
        </p>

        {/* Slider */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="bg-space-surface rounded-2xl p-8 border border-space-border"
        >
          <label className="block text-lg text-space-text mb-6 text-center">
            If life emerges on <span className="text-space-cyan font-mono font-bold">{formatPct(percentage)}</span> of habitable planets…
          </label>

          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={sliderVal}
            onChange={(e) => setSliderVal(parseFloat(e.target.value))}
            className="w-full h-2 rounded-full appearance-none cursor-pointer slider-cyan"
          />

          <div className="flex justify-between text-xs text-space-text-dim mt-2 font-mono">
            <span>0.001%</span>
            <span>0.1%</span>
            <span>1%</span>
            <span>10%</span>
            <span>100%</span>
          </div>

          {/* Result */}
          <div className="mt-8 text-center">
            <div className="text-sm text-space-text-dim mb-2">Planets with potential life in the Milky Way</div>
            <div className="text-3xl sm:text-4xl font-bold font-mono text-space-cyan">
              {lifeCount >= 1_000_000_000
                ? `${(lifeCount / 1_000_000_000).toFixed(1)}B`
                : lifeCount >= 1_000_000
                  ? `${(lifeCount / 1_000_000).toFixed(1)}M`
                  : lifeCount >= 1_000
                    ? `${(lifeCount / 1_000).toFixed(0)}K`
                    : Math.round(lifeCount).toLocaleString()
              }
            </div>
            <div className="text-lg text-space-text mt-2 italic">
              {numberToWords(lifeCount)}
            </div>
          </div>

          {/* Universe extrapolation */}
          <div className="mt-6 pt-6 border-t border-space-border/50">
            <div className="text-sm text-space-text-dim mb-2">
              Extrapolated across <span className="text-space-text">~2 trillion galaxies</span> in the observable universe
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-purple-400">
              {(() => {
                const universeCount = lifeCount * 2_000_000_000_000;
                if (universeCount >= 1e24) return `${(universeCount / 1e24).toFixed(1)} septillion`;
                if (universeCount >= 1e21) return `${(universeCount / 1e21).toFixed(1)} sextillion`;
                if (universeCount >= 1e18) return `${(universeCount / 1e18).toFixed(1)} quintillion`;
                if (universeCount >= 1e15) return `${(universeCount / 1e15).toFixed(1)} quadrillion`;
                if (universeCount >= 1e12) return `${(universeCount / 1e12).toFixed(1)} trillion`;
                return `${(universeCount / 1e9).toFixed(1)} billion`;
              })()}
            </div>
            <div className="text-sm text-space-text mt-1 italic opacity-70">
              possible worlds with life in the observable universe
            </div>
          </div>
        </motion.div>

        {/* Disclaimer & links */}
        <div className="mt-8 text-center space-y-4">
          <p className="text-xs text-space-text-dim max-w-xl mx-auto leading-relaxed">
            These are scientific extrapolations based on NASA Kepler data. The life probability is unknown — this is exploration, not established fact.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/life/design-your-alien" className="text-sm text-space-cyan hover:underline flex items-center justify-center gap-1">
              Design what that life might look like <ArrowRight className="h-3 w-3" />
            </Link>
            <Link href="/exohunter/ml" className="text-sm text-purple-400 hover:underline flex items-center justify-center gap-1">
              See our AI&apos;s planet candidates <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Section 5: CTA ─────────────────────────────────────────────────────────

const ctaItems = [
  {
    href: "/explorer",
    icon: "\u{1F52D}",
    title: "Explore Planets",
    description: "Browse 6,147 confirmed worlds with habitability scores, atmospheres, and TESS data.",
    stat: "6,147 planets",
    color: "border-space-cyan/30 hover:border-space-cyan/60",
    textColor: "text-space-cyan",
  },
  {
    href: "/life",
    icon: "\u{1F9EC}",
    title: "Design Alien Life",
    description: "Pick a world, choose biochemistry and traits — watch AI generate your alien species.",
    stat: "47 species created",
    color: "border-purple-400/30 hover:border-purple-400/60",
    textColor: "text-purple-400",
  },
  {
    href: "/exohunter/ml",
    icon: "\u{1F3AF}",
    title: "Hunt New Planets",
    description: "Our ML model scored 4,629 planet candidates. 96.6% AUC. See the top picks.",
    stat: "0.966 AUC",
    color: "border-amber-400/30 hover:border-amber-400/60",
    textColor: "text-amber-400",
  },
];

function CTASection() {
  return (
    <section className="py-20 px-4 border-t border-space-border/50">
      <div className="max-w-4xl mx-auto text-center">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-xl sm:text-2xl text-space-text mb-10"
        >
          ExoExplorer is mapping the unknown.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-6"
        >
          {ctaItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <div className={`bg-space-surface border ${item.color} rounded-xl p-6 h-full transition-all duration-300 hover:shadow-lg cursor-pointer group`}>
                <div className="text-3xl mb-3">{item.icon}</div>
                <div className={`text-lg font-bold ${item.textColor} mb-2`}>{item.title}</div>
                <p className="text-space-text-dim text-sm leading-relaxed mb-4 text-left">{item.description}</p>
                <div className={`text-xs font-mono ${item.textColor} opacity-70`}>{item.stat}</div>
              </div>
            </Link>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function UniversePage() {
  return (
    <main className="relative z-10 min-h-screen">
      {/* Page title */}
      <div className="text-center py-8">
        <h1 className="text-4xl sm:text-5xl font-bold text-space-text mb-3">
          The Scale of Everything
        </h1>
        <p className="text-xl text-space-text-dim max-w-2xl mx-auto">
          Humanity has confirmed 6,147 worlds. The universe contains trillions more.
          Here&apos;s what the numbers mean.
        </p>
      </div>
      <HeroSection />
      <KeplerSection />
      <MilkyWaySection />
      <LifeSlider />
      <CTASection />
    </main>
  );
}
