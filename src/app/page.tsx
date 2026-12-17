"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { motion, useInView } from "framer-motion";
import Link from "next/link";

/* ─── Act 1: Animated counter ─── */
function useCountUp(target: number, duration = 2000) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    const start = performance.now();
    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, [inView, target, duration]);

  return { value, ref };
}

/* ─── Act 3: Light Curve Animation ─── */
// Generate realistic-looking light curve data points
// Using deterministic sine-based noise (no Math.random for SSR safety)
function generateLCPoints(n: number, hasDip: boolean) {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const x = 35 + t * 555;
    // Base noise: combination of sine waves (looks like real stellar noise)
    const noise = Math.sin(i * 2.7) * 2.5 + Math.sin(i * 5.3) * 1.2 + Math.sin(i * 0.8) * 1.8;
    // Transit dip: gaussian centered at t=0.5, depth=28px, width=0.08
    const dip = hasDip ? 28 * Math.exp(-Math.pow((t - 0.5) / 0.07, 2)) : 0;
    const y = 50 + noise + dip;
    pts.push({ x, y });
  }
  return pts;
}

const LC_FLAT = generateLCPoints(80, false);
const LC_DIP = generateLCPoints(80, true);

function LightCurveAnimation() {
  const [phase, setPhase] = useState<"flat" | "dip" | "label">("flat");
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const cycleRef = useRef(0);

  const runCycle = useCallback(() => {
    const cycle = ++cycleRef.current;
    setPhase("flat");
    const t1 = setTimeout(() => {
      if (cycleRef.current === cycle) setPhase("dip");
    }, 800);
    const t2 = setTimeout(() => {
      if (cycleRef.current === cycle) setPhase("label");
    }, 2500);
    const t3 = setTimeout(() => {
      if (cycleRef.current === cycle) runCycle();
    }, 6000);
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (!inView) return;
    return runCycle();
  }, [inView, runCycle]);

  return (
    <div ref={ref} className="relative">
      <div className="text-xs text-space-text-dim font-mono mb-3">
        TESS Light Curve — Normalized Flux
      </div>
      <svg viewBox="0 0 600 130" className="w-full h-28 sm:h-36">
        {/* Y-axis */}
        <text x="5" y="40" fill="rgba(148,163,184,0.4)" fontSize="8">1.000</text>
        <text x="5" y="95" fill="rgba(148,163,184,0.4)" fontSize="8">0.985</text>
        
        {/* Grid lines */}
        <line x1="35" y1="36" x2="595" y2="36" stroke="rgba(148,163,184,0.08)" strokeWidth="0.5" />
        <line x1="35" y1="90" x2="595" y2="90" stroke="rgba(148,163,184,0.05)" strokeWidth="0.5" strokeDasharray="2,4" />

        {/* Scatter plot — flat points */}
        {phase === "flat" && LC_FLAT.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={1.2}
            fill="#22d3ee" opacity={0.65} />
        ))}

        {/* Scatter plot — dip points */}
        {phase !== "flat" && LC_DIP.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={1.2}
            fill={p.y > 55 ? "#f59e0b" : "#22d3ee"}
            opacity={p.y > 55 ? 0.9 : 0.65} />
        ))}

        {/* Transit bracket */}
        <g style={{ opacity: phase === "label" ? 1 : 0, transition: "opacity 0.6s" }}>
          <line x1="261" y1="30" x2="261" y2="95" stroke="rgba(250,204,21,0.5)" strokeWidth="0.6" strokeDasharray="3,3" />
          <line x1="339" y1="30" x2="339" y2="95" stroke="rgba(250,204,21,0.5)" strokeWidth="0.6" strokeDasharray="3,3" />
          <text x="300" y="26" fill="#facc15" fontSize="9" textAnchor="middle" fontFamily="monospace">▼ Transit ▼</text>
          <text x="300" y="115" fill="rgba(148,163,184,0.7)" fontSize="7" textAnchor="middle" fontFamily="monospace">~4h duration · 1.2% flux drop</text>
        </g>
      </svg>
      <div className="text-xs text-space-text-dim font-mono mt-2 text-right">
        Time →
      </div>
    </div>
  );
}

