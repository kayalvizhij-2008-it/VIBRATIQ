import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Radio, Waves, ArrowRight, Activity } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { Panel, SectionHeader, DataTag, Badge, MiniStat, Bar, Sparkline, InfoTip } from '../components/ui.jsx';
import { Gauge, SpectrumChart, LineChart } from '../components/charts.jsx';
import { RoadScene } from '../three/MiniScenes.jsx';
import {
  PALETTE, REGIMES, REGIME_ORDER, SCENARIOS, SCENARIO_ORDER, computeSpectrum, generateWaveform, classifyRoad,
} from '../engine/simulation.js';

export default function RoadIntelligence() {
  const sim = useSim();
  const { snapshot: s, params, ui, history, derived: d } = sim;
  const sc = SCENARIOS[ui.scenario] || SCENARIOS.city;

  /* local transition log */
  const [transitions, setTransitions] = useState([]);
  const lastReg = useRef(null);
  useEffect(() => {
    if (lastReg.current !== s.regime) {
      lastReg.current = s.regime;
      setTransitions((prev) => [{ t: s.t, regime: s.regime, conf: s.regimeConf }, ...prev].slice(0, 9));
    }
  }, [s.regime, s.t, s.regimeConf]);

  /* regime strip from sim history */
  const segments = useMemo(() => {
    const h = history.slice(-150);
    const out = [];
    h.forEach((x) => {
      const last = out[out.length - 1];
      if (last && last.regime === x.regime) {
        last.end = x.t;
        last.count += 1;
      } else {
        out.push({ regime: x.regime, start: x.t, end: x.t, count: 1 });
      }
    });
    const total = h.length || 1;
    return out.map((g) => ({ ...g, pct: (g.count / total) * 100 }));
  }, [history]);

  const specKey = Math.floor(s.t * 2);
  const spectrum = useMemo(
    () => computeSpectrum({ seed: (params.seed + specKey * 7919) >>> 0, aRms: Math.max(0.08, s.aRms), fDom: Math.max(0.8, s.fDom), bins: 52 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [specKey, params.seed, s.aRms, s.fDom]
  );

  const waveKey = Math.floor(s.t * 3);
  const wave = useMemo(
    () => generateWaveform({ seed: (params.seed + waveKey * 131) >>> 0, n: 150, aRms: Math.max(0.06, s.aRms), fDom: Math.max(0.6, s.fDom), dt: 0.04 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [waveKey, params.seed, s.aRms, s.fDom]
  );
  const waveSeries = wave.map((w) => ({ x: w.t, y: w.y }));

  const maxProb = Math.max(...REGIME_ORDER.map((r) => s.regimeProbs[r] ?? 0), 0.001);
  const rawCls = useMemo(() => classifyRoad(s.aRms, s.fDom, sc.speedKmh * params.speedScale), [s.aRms, s.fDom, sc.speedKmh, params.speedScale]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="04 · ROAD INTELLIGENCE"
        title="Hear the road through vibration"
        desc="A hidden-Markov-style classifier reads acceleration RMS, dominant frequency and vehicle speed. It outputs a road regime, a confidence score and a probability for every state."
        right={<><Badge color={d.regimeInfo.color} dot pulse>{d.regimeInfo.label}</Badge><DataTag kind="SIMULATED" /></>}
      />

      <Panel className="mb-4" title="Road profile in motion" eyebrow="VIBRATION WAVE THROUGH THE UNDERCARRIAGE · 3D RESPONSE" ticks right={<DataTag kind="ILLUSTRATIVE" />}>
        <RoadScene data={{ amp: s.aRms, freq: s.fDom, shock: s.shock }} height={190} />
        <div className="mt-2 text-[10px] leading-relaxed text-muted">
          The 3D wave is illustrative. Wave height and frequency follow acceleration RMS and dominant frequency from the live twin ({s.aRms.toFixed(2)} m/s² · {s.fDom.toFixed(1)} Hz).
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Current regime */}
        <Panel title="Current road regime" eyebrow="HMM CLASSIFIER OUTPUT" ticks right={<Radio size={14} style={{ color: d.regimeInfo.color }} />}>
          <div className="flex items-center gap-4">
            <Gauge value={s.regimeConf * 100} min={0} max={100} size={150} thickness={10} color={d.regimeInfo.color} unit="%" label="confidence" digits={0} />
            <div className="min-w-0">
              <div className="font-display text-xl font-semibold tracking-wide" style={{ color: d.regimeInfo.color }}>{d.regimeInfo.label}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">{sc.desc}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge color={sc.color}>{sc.label}</Badge>
                <Badge color={PALETTE.muted}>{sc.road}</Badge>
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <MiniStat label="Acceleration RMS" value={s.aRms.toFixed(3)} unit="m/s²" color={PALETTE.amber} term="rms" />
            <MiniStat label="Peak acceleration" value={s.aPeak.toFixed(2)} unit="m/s²" color={PALETTE.coral} />
            <MiniStat label="Dominant frequency" value={s.fDom.toFixed(2)} unit="Hz" color={PALETTE.gold} />
            <MiniStat label="Vehicle speed" value={Math.round(sc.speedKmh * params.speedScale)} unit="km/h" color={sc.color} />
          </div>
        </Panel>

        {/* HMM probabilities */}
        <Panel title="State probabilities" eyebrow="HMM POSTERIOR · TEMPORAL SMOOTHING" ticks
          right={<InfoTip term="regime" />}>
          <div className="space-y-3">
            {REGIME_ORDER.map((id) => {
              const r = REGIMES[id];
              const p = s.regimeProbs[id] ?? 0;
              const top = id === s.regime;
              return (
                <div key={id}>
                  <div className="mb-1 flex items-center justify-between text-[10.5px]">
                    <span className="flex items-center gap-2 font-semibold uppercase tracking-[0.12em]" style={{ color: top ? r.color : '#A998A8' }}>
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: r.color, boxShadow: top ? `0 0 8px ${r.color}` : 'none' }} />
                      {r.label}
                    </span>
                    <span className="font-mono tabular-nums" style={{ color: top ? r.color : '#A998A8' }}>{(p * 100).toFixed(1)}%</span>
                  </div>
                  <Bar value={(p / maxProb) * 100} color={r.color} height={5} />
                </div>
              );
            })}
          </div>
          <div className="mt-4 rounded-lg border border-champagne/12 bg-obsidian/45 p-2.5 text-[10px] leading-relaxed text-muted">
            Raw emission scores peak at <span style={{ color: REGIMES[rawCls.regime].color }}>{REGIMES[rawCls.regime].label}</span> ({(rawCls.confidence * 100).toFixed(0)}%). The displayed posterior is smoothed across time with a 14% mixing step so single bumps do not flip the regime.
          </div>
          <div className="mt-2 flex items-center gap-2 text-[9px] uppercase tracking-[0.14em] text-muted/60"><Badge color={PALETTE.champagne}>MODELLED HMM</Badge> illustrative classifier</div>
        </Panel>

        {/* Transition timeline */}
        <Panel title="Road transition timeline" eyebrow="REGIME SEGMENTS" ticks right={<span className="font-mono text-[10px] text-muted">{history.length} samples</span>}>
          {segments.length > 0 ? (
            <div className="flex h-7 w-full overflow-hidden rounded-md border border-champagne/10">
              {segments.map((g, i) => (
                <div key={i} title={`${REGIMES[g.regime]?.label} · ${g.start.toFixed(1)}–${g.end.toFixed(1)} s`}
                  className="h-full transition-all duration-300" style={{ width: `${Math.max(2, g.pct)}%`, background: `${REGIMES[g.regime]?.color || PALETTE.muted}cc` }} />
              ))}
            </div>
          ) : (
            <div className="flex h-7 items-center justify-center rounded-md border border-dashed border-champagne/15 text-[10px] text-muted">History builds while the twin runs</div>
          )}
          <div className="mt-3 space-y-1.5">
            {transitions.map((tr, i) => (
              <motion.div key={`${tr.t}-${i}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-2 rounded-md border border-champagne/10 bg-obsidian/40 px-2.5 py-1.5">
                <span className="font-mono text-[10px] text-muted">{tr.t.toFixed(1)} s</span>
                <ArrowRight size={11} className="text-champagne/50" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: REGIMES[tr.regime]?.color }}>{REGIMES[tr.regime]?.label}</span>
                <span className="ml-auto font-mono text-[10px] text-muted">{(tr.conf * 100).toFixed(0)}%</span>
              </motion.div>
            ))}
            {!transitions.length && <div className="py-4 text-center text-[11px] text-muted">No regime change yet in this run.</div>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-offwhite/5 pt-3 text-[10px] text-muted">
            <span className="label-xs">Switch road</span>
            {SCENARIO_ORDER.map((id) => (
              <button key={id} type="button" onClick={() => sim.setScenario(id)}
                className="rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] transition-colors"
                style={{ borderColor: ui.scenario === id ? `${SCENARIOS[id].color}99` : 'rgba(207,169,138,0.14)', color: ui.scenario === id ? SCENARIOS[id].color : '#A998A8' }}>
                {SCENARIOS[id].short}
              </button>
            ))}
          </div>
        </Panel>
      </div>

      {/* Waveform + spectrum */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Animated vibration waveform" eyebrow="ACCELERATION · ROLLING WINDOW" ticks
          right={<Badge color={PALETTE.amber}>{s.aRms.toFixed(2)} m/s² RMS</Badge>}>
          <LineChart
            series={[{ name: 'Acceleration', color: PALETTE.amber, data: waveSeries, area: true, glow: true }]}
            height={225}
            yLabel="Acceleration (m/s²)"
            xLabel="Window time (s)"
            yDigits={1}
            xDigits={1}
            showLegend={false}
            refY={[{ y: 0, color: PALETTE.muted, label: '' }]}
          />
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted">
            <span className="flex items-center gap-1.5"><Waves size={12} className="text-amber" /> Dominant {s.fDom.toFixed(1)} Hz</span>
            <span>Peak {s.aPeak.toFixed(2)} m/s²</span>
            <span className="ml-auto text-[9px] uppercase tracking-[0.14em] text-muted/60">SIMULATED EXCITATION · SEEDED</span>
          </div>
        </Panel>

        <Panel title="Frequency spectrum" eyebrow="DOMINANT FREQUENCY RESPONSE" ticks
          right={<Badge color={PALETTE.coral}>PEAK {s.fDom.toFixed(1)} Hz</Badge>}>
          <SpectrumChart data={spectrum} height={205} fDom={s.fDom} />
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-emerald" /> Low</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-gold" /> Medium</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-amber" /> High</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-coral" /> Peak</span>
            <span className="ml-auto text-[9px] uppercase tracking-[0.14em] text-muted/60">SIMULATED SPECTRUM (ILLUSTRATIVE FFT)</span>
          </div>
        </Panel>
      </div>

      {/* Road condition cards */}
      <Panel className="mt-4" title="Road conditions" eyebrow="DYNAMIC ROAD SURFACE LIBRARY" ticks right={<DataTag kind="ILLUSTRATIVE" />}>
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {SCENARIO_ORDER.map((id) => {
            const c = SCENARIOS[id];
            const on = ui.scenario === id;
            const spark = generateWaveform({ seed: 100 + id.length * 7, n: 36, aRms: Math.max(0.08, c.amp * 0.5), fDom: Math.max(1.4, c.freq || 1.4), dt: 0.05 }).map((w) => ({ y: w.y }));
            return (
              <button key={id} type="button" onClick={() => sim.setScenario(id)}
                className="group relative overflow-hidden rounded-xl border p-3 text-left transition-all duration-200"
                style={{ borderColor: on ? `${c.color}99` : 'rgba(207,169,138,0.14)', background: on ? `${c.color}0f` : 'rgba(14,9,18,0.42)' }}>
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px]" style={{ background: c.color, opacity: on ? 1 : 0.35, boxShadow: on ? `0 0 12px ${c.color}` : 'none' }} />
                <div className="flex items-center justify-between">
                  <span className="font-display text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: c.color }}>{c.label}</span>
                  {on && <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: c.color, boxShadow: `0 0 8px ${c.color}` }} />}
                </div>
                <div className="mt-1 font-mono text-[9.5px] text-muted">{Math.round(c.speedKmh)} km/h · {c.freq ? `${c.freq.toFixed(1)} Hz` : 'stationary'} · {c.amp.toFixed(2)} m/s²</div>
                <Sparkline data={spark} color={c.color} height={26} className="mt-2 opacity-80" />
                <p className="mt-1.5 line-clamp-2 text-[10px] leading-snug text-muted">{c.desc}</p>
              </button>
            );
          })}
        </div>
      </Panel>
    </motion.div>
  );
}
