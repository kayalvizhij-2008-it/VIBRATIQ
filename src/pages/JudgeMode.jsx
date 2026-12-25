import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, Play, Pause, RotateCcw, Trophy } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { JUDGE_STEPS } from '../data/content.js';
import { PALETTE } from '../engine/simulation.js';

const SUMMARY = [
  { k: 'THE PROBLEM', c: PALETTE.coral, v: 'A vibration-powered sensor node on a truck loses its energy source when the road goes quiet. The hard part is surviving the stop.' },
  { k: 'THE APPROACH', c: PALETTE.gold, v: 'A seeded Tier 2 physics twin of the truck is coupled with a chance-constrained scheduler that sets sensor duty from predicted reserve.' },
  { k: 'HARVESTING PATHWAY', c: PALETTE.emerald, v: 'Road → wheel → suspension → harvester → rectifier → supercapacitor → regulator → 3.3 V sensor electronics. P = F × v at the harvester.' },
  { k: 'QUIET-STRETCH CHALLENGE', c: PALETTE.amber, v: 'Harvesting falls to zero at the stop. Stored energy in the supercapacitor carries the load while reserve falls toward the 3.2 V drop-out.' },
  { k: 'RISK MODEL', c: PALETTE.champagne, v: 'Seeded Monte Carlo rollouts estimate brownout and survival probability. A conformal-style band shows the spread of the modelled outcomes.' },
  { k: 'SCHEDULING', c: PALETTE.electric, v: 'The scheduler lowers sensor duty only when P(brownout) would exceed the ε budget. Fixed-duty and hysteresis policies run as ghost baselines from the same start.' },
  { k: 'MODELLED OUTCOME', c: PALETTE.gold, v: 'In this twin the adaptive policy keeps the bank above drop-out longer than fixed duty on the quiet stretch. Compare the ghost cores on screen.' },
  { k: 'VALIDATION LIMITS', c: PALETTE.muted, v: 'Tier 2 modelled twin. Not a physical measurement and not experimentally validated. Uploaded CSV data is labelled real input data and is not used for calibration. HIL shows CONNECTED only when a serial port is open.' },
];