/* ─── Act 2: Alien Image Carousel ─── */
function AlienCarousel() {
  const [aliens, setAliens] = useState<{ id: string; lore_name?: string; world?: string }[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    fetch("/api/life/aliens?limit=5&sort=score_high")
      .then((r) => r.json())
      .then((data) => {
        if (data.aliens?.length) setAliens(data.aliens);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (aliens.length < 2) return;
    const iv = setInterval(() => {
      setCurrent((c) => (c + 1) % aliens.length);
    }, 3000);
    return () => clearInterval(iv);
  }, [aliens.length]);

  if (!aliens.length) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-space-surface to-space-surface-light flex items-center justify-center">
        <div className="text-space-text-dim text-4xl">🧬</div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      {aliens.map((alien, i) => (
        <img
          key={alien.id}
          src={`/api/life/aliens/${alien.id}/image`}
          alt={alien.lore_name || "Alien species"}
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-1000"
          style={{ opacity: i === current ? 1 : 0 }}
          loading="lazy"
        />
      ))}
      {/* Overlay gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/20" />
      {aliens[current] && (
        <div className="absolute bottom-4 left-4 text-sm font-mono text-white/70">
          {aliens[current].lore_name || aliens[current].world || "Unknown species"}
        </div>
      )}
    </div>
  );
}

/* ─── Starfield background (CSS-only) ─── */
function Starfield() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <style>{`
        @keyframes twinkle-star {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 1; }
        }
      `}</style>
      {Array.from({ length: 80 }, (_, i) => {
        const x = ((i * 37 + 13) % 100);
        const y = ((i * 53 + 7) % 100);
        const size = 1 + (i % 3);
        const delay = (i * 0.17) % 5;
        const dur = 3 + (i % 4);
        return (
          <div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              height: size,
              opacity: 0.3,
              animation: `twinkle-star ${dur}s ease-in-out ${delay}s infinite`,
            }}
          />
        );
      })}
    </div>
  );
}

