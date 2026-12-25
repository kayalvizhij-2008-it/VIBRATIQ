import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BatteryCharging, Cpu, Eye, Layers, Pause, Play, Radio,
  RotateCcw, ShieldCheck, SkipForward, Thermometer, Waves, Zap,
} from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { TruckStage } from '../three/TruckScene.jsx';
import { DataTag, Badge } from './ui.jsx';
import { COMPONENT_TREE } from '../data/content.js';
import { PALETTE, V_LIM } from '../engine/simulation.js';

const EASE = [0.22, 0.61, 0.36, 1];
const HOLD_MS = 5600;
const LEAD_MS = 1300;

function prefersReduced() {
  return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function useStageHeight() {
  const pick = () => {
    if (typeof window === 'undefined') return 600;
    if (window.innerWidth < 640) return 340;
    if (window.innerWidth < 1024) return 430;
    if (window.innerWidth < 1440) return 470;
    return 500;
  };
  const [h, setH] = useState(pick);
  useEffect(() => {
    const on = () => setH(pick());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return h;
}

function findNode(nodes, id) {
  if (!Array.isArray(nodes)) return null;
  for (const n of nodes) {
    if (!n) continue;
    if (n.id === id || n.key === id) return n;
    const f = findNode(n.children || n.items, id);
    if (f) return f;
  }
  return null;
}

/* Small visual that sits inside each floating feature card. */
function CardGlyph({ kind, color, s, d, params }) {
  if (kind === 'wave') {
    return (
      <div className="flex h-9 items-end gap-1">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className="vq-wave-bar flex-1 rounded-t-sm" style={{ height: '100%', background: `linear-gradient(180deg, ${color}, ${PALETTE.emerald}44)`, animationDelay: `${i * -0.26}s` }} />
        ))}
      </div>
    );
  }
  if (kind === 'convert') {
    return (
      <div className="flex items-center gap-2">
        <span className="chip border-gold/40 text-gold"><Waves size={10} /> {s.aRms.toFixed(2)} m/s²</span>
        <ArrowRight size={11} style={{ color }} />
        <span className="chip border-emerald/40 text-emerald"><Zap size={10} /> {s.harvest.toFixed(3)} W</span>
      </div>
    );
  }
  if (kind === 'regime') {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {['city', 'highway', 'rough', 'idle'].map((r) => (
          <span key={r} className="rounded-md border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em]"
            style={{ borderColor: d.regimeInfo.id === r ? `${color}aa` : 'rgba(207,169,138,0.16)', color: d.regimeInfo.id === r ? color : '#A998A8', background: d.regimeInfo.id === r ? `${color}18` : 'transparent' }}>
            {r}
          </span>
        ))}
      </div>
    );
  }
  if (kind === 'energy') {
    return (
      <div>
        <div className="mb-1 flex justify-between font-mono text-[9px] text-muted"><span>Stored {d.energyJ.toFixed(1)} J</span><span style={{ color }}>{d.energyPct.toFixed(0)}% of ½CV² max</span></div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-offwhite/10">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${d.energyPct}%`, background: color, boxShadow: `0 0 10px ${color}` }} />
        </div>
      </div>
    );
  }
  if (kind === 'risk') {
    return (
      <div className="space-y-1.5">
        {[['Survival', s.survival * 100, PALETTE.emerald], ['Brownout risk', s.brownoutRisk * 100, s.brownoutRisk < 0.3 ? PALETTE.emerald : s.brownoutRisk < 0.55 ? PALETTE.amber : PALETTE.coral]].map(([label, v, c]) => (
          <div key={label}>
            <div className="mb-0.5 flex justify-between font-mono text-[9px] text-muted"><span>{label}</span><span style={{ color: c }}>{v.toFixed(0)}%</span></div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-offwhite/10"><div className="h-full rounded-full" style={{ width: `${Math.min(100, v)}%`, background: c }} /></div>
          </div>
        ))}
      </div>
    );
  }
  if (kind === 'quiet') {
    return (
      <div className="flex items-center gap-2 font-mono text-[10px]">
        <span className="chip" style={{ color: d.color }}><BatteryCharging size={10} /> {s.V.toFixed(2)} V</span>
        <span className="text-muted">reserve</span>
        <span className="chip border-offwhite/15 text-offwhite/80">{s.duty > 0 ? `${(s.duty * 100).toFixed(0)}% duty` : 'sensors shed'}</span>
      </div>
    );
  }
  if (kind === 'cold') {
    const need = V_LIM.STARTUP;
    return (
      <div>
        <div className="mb-1 flex justify-between font-mono text-[9px] text-muted"><span>Bank {s.V.toFixed(3)} V</span><span>Startup {need.toFixed(1)} V</span></div>
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-offwhite/10">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, (s.V / 5) * 100)}%`, background: s.V >= need ? PALETTE.emerald : PALETTE.amber }} />
          <span className="absolute top-0 h-full w-px bg-offwhite/80" style={{ left: `${(need / 5) * 100}%` }} />
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 font-mono text-[10px]">
      <span className="chip border-champagne/30 text-champagne"><Layers size={10} /> {s.aRms.toFixed(2)} m/s²</span>
      <span className="chip" style={{ color: d.color }}><BatteryCharging size={10} /> {s.V.toFixed(2)} V</span>
      <span className="chip border-amber/30 text-amber"><Thermometer size={10} /> {params.temperature.toFixed(0)} °C</span>
    </div>
  );
}

