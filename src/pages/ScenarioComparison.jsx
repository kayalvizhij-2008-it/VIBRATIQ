import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { GitCompareArrows, Check, X } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { Panel, SectionHeader, DataTag, Badge, Segmented, MiniStat, InfoTip } from '../components/ui.jsx';
import { LineChart, BarChart } from '../components/charts.jsx';
import { PALETTE, compareScenarios, COMPARE_CONDITIONS, V_LIM } from '../engine/simulation.js';

const HORIZON_OPTIONS = [
  { id: 60, label: '60 s' },
  { id: 120, label: '120 s' },
  { id: 180, label: '180 s' },
  { id: 300, label: '300 s' },
];

export default function ScenarioComparison() {
  const sim = useSim();
  const { params } = sim;
  const [horizon, setHorizon] = useState(180);
  const [focus, setFocus] = useState(null);

  const results = useMemo(() => compareScenarios(params, horizon), [params, horizon]);

  const focused = focus ? results.find((r) => r.id === focus) : null;

  const series = useMemo(() => results.map((r) => ({
    name: r.label,
    color: r.color,
    data: r.traj.map((p) => ({ x: p.t, y: p.v })),
    width: focused && focused.id === r.id ? 2.6 : 1.5,
    opacity: !focused || focused.id === r.id ? 1 : 0.22,
    glow: !!focused && focused.id === r.id,
  })), [results, focused]);

  const minBars = useMemo(() => results.map((r, i) => ({
    x: i + 1,
    y: r.minV,
    color: focused && focused.id === r.id ? r.color : `${r.color}`,
    label: r.label,
    opacity: !focused || focused.id === r.id ? 1 : 0.45,
  })), [results, focused]);

  const survived = results.filter((r) => !r.brownout).length;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="12 · SCENARIO COMPARISON"
        title="Eight conditions, one starting point"
        desc="Every condition starts at 4.65 V with the same twin parameters and the same adaptive scheduler. Temperature and burst conditions replace only the stated variable, so differences come from that condition alone."
        right={(
          <>
            <Badge color={survived === results.length ? PALETTE.emerald : PALETTE.amber}>{survived}/{results.length} SURVIVE THE WINDOW</Badge>
            <DataTag kind="MODELLED" />
          </>
        )}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="label-xs">WINDOW</span>
          <Segmented options={HORIZON_OPTIONS} value={horizon} onChange={setHorizon} />
        </div>
        <div className="flex items-center gap-2 text-[10px] text-muted">
          <span>Start voltage {V_LIM.INITIAL.toFixed(2)} V · drop-out {V_LIM.CUTOFF.toFixed(2)} V</span>
          {focused && (
            <button type="button" className="btn px-2 py-1 text-[9px]" onClick={() => setFocus(null)}>
              <X size={11} /> CLEAR FOCUS
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_330px]">
        <div className="space-y-4">
          <Panel title="Bank voltage trajectories" eyebrow={`${results.length} CONDITIONS · SEEDED · ${horizon} s`} ticks
            right={<Badge color={PALETTE.champagne}>CLICK A ROW TO ISOLATE</Badge>}>
            <LineChart
              series={series}
              height={320}
              xLabel="Time (s)"
              yLabel="Supercapacitor voltage (V)"
              unit="V"
              yDomain={[2.9, 5.05]}
              refY={[{ y: V_LIM.CUTOFF, color: PALETTE.coral, label: 'Drop-out 3.2 V' }]}
              zoomable={false}
            />
          </Panel>

          <Panel title="Lowest bank voltage by condition" eyebrow="DROP-OUT LINE AT 3.20 V" ticks>
            <BarChart
              data={minBars}
              height={200}
              xLabel="Condition (1–8, see table)"
              yLabel="Minimum voltage (V)"
              yDomain={[2.9, 5.05]}
              yDigits={2}
              xDigits={0}
              thresholdLines={[{ y: V_LIM.CUTOFF, color: PALETTE.coral, label: 'Drop-out 3.2 V' }]}
            />
          </Panel>

          <Panel title="Condition results" eyebrow="SEEDED RUN · CLICK A ROW TO FOCUS THE CHART" ticks>
            <div className="scroll-thin -mx-1 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-champagne/15 text-[9px] uppercase tracking-[0.14em] text-muted">
                    <th className="px-2 py-2 font-semibold">#</th>
                    <th className="px-2 py-2 font-semibold">Condition</th>
                    <th className="px-2 py-2 font-semibold">Min V</th>
                    <th className="px-2 py-2 font-semibold">Final V</th>
                    <th className="px-2 py-2 font-semibold">Harvested</th>
                    <th className="px-2 py-2 font-semibold">Consumed</th>
                    <th className="px-2 py-2 font-semibold">Avg duty</th>
                    <th className="px-2 py-2 font-semibold">Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, i) => {
                    const active = focus === r.id;
                    return (
                      <tr key={r.id} onClick={() => setFocus(active ? null : r.id)}
                        className={`cursor-pointer border-b border-offwhite/5 text-[11px] transition-colors ${active ? 'bg-gold/[0.08]' : 'hover:bg-offwhite/[0.025]'}`}>
                        <td className="px-2 py-2 font-mono text-muted">{i + 1}</td>
                        <td className="px-2 py-2">
                          <span className="inline-flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />
                            <span className={active ? 'text-gold' : 'text-offwhite/90'}>{r.label}</span>
                          </span>
                        </td>
                        <td className="px-2 py-2 font-mono" style={{ color: r.brownout ? PALETTE.coral : PALETTE.electric }}>{r.minV.toFixed(3)} V</td>
                        <td className="px-2 py-2 font-mono text-offwhite/80">{r.finalV.toFixed(3)} V</td>
                        <td className="px-2 py-2 font-mono text-gold">{r.harvestE.toFixed(0)} J</td>
                        <td className="px-2 py-2 font-mono text-champagne">{r.consumedE.toFixed(0)} J</td>
                        <td className="px-2 py-2 font-mono text-offwhite/75">{(r.avgDuty * 100).toFixed(0)}%</td>
                        <td className="px-2 py-2">
                          {r.brownout
                            ? <span className="chip border-coral/45 bg-coral/10 text-coral">BROWNOUT</span>
                            : <span className="chip border-emerald/40 bg-emerald/10 text-electric">SURVIVED</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        {/* Focus panel */}
        <div className="space-y-4">
          {focused ? (
            <Panel title={focused.label} eyebrow="FOCUSED CONDITION" ticks right={<Badge color={focused.color} dot>ISOLATED</Badge>}>
              <div className="grid grid-cols-2 gap-2">
                <MiniStat label="Minimum voltage" value={focused.minV.toFixed(3)} unit="V" color={focused.brownout ? PALETTE.coral : PALETTE.electric} />
                <MiniStat label="Final voltage" value={focused.finalV.toFixed(3)} unit="V" color={PALETTE.champagne} />
                <MiniStat label="Energy harvested" value={focused.harvestE.toFixed(0)} unit="J" color={PALETTE.gold} />
                <MiniStat label="Energy consumed" value={focused.consumedE.toFixed(0)} unit="J" color={PALETTE.amber} />
                <MiniStat label="Average duty" value={(focused.avgDuty * 100).toFixed(0)} unit="%" color={PALETTE.electric} term="duty" />
                <MiniStat label="Survival score" value={(focused.survival * 100).toFixed(0)} unit="%" color={focused.survival > 0.6 ? PALETTE.emerald : PALETTE.amber} info="Modelled score from the lowest bank voltage relative to the 3.2 V drop-out." />
              </div>
              <div className="mt-3 rounded-lg border border-champagne/12 bg-obsidian/45 px-3 py-2.5 text-[10.5px] leading-relaxed text-muted">
                {focused.temp !== null && <>Temperature is set to <span className="font-mono text-amber">{focused.temp} °C</span> for this condition only. Harvesting is derated and auxiliary loss is included.</>}
                {focused.burst && <>A 0.95 W load pulse of 1.4 s repeats every 14 s on top of the adaptive base load.</>}
                {focused.temp === null && !focused.burst && <>Road profile: <span className="text-offwhite/85">{focused.scenario}</span>. Only the road excitation changes between road conditions.</>}
              </div>
              <button type="button" className="btn mt-3 w-full" onClick={() => { sim.setScenario(focused.scenario); sim.setPage('simulation'); }}>
                RUN THIS SCENARIO LIVE
              </button>
            </Panel>
          ) : (
            <Panel title="Focus a condition" eyebrow="COMPARE WITH INTENT" ticks right={<GitCompareArrows size={14} className="text-gold" />}>
              <p className="text-[11px] leading-relaxed text-muted">
                Click any row or bar to isolate one condition in the voltage chart and show its full result card.
              </p>
              <div className="mt-3 space-y-1.5">
                {COMPARE_CONDITIONS.map((c) => (
                  <button key={c.id} type="button" onClick={() => setFocus(c.id)}
                    className="flex w-full items-center gap-2 rounded-lg border border-champagne/12 px-2.5 py-1.5 text-left text-[10.5px] transition-colors hover:border-champagne/40">
                    <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                    <span className="text-offwhite/80">{c.label}</span>
                  </button>
                ))}
              </div>
            </Panel>
          )}

          <Panel title="Reading the chart" eyebrow="NOTES">
            <ul className="space-y-2 text-[10.5px] leading-relaxed text-muted">
              <li className="flex gap-2"><Check size={12} className="mt-0.5 shrink-0 text-emerald" /><span>All conditions start at {V_LIM.INITIAL.toFixed(2)} V. Ghost policies are not shown here; they are on the Quiet-Stretch and Live Simulation pages.</span></li>
              <li className="flex gap-2"><Check size={12} className="mt-0.5 shrink-0 text-emerald" /><span>Harvested and consumed energy are sums over the window in joules. They do not include leakage.</span></li>
              <li className="flex gap-2"><InfoTip term="brownout" /><span>A condition counts as brownout when its lowest bank voltage falls below 3.20 V at any time in the window.</span></li>
            </ul>
          </Panel>
        </div>
      </div>
    </motion.div>
  );
}
