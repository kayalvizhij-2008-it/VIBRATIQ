import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Zap, BatteryCharging, Gauge, Pause, Play } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { TruckStage } from '../three/TruckScene.jsx';
import { Panel, SectionHeader, DataTag, StatusPill, MiniStat, Bar, SimulationControls, Badge, InfoTip } from '../components/ui.jsx';
import { LineChart } from '../components/charts.jsx';
import { PALETTE, SCENARIOS, SCENARIO_ORDER, generateWaveform, clamp } from '../engine/simulation.js';

function TimelineStrip() {
  const sim = useSim();
  const { history, snapshot: s, running } = sim;
  const firstT = history.length ? history[0].t : 0;
  const lastT = history.length ? history[history.length - 1].t : 0;
  const span = Math.max(1, lastT - firstT);
  const pct = history.length ? 100 : 0;
  return (
    <div className="rounded-lg border border-champagne/12 bg-obsidian/45 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="label-xs">Simulation timeline</span>
        <span className="font-mono text-[10px] text-muted">window {firstT.toFixed(0)}–{lastT.toFixed(0)} s · t = <span className="text-gold">{s.t.toFixed(1)} s</span></span>
      </div>
      <div className="relative h-8 overflow-hidden rounded-md border border-champagne/10 bg-obsidian/70">
        <div className="absolute inset-0 grid-bg opacity-40" />
        {history.map((h, i) => {
          const x = history.length > 1 ? (i / (history.length - 1)) * 100 : 0;
          const y = clamp((h.v - 3.0) / 2.05, 0, 1);
          return <span key={i} className="absolute bottom-0 w-[2px] rounded-t bg-emerald/40" style={{ left: `${x}%`, height: `${y * 70}%` }} />;
        })}
        <div className="absolute inset-y-0 right-0 w-[2px] bg-gold" style={{ boxShadow: '0 0 10px #EBCFA6' }} />
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[9px] text-muted">
        <span>{firstT.toFixed(0)} s</span>
        <span>voltage history bars · live edge →</span>
        <span>{lastT.toFixed(0)} s</span>
      </div>
    </div>
  );
}

/* Deterministic scrubber: re-runs the seeded kernel from t = 0 to the chosen time. */
function TimelineScrubber() {
  const sim = useSim();
  const { snapshot: s, scrubTo, running } = sim;
  const [val, setVal] = useState(Math.round(s.t));
  const [drag, setDrag] = useState(false);
  const max = Math.max(60, Math.ceil(s.t));

  useEffect(() => {
    if (!drag) setVal(Math.round(s.t));
  }, [s.t, drag]);

  const commit = () => {
    if (!drag) return;
    setDrag(false);
    scrubTo(val);
  };

  return (
    <div className="rounded-lg border border-champagne/12 bg-obsidian/45 p-3">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="label-xs">Timeline scrubber</span>
        <span className="font-mono text-[10px] text-muted">target <span className="text-gold">{Math.min(val, max).toFixed(0)} s</span></span>
      </div>
      <input
        type="range" min={0} max={max} step={1} value={Math.min(val, max)}
        onChange={(e) => { setDrag(true); setVal(Number(e.target.value)); }}
        onPointerUp={commit} onKeyUp={commit} onTouchEnd={commit} onBlur={commit}
        aria-label="Scrub simulation time"
        className="vq-range gold"
      />
      <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[9px] text-muted">
        <span>0 s</span>
        <span className="text-center">release to re-run from the seed to the target time with the current parameters</span>
        <span>{max} s</span>
      </div>
    </div>
  );
}