/* ------------------------------- Hero ------------------------------- */
export default function LandingHero() {
  const sim = useSim();
  const { snapshot: s, derived: d, params, ui, dataSource } = sim;
  const reduce = useReducedMotion();
  const stageH = useStageHeight();
  const rootRef = useRef(null);
  const stageLayer = useRef(null);
  const annoLayer = useRef(null);
  const target = useRef({ x: 0, y: 0 });
  const cur = useRef({ x: 0, y: 0 });
  const parallaxRef = useRef({ x: 0, y: 0 });

  const [idx, setIdx] = useState(() => (prefersReduced() ? 0 : -1));
  const [playing, setPlaying] = useState(() => !prefersReduced());
  const [showPanel, setShowPanel] = useState(true);

  /* Progressive card sequence: truck first, then one card at a time. */
  useEffect(() => {
    if (!playing) return undefined;
    const id = setTimeout(() => setIdx((i) => (i < 0 ? 0 : (i + 1) % 8)), idx < 0 ? LEAD_MS : HOLD_MS);
    return () => clearTimeout(id);
  }, [idx, playing]);

  /* Damped cursor parallax. Transforms only: no React re-render. */
  const onMove = useCallback((e) => {
    if (reduce) return;
    const r = rootRef.current?.getBoundingClientRect();
    if (!r) return;
    target.current = {
      x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)),
      y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)),
    };
  }, [reduce]);
  const onLeave = useCallback(() => { target.current = { x: 0, y: 0 }; }, []);

  useEffect(() => {
    if (reduce) return undefined;
    let raf = 0;
    const tick = () => {
      const c = cur.current;
      const t = target.current;
      c.x += (t.x - c.x) * 0.055;
      c.y += (t.y - c.y) * 0.055;
      parallaxRef.current.x = c.x;
      parallaxRef.current.y = c.y;
      if (stageLayer.current) stageLayer.current.style.transform = `translate3d(${(c.x * -10).toFixed(2)}px, ${(c.y * -6).toFixed(2)}px, 0)`;
      if (annoLayer.current) annoLayer.current.style.transform = `translate3d(${(c.x * 16).toFixed(2)}px, ${(c.y * 10).toFixed(2)}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduce]);

  const telemetry = useMemo(() => ([
    ['VIBRATION FREQ', s.fDom.toFixed(1), 'Hz', PALETTE.gold],
    ['ACCELERATION', s.aRms.toFixed(2), 'm/s²', PALETTE.amber],
    ['HARVESTED POWER', s.harvest.toFixed(3), 'W', PALETTE.gold],
    ['ENERGY AVAILABILITY', d.energyPct.toFixed(0), '%', d.color],
    ['OPERATING TEMP', params.temperature.toFixed(0), '°C', PALETTE.amber],
    ['RELIABILITY ESTIMATE', (s.survival * 100).toFixed(0), '%', s.survival > 0.7 ? PALETTE.emerald : s.survival > 0.4 ? PALETTE.amber : PALETTE.coral],
  ]), [s, d, params.temperature]);

  const cards = useMemo(() => ([
    { n: '01', kicker: 'THE PROBLEM', title: 'Untapped Vehicle Vibrations', body: 'Vehicles continuously experience mechanical vibrations, but much of this energy remains unused.', glyph: 'wave', color: PALETTE.amber, to: 'road', cta: 'ROAD AI', stats: [['Vibration', `${s.aRms.toFixed(2)} m/s²`], ['Dominant', `${s.fDom.toFixed(1)} Hz`]] },
    { n: '02', kicker: 'THE OPPORTUNITY', title: 'Harvest Mechanical Energy', body: 'Explore the potential of converting suitable mechanical vibrations into electrical energy.', glyph: 'convert', color: PALETTE.gold, to: 'energy', cta: 'ENERGY LAB', stats: [['Harvest', `${s.harvest.toFixed(3)} W`], ['Efficiency', `${d.efficiency.toFixed(0)}%`]] },
    { n: '03', kicker: 'ROAD AI', title: 'Understand Road Conditions', body: 'Analyse changing road conditions and their influence on vibration availability.', glyph: 'regime', color: d.regimeInfo.color, to: 'road', cta: 'ROAD AI', stats: [['Regime', d.regimeInfo.label], ['Confidence', `${(s.regimeConf * 100).toFixed(0)}%`]] },
    { n: '04', kicker: 'ENERGY INTELLIGENCE', title: 'Predict Energy Availability', body: 'Evaluate potential energy generation under different operating conditions.', glyph: 'energy', color: d.color, to: 'simulation', cta: 'LIVE SIMULATION', stats: [['Bank', `${s.V.toFixed(2)} V`], ['Stored', `${d.energyJ.toFixed(1)} J`]] },
    { n: '05', kicker: 'RISK AI', title: 'Reliability-Aware Predictions', body: 'Investigate uncertainty, risk, and energy reliability with seeded Monte Carlo rollouts.', glyph: 'risk', color: PALETTE.coral, to: 'risk', cta: 'RISK AI', stats: [['Survival', `${(s.survival * 100).toFixed(0)}%`], ['Brownout risk', `${(s.brownoutRisk * 100).toFixed(0)}%`]] },
    { n: '06', kicker: 'QUIET-STRETCH SURVIVAL', title: 'Prepare for Low-Energy Conditions', body: 'Evaluate how long the system can operate when vibration energy becomes limited.', glyph: 'quiet', color: PALETTE.emerald, to: 'quiet', cta: 'QUIET-STRETCH', stats: [['Bank', `${s.V.toFixed(2)} V`], ['Duty', `${(s.duty * 100).toFixed(0)}%`]] },
    { n: '07', kicker: 'COLD-START', title: 'Evaluate Startup Resilience', body: 'Understand the energy required to initiate system operation from a depleted bank.', glyph: 'cold', color: PALETTE.champagne, to: 'cold', cta: 'COLD-START LAB', stats: [['Startup', `${V_LIM.STARTUP.toFixed(1)} V`], ['Now', `${s.V.toFixed(2)} V`]] },
    { n: '08', kicker: 'DIGITAL TWIN', title: 'Explore the Complete Engineering System', body: 'Interact with the vehicle, harvesting mechanism, and engineering analytics in one seeded twin.', glyph: 'twin', color: PALETTE.emerald, to: 'twin', cta: 'OPEN DIGITAL TWIN', stats: [['Scenario', d.scenarioInfo.label], ['Quality', ui.quality.toUpperCase()]] },
  ]), [s, d, params, ui.quality]);

  const comp = sim.selectedComponent;
  const node = comp ? (findNode(COMPONENT_TREE, comp) || {}) : null;
  const compName = node?.name || node?.title || node?.label || String(comp || '').replace(/_/g, ' ').toUpperCase();
  const compDesc = node?.fn || node?.role || node?.desc || node?.description || 'Modelled component of the truck energy twin. Select another part to inspect it.';

  const selectIdx = (i) => { setPlaying(false); setIdx(i); };
  const stepCard = (dir) => { setPlaying(false); setIdx((i) => ((i < 0 ? 0 : i) + dir + 8) % 8); };
  const current = idx >= 0 ? cards[idx] : null;

  const deck = (
    <div className="w-full">
      <div className="relative min-h-[186px] sm:min-h-[176px]">
        <AnimatePresence mode="wait" initial={false}>
          {current && (
            <motion.article
              key={current.n}
              initial={{ opacity: 0, x: 26, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1, transition: { duration: reduce ? 0 : 1.05, ease: EASE } }}
              exit={{ opacity: 0, x: -20, y: -6, scale: 0.975, transition: { duration: reduce ? 0 : 0.6, ease: 'easeInOut' } }}
              className="pointer-events-auto w-full rounded-2xl border p-4 backdrop-blur-md"
              style={{
                borderColor: `${current.color}55`,
                background: 'linear-gradient(155deg, rgba(34,17,38,0.92), rgba(14,9,18,0.95))',
                boxShadow: `0 22px 55px rgba(0,0,0,0.55), inset 0 1px 0 rgba(235,207,166,0.10), 0 0 34px ${current.color}26`,
              }}
            >
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.82fr)] sm:gap-4">
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.18em]" style={{ color: current.color }}>{current.n} · {current.kicker}</span>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: current.color, boxShadow: `0 0 10px ${current.color}` }} />
                  </div>
                  <h3 className="mt-2 font-display text-[16px] font-semibold leading-snug tracking-wide text-offwhite">{current.title}</h3>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{current.body}</p>
                </div>
                <div className="flex min-w-0 flex-col justify-between gap-3">
                  <CardGlyph kind={current.glyph} color={current.color} s={s} d={d} params={params} />
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-offwhite/5 pt-2.5 font-mono text-[9.5px] text-muted">
                    {current.stats.map(([k, v]) => (<span key={k} className="whitespace-nowrap">{k}: <span className="text-offwhite/90">{v}</span></span>))}
                  </div>
                  <button type="button" onClick={() => sim.setPage(current.to)} className="btn w-full justify-center px-3 py-2 text-[10px]" style={{ borderColor: `${current.color}66`, color: current.color }}>
                    {current.cta} <ArrowUpRight size={12} />
                  </button>
                </div>
              </div>
            </motion.article>
          )}
        </AnimatePresence>
      </div>
      {/* secondary positions: earlier cards become compact tabs */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {cards.map((c, i) => {
          const st = i === idx ? 'active' : i < idx ? 'past' : 'next';
          return (
            <button key={c.n} type="button" title={c.title} onClick={() => selectIdx(i)}
              className="rounded-md border px-1.5 py-1 font-mono text-[9px] transition-all duration-500"
              style={{
                borderColor: st === 'active' ? `${c.color}cc` : st === 'past' ? 'rgba(201,118,74,0.45)' : 'rgba(207,169,138,0.14)',
                background: st === 'active' ? `${c.color}22` : st === 'past' ? 'rgba(201,118,74,0.10)' : 'transparent',
                color: st === 'active' ? c.color : st === 'past' ? '#CFA98A' : '#A998A8',
                opacity: st === 'next' ? 0.6 : 1,
              }}>{c.n}</button>
          );
        })}
        <span className="ml-auto font-mono text-[9px] text-muted">{idx >= 0 ? `${idx + 1}/8` : '–/8'}</span>
      </div>
    </div>
  );

  return (
    <section
      ref={rootRef}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="relative mb-8 overflow-hidden rounded-2xl border border-champagne/10"
      style={{ background: 'radial-gradient(1200px 520px at 72% 38%, rgba(201,118,74,0.16), transparent 62%), radial-gradient(700px 380px at 12% 8%, rgba(34,17,38,0.9), transparent 70%), linear-gradient(160deg, #120B17 0%, #0E0912 55%, #160D1C 100%)' }}
    >
      {/* technical grid + soft glows */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.5]" style={{ backgroundImage: 'linear-gradient(rgba(207,169,138,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(207,169,138,0.07) 1px, transparent 1px)', backgroundSize: '48px 48px', maskImage: 'radial-gradient(ellipse at 60% 40%, black 20%, transparent 78%)', WebkitMaskImage: 'radial-gradient(ellipse at 60% 40%, black 20%, transparent 78%)' }} />
      <div className="pointer-events-none absolute -right-24 top-1/4 h-[420px] w-[420px] rounded-full blur-3xl" style={{ background: 'rgba(201,118,74,0.14)' }} />

      <div className="relative z-10 grid grid-cols-[minmax(0,1fr)] gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)] lg:items-start lg:gap-7 lg:p-8">
        {/* ---------- Copy column ---------- */}
        <motion.div className="min-w-0" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 1.3, ease: EASE }}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip border-champagne/30 bg-obsidian/60 text-champagne">INTELLIGENT VIBRATION ENERGY HARVESTING</span>
            <DataTag kind="SIMULATED" />
          </div>
          <h1 className="mt-4 font-display text-[32px] font-bold leading-[1.04] tracking-tight text-offwhite sm:text-[42px] xl:text-[52px]">
            TURN ROAD VIBRATIONS INTO{' '}
            <span className="bg-gradient-to-r from-[#E6A374] via-[#CFA98A] to-[#EBCFA6] bg-clip-text text-transparent">INTELLIGENT ENERGY.</span>
          </h1>
          <p className="mt-4 max-w-[54ch] text-[13px] leading-relaxed text-muted sm:text-sm">
            VIBRATIQ combines vehicle digital twins, vibration intelligence, predictive analytics, and reliability-aware simulations to explore how road-induced mechanical vibrations can support low-power automotive electronics.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button type="button" className="btn btn-primary px-5 py-3 text-[11px] tracking-[0.14em] transition-transform duration-700 hover:-translate-y-0.5" onClick={() => sim.setPage('twin')}>
              EXPLORE THE DIGITAL TWIN <ArrowUpRight size={14} />
            </button>
            <button type="button" className="btn btn-gold px-5 py-3 text-[11px] tracking-[0.14em] transition-transform duration-700 hover:-translate-y-0.5"
              onClick={() => document.getElementById('vq-story')?.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' })}>
              EXPERIENCE THE PLATFORM <ArrowRight size={14} />
            </button>
          </div>

          {/* Simulated telemetry */}
          <div className="mt-6">
            <div className="mb-2 flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted">
              Live-looking telemetry · simulated from the seeded engine · {dataSource.label}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {telemetry.map(([label, value, unit, color]) => (
                <div key={label} className="rounded-lg border border-champagne/12 bg-obsidian/55 px-2.5 py-2 backdrop-blur-sm transition-colors duration-700 hover:border-champagne/30">
                  <div className="flex items-center gap-1.5 text-[8.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                    <span className="h-1 w-1 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />{label}
                  </div>
                  <div className="mt-0.5 font-mono text-[15px] tabular-nums" style={{ color }}>
                    {value}<span className="ml-1 text-[9px] text-muted">{unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* ---------- Truck stage column ---------- */}
        <div className="relative min-w-0">
          <div ref={stageLayer} className="will-change-transform">
            <div className="relative">
              <TruckStage
                liveRef={sim.liveRef}
                paramsRef={sim.paramsRef}
                quality={ui.quality}
                xray={ui.xray}
                selected={sim.selectedComponent}
                showLabels={ui.showLabels}
                autoRotate={ui.autoRotate}
                cameraPreset={sim.camera.preset}
                cameraNonce={sim.camera.nonce}
                onSelect={sim.selectComponent}
                onClear={sim.clearSelection}
                parallaxRef={parallaxRef}
                showHud={false}
                height={stageH}
              />

              {/* top-left labels */}
              <div className="pointer-events-none absolute left-3 top-3 z-20 flex max-w-[42%] flex-wrap items-center gap-1.5 sm:max-w-[52%]">
                <span className="chip hidden border-emerald/40 bg-obsidian/75 text-electric sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald shadow-[0_0_8px_#C9764A]" /> SIMULATED DIGITAL TWIN</span>
                <Badge color={d.scenarioInfo.color}>{d.scenarioInfo.label.toUpperCase()}</Badge>
                {ui.xray && <Badge color={PALETTE.gold}>X-RAY</Badge>}
              </div>

              {/* top-right: truck controls */}
              <div className="absolute right-3 top-3 z-20 flex flex-wrap items-center justify-end gap-1.5">
                <button type="button" title={sim.running ? 'Pause twin' : 'Play twin'} aria-label={sim.running ? 'Pause twin' : 'Play twin'} className="btn px-2 py-1.5 text-[9px]" onClick={() => sim.toggleRun()}>
                  {sim.running ? <Pause size={11} /> : <Play size={11} />} <span className="hidden sm:inline">{sim.running ? 'PAUSE' : 'PLAY'}</span>
                </button>
                <button type="button" title="Reset camera" aria-label="Reset camera" className="btn px-2 py-1.5 text-[9px]" onClick={() => sim.setCameraPreset('full')}><RotateCcw size={11} /> <span className="hidden sm:inline">RESET VIEW</span></button>
                <button type="button" title="Toggle X-ray" aria-label="Toggle X-ray" className={`btn px-2 py-1.5 text-[9px] ${ui.xray ? 'btn-primary' : ''}`} onClick={() => sim.updateUi({ xray: !ui.xray })}><Eye size={11} /> <span className="hidden sm:inline">X-RAY</span></button>
              </div>

              {/* floating annotation around the truck */}
              <div ref={annoLayer} className="pointer-events-none absolute inset-0 z-10 hidden will-change-transform md:block">
                <div className="vq-float-slow absolute bottom-[30%] right-[4%] rounded-lg border border-champagne/25 bg-obsidian/65 px-2.5 py-1.5 backdrop-blur-sm">
                  <div className="text-[8px] font-semibold uppercase tracking-[0.16em] text-champagne/80">Harvester module</div>
                  <div className="font-mono text-[11px] text-gold">{s.harvest.toFixed(3)} W <span className="text-[8px] text-muted">simulated</span></div>
                </div>
                <div className="vq-float absolute bottom-[15%] left-[4%] rounded-lg border border-emerald/25 bg-obsidian/65 px-2.5 py-1.5 backdrop-blur-sm" style={{ animationDelay: '-2.4s' }}>
                  <div className="text-[8px] font-semibold uppercase tracking-[0.16em] text-champagne/80">Energy flow</div>
                  <div className="font-mono text-[10px] text-electric">ROAD → SUSPENSION → HARVEST → BANK → 3.3 V</div>
                </div>
              </div>

              {/* selected component panel */}
              <AnimatePresence>
                {comp && showPanel && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: reduce ? 0 : 0.7, ease: EASE }}
                    className="absolute left-3 top-14 z-20 w-[228px] rounded-xl border border-champagne/30 bg-obsidian/90 p-3 backdrop-blur-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[8px] font-semibold uppercase tracking-[0.18em] text-champagne/75">Selected component</div>
                        <div className="mt-0.5 font-display text-[13px] font-semibold tracking-wide text-offwhite">{compName}</div>
                      </div>
                      <button type="button" aria-label="Close component panel" className="btn px-1.5 py-0.5 text-[9px]" onClick={() => setShowPanel(false)}>×</button>
                    </div>
                    <p className="mt-1.5 text-[10px] leading-relaxed text-muted">{compDesc}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[9px]">
                      <span className="chip border-emerald/35 text-electric">Bank {s.V.toFixed(2)} V</span>
                      <span className="chip border-gold/35 text-gold">{s.harvest.toFixed(3)} W</span>
                    </div>
                    <button type="button" className="mt-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-champagne/80 hover:text-gold" onClick={() => sim.clearSelection()}>Clear selection</button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* stage footer caption */}
              <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-champagne/15 bg-obsidian/70 px-3 py-1 text-[8.5px] uppercase tracking-[0.16em] text-muted backdrop-blur-sm xl:flex">
                Simulated visualisation · not a connected physical truck · drag to orbit · scroll to zoom
              </div>
            </div>
          </div>

          {/* progressive feature deck, below the stage so it never covers the truck */}
          <div className="pointer-events-auto mt-3">
            {deck}
            <SequenceControls idx={idx} playing={playing} setPlaying={setPlaying} stepCard={stepCard} />
          </div>
        </div>
      </div>
    </section>
  );
}

function SequenceControls({ idx, playing, setPlaying, stepCard }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <button type="button" aria-label="Previous card" className="btn px-2 py-1 text-[9px]" onClick={() => stepCard(-1)}><ArrowLeft size={11} /></button>
      <button type="button" className="btn px-2.5 py-1 text-[9px]" onClick={() => setPlaying((p) => !p)}>
        {playing ? <Pause size={11} /> : <Play size={11} />} {playing ? 'PAUSE SEQUENCE' : 'PLAY SEQUENCE'}
      </button>
      <button type="button" aria-label="Next card" className="btn px-2 py-1 text-[9px]" onClick={() => stepCard(1)}><ArrowRight size={11} /></button>
      {playing ? (
        <button type="button" className="btn ml-auto px-2 py-1 text-[9px]" onClick={() => setPlaying(false)}><SkipForward size={11} /> SKIP</button>
      ) : (
        <button type="button" className="btn ml-auto px-2 py-1 text-[9px]" onClick={() => { setPlaying(true); }}><Play size={11} /> AUTO</button>
      )}
    </div>
  );
}

/* ---------------------------- Product story ---------------------------- */
export function ProductStory() {
  const sim = useSim();
  const { snapshot: s, derived: d, params } = sim;
  const reduce = useReducedMotion();

  const steps = useMemo(() => ([
    {
      n: '01', kicker: 'THE PROBLEM', title: 'Vehicle vibration is an underutilised energy source',
      body: 'Every moving vehicle makes small mechanical vibrations. Most of that motion leaves as heat and noise. VIBRATIQ treats it as a resource that can be modelled, predicted and used.',
      to: 'road', cta: 'OPEN ROAD AI',
      visual: (
        <div>
          <div className="flex h-24 items-end gap-1.5">
            {Array.from({ length: 22 }, (_, i) => (
              <span key={i} className="vq-wave-bar flex-1 rounded-t-sm" style={{ height: '100%', background: `linear-gradient(180deg, ${PALETTE.gold}, ${PALETTE.emerald}44)`, animationDelay: `${i * -0.24}s` }} />
            ))}
          </div>
          <div className="mt-2 flex justify-between font-mono text-[9.5px] text-muted"><span>road wave → tyre → suspension</span><span className="text-amber">{s.aRms.toFixed(2)} m/s² RMS · {s.fDom.toFixed(1)} Hz · simulated</span></div>
        </div>
      ),
    },
    {
      n: '02', kicker: 'THE OPPORTUNITY', title: 'Capture and convert suitable vibration energy',
      body: 'A sprung-mass harvester turns relative motion into electrical charge. The energy lab shows how road regime, speed and temperature change the power that is actually available.',
      to: 'energy', cta: 'OPEN ENERGY LAB',
      visual: (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-[9.5px] font-semibold uppercase tracking-[0.12em]">
            <span className="chip border-amber/35 text-amber"><Waves size={10} /> Mechanical {s.aRms.toFixed(2)} m/s²</span>
            <ArrowRight size={12} className="text-gold" />
            <span className="chip border-gold/40 text-gold"><Zap size={10} /> DC {s.harvest.toFixed(3)} W</span>
            <ArrowRight size={12} className="text-gold" />
            <span className="chip border-emerald/40 text-emerald"><BatteryCharging size={10} /> Bank {d.energyJ.toFixed(1)} J</span>
          </div>
          <div>
            <div className="mb-1 flex justify-between font-mono text-[9.5px] text-muted"><span>Modelled conversion efficiency</span><span className="text-gold">{d.efficiency.toFixed(0)}%</span></div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-offwhite/10"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, d.efficiency)}%`, background: `linear-gradient(90deg, ${PALETTE.amber}, ${PALETTE.gold})` }} /></div>
          </div>
        </div>
      ),
    },
    {
      n: '03', kicker: 'THE INTELLIGENCE', title: 'Predict operating conditions and energy availability',
      body: 'Road AI reads acceleration and frequency to classify the surface. Predictive analytics then estimate how much energy the supercapacitor will hold next, so the scheduler can plan ahead.',
      to: 'simulation', cta: 'OPEN LIVE SIMULATION',
      visual: (
        <div className="flex items-center gap-4">
          <div className="relative h-24 w-24 shrink-0 rounded-full" style={{ background: `conic-gradient(${d.color} ${Math.max(4, Math.min(100, d.energyPct)) * 3.6}deg, rgba(246,237,229,0.08) 0deg)` }}>
            <div className="absolute inset-[7px] flex flex-col items-center justify-center rounded-full bg-obsidian">
              <span className="font-mono text-lg" style={{ color: d.color }}>{d.energyPct.toFixed(0)}%</span>
              <span className="text-[8px] uppercase tracking-[0.14em] text-muted">available</span>
            </div>
          </div>
          <div className="min-w-0 flex-1 space-y-1.5 text-[10px]">
            <div className="flex justify-between gap-2"><span className="text-muted">Road regime</span><span style={{ color: d.regimeInfo.color }}>{d.regimeInfo.label}</span></div>
            <div className="flex justify-between gap-2"><span className="text-muted">Classifier confidence</span><span className="font-mono text-offwhite/90">{(s.regimeConf * 100).toFixed(0)}%</span></div>
            <div className="flex justify-between gap-2"><span className="text-muted">Bank voltage</span><span className="font-mono" style={{ color: d.color }}>{s.V.toFixed(2)} V</span></div>
            <div className="flex justify-between gap-2"><span className="text-muted">Scheduler duty</span><span className="font-mono text-electric">{(s.duty * 100).toFixed(0)}%</span></div>
          </div>
        </div>
      ),
    },
    {
      n: '04', kicker: 'THE RELIABILITY', title: 'Plan for uncertainty, cold-start and survival',
      body: 'Risk AI samples road switches and harvesting variance. Quiet-stretch and cold-start tools test whether the bank can keep the 3.3 V sensor rail alive when the road goes quiet or the bank is empty.',
      to: 'risk', cta: 'OPEN RISK AI',
      visual: (
        <div className="space-y-3">
          {[
            ['Survival probability', s.survival * 100, s.survival > 0.7 ? PALETTE.emerald : s.survival > 0.4 ? PALETTE.amber : PALETTE.coral],
            ['Brownout risk', s.brownoutRisk * 100, s.brownoutRisk < 0.3 ? PALETTE.emerald : s.brownoutRisk < 0.55 ? PALETTE.amber : PALETTE.coral],
            ['Cold-start threshold', (V_LIM.STARTUP / 5) * 100, PALETTE.champagne],
          ].map(([label, v, c]) => (
            <div key={label}>
              <div className="mb-1 flex justify-between font-mono text-[9.5px] text-muted"><span>{label}</span><span style={{ color: c }}>{v.toFixed(0)}%</span></div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-offwhite/10"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, v)}%`, background: c }} /></div>
            </div>
          ))}
          <div className="font-mono text-[9.5px] text-muted">Chance constraint ε = {(params.epsilon * 100).toFixed(0)}% · horizon {params.horizon} s · temperature {params.temperature.toFixed(0)} °C · seeded</div>
        </div>
      ),
    },
    {
      n: '05', kicker: 'THE SOLUTION', title: 'One integrated digital twin and engineering platform',
      body: 'The truck digital twin links the vehicle, harvester, power stage and sensor rail in a single seeded model. Every number on this site comes from the same engine and is labelled simulated, modelled or illustrative.',
      to: 'twin', cta: 'EXPLORE THE DIGITAL TWIN',
      visual: (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em]">
            {[['Road', PALETTE.amber], ['Suspension', PALETTE.gold], ['Harvester', PALETTE.copper || PALETTE.emerald], ['Supercapacitor', PALETTE.emerald], ['3.3 V sensor', PALETTE.electric]].map(([label, c], i, arr) => (
              <React.Fragment key={label}>
                <span className="rounded-md border px-2 py-1" style={{ borderColor: `${c}55`, color: c, background: `${c}12` }}>{label}</span>
                {i < arr.length - 1 && <ArrowRight size={11} className="text-muted" />}
              </React.Fragment>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
            <div className="rounded-lg border border-champagne/12 bg-obsidian/50 px-2.5 py-2"><div className="text-[8px] uppercase tracking-[0.14em] text-muted">Bank</div><div className="mt-0.5" style={{ color: d.color }}>{s.V.toFixed(2)} V</div></div>
            <div className="rounded-lg border border-champagne/12 bg-obsidian/50 px-2.5 py-2"><div className="text-[8px] uppercase tracking-[0.14em] text-muted">Rail</div><div className="mt-0.5" style={{ color: d.rail.color }}>{d.rail.label}</div></div>
            <div className="rounded-lg border border-champagne/12 bg-obsidian/50 px-2.5 py-2"><div className="text-[8px] uppercase tracking-[0.14em] text-muted">Data</div><div className="mt-0.5 text-muted">SIMULATED</div></div>
          </div>
        </div>
      ),
    },
  ]), [s, d, params]);

  return (
    <section id="vq-story" className="relative mb-10 scroll-mt-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-display text-[10px] uppercase tracking-[0.24em] text-champagne/75">THE PRODUCT STORY</div>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-wide text-offwhite sm:text-3xl">From road vibration to reliable energy</h2>
        </div>
        <DataTag kind="SIMULATED" />
      </div>
      <div className="space-y-4">
        {steps.map((st, i) => (
          <motion.article
            key={st.n}
            initial={reduce ? false : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.22 }}
            transition={{ duration: reduce ? 0 : 1.25, ease: EASE }}
            className="panel grid items-center gap-5 p-5 md:grid-cols-2 md:gap-7 md:p-6"
          >
            <div className={i % 2 ? 'md:order-2' : ''}>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-champagne/25 bg-obsidian/60 font-mono text-[10px] text-gold">{st.n}</span>
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-champagne/80">{st.kicker}</span>
              </div>
              <h3 className="mt-3 font-display text-xl font-semibold leading-snug tracking-wide text-offwhite sm:text-2xl">{st.title}</h3>
              <p className="mt-2 max-w-[56ch] text-[12.5px] leading-relaxed text-muted">{st.body}</p>
              <button type="button" className="btn mt-4 px-3.5 py-2 text-[10px] transition-transform duration-700 hover:-translate-y-0.5" onClick={() => sim.setPage(st.to)}>
                {st.cta} <ArrowUpRight size={12} />
              </button>
            </div>
            <div className={`rounded-xl border border-champagne/10 bg-obsidian/45 p-4 ${i % 2 ? 'md:order-1' : ''}`}>
              {st.visual}
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
