"use client";

import { useCallback, useState } from "react";
import { THEME_MAP, ACCENT_BRIGHT, ACCENT_TEAL, ACCENT_MAGENTA } from "@/data/life/themes";
import type { AlienParams } from "@/data/life/alien-config";
import { formatWorldLabel, getWorldMeta } from "@/lib/life/world-display";

interface AlienCardProps {
  imageUrl: string;
  params: AlienParams;
  plausibilityScore: number;
  plausibilityLabel: string;
  loreName?: string;
  loreNickname?: string;
  loreSummary?: string;
}

function getRarity(score: number, plausibilityLabel?: string) {
  if ((plausibilityLabel || "").toLowerCase().includes("metadata unavailable")) {
    return { label: "ARCHIVE", color: "#94a3b8" };
  }
  if (score >= 65) return { label: "HIGHLY PLAUSIBLE", color: ACCENT_TEAL };
  if (score >= 45) return { label: "PLAUSIBLE", color: "#ffbe0b" };
  if (score >= 30) return { label: "SPECULATIVE", color: "#ff6b35" };
  return { label: "VERY SPECULATIVE", color: ACCENT_MAGENTA };
}

const COMPLEXITY_DESC: Record<string, string> = {
  "single-cell": "Microscopic Organism",
  colony: "Colony Swarm",
  multicellular: "Multicellular Animal",
  complex: "Apex Predator",
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

function drawDNA(ctx: CanvasRenderingContext2D, x: number, y: number, c: string) {
  ctx.strokeStyle = c; ctx.lineWidth = 1.3;
  ctx.beginPath(); for (let i = 0; i < 12; i++) { const t = i / 11; ctx.lineTo(x - 3.5 * Math.sin(t * Math.PI * 2), y - 5 + t * 10); } ctx.stroke();
  ctx.beginPath(); for (let i = 0; i < 12; i++) { const t = i / 11; ctx.lineTo(x + 3.5 * Math.sin(t * Math.PI * 2), y - 5 + t * 10); } ctx.stroke();
}
function drawBolt(ctx: CanvasRenderingContext2D, x: number, y: number, c: string) {
  ctx.fillStyle = c; ctx.beginPath();
  ctx.moveTo(x + 1, y - 5); ctx.lineTo(x - 2.5, y + 1); ctx.lineTo(x, y + 1);
  ctx.lineTo(x - 1, y + 5); ctx.lineTo(x + 3, y - 1); ctx.lineTo(x + 1, y - 1);
  ctx.closePath(); ctx.fill();
}
function drawWave(ctx: CanvasRenderingContext2D, x: number, y: number, c: string) {
  ctx.strokeStyle = c; ctx.lineWidth = 1.3; ctx.beginPath();
  for (let i = 0; i < 12; i++) { const t = i / 11; ctx.lineTo(x - 5 + t * 10, y + Math.sin(t * Math.PI * 3) * 2.5); } ctx.stroke();
}
function drawEye(ctx: CanvasRenderingContext2D, x: number, y: number, c: string) {
  ctx.strokeStyle = c; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(x, y, 5, 3.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
}

const TRAIT_ICONS: Record<string, (ctx: CanvasRenderingContext2D, x: number, y: number, c: string) => void> = {
  biochemistry: drawDNA, energy: drawBolt, locomotion: drawWave, senses: drawEye,
};

const TRAIT_SHORT: Record<string, string> = {
  carbon: "Carbon", silicon: "Silicon", ammonia: "Ammonia",
  chemosynthesis: "Chemo", radiation: "Radiation", thermal: "Thermal", photosynthesis: "Photo",
  swimming: "Swimming", crawling: "Crawling", floating: "Floating", sessile: "Sessile",
  chemoreception: "Chemoreception", echolocation: "Echolocation", thermosensing: "Thermosense", electroreception: "Electroreception",
  unknown: "Unknown",
};

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(" "); const lines: string[] = []; let line = "";
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else { line = test; }
  }
  if (line) lines.push(line); return lines;
}