/* Full-screen guided presentation for judges. Steps drive the real pages behind the overlay. */
export default function JudgeMode() {
  const sim = useSim();
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [started, setStarted] = useState(false);
  const entryRef = useRef(null);
  const progRef = useRef(0);
  const simRef = useRef(sim);
  simRef.current = sim;

  // Save the entry state once, then hand control to the overlay.
  useEffect(() => {
    if (entryRef.current) return;
    const s = simRef.current;
    entryRef.current = {
      page: s.page, viewMode: s.ui.viewMode, xray: s.ui.xray, exploded: s.ui.exploded,
      scenario: s.ui.scenario, scheduler: s.ui.scheduler,
    };
  }, []);

  const applyStep = useCallback((i) => {
    const s = simRef.current;
    const step = JUDGE_STEPS[i];
    if (!step) return;
    s.setPage(step.page);
    s.updateUi({ scenario: step.scenario, xray: step.xray, exploded: step.exploded, autoRotate: false });
    if (step.id === 'quiet') {
      if (!s.challenge.active) s.startChallenge();
    } else if (s.challenge.active) {
      s.exitChallenge();
    }
    s.setCameraPreset(step.camera);
  }, []);

  // Apply the current step whenever the index changes.
  useEffect(() => {
    progRef.current = 0;
    setProgress(0);
    applyStep(idx);
    setStarted(true);
  }, [idx, applyStep]);

  const finish = useCallback(() => {
    const s = simRef.current;
    const e = entryRef.current;
    if (s.challenge.active) s.exitChallenge();
    if (e) {
      s.updateUi({ viewMode: e.viewMode, xray: e.xray, exploded: e.exploded, scenario: e.scenario, scheduler: e.scheduler });
      s.setPage(e.page === 'judge' ? 'command' : e.page);
    } else {
      s.setPage('command');
    }
  }, []);

  // ESC leaves the presentation.
  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key === 'Escape') finish();
      else if (ev.key === 'ArrowRight') setIdx((i) => Math.min(JUDGE_STEPS.length - 1, i + 1));
      else if (ev.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
      else if (ev.key === ' ') { ev.preventDefault(); setPlaying((p) => !p); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish]);

  // Autoplay progress over the step duration.
  const step = JUDGE_STEPS[idx];
  useEffect(() => {
    if (!playing || !started) return undefined;
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const next = progRef.current + dt / step.duration;
      if (next >= 1) {
        if (idx < JUDGE_STEPS.length - 1) {
          progRef.current = 0;
          setProgress(0);
          setIdx((x) => x + 1);
        } else {
          progRef.current = 1;
          setProgress(1);
          setPlaying(false);
        }
        return;
      }
      progRef.current = next;
      setProgress(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, idx, step.duration, started]);

  const s = sim.snapshot;
  const d = sim.derived;
  const isLast = idx === JUDGE_STEPS.length - 1;
  const done = isLast && !playing && progress >= 1;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] flex flex-col bg-obsidian/95 backdrop-blur-md"
      role="dialog" aria-label="Judge presentation"
    >
      {/* Top bar */}
      <div className="flex items-center justify-between gap-3 border-b border-champagne/10 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-gold/40 bg-gold/10 text-gold"><Trophy size={14} /></span>
          <div>
            <div className="font-display text-[11px] font-bold tracking-[0.22em] text-gold">VIBRATIQ · JUDGE PRESENTATION</div>
            <div className="text-[9px] uppercase tracking-[0.16em] text-muted">Guided tour · live twin behind this overlay</div>
          </div>
        </div>
        <button type="button" className="btn" onClick={finish}><X size={13} /> EXIT <span className="hidden text-muted sm:inline">· ESC</span></button>
      </div>

      {/* Step dots + progress */}
      <div className="flex items-center gap-3 border-b border-champagne/10 px-4 py-2.5 sm:px-6">
        <div className="flex flex-1 items-center gap-1.5">
          {JUDGE_STEPS.map((st, i) => (
            <button key={st.id} type="button" aria-label={`Go to step ${st.step}`} onClick={() => { setIdx(i); setPlaying(true); }}
              className="group relative h-1.5 flex-1 overflow-hidden rounded-full bg-offwhite/10">
              <span className="absolute inset-y-0 left-0 rounded-full transition-all"
                style={{
                  width: i < idx ? '100%' : i === idx ? `${Math.max(2, progress * 100)}%` : '0%',
                  background: i === idx ? PALETTE.gold : PALETTE.emerald,
                  boxShadow: i === idx ? `0 0 8px ${PALETTE.gold}` : 'none',
                }} />
            </button>
          ))}
        </div>
        <span className="shrink-0 font-mono text-[10px] text-muted">{String(idx + 1).padStart(2, '0')} / {String(JUDGE_STEPS.length).padStart(2, '0')}</span>
      </div>

      {/* Main */}
      <div className="flex flex-1 items-center overflow-y-auto">
        {done && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-5xl px-5 py-6 lg:px-8">
            <div className="mb-2 flex items-center gap-2">
              <span className="h-px w-8 bg-gold/70" />
              <span className="label-xs text-gold">FINAL SUMMARY · {JUDGE_STEPS.length} STEPS COMPLETE</span>
            </div>
            <h2 className="font-display text-3xl font-semibold tracking-wide text-offwhite sm:text-4xl">VIBRATIQ in one page</h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {SUMMARY.map((x) => (
                <div key={x.k} className="rounded-lg border border-champagne/12 bg-obsidian/55 px-3.5 py-3">
                  <div className="label-xs mb-1" style={{ color: x.c }}>{x.k}</div>
                  <div className="text-[11.5px] leading-relaxed text-offwhite/80">{x.v}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={finish}><Trophy size={14} /> EXIT PRESENTATION</button>
              <button type="button" className="btn" onClick={() => { progRef.current = 0; setProgress(0); setIdx(0); setPlaying(true); }}>
                <RotateCcw size={13} /> REPLAY FROM STEP 01
              </button>
            </div>
          </motion.div>
        )}
        <div className={`mx-auto w-full max-w-6xl gap-6 px-5 py-6 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:px-8 ${done ? 'hidden' : 'grid'}`}>
          <AnimatePresence mode="wait">
            <motion.div key={step.id}
              initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
              <div className="mb-3 flex items-center gap-2">
                <span className="h-px w-8 bg-gold/70" />
                <span className="label-xs text-gold">{step.kicker}</span>
              </div>
              <h2 className="font-display text-3xl font-semibold leading-tight tracking-wide text-offwhite sm:text-4xl xl:text-[46px]">
                {step.title}
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-offwhite/75 sm:text-base">{step.body}</p>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {step.focus.map((f) => (
                  <span key={f} className="rounded-full border border-champagne/20 bg-obsidian/60 px-3 py-1 text-[10px] uppercase tracking-[0.12em] text-champagne">{f}</span>
                ))}
              </div>
              <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-champagne/12 bg-obsidian/55 px-3 py-2 text-[10px] text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald" /> Live page behind: <span className="font-mono text-offwhite/80">{step.page}</span>
                <span className="text-muted/60">·</span> camera <span className="font-mono text-offwhite/80">{step.camera}</span>
                <span className="text-muted/60">·</span> {step.duration} s
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Live strip */}
          <motion.div key={`pulse-${step.id}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }}
            className="panel corner-ticks p-5">
            <div className="label-xs mb-3">LIVE TWIN · SIMULATED · t = {s.t.toFixed(1)} s</div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { k: 'Bank voltage', v: `${s.V.toFixed(2)} V`, c: d.color },
                { k: 'Terminal voltage', v: `${s.vTerm.toFixed(2)} V`, c: d.rail.color },
                { k: 'Harvested power', v: `${s.harvest.toFixed(3)} W`, c: PALETTE.gold },
                { k: 'Sensor duty', v: `${(s.duty * 100).toFixed(0)}%`, c: PALETTE.electric },
                { k: 'Stored energy', v: `${d.energyJ.toFixed(1)} J`, c: PALETTE.emerald },
                { k: 'Brownout risk', v: `${(s.brownoutRisk * 100).toFixed(0)}%`, c: s.brownoutRisk > 0.4 ? PALETTE.coral : PALETTE.emerald },
                { k: 'Survival', v: `${(s.survival * 100).toFixed(0)}%`, c: s.survival > 0.6 ? PALETTE.emerald : PALETTE.amber },
                { k: 'Stored energy share', v: `${d.energyPct.toFixed(0)}%`, c: PALETTE.champagne },
                { k: 'Road regime', v: d.regimeInfo.label, c: d.regimeInfo.color },
              ].map((x) => (
                <div key={x.k} className="rounded-lg border border-champagne/10 bg-obsidian/50 px-3 py-2.5">
                  <div className="text-[9px] uppercase tracking-[0.12em] text-muted">{x.k}</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums" style={{ color: x.c }}>{x.v}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-center text-[10px] leading-relaxed text-muted">
              This strip reads the real seeded twin at 10 Hz while the page behind the overlay runs.
            </div>
          </motion.div>
        </div>
      </div>

      {/* Bottom controls */}
      <div className="border-t border-champagne/10 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <button type="button" className="btn" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}
            style={{ opacity: idx === 0 ? 0.4 : 1 }}>
            <ChevronLeft size={14} /> PREVIOUS
          </button>
          <div className="flex items-center gap-2">
            <button type="button" className="btn" onClick={() => setPlaying((p) => !p)} title="Pause or resume autoplay">
              {playing ? <Pause size={13} /> : <Play size={13} />} {playing ? 'PAUSE' : done ? 'REPLAY STEP' : 'PLAY'}
            </button>
            <button type="button" className="btn" onClick={() => { progRef.current = 0; setProgress(0); setIdx(0); setPlaying(true); }} title="Restart presentation">
              <RotateCcw size={13} /> RESTART
            </button>
          </div>
          {isLast ? (
            <button type="button" className="btn btn-primary" onClick={finish}><Trophy size={14} /> FINISH</button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => { setIdx((i) => Math.min(JUDGE_STEPS.length - 1, i + 1)); setPlaying(true); }}>
              NEXT <ChevronRight size={14} />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
