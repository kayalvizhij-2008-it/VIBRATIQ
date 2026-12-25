import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, ShieldAlert, ShieldCheck, FlaskConical, Dice5, ArrowRight } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { RiskScene } from '../three/MiniScenes.jsx';
import { Panel, SectionHeader, DataTag, Badge, MiniStat, Slider, Segmented, InfoTip, StatusPill, Bar } from '../components/ui.jsx';
import { LineChart, BarChart, Gauge } from '../components/charts.jsx';
import { PALETTE, runMonteCarlo, clamp, V_LIM } from '../engine/simulation.js';

const ROLLOUT_OPTIONS = [
  { id: 200, label: '200' },
  { id: 400, label: '400' },
  { id: 800, label: '800' },
  { id: 1500, label: '1500' },
];

export default function RiskIntelligence() {
  const sim = useSim();
  const { params, snapshot: s, history, derived: d, updateParams } = sim;
  const [mc, setMc] = useState(null);
  const [busy, setBusy] = useState(true);
  const timerRef = useRef(null);

  const run = () => {
    setBusy(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const res = runMonteCarlo({
        seed: (params.seed + 101) >>> 0,
        rollouts: params.rollouts,
        horizon: params.horizon,
        params,
        epsilon: params.epsilon,
      });
      setMc(res);
      setBusy(false);
    }, 40);
  };

  useEffect(() => {
    run();
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.seed, params.rollouts, params.horizon, params.epsilon, params.capacitance, params.esr, params.temperature, params.coupling, params.loadCurrent, params.amplitudeScale, params.freqScale, params.stiffness, params.damping]);

  const newSeed = () => {
    updateParams({ seed: Math.floor(10000000 + Math.random() * 89999999) });
  };

  const withinBudget = s.brownoutRisk <= params.epsilon;

  const riskSeries = history.map((h) => ({ x: h.t, y: h.risk * 100 }));
  const survSeries = history.map((h) => ({ x: h.t, y: h.survival * 100 }));

  const histData = useMemo(() => {
    if (!mc) return [];
    return mc.hist.centers.map((c, i) => {
      const below = c < V_LIM.CUTOFF;
      const color = below ? PALETTE.coral : c < V_LIM.WARN ? PALETTE.amber : c < 4.25 ? PALETTE.champagne : PALETTE.emerald;
      return { x: c, y: mc.hist.counts[i], color, label: `final ${c.toFixed(2)} V · ${mc.hist.counts[i]} rollouts${below ? ' · brownout' : ''}` };
    });
  }, [mc]);

  const band = useMemo(() => {
    if (!mc) return null;
    return { x: mc.band.t, lo: mc.band.p5, hi: mc.band.p95, color: PALETTE.champagne, edges: true };
  }, [mc]);

  const bandSeries = mc ? [
    { name: 'Median final voltage', color: PALETTE.gold, data: mc.band.t.map((t, i) => ({ x: t, y: mc.band.p50[i] })), width: 2.2 },
  ] : [];

  const condColor = (p) => (p < 0.1 ? PALETTE.emerald : p < 0.3 ? PALETTE.champagne : p < 0.5 ? PALETTE.amber : PALETTE.coral);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="07 · RISK INTELLIGENCE"
        title="Monte Carlo & conformal risk forecasting"
        desc="Seeded rollouts sample road-regime switches and harvesting variance. They return brownout probability, survival probability and a conformal-style voltage band. A chance constraint keeps P(brownout) ≤ ε."
        right={(
          <>
            <StatusPill label={withinBudget ? 'WITHIN ε BUDGET' : 'ABOVE ε BUDGET'} color={withinBudget ? PALETTE.emerald : PALETTE.coral} />
            <button type="button" className="btn btn-gold" onClick={run} disabled={busy}><RefreshCw size={13} className={busy ? 'animate-spin' : ''} /> {busy ? 'RUNNING…' : 'RUN MONTE CARLO'}</button>
            <DataTag kind="MODELLED" />
          </>
        )}
      />

      <Panel className="mb-4" title="Uncertainty in 3D" eyebrow="VOLTAGE OUTCOME DISTRIBUTION · MODELLED" ticks right={<DataTag kind="MODELLED" />}>
        <RiskScene data={{ risk: mc?.brownoutProb ?? 0.05, survival: mc?.survivalProb ?? 0.95, epsilon: params.epsilon, ready: !!mc }} height={190} />
        <div className="mt-2 text-[10px] leading-relaxed text-muted">
          {mc
            ? `Bars shift with P(brownout) = ${(mc.brownoutProb * 100).toFixed(1)}% from ${params.rollouts} seeded rollouts. The amber line marks ε = ${(params.epsilon * 100).toFixed(0)}%.`
            : `Run Monte Carlo to update this distribution. The default view shows the ε budget of ${(params.epsilon * 100).toFixed(0)}%.`}
        </div>
      </Panel>

      {/* Controls */}
      <Panel className="mb-4" title="Simulation controls" eyebrow="CONFIGURABLE RISK ENGINE" ticks
        right={<span className="font-mono text-[10px] text-muted">seed {params.seed} · {params.rollouts} rollouts · horizon {params.horizon} s</span>}>
        <div className="grid gap-4 lg:grid-cols-[auto_1fr_1fr_auto] lg:items-end">
          <div>
            <div className="label-xs mb-1.5">Monte Carlo rollouts</div>
            <Segmented options={ROLLOUT_OPTIONS} value={params.rollouts} onChange={(v) => updateParams({ rollouts: v })} />
          </div>
          <Slider label="Prediction horizon" value={params.horizon} min={60} max={600} step={30} digits={0} unit="s" color="gold" onChange={(v) => updateParams({ horizon: v })} />
          <Slider label="Risk tolerance ε (chance constraint)" value={params.epsilon} min={0.01} max={0.2} step={0.01} digits={2} color="coral" term="chance" onChange={(v) => updateParams({ epsilon: v })} />
          <div className="flex items-end gap-2">
            <label className="block">
              <span className="label-xs mb-1.5 block">Random seed</span>
              <input type="number" className="field w-36 font-mono text-xs" value={params.seed}
                onChange={(e) => updateParams({ seed: Number(e.target.value) || 1 })} aria-label="Random seed" />
            </label>
            <button type="button" className="btn h-[38px]" onClick={newSeed} title="Pick a new random seed"><Dice5 size={14} /> SEED</button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-offwhite/5 pt-2.5 text-[10px] text-muted">
          <span><span className="uppercase tracking-[0.12em] text-muted/60">Model: </span>Markov regime switching (highway / city / rough / stop) × harvesting variance</span>
          <span><span className="uppercase tracking-[0.12em] text-muted/60">Policy: </span>chance-constrained duty allocation</span>
          <span><span className="uppercase tracking-[0.12em] text-muted/60">C = </span>{params.capacitance.toFixed(1)} F · T = {params.temperature.toFixed(0)} °C</span>
        </div>
      </Panel>

      {/* Outcome tiles */}
      <div className="mb-4 grid gap-4 lg:grid-cols-[1fr_1.15fr]">
        <Panel title="Probability outcomes" eyebrow={busy ? 'COMPUTING…' : `SEEDED MONTE CARLO · ${mc?.rollouts ?? 0} ROLLOUTS`} ticks right={<Badge color={PALETTE.champagne}>HORIZON {params.horizon} s</Badge>}>
          <div className="flex flex-wrap items-center justify-around gap-5">
            <Gauge
              value={(mc ? mc.survivalProb : 0) * 100} min={0} max={100} size={162} thickness={11}
              color={mc ? condColor(mc.brownoutProb) : PALETTE.muted} unit="%" label="SURVIVAL" digits={1}
              sublabel="P(Vcap stays above 3.2 V)"
            />
            <Gauge
              value={(mc ? mc.brownoutProb : 0) * 100} min={0} max={100} size={162} thickness={11}
              color={mc && mc.brownoutProb > params.epsilon ? PALETTE.coral : PALETTE.emerald} unit="%" label="BROWNOUT" digits={1}
              sublabel={`chance constraint ε = ${(params.epsilon * 100).toFixed(0)}%`}
            />
            <div className="grid min-w-[170px] flex-1 grid-cols-2 gap-2 lg:max-w-[210px]">
              <MiniStat label="P5 final" value={mc ? mc.p5Final.toFixed(2) : '—'} unit="V" color={PALETTE.amber} />
              <MiniStat label="Median final" value={mc ? mc.p50Final.toFixed(2) : '—'} unit="V" color={PALETTE.gold} />
              <MiniStat label="Mean final" value={mc ? mc.meanFinal.toFixed(2) : '—'} unit="V" color={PALETTE.gold} />
              <MiniStat label="P95 final" value={mc ? mc.p95Final.toFixed(2) : '—'} unit="V" color={PALETTE.emerald} />
              <MiniStat label="Worst min" value={mc ? mc.worstMin.toFixed(2) : '—'} unit="V" color={PALETTE.coral} className="col-span-2" />
            </div>
          </div>
          <div className="mt-4 rounded-lg border border-champagne/12 bg-obsidian/40 p-3">
            <div className="flex items-center justify-between text-[10px]">
              <span className="label-xs">Chance constraint check</span>
              <span className="font-mono" style={{ color: withinBudget ? PALETTE.emerald : PALETTE.coral }}>
                live risk {(s.brownoutRisk * 100).toFixed(0)}% {withinBudget ? '≤' : '>'} ε {(params.epsilon * 100).toFixed(0)}%
              </span>
            </div>
            <div className="relative mt-2">
              <Bar value={s.brownoutRisk * 100} color={withinBudget ? PALETTE.emerald : PALETTE.coral} height={7} />
              <span className="absolute -top-1 h-[15px] w-[2px] bg-gold" style={{ left: `${params.epsilon * 100}%`, boxShadow: '0 0 8px #EBCFA6' }} title={`ε = ${(params.epsilon * 100).toFixed(0)}%`} />
            </div>
            <div className="mt-1.5 text-[10px] leading-relaxed text-muted">
              Live estimate updates every simulated second with a small seeded rollout set. The full Monte Carlo run above uses {params.rollouts} rollouts over {params.horizon} s.
            </div>
          </div>
        </Panel>

        <Panel title="Monte Carlo distribution" eyebrow="FINAL SUPERCAPACITOR VOLTAGE" ticks right={busy ? <Badge color={PALETTE.amber}>COMPUTING…</Badge> : <Badge color={PALETTE.gold}>{mc?.rollouts} ROLLOUTS</Badge>}>
          {mc ? (
            <BarChart
              data={histData}
              height={265}
              xLabel="Final voltage (V)"
              yLabel="Rollouts"
              yDigits={0}
              xDigits={2}
              thresholdLines={[
                { y: 1, color: PALETTE.muted, label: '' },
              ]}
            />
          ) : (
            <div className="flex h-[265px] items-center justify-center text-xs text-muted">Running seeded rollouts…</div>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-coral" /> below 3.2 V (brownout)</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-amber" /> 3.2–3.75 V</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-champagne" /> 3.75–4.25 V</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-emerald" /> above 4.25 V</span>
            <span className="ml-auto font-mono">drop-out {V_LIM.CUTOFF.toFixed(1)} V</span>
          </div>
        </Panel>
      </div>

      {/* Band + timeline */}
      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Conformal uncertainty band" eyebrow="90% PREDICTION INTERVAL · FINITE-SAMPLE CORRECTION" ticks right={<InfoTip term="conformal" />}>
          {mc ? (
            <LineChart
              series={[
                { name: 'Median trajectory', color: PALETTE.gold, data: bandSeries[0].data, width: 2.2 },
                { name: 'P5 / P95 quantiles', color: PALETTE.champagne, data: mc.band.t.map((t, i) => ({ x: t, y: mc.band.p5[i] })), dashed: true, width: 1, opacity: 0.01, hideDot: true },
              ]}
              band={band}
              height={250}
              yLabel="Voltage (V)"
              xLabel="Time from now (s)"
              yDomain={[3.0, 5.05]}
              refY={[{ y: 3.2, color: PALETTE.coral, label: 'DROPOUT 3.2 V' }]}
              refY2={undefined}
            />
          ) : (
            <div className="flex h-[250px] items-center justify-center text-xs text-muted">Computing uncertainty band…</div>
          )}
          <div className="mt-2 rounded-lg border border-champagne/12 bg-obsidian/40 p-2.5 text-[10px] leading-relaxed text-muted">
            Band shows the 5th–95th percentile envelope of seeded rollouts (shaded, champagne). The 90% conformal quantile uses the finite-sample rank ⌈(n+1)·0.95⌉. <span className="text-champagne/80">Illustrative calibration — not a field-validated guarantee.</span>
          </div>
        </Panel>

        <Panel title="Risk timeline" eyebrow="LIVE BROWN-OUT RISK & SURVIVAL PROBABILITY" ticks right={<DataTag kind="SIMULATED" />}>
          <LineChart
            series={[
              { name: 'Survival probability (%)', color: PALETTE.emerald, data: survSeries, area: true },
              { name: 'Brownout risk (%)', color: PALETTE.coral, data: riskSeries },
            ]}
            height={250}
            yLabel="Probability (%)"
            xLabel="Simulated time (s)"
            yDomain={[0, 100]}
            xDigits={0}
            emptyText="Run the twin to build the live risk timeline…"
          />
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted">
            <span>Current survival <span className="font-mono text-emerald">{(s.survival * 100).toFixed(0)}%</span></span>
            <span>Current risk <span className="font-mono text-coral">{(s.brownoutRisk * 100).toFixed(0)}%</span></span>
            <span>Regime <span style={{ color: d.regimeInfo.color }}>{d.regimeInfo.label}</span></span>
          </div>
        </Panel>
      </div>

      {/* Explanation */}
      <Panel title="Risk explanation" eyebrow="HOW THE FORECAST WORKS" ticks right={<FlaskConical size={14} className="text-gold" />}>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-champagne/12 bg-obsidian/40 p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold"><ShieldAlert size={13} /> Brownout probability</div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Each rollout walks a random regime sequence (highway, city, rough, stop) and a random harvesting multiplier. A rollout counts as a brownout when the voltage crosses below 3.2 V at any step. P(brownout) is the fraction of rollouts that fail.
            </p>
          </div>
          <div className="rounded-lg border border-champagne/12 bg-obsidian/40 p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-electric"><ShieldCheck size={13} /> Chance constraint</div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              The scheduler treats ε as a risk budget. A smaller ε makes it reduce sensor duty earlier and keep a larger reserve. The duty rule targets P(brownout) ≤ ε over the prediction horizon of {params.horizon} s.
            </p>
          </div>
          <div className="rounded-lg border border-champagne/12 bg-obsidian/40 p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne"><ArrowRight size={13} /> Conformal band</div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              The shaded envelope comes from the 5th and 95th percentiles of the rollout trajectories, with a 90% conformal quantile using the finite-sample rank ⌈(n+1)·0.95⌉. It is an illustrative modelled band, not a validated guarantee.
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-muted">
          <InfoTip term="chance" /> <InfoTip term="conformal" /> <InfoTip term="modelled" />
          <span className="ml-1">All probabilities on this page are modelled from the seeded kernel. They are not physical measurements.</span>
        </div>
      </Panel>
    </motion.div>
  );
}
