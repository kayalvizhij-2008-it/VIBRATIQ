import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

const MESSAGES = [
  'BOOTING SIMULATION KERNEL',
  'LOADING SEEDED PHYSICS MODEL',
  'CALIBRATING HMM ROAD CLASSIFIER',
  'PREPARING 3D STUDIO ENVIRONMENT',
];

/* Premium initialization screen: animated logo, truck silhouette, particles, progress. */
export default function LoadingScreen({ onDone }) {
  const [p, setP] = useState(0);
  const doneRef = useRef(false);
  useEffect(() => {
    const start = performance.now();
    const DUR = 1750;
    let raf = 0;
    const tick = (now) => {
      const k = Math.min(1, (now - start) / DUR);
      const eased = 1 - Math.pow(1 - k, 2);
      setP(eased);
      if (k >= 1) {
        if (!doneRef.current) {
          doneRef.current = true;
          onDone && onDone();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone && onDone();
  };

  const msgIndex = Math.min(MESSAGES.length - 1, Math.floor(p * MESSAGES.length));
  const pct = Math.round(p * 100);

  return (
    <motion.div
      className="fixed inset-0 z-[110] flex items-center justify-center overflow-hidden bg-obsidian"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      onClick={finish}
      role="button"
      tabIndex={0}
      aria-label="Loading VIBRATIQ. Click to skip."
    >
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 42%, rgba(34,17,38,0.92), #0E0912 68%)' }} />
      <div className="grid-bg absolute inset-0 opacity-60" />

      {/* floating energy sparks */}
      {Array.from({ length: 26 }).map((_, i) => {
        const left = (i * 37.7) % 100;
        const delay = (i % 7) * 0.35;
        const dur = 4 + (i % 5) * 0.9;
        const color = ['#C9764A', '#CFA98A', '#E8A04A', '#E6A374'][i % 4];
        return (
          <span
            key={i}
            className="absolute h-1 w-1 rounded-full"
            style={{ left: `${left}%`, bottom: '-8px', background: color, boxShadow: `0 0 8px ${color}`, animation: `vqRise ${dur}s linear ${delay}s infinite` }}
          />
        );
      })}
      <style>{`@keyframes vqRise { 0% { transform: translateY(0) translateX(0); opacity: 0; } 12% { opacity: .9; } 100% { transform: translateY(-108vh) translateX(${28}px); opacity: 0; } }
        @keyframes vqDraw { from { stroke-dashoffset: 1400; } to { stroke-dashoffset: 0; } }
        @keyframes vqLogoIn { from { opacity: 0; transform: translateY(10px); letter-spacing: .5em; } to { opacity: 1; transform: translateY(0); } }`}</style>

      <div className="relative z-10 mx-auto w-full max-w-xl px-6 text-center">
        <div className="font-display text-4xl font-bold tracking-[0.3em] text-gold sm:text-5xl" style={{ animation: 'vqLogoIn .8s ease both', textShadow: '0 0 40px rgba(207,169,138,0.35)' }}>
          VIBRATIQ
        </div>
        <div className="mt-2 text-[10px] uppercase tracking-[0.32em] text-muted">Chance-Constrained Energy Twin · ImpactMinds</div>

        {/* 3D truck silhouette (wireframe-style line art) */}
        <svg viewBox="0 0 420 150" className="mx-auto mt-7 w-full max-w-md" aria-hidden="true">
          <defs>
            <linearGradient id="vqGold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#CFA98A" stopOpacity="0.25" />
              <stop offset="50%" stopColor="#EBCFA6" />
              <stop offset="100%" stopColor="#C9764A" />
            </linearGradient>
          </defs>
          <g fill="none" stroke="url(#vqGold)" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="1400" style={{ animation: 'vqDraw 1.6s ease-out both', filter: 'drop-shadow(0 0 6px rgba(207,169,138,0.35))' }}>
            {/* cab */}
            <path d="M252 118 V46 Q252 36 262 34 L330 28 Q340 27 345 36 L360 66 V118" />
            <path d="M258 66 H350" />
            <path d="M262 76 H300 V100 H262 Z" />
            <path d="M312 62 L344 62 L352 86 H310 Z" />
            <path d="M356 90 V110" />
            {/* chassis */}
            <path d="M78 100 H360" />
            <path d="M78 112 H360" />
            <path d="M92 100 V112 M140 100 V112 M188 100 V112 M236 100 V112 M284 100 V112 M330 100 V112" />
            {/* rear body / equipment */}
            <path d="M86 100 V80 H236 V100" />
            <path d="M158 80 V64 H208 V100" />
            <path d="M166 64 V52 H196 V64" />
            {/* wheels */}
            <circle cx="112" cy="124" r="18" />
            <circle cx="112" cy="124" r="8" />
            <circle cx="310" cy="124" r="18" />
            <circle cx="310" cy="124" r="8" />
            <circle cx="200" cy="124" r="18" />
            <circle cx="200" cy="124" r="8" />
            {/* energy pathway */}
            <path d="M200 106 C180 88, 176 72, 182 58 C190 44, 206 46, 206 60" stroke="#C9764A" strokeWidth="1.2" strokeDasharray="4 5" />
          </g>
          <circle cx="200" cy="106" r="2.4" fill="#C9764A" />
          <circle cx="112" cy="124" r="2" fill="#CFA98A" />
        </svg>

        <div className="mx-auto mt-6 h-[3px] w-full max-w-sm overflow-hidden rounded-full bg-offwhite/10">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald via-champagne to-amber transition-[width] duration-100" style={{ width: `${pct}%`, boxShadow: '0 0 14px rgba(201,118,74,0.6)' }} />
        </div>
        <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
          <span className="text-champagne/90">{MESSAGES[msgIndex]}…</span>
          <span className="text-gold">{pct}%</span>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-2 text-[9px] uppercase tracking-[0.18em] text-muted/80">
          {MESSAGES.map((m, i) => (
            <div key={m} className={`rounded border px-2 py-1.5 transition-colors ${i <= msgIndex ? 'border-emerald/40 bg-emerald/10 text-electric' : 'border-champagne/10 bg-obsidian/40'}`}>
              {i <= msgIndex ? '● ' : '○ '}
              {m.split(' ').slice(0, 2).join(' ')}
            </div>
          ))}
        </div>
        <div className="mt-6 text-[10px] uppercase tracking-[0.2em] text-muted/60">Tier 2 modelled digital twin · simulated data only</div>
      </div>
    </motion.div>
  );
}