/* ─── Main Landing Page ─── */
export default function LandingPage() {
  const counter = useCountUp(6147, 2500);

  return (
    <div className="relative">
      {/* ━━━ Act 1 — The Universe ━━━ */}
      <section className="relative flex flex-col items-center justify-center overflow-hidden" style={{ minHeight: "80vh", paddingTop: "8vh", paddingBottom: "4vh" }}>
        <Starfield />

        <div className="relative z-10 text-center px-6">
          <motion.div
            ref={counter.ref}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <div className="text-7xl sm:text-9xl font-bold font-mono text-space-cyan tabular-nums">
              {counter.value.toLocaleString()}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <div className="text-2xl sm:text-3xl text-space-text mt-4">
              confirmed worlds beyond our solar system
            </div>
            <div className="text-lg text-space-text-dim mt-3 max-w-xl mx-auto">
              We&apos;ve barely begun to look.
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.7 }}
          >
            <Link
              href="/dashboard"
              className="inline-block mt-10 px-8 py-4 rounded-xl bg-space-accent text-white font-semibold text-lg hover:bg-space-accent/80 transition-all"
            >
              Explore 6,000+ Worlds →
            </Link>
          </motion.div>

          {/* Scroll indicator — before button */}
        </div>
      </section>

      {/* ━━━ Act 2 — The Life Question ━━━ */}
      <section className="flex items-center py-12 sm:py-16" style={{ background: "rgba(10,10,30,0.95)" }}>
        <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left: Alien image carousel */}
          <motion.div
            initial={{ opacity: 1, x: 0 }}
            animate={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7 }}
            className="relative h-[400px] sm:h-[500px] rounded-2xl overflow-hidden border border-space-border"
          >
            <AlienCarousel />
          </motion.div>

          {/* Right: Text */}
          <motion.div
            initial={{ opacity: 1, x: 0 }}
            animate={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            <div className="text-space-cyan text-sm font-mono mb-4 uppercase tracking-wider">
              ExoLife
            </div>
            <h2 className="text-4xl sm:text-5xl font-bold text-space-text mb-6">
              What lives on these worlds?
            </h2>
            <p className="text-xl text-space-text-dim mb-4 leading-relaxed">
              If even 0.1% of habitable planets host life, that&apos;s 53 million worlds in the Milky Way alone
              — each potentially with alien organisms — adapted to gravity, temperature, and chemistry
              we&apos;ve never experienced.
            </p>
            <p className="text-lg text-space-text-dim mb-8">
              We model what that life might look like, using real planetary data as constraints.
            </p>
            <Link
              href="/life"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-space-cyan/50 text-space-cyan hover:bg-space-cyan/10 transition-all text-lg font-medium"
            >
              Explore Alien Worlds →
            </Link>
            <p className="text-xs text-space-text-dim mt-4">
              Scientifically-informed speculation
            </p>
          </motion.div>
        </div>
      </section>

      {/* ━━━ Act 3 — The Hunt ━━━ */}
      <section className="flex items-center py-12 sm:py-16" style={{ background: "#050510" }}>
        <div className="max-w-6xl mx-auto px-6 py-12 w-full">
          {/* Top: Text */}
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7 }}
            className="text-center mb-16"
          >
            <div className="text-amber-400 text-sm font-mono mb-4 uppercase tracking-wider">
              ExoHunter
            </div>
            <h2 className="text-4xl sm:text-5xl font-bold text-space-text mb-6">
              That dip. That&apos;s a planet.
            </h2>
            <p className="text-xl text-space-text-dim max-w-2xl mx-auto">
              When a planet transits its star, the light dims for a few hours.
              Our ML model learned to recognize these signals in 2,392 light curves.
            </p>
          </motion.div>

          {/* Center: Animated light curve */}
          <motion.div
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto bg-space-surface border border-space-border rounded-2xl p-8 mb-12"
          >
            <LightCurveAnimation />
          </motion.div>

          {/* Stats row */}
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="grid grid-cols-3 gap-6 max-w-2xl mx-auto mb-12"
          >
            <div className="text-center">
              <div className="text-3xl font-bold font-mono text-amber-400">2,392</div>
              <div className="text-sm text-space-text-dim mt-1">light curves trained on</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold font-mono text-space-cyan">4,629</div>
              <div className="text-sm text-space-text-dim mt-1">candidates analyzed</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold font-mono text-space-success">96.6%</div>
              <div className="text-sm text-space-text-dim mt-1">accuracy</div>
            </div>
          </motion.div>

          {/* CTA buttons */}
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/exohunter/ml"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-400 hover:bg-amber-500/30 transition-all text-lg font-medium"
            >
              See the Results →
            </Link>
          </div>

          {/* Gooper-1 Discoveries Card */}
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="max-w-2xl mx-auto mt-12"
          >
            <div className="bg-space-surface/60 border border-space-accent/20 rounded-xl p-6 hover:border-space-accent/40 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-space-accent/15 flex items-center justify-center">
                    <svg className="h-5 w-5 text-space-cyan" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20M2 12h20" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-space-text">Gooper-1 Research Lab</h3>
                    <p className="text-xs text-space-text-dim">Open ML research — honest methods, documented failures</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-space-accent/30 bg-space-accent/10 text-space-accent text-[10px] font-medium">
                  Prototype
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <div className="text-2xl font-mono font-bold text-space-cyan">3,129</div>
                  <div className="text-xs text-space-text-dim">light curves scored (unvetted)</div>
                </div>
                <div>
                  <div className="text-2xl font-mono font-bold text-space-success">0</div>
                  <div className="text-xs text-space-text-dim">planets confirmed</div>
                </div>
              </div>
              <Link
                href="/exohunter/gooper1"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-space-accent/15 border border-space-accent/30 text-space-accent text-sm font-medium hover:bg-space-accent/25 transition-colors"
              >
                Inside the Lab →
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