async function renderCardToCanvas(
  imageUrl: string, params: AlienParams, score: number,
  loreName?: string, loreNickname?: string, loreSummary?: string, plausibilityLabel?: string,
): Promise<HTMLCanvasElement> {
  const W = 512, H = 680; // rounded photo-card area — all existing layout math below is relative to this
  const FOOTER_H = 28; // dedicated attribution/license strip appended below the card
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H + FOOTER_H;
  const ctx = canvas.getContext("2d")!;
  const theme = THEME_MAP[params.world] || "ocean";
  const accent = ACCENT_BRIGHT[theme];
  const rarity = getRarity(score, plausibilityLabel);
  const hasNumericScore = rarity.label !== "ARCHIVE";
  const worldLabel = formatWorldLabel(params.world);
  const meta = getWorldMeta(params.world);
  const creatureName = loreName || `${worldLabel} ${COMPLEXITY_DESC[params.complexity] || "Organism"}`;
  const creatureType = loreNickname || COMPLEXITY_DESC[params.complexity] || "Alien Organism";
  const desc = loreSummary || `A hypothetical ${params.complexity} organism adapted to ${worldLabel}'s extreme environment.`;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    if (!imageUrl.startsWith("data:")) i.crossOrigin = "anonymous";
    i.onload = () => resolve(i); i.onerror = () => reject(new Error("Image load failed"));
    i.src = imageUrl;
  });

  // Full bleed — saved/restored so the clip doesn't also cut off the footer strip below
  ctx.save();
  roundRect(ctx, 0, 0, W, H, 16); ctx.clip();
  const aspect = img.naturalWidth / img.naturalHeight, boxAspect = W / H;
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (aspect > boxAspect) { sw = img.naturalHeight * boxAspect; sx = (img.naturalWidth - sw) / 2; }
  else { sh = img.naturalWidth / boxAspect; sy = (img.naturalHeight - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);

  // Soft gradient — starts at 50%, max 88% opacity
  const grad = ctx.createLinearGradient(0, H * 0.5, 0, H);
  grad.addColorStop(0, "transparent"); grad.addColorStop(0.3, "rgba(0,0,0,0.1)");
  grad.addColorStop(0.6, "rgba(0,0,0,0.45)"); grad.addColorStop(1, "rgba(0,0,0,0.88)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

  // Top vignette
  const tg = ctx.createLinearGradient(0, 0, 0, 55);
  tg.addColorStop(0, "rgba(0,0,0,0.4)"); tg.addColorStop(1, "transparent");
  ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 55);

  // World pill
  ctx.font = "bold 13px system-ui, sans-serif";
  const worldW = ctx.measureText(worldLabel).width;
  ctx.font = "10px system-ui, sans-serif";
  const subText = `· ${meta.system} · ${meta.type}`;
  const subW = ctx.measureText(subText).width;
  const pillW = Math.max(worldW + subW + 20, 140);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  roundRect(ctx, 14, 16, pillW, 30, 15); ctx.fill();
  ctx.fillStyle = "#ffffffdd"; ctx.font = "bold 13px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(worldLabel, 28, 37);
  ctx.fillStyle = "#ffffff90"; ctx.font = "10px system-ui, sans-serif";
  ctx.fillText(subText, 28 + worldW + 6, 37);

  // Score pill
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  roundRect(ctx, W - 142, 16, 120, 30, 15); ctx.fill();
  ctx.fillStyle = accent; ctx.font = "bold 15px monospace"; ctx.textAlign = "left";
  ctx.fillText(hasNumericScore ? `${score}%` : "N/A", W - 132, 37);
  ctx.fillStyle = "#ffffffcc"; ctx.font = "11px system-ui, sans-serif";
  ctx.fillText(hasNumericScore ? (rarity.label.split(" ").pop() || "Plausible") : "ARCHIVE", W - 96, 37);

  // Name
  ctx.fillStyle = "#fff"; ctx.font = "bold 24px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(creatureName.slice(0, 28), 22, H - 110);
  ctx.fillStyle = accent + "cc"; ctx.font = "11px system-ui, sans-serif";
  ctx.fillText(creatureType, 22, H - 92);

  // Traits
  const traitY = H - 72;
  const traitEntries = [
    { key: "biochemistry", value: params.biochemistry },
    { key: "energy", value: params.energy },
    { key: "locomotion", value: params.locomotion },
    { key: "senses", value: params.senses },
  ];
  ctx.font = "10px system-ui, sans-serif";
  let tx = 22;
  traitEntries.forEach((t, i) => {
    const drawFn = TRAIT_ICONS[t.key];
    if (drawFn) drawFn(ctx, tx + 6, traitY, "#ffffff70");
    const label = TRAIT_SHORT[t.value] || t.value;
    ctx.fillStyle = "#ffffffb0"; ctx.font = "10px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(label, tx + 16, traitY + 4);
    tx += ctx.measureText(label).width + 28;
    if (i < traitEntries.length - 1) {
      ctx.fillStyle = "#ffffff30"; ctx.beginPath(); ctx.arc(tx - 10, traitY, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Separator
  ctx.strokeStyle = "#ffffff12"; ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(22, H - 56); ctx.lineTo(W - 22, H - 56); ctx.stroke();

  // Description — directly over gradient, no dark panel
  ctx.fillStyle = "#ffffffb0"; ctx.font = "10px system-ui, sans-serif"; ctx.textAlign = "left";
  wrapText(ctx, desc.slice(0, 200), W - 44).slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, 22, H - 40 + i * 14);
  });

  ctx.restore(); // lift the card clip before drawing the footer strip below it

  // Attribution/license footer — a dedicated strip below the card so the text
  // is legible (not a near-invisible watermark over the image) without
  // covering any card content.
  ctx.fillStyle = "#0a0a1a"; ctx.fillRect(0, H, W, FOOTER_H);
  ctx.fillStyle = "#94a3b8"; ctx.font = "10px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("ExoExplorer · exo-explorer.com", 16, H + FOOTER_H / 2 + 4);
  ctx.textAlign = "right";
  ctx.fillText("CC BY-NC 4.0", W - 16, H + FOOTER_H / 2 + 4);

  return canvas;
}

export default function AlienCard({ imageUrl, params, plausibilityScore, plausibilityLabel, loreName, loreNickname, loreSummary }: AlienCardProps) {
  const [exporting, setExporting] = useState(false);
  const theme = THEME_MAP[params.world] || "ocean";
  const accent = ACCENT_BRIGHT[theme];
  const rarity = getRarity(plausibilityScore, plausibilityLabel);
  const hasNumericScore = rarity.label !== "ARCHIVE";
  const worldLabel = formatWorldLabel(params.world);
  const meta = getWorldMeta(params.world);
  const creatureName = loreName || `${worldLabel} Organism`;
  const creatureType = loreNickname || COMPLEXITY_DESC[params.complexity] || "Alien";
  const desc = loreSummary || `A hypothetical ${params.complexity} organism on ${worldLabel}.`;

  const traitEntries = [
    { key: "biochemistry", value: params.biochemistry },
    { key: "energy", value: params.energy },
    { key: "locomotion", value: params.locomotion },
    { key: "senses", value: params.senses },
  ];

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      const canvas = await renderCardToCanvas(imageUrl, params, plausibilityScore, loreName, loreNickname, loreSummary, plausibilityLabel);
      canvas.toBlob((blob) => {
        if (!blob) { setExporting(false); return; }
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = `exolife-${params.world}-${Date.now()}.png`;
        link.href = url; document.body.appendChild(link); link.click();
        document.body.removeChild(link); URL.revokeObjectURL(url); setExporting(false);
      }, "image/png");
    } catch { setExporting(false); }
  }, [imageUrl, params, plausibilityScore, loreName, loreNickname, loreSummary, plausibilityLabel]);

  const handleShare = useCallback(async () => {
    setExporting(true);
    try {
      const canvas = await renderCardToCanvas(imageUrl, params, plausibilityScore, loreName, loreNickname, loreSummary, plausibilityLabel);
      canvas.toBlob(async (blob) => {
        if (!blob) { setExporting(false); return; }
        if (navigator.share) {
          try {
            const file = new File([blob], `exolife-${params.world}.png`, { type: "image/png" });
            await navigator.share({ title: `ExoLife: ${creatureName}`, text: `${plausibilityScore}% plausible alien!`, files: [file] });
          } catch {
            const url = URL.createObjectURL(blob); const a = document.createElement("a");
            a.download = `exolife-${params.world}.png`; a.href = url; a.click(); URL.revokeObjectURL(url);
          }
        } else {
          const url = URL.createObjectURL(blob); const a = document.createElement("a");
          a.download = `exolife-${params.world}.png`; a.href = url; a.click(); URL.revokeObjectURL(url);
        }
        setExporting(false);
      }, "image/png");
    } catch { setExporting(false); }
  }, [imageUrl, params, plausibilityScore, loreName, loreNickname, loreSummary, creatureName, plausibilityLabel]);

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Card Preview — V4 Soft Gradient */}
      <div className="w-full max-w-lg rounded-2xl overflow-hidden relative" style={{ boxShadow: `0 0 30px ${rarity.color}10, 0 4px 20px rgba(0,0,0,0.5)` }}>
        <div className="relative w-full" style={{ aspectRatio: "4/5" }}>
          <img src={imageUrl} alt="Alien" className="w-full h-full object-cover rounded-2xl" />

          {/* Soft gradient */}
          <div className="absolute inset-0 rounded-2xl" style={{
            background: "linear-gradient(to bottom, rgba(0,0,0,0.4) 0%, transparent 10%, transparent 50%, rgba(0,0,0,0.1) 65%, rgba(0,0,0,0.45) 80%, rgba(0,0,0,0.88) 100%)"
          }} />

          {/* World pill */}
          <div className="absolute top-3 left-3 px-3 py-1.5 rounded-full flex items-center gap-1.5"
            style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(8px)" }}>
            <span className="text-[13px] font-bold text-white/90">{worldLabel}</span>
            <span className="text-[10px] text-white/60">· {meta.system} · {meta.type}</span>
          </div>

          {/* Score pill */}
          <div className="absolute top-3 right-3 px-3 py-1.5 rounded-full flex items-center gap-1"
            style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(8px)" }}>
            <span className="text-[15px] font-bold font-mono" style={{ color: accent }}>
              {hasNumericScore ? `${plausibilityScore}%` : "N/A"}
            </span>
            <span className="text-[11px] text-white/80">
              {hasNumericScore ? rarity.label.split(" ").pop() : "ARCHIVE"}
            </span>
          </div>

          {/* Bottom content */}
          <div className="absolute bottom-0 left-0 right-0 px-4 pb-3">
            <div className="text-[20px] font-bold text-white leading-tight">{creatureName}</div>
            <div className="text-[11px] mt-0.5" style={{ color: `${accent}cc` }}>{creatureType}</div>

            <div className="flex items-center gap-2 mt-2 text-[9px] text-white/70">
              {traitEntries.map((t, i) => (
                <span key={t.key} className="flex items-center gap-1">
                  {i > 0 && <span className="text-white/25 mx-0.5">·</span>}
                  {TRAIT_SHORT[t.value] || t.value}
                </span>
              ))}
            </div>

            <div className="h-px mt-2 mb-2" style={{ background: "rgba(255,255,255,0.07)" }} />

            <div className="text-[9px] text-white/70 leading-relaxed">
              {desc.slice(0, 180)}{desc.length > 180 ? "..." : ""}
            </div>

            <div className="flex justify-between mt-2 text-[7px] text-white/15">
              <span>ExoLife Explorer</span>
              <span>exoexplorer.space</span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button onClick={handleExport} disabled={exporting}
          className="px-6 py-2.5 rounded-lg text-sm font-semibold transition-all hover:brightness-110 active:scale-95 disabled:opacity-40"
          style={{ background: accent, color: "#060612" }}>
          {exporting ? "Exporting..." : "Save Card"}
        </button>
        <button onClick={handleShare} disabled={exporting}
          className="px-6 py-2.5 rounded-lg text-sm font-semibold transition-all hover:brightness-110 active:scale-95 disabled:opacity-40 border"
          style={{ borderColor: `${accent}40`, color: accent }}>
          Share
        </button>
      </div>
    </div>
  );
}