export default function LiveSimulation() {
  const sim = useSim();
  const { snapshot: s, derived: d, history, params, ui, running } = sim;
  const sc = SCENARIOS[ui.scenario] || SCENARIOS.city;

  const waveKey = Math.floor(s.t * 3);
  const wave = useMemo(
    () => generateWaveform({ seed: (params.seed + waveKey * 131) >>> 0, n: 130, aRms: Math.max(0.06, s.aRms), fDom: Math.max(0.6, s.fDom) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [waveKey, params.seed, s.aRms, s.fDom]
  );

  const voltSeries = history.map((h) => ({ x: h.t, y: h.v }));
  const termSeries = history.map((h) => ({ x: h.t, y: h.vTerm }));
  const fixedSeries = history.map((h) => ({ x: h.t, y: h.gFixed }));
  const harvestSeries = history.map((h) => ({ x: h.t, y: h.harvest }));
  const loadSeries = history.map((h) => ({ x: h.t, y: h.load }));
  const accelSeries = wave.map((w) => ({ x: w.t, y: w.y }));
  const speed = sc.speedKmh * params.speedScale;

  const bars = [
    { label: 'Vibration intensity', value: s.aRms, max: 2.2, unit: 'm/s²', color: PALETTE.amber, raw: `${s.aRms.toFixed(2)} m/s²` },
    { label: 'Suspension travel', value: Math.abs(s.dispNorm) * 100, max: 140, unit: '%', color: PALETTE.champagne, raw: `${d.dispMm.toFixed(2)} mm · ×30 visual` },
    { label: 'Harvesting', value: s.harvest, max: 2.0, unit: 'W', color: PALETTE.gold, raw: `${s.harvest.toFixed(2)} W` },
    { label: 'Supercap charge', value: s.V, max: 5, unit: 'V', color: d.color, raw: `${s.V.toFixed(2)} V · ${(d.energyPct).toFixed(0)}%` },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="03 · LIVE SIMULATION"
        title="Seeded physics in motion"
        desc="The truck drives the selected road. Fixed-step integration (0.05 s) drives suspension motion, harvesting, supercapacitor charge and the scheduler. Pause, resume, change speed or replay the exact seeded run."
        right={<><StatusPill label={running ? 'SIMULATING' : 'PAUSED'} color={running ? PALETTE.emerald : PALETTE.amber} /><DataTag kind="SIMULATED" /></>}
      />

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3">
          <div className="relative">
            <TruckStage
              liveRef={sim.liveRef}
              paramsRef={sim.paramsRef}
              quality={ui.quality}
              xray={ui.xray}
              exploded={ui.exploded}
              selected={sim.selectedComponent}
              showLabels={ui.showLabels}
              autoRotate={ui.autoRotate}
              cameraPreset={sim.camera.preset}
              cameraNonce={sim.camera.nonce}
              onSelect={sim.selectComponent}
              onClear={sim.clearSelection}
              height={420}
            />
            <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
              <span className="chip border-emerald/40 bg-obsidian/70 text-electric">● SIMULATED RUN · SEED {params.seed}</span>
              <span className="chip border-champagne/25 bg-obsidian/70" style={{ color: sc.color }}>{sc.label.toUpperCase()} · {Math.round(speed)} KM/H</span>
            </div>
            <div className="pointer-events-none absolute right-4 top-4">
              <span className="chip border-gold/30 bg-obsidian/70 text-gold">RATE ×{sim.rate} · t {s.t.toFixed(1)} s</span>
            </div>
            <div className="pointer-events-none absolute inset-x-3 bottom-3">
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-champagne/15 bg-obsidian/80 p-2.5 backdrop-blur sm:grid-cols-4">
                {bars.map((b) => (
                  <div key={b.label}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-muted">{b.label}</span>
                      <span className="font-mono text-[10px] tabular-nums" style={{ color: b.color }}>{b.raw}</span>
                    </div>
                    <div className="mt-1"><Bar value={Math.min(100, (Math.max(0, b.value) / b.max) * 100)} color={b.color} height={4} /></div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="panel space-y-3 p-3">
            <SimulationControls />
            <TimelineStrip />
            <TimelineScrubber />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="label-xs mr-1">Road</span>
              {SCENARIO_ORDER.map((id) => {
                const on = ui.scenario === id;
                const c = SCENARIOS[id].color;
                return (
                  <button key={id} type="button" onClick={() => sim.setScenario(id)}
                    className="rounded-md border px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] transition-all"
                    style={{ borderColor: on ? `${c}99` : 'rgba(207,169,138,0.14)', background: on ? `${c}16` : 'transparent', color: on ? c : '#A998A8' }}>
                    {SCENARIOS[id].label}
                  </button>
                );
              })}
              <span className="ml-auto text-[9px] uppercase tracking-[0.12em] text-muted/60">scenario switches keep stored energy</span>
            </div>
          </div>
        </div>

        {/* Right: live state */}
        <div className="space-y-4">
          <Panel title="Vehicle & energy state" eyebrow="LIVE TELEMETRY" ticks right={<DataTag kind="SIMULATED" />}>
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Vehicle speed" value={Math.round(speed)} unit="km/h" color={sc.color} />
              <MiniStat label="Accel RMS" value={s.aRms.toFixed(2)} unit="m/s²" color={PALETTE.amber} term="rms" />
              <MiniStat label="Peak acceleration" value={s.aPeak.toFixed(2)} unit="m/s²" color={PALETTE.amber} />
              <MiniStat label="Dominant frequency" value={s.fDom.toFixed(1)} unit="Hz" color={PALETTE.gold} />
              <MiniStat label="Harvested power" value={s.harvest.toFixed(3)} unit="W" color={PALETTE.gold} />
              <MiniStat label="Load power" value={s.load.toFixed(3)} unit="W" color={PALETTE.champagne} />
              <MiniStat label="Sensor duty" value={(s.duty * 100).toFixed(0)} unit="%" color={PALETTE.electric} term="duty" />
              <MiniStat label="Harvest efficiency" value={d.efficiency.toFixed(0)} unit="%" color={PALETTE.gold} term="efficiency" />
              <MiniStat label="Supercap voltage" value={s.V.toFixed(3)} unit="V" color={d.color} />
              <MiniStat label="Stored energy" value={d.energyJ.toFixed(1)} unit="J" color={PALETTE.emerald} />
              <MiniStat label="Susp. displacement" value={d.dispMm.toFixed(2)} unit="mm" color={PALETTE.champagne} term="disp" />
              <MiniStat label="Energy harvested" value={s.energyHarvested.toFixed(1)} unit="J" color={PALETTE.gold} />
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald/15 bg-emerald/[0.04] px-3 py-2 text-[10.5px] text-muted">
              <InfoTip title="Modelled motion" body="Suspension travel in 3D is scaled by a fixed illustrative multiplier so small displacements stay visible. The mm value is the modelled relative displacement." />
              P = F × v drift check: <span className="font-mono text-gold">{s.harvest.toFixed(3)} W</span> harvested vs <span className="font-mono text-champagne">{s.load.toFixed(3)} W</span> consumed
            </div>
          </Panel>

          <Panel title="Power balance" eyebrow="HARVESTED vs CONSUMED" ticks right={<Badge color={PALETTE.gold}>W</Badge>}>
            <LineChart
              series={[
                { name: 'Harvested', color: PALETTE.gold, data: harvestSeries, area: true },
                { name: 'Consumed (load)', color: PALETTE.champagne, data: loadSeries, area: false },
              ]}
              height={180}
              yLabel="Power (W)"
              xLabel="Simulated time (s)"
              yDigits={3}
              xDigits={0}
              emptyText="Timeline is building…"
            />
          </Panel>
        </div>
      </div>

      {/* Charts */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Supercapacitor charge curve" eyebrow="SUPPLY VOLTAGE & FIXED-DUTY GHOST" ticks right={<DataTag kind="SIMULATED" />}>
          <LineChart
            series={[
              { name: 'Vcap', color: PALETTE.emerald, data: voltSeries, area: true, width: 2.2 },
              { name: 'Terminal voltage', color: PALETTE.gold, data: termSeries, width: 1.4 },
              { name: 'Fixed-duty ghost', color: PALETTE.coral, data: fixedSeries, dashed: true, width: 1.4, hideDot: true },
            ]}
            height={230}
            yLabel="Voltage (V)"
            xLabel="Simulated time (s)"
            yDigits={2}
            xDigits={0}
            yDomain={[3.0, 5.05]}
            refY={[{ y: 3.2, color: PALETTE.coral, label: 'DROPOUT 3.2 V' }]}
            emptyText="Timeline is building…"
          />
        </Panel>

        <Panel title="Acceleration waveform" eyebrow="SUSPENSION INPUT · LAST ~6 s WINDOW" ticks right={<Badge color={PALETTE.amber}>{s.aRms.toFixed(2)} m/s² RMS</Badge>}>
          <LineChart
            series={[{ name: 'Acceleration', color: PALETTE.amber, data: accelSeries, area: true, glow: true }]}
            height={230}
            yLabel="Accel (m/s²)"
            xLabel="Window time (s)"
            yDigits={1}
            xDigits={1}
            showLegend={false}
            zoomable={false}
            refY={[{ y: 0, color: PALETTE.muted, label: '' }]}
          />
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Harvesting response" eyebrow="MECHANICAL → ELECTRICAL" className="lg:col-span-1">
          <div className="space-y-3">
            {[
              ['Excitation amplitude', `${(sc.amp * params.amplitudeScale).toFixed(2)} m/s²`, PALETTE.amber],
              ['Coupling factor', `×${params.coupling.toFixed(2)}`, PALETTE.gold],
              ['Rectifier efficiency', '82% (modelled)', PALETTE.gold],
              ['Suspension natural freq.', `${d.fn.toFixed(2)} Hz`, PALETTE.champagne],
              ['Damping ratio ζ', d.zeta.toFixed(2), PALETTE.champagne],
              ['Acceleration RMS', `${s.aRms.toFixed(2)} m/s²`, PALETTE.amber],
            ].map(([label, value, color]) => (
              <div key={label} className="flex items-center justify-between border-b border-offwhite/5 pb-2 text-[11px] last:border-0">
                <span className="text-muted">{label}</span>
                <span className="font-mono" style={{ color }}>{value}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Electrical response" eyebrow="DC LINK → 3.3 V RAIL" className="lg:col-span-1">
          <div className="space-y-3">
            {[
              ['Supply voltage', `${s.V.toFixed(3)} V`, d.color],
              ['Terminal voltage', `${s.vTerm.toFixed(3)} V`, d.rail.color],
              ['Capacitor current', `${s.I.toFixed(3)} A`, PALETTE.electric],
              ['ESR loss', `${(s.I * s.I * params.esr * 1000).toFixed(1)} mW`, PALETTE.champagne],
              ['Leakage loss', `${(s.leak * 1000).toFixed(1)} mW`, PALETTE.amber],
              ['3.3 V rail', d.rail.label, d.rail.color],
            ].map(([label, value, color]) => (
              <div key={label} className="flex items-center justify-between border-b border-offwhite/5 pb-2 text-[11px] last:border-0">
                <span className="text-muted">{label}</span>
                <span className="font-mono" style={{ color }}>{value}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Scheduler on the live run" eyebrow="CHANCE-CONSTRAINED DUTY" className="lg:col-span-1">
          <div className="flex items-center gap-4">
            <div className="font-mono text-4xl font-semibold" style={{ color: PALETTE.electric }}>{(s.duty * 100).toFixed(0)}<span className="text-sm text-muted">%</span></div>
            <div className="text-[10px] leading-relaxed text-muted">
              Recommended sensor duty cycle under the <span className="text-gold">{ui.scheduler}</span> policy.
              <br />P(brownout) = {(s.brownoutRisk * 100).toFixed(0)}% vs ε budget {(params.epsilon * 100).toFixed(0)}%.
            </div>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-offwhite/10">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${s.duty * 100}%`, background: 'linear-gradient(90deg, #C9764A, #E6A374)' }} />
          </div>
          <div className="mt-3 flex items-center gap-2 text-[10px] text-muted">
            <Gauge size={12} className="text-gold" /> Load follows duty: {(s.duty * 100).toFixed(0)}% × {params.loadCurrent.toFixed(3)} A @ 3.3 V
          </div>
        </Panel>
      </div>
    </motion.div>
  );
}
