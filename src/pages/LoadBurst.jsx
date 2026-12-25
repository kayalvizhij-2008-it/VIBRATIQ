import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Zap, Radio, Activity, AlertTriangle, Play } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { Panel, SectionHeader, DataTag, Badge, Slider, Segmented, MetricTile, InfoTip } from '../components/ui.jsx';
import { LineChart } from '../components/charts.jsx';
import { BurstScene } from '../three/MiniScenes.jsx';
import { PALETTE, simulateLoadBurst, SCENARIOS, V_LIM } from '../engine/simulation.js';

const HORIZON = 60;
const SCENARIO_OPTIONS = [
  { id: 'city', label: 'City' },
  { id: 'highway', label: 'Highway' },
  { id: 'rough', label: 'Rough' },
  { id: 'idle', label: 'Idle' },
  { id: 'stop', label: 'Stop' },
];

export default function LoadBurst() {
  const sim = useSim();
  const { params } = sim;
  const [scenario, setScenario] = useState('city');
  const [baseDuty, setBaseDuty] = useState(1);
  const [burstCurrent, setBurstCurrent] = useState(0.6);
  const [burstDuration, setBurstDuration] = useState(1.2);
  const [burstInterval, setBurstInterval] = useState(10);

  const res = useMemo(
    () => simulateLoadBurst({ params, scenario, horizon: HORIZON, baseDuty, burstCurrent, burstDuration, burstInterval }),
    [params, scenario, baseDuty, burstCurrent, burstDuration, burstInterval]
  );

  const voltageSeries = useMemo(() => [
    {
      name: 'Terminal voltage (V)',
      color: res.minV < V_LIM.CUTOFF ? PALETTE.coral : PALETTE.electric,
      data: res.samples.filter((s) => s.t % 0.1 < 0.051).map((s) => ({ x: s.t, y: s.vTerm })),
      glow: true, width: 2.1, area: true,
    },
    {
      name: 'Bank voltage (V)',
      color: PALETTE.champagne,
      data: res.samples.filter((s) => s.t % 0.1 < 0.051).map((s) => ({ x: s.t, y: s.v })),
      width: 1.5, dashed: true,
    },
  ], [res]);

  const currentSeries = useMemo(() => [
    {
      name: 'Load current (A)',
      color: PALETTE.amber,
      data: res.samples.filter((s) => s.t % 0.1 < 0.051).map((s) => ({ x: s.t, y: s.current })),
      glow: true, width: 2, area: true,
    },
    {
      name: 'Harvested power (W)',
      color: PALETTE.emerald,
      data: res.samples.filter((s) => s.t % 0.1 < 0.051).map((s) => ({ x: s.t, y: s.harvest })),
      width: 1.3, opacity: 0.7,
    },
  ], [res]);

  const burstEvents = useMemo(() => res.burstTimes.map((bt) => {
    const win = res.samples.filter((s) => s.t >= bt && s.t < bt + burstDuration);
    const minTerm = win.length ? Math.min(...win.map((s) => s.vTerm)) : null;
    const peakI = win.length ? Math.max(...win.map((s) => s.current)) : null;
    return { t: bt, minTerm, peakI, brownout: minTerm !== null && minTerm < V_LIM.CUTOFF };
  }), [res, burstDuration]);

  const refX = useMemo(
    () => res.burstTimes.map((t) => ({ x: t, color: PALETTE.amber, label: `Burst ${t.toFixed(0)} s` })),
    [res.burstTimes]
  );

  const sc = SCENARIOS[scenario];
  const brownoutColor = res.brownout ? PALETTE.coral : PALETTE.emerald;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="11 · LOAD BURST SIMULATOR"
        title="What a radio burst does to the 3.3 V rail"
        desc="A periodic communication burst adds a short current pulse on top of the scheduled sensor load. Watch terminal voltage sag through the capacitor ESR and recover when the burst ends. All values are modelled."
        right={(
          <>
            <Badge color={brownoutColor} dot>{res.brownout ? 'BROWNOUT IN WINDOW' : 'RAIL HOLDS'}</Badge>
            <DataTag kind="MODELLED" />
          </>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
        {/* Controls */}
        <div className="space-y-4">
          <Panel title="Burst settings" eyebrow="OFFLINE LAB SWEEP" ticks right={<Zap size={15} className="text-amber" />}>
            <div className="space-y-3.5">
              <div>
                <div className="label-xs mb-1.5">Road scenario</div>
                <Segmented options={SCENARIO_OPTIONS} value={scenario} onChange={setScenario} full />
                <div className="mt-1.5 text-[10px] text-muted">{sc.label} · {sc.speedKmh} km/h · baseline harvest comes from this road.</div>
              </div>
              <Slider label="Base sensor duty" value={baseDuty} min={0.2} max={1} step={0.05} digits={2} unit="×" color="emerald" term="duty" onChange={setBaseDuty} />
              <Slider label="Burst current" value={burstCurrent} min={0.1} max={1.5} step={0.05} digits={2} unit="A" color="amber"
                info="Extra current drawn at 3.3 V during each burst, before regulator efficiency." onChange={setBurstCurrent} />
              <Slider label="Burst duration" value={burstDuration} min={0.2} max={4} step={0.1} digits={1} unit="s" color="amber" onChange={setBurstDuration} />
              <Slider label="Interval between bursts" value={burstInterval} min={4} max={20} step={1} digits={0} unit="s" color="champagne" onChange={setBurstInterval} />
              <div className="rounded-lg border border-champagne/12 bg-obsidian/45 px-3 py-2 text-[10px] leading-relaxed text-muted">
                Start voltage is {V_LIM.INITIAL.toFixed(2)} V. The offline sweep uses the adaptive scheduler for the base load and the current twin parameters (C {params.capacitance.toFixed(1)} F · ESR {(params.esr * 1000).toFixed(0)} mΩ · {params.temperature.toFixed(0)} °C).
              </div>
            </div>
          </Panel>

          <Panel title="Inject on the live twin" eyebrow="REAL-TIME 3D SYNC" ticks right={<Radio size={14} className="text-emerald" />}>
            <p className="text-[11px] leading-relaxed text-muted">
              Send the same burst to the running seeded simulation. The 3D energy rivers and the supercapacitor core react immediately while the twin is running.
            </p>
            <button type="button" className="btn btn-primary mt-3 w-full"
              onClick={() => sim.triggerBurst(burstCurrent, burstDuration)}>
              <Play size={13} /> INJECT {(burstCurrent * 3.3).toFixed(2)} W FOR {burstDuration.toFixed(1)} s
            </button>
            <p className="mt-2 text-[10px] leading-relaxed text-muted">
              Burst extra load is +{((burstCurrent * 3.3) / 0.88).toFixed(2)} W at the bank. Open the Digital Twin to watch the core sag and recover.
            </p>
          </Panel>

          <Panel title="Model note" eyebrow="WHAT THIS IS NOT">
            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
              <InfoTip term="esr" />
              <span>The sag is mostly I × ESR at the terminal plus the energy taken from the bank during the pulse. This lab does not model radio packet timing or temperature rise during the burst.</span>
            </p>
          </Panel>
        </div>

        {/* Results */}
        <div className="space-y-4">
          <Panel title="Load burst response" eyebrow="SUPERCAPACITOR SAG UNDER PULSED LOAD · 3D" ticks right={<DataTag kind="ILLUSTRATIVE" />}>
            <BurstScene data={{ current: burstCurrent, duration: burstDuration, interval: burstInterval, minV: res.minV, brownout: res.brownout }} height={190} />
            <div className="mt-2 text-[10px] leading-relaxed text-muted">
              Each pulse makes the core sag and the cells flash. Pulse timing and colour follow the burst settings and the lowest terminal voltage ({res.minV.toFixed(3)} V).
            </div>
          </Panel>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <MetricTile label="Lowest terminal voltage" value={res.minV} digits={3} unit="V" color={brownoutColor} icon={<AlertTriangle size={12} />} term="brownout"
              sub={res.brownout ? `Below ${V_LIM.CUTOFF.toFixed(2)} V drop-out` : `Margin ${(res.minV - V_LIM.CUTOFF).toFixed(3)} V`} />
            <MetricTile label="Peak current" value={res.peakCurrent} digits={3} unit="A" color={PALETTE.amber} icon={<Zap size={12} />} sub="Base load + burst pulse" />
            <MetricTile label="Peak load power" value={res.peakPower} digits={2} unit="W" color={PALETTE.gold} icon={<Activity size={12} />} sub="At the 3.3 V rail" />
            <MetricTile label="Brownout probability" value={res.brownoutProb * 100} digits={0} unit="%" color={res.brownoutProb > 0.4 ? PALETTE.coral : res.brownoutProb > 0.15 ? PALETTE.amber : PALETTE.emerald}
              icon={<AlertTriangle size={12} />} info="Modelled estimate from the voltage margin: it rises as the lowest terminal voltage approaches the 3.2 V drop-out." sub="From the margin to 3.20 V" />
            <MetricTile label="Final bank voltage" value={res.finalV} digits={3} unit="V" color={res.finalV >= V_LIM.CUTOFF ? PALETTE.electric : PALETTE.coral} sub={`After ${HORIZON} s window`} />
          </div>

          <Panel title="Terminal and bank voltage" eyebrow="ESR SAG DURING EACH BURST · AMBER LINES MARK BURSTS" ticks
            right={<Badge color={PALETTE.amber}>{res.burstTimes.length} BURSTS</Badge>}>
            <LineChart
              series={voltageSeries}
              height={250}
              xLabel="Time (s)"
              yLabel="Voltage (V)"
              unit="V"
              yDomain={[Math.min(2.9, res.minV - 0.12), 5.05]}
              refX={refX}
              refY={[{ y: V_LIM.CUTOFF, color: PALETTE.coral, label: 'Drop-out 3.2 V' }]}
              zoomable={false}
            />
          </Panel>

          <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
            <Panel title="Current and harvesting" eyebrow="LOAD CURRENT vs INCOMING POWER" ticks>
              <LineChart
                series={currentSeries}
                height={220}
                xLabel="Time (s)"
                yLabel="A / W"
                yDigits={2}
                refX={refX}
                zoomable={false}
              />
            </Panel>
            <Panel title="Burst events" eyebrow="EACH PULSE IN THE WINDOW" ticks>
              {burstEvents.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted">No bursts in this window. Lower the interval.</div>
              ) : (
                <div className="scroll-thin max-h-[220px] overflow-y-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-champagne/15 text-[9px] uppercase tracking-[0.14em] text-muted">
                        <th className="px-2 py-1.5 font-semibold">Start</th>
                        <th className="px-2 py-1.5 font-semibold">Min terminal</th>
                        <th className="px-2 py-1.5 font-semibold">Peak current</th>
                        <th className="px-2 py-1.5 font-semibold">State</th>
                      </tr>
                    </thead>
                    <tbody>
                      {burstEvents.map((b) => (
                        <tr key={b.t} className="border-b border-offwhite/5 text-[11px]">
                          <td className="px-2 py-1.5 font-mono text-offwhite/85">{b.t.toFixed(0)} s</td>
                          <td className="px-2 py-1.5 font-mono" style={{ color: b.brownout ? PALETTE.coral : PALETTE.electric }}>{b.minTerm?.toFixed(3) ?? '—'} V</td>
                          <td className="px-2 py-1.5 font-mono text-amber">{b.peakI?.toFixed(3) ?? '—'} A</td>
                          <td className="px-2 py-1.5">
                            <span className={`chip ${b.brownout ? 'border-coral/45 bg-coral/10 text-coral' : 'border-emerald/40 bg-emerald/10 text-electric'}`}>
                              {b.brownout ? 'BROWNOUT' : 'HELD'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
