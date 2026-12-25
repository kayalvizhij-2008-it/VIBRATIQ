import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Wrench, CircuitBoard, Thermometer, Layers } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { Panel, SectionHeader, DataTag, Badge, MiniStat, Slider, Bar, InfoTip } from '../components/ui.jsx';
import { LineChart, Gauge, Donut } from '../components/charts.jsx';
import RotorStage from '../three/RotorStage.jsx';
import { LAB_PARAMS } from '../data/content.js';
import {
  PALETTE, DEFAULT_PARAMS, harvestedPower, policyDuty, loadPowerFor, reserveColor, clamp,
} from '../engine/simulation.js';

const GROUP_META = {
  mechanical: { label: 'Mechanical', icon: <Wrench size={13} />, color: PALETTE.champagne },
  electrical: { label: 'Electrical', icon: <CircuitBoard size={13} />, color: PALETTE.emerald },
  thermal: { label: 'Thermal', icon: <Thermometer size={13} />, color: PALETTE.amber },
};

const PRESETS = [
  { id: 'default', label: 'Balanced default', hint: 'Factory parameters of the modelled twin', patch: {} },
  { id: 'rough', label: 'Energy-rich rough road', hint: 'More excitation, stronger coupling, larger bank', patch: { amplitudeScale: 1.5, freqScale: 1.15, speedScale: 1.15, coupling: 1.3, capacitance: 4, esr: 0.03, temperature: 35 } },
  { id: 'hot', label: 'Hot climate', hint: 'Higher leakage and derated harvesting', patch: { temperature: 62, capacitance: 3.5, esr: 0.035 } },
  { id: 'lowload', label: 'Low-power sensor', hint: 'Lower load current with a chance constraint of 3%', patch: { loadCurrent: 0.04, capacitance: 2, epsilon: 0.03 } },
  { id: 'cold', label: 'Cold climate', hint: 'Low leakage, cold derating', patch: { temperature: 2, capacitance: 3 } },
];

export default function EnergyLab() {
  const sim = useSim();
  const { params, snapshot: s, derived: d, history, ui, updateParams } = sim;

  const resetParams = () => {
    const patch = { ...DEFAULT_PARAMS };
    delete patch.seed;
    updateParams(patch);
  };

  // Recommended starting points. Each preset sets all ten parameters at once.
  const applyPreset = (patch) => {
    const base = { ...DEFAULT_PARAMS };
    delete base.seed;
    updateParams({ ...base, ...patch });
  };

  /* measured from live history */
  const series = useMemo(() => ({
    v: history.map((h) => ({ x: h.t, y: h.v })),
    vTerm: history.map((h) => ({ x: h.t, y: h.vTerm })),
    fixed: history.map((h) => ({ x: h.t, y: h.gFixed })),
    adapt: history.map((h) => ({ x: h.t, y: h.gAdapt })),
    harvest: history.map((h) => ({ x: h.t, y: h.harvest })),
    load: history.map((h) => ({ x: h.t, y: h.load })),
  }), [history]);

  /* cumulative energy */
  const cumulative = useMemo(() => {
    let eh = 0;
    let el = 0;
    const inS = [];
    const outS = [];
    history.forEach((h, i) => {
      const dt = i > 0 ? Math.max(0, h.t - history[i - 1].t) : 0;
      eh += h.harvest * dt;
      el += h.load * dt;
      inS.push({ x: h.t, y: eh });
      outS.push({ x: h.t, y: el });
    });
    return { inS, outS };
  }, [history]);

  /* power disposition */
  const esrLoss = s.I * s.I * params.esr;
  const leak = s.leak;
  const surplus = Math.max(0, s.harvest - s.load - esrLoss - leak);
  const deficit = Math.max(0, s.load + esrLoss + leak - s.harvest);
  const segs = [];
  if (s.load > 0) segs.push({ label: 'Sensor load', value: s.load, color: PALETTE.champagne });
  if (esrLoss > 0) segs.push({ label: 'ESR loss', value: esrLoss, color: PALETTE.amber });
  if (leak > 0) segs.push({ label: 'Leakage', value: leak, color: PALETTE.coral });
  if (surplus > 0) segs.push({ label: 'Charging surplus', value: surplus, color: PALETTE.emerald });
  if (deficit > 0) segs.push({ label: 'Drawn from storage', value: deficit, color: PALETTE.gold });

  /* local sensitivity around current operating point */
  const sensitivity = useMemo(() => {
    const aRms = Math.max(0.3, s.aRms);
    const fDom = Math.max(0.8, s.fDom);
    const f = (over = {}) => harvestedPower({
      aRms: aRms * (over.amp || 1),
      freq: fDom,
      coupling: params.coupling * (over.coupling || 1),
      temperature: clamp(params.temperature + (over.temp || 0), 0, 70),
      stiffness: params.stiffness * (over.stiff || 1),
      damping: params.damping * (over.damp || 1),
    });
    const base = Math.max(f(), 1e-4);
    const pct = (v) => ((v - base) / base) * 100;
    return [
      { label: 'Vibration amplitude +15%', delta: pct(f({ amp: 1.15 })) },
      { label: 'Transducer coupling +15%', delta: pct(f({ coupling: 1.15 })) },
      { label: 'Spring stiffness +15%', delta: pct(f({ stiff: 1.15 })) },
      { label: 'Damping +15%', delta: pct(f({ damp: 1.15 })) },
      { label: 'Temperature +10 °C', delta: pct(f({ temp: 10 })) },
      { label: 'Load current +15%', delta: -((params.loadCurrent * 0.15 * 3.3) / 0.88 / base) * 100 },
    ];
  }, [params, s.aRms, s.fDom]);

  const groups = ['mechanical', 'electrical', 'thermal'];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="05 · ENERGY LABORATORY"
        title="Engineering control room"
        desc="Change any parameter and the shared simulation state updates at once: suspension, harvesting, storage and scheduler. Every response uses the same seeded kernel."
        right={(
          <>
            <button type="button" className="btn" onClick={resetParams}><RotateCcw size={13} /> RESET PARAMETERS</button>
            <DataTag kind="SIMULATED" />
          </>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[350px_1fr]">
        {/* Parameter rack */}
        <div className="space-y-4">
          <Panel title="Parameter rack" eyebrow="LIVE INPUTS → SHARED STATE" ticks right={<Badge color={PALETTE.gold}>10 PARAMETERS</Badge>}>
            <div className="mb-4">
              <div className="label-xs mb-1.5">RECOMMENDED PRESETS</div>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button key={p.id} type="button" onClick={() => applyPreset(p.patch)} title={p.hint}
                    className="rounded-md border border-champagne/20 px-2 py-1 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-champagne transition-colors hover:border-gold/60 hover:text-gold">
                    {p.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[9.5px] leading-relaxed text-muted">A preset sets all ten parameters. The seed and the current state stay as they are.</p>
            </div>
            {groups.map((g) => {
              const meta = GROUP_META[g];
              return (
                <div key={g} className="mb-4 last:mb-0">
                  <div className="mb-2.5 flex items-center gap-2 border-b border-offwhite/5 pb-1.5">
                    <span style={{ color: meta.color }}>{meta.icon}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: meta.color }}>{meta.label}</span>
                  </div>
                  <div className="space-y-3.5">
                    {LAB_PARAMS.filter((p) => p.group === g).map((p) => (
                      <Slider
                        key={p.key}
                        label={p.label}
                        value={params[p.key]}
                        min={p.min}
                        max={p.max}
                        step={p.step}
                        digits={p.digits}
                        unit={p.unit}
                        color={g === 'mechanical' ? 'gold' : g === 'thermal' ? 'coral' : 'emerald'}
                        onChange={(v) => updateParams({ [p.key]: v })}
                        term={p.key === 'esr' ? 'esr' : p.key === 'capacitance' ? 'supercap' : undefined}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
            <div className="mt-2 space-y-3.5 border-t border-offwhite/5 pt-3.5">
              <Slider label="Chance constraint ε" value={params.epsilon} min={0.01} max={0.2} step={0.01} digits={2} unit="" color="emerald"
                term="chance" onChange={(v) => updateParams({ epsilon: v })} />
              <Slider label="Prediction horizon" value={params.horizon} min={60} max={600} step={30} digits={0} unit="s" color="gold"
                onChange={(v) => updateParams({ horizon: v })} />
            </div>
          </Panel>
        </div>

        {/* Response column */}
        <div className="space-y-4">
          <Panel title="Harvester mechanism" eyebrow="ROTARY HARVESTER · 3D RESPONSE TO LIVE TWIN" ticks right={<DataTag kind="ILLUSTRATIVE" />}>
            <RotorStage liveRef={sim.liveRef} paused={!sim.running} height={250} />
            <div className="mt-2 text-[10px] leading-relaxed text-muted">
              Rotation speed, glow and vibration follow harvested power and acceleration from the live twin. The model is illustrative; the values around it come from the seeded engine.
            </div>
          </Panel>
          <div className="grid gap-4 md:grid-cols-3">
            <Panel title="Mechanical response" eyebrow="ROAD → SUSPENSION → HARVESTER" ticks>
              <div className="flex justify-center">
                <Gauge value={s.harvest} min={0} max={2.2} size={150} thickness={10} color={PALETTE.gold} unit="W" label="HARVEST" digits={2} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <MiniStat label="Accel RMS" value={s.aRms.toFixed(2)} unit="m/s²" color={PALETTE.amber} />
                <MiniStat label="Rel. displacement" value={d.dispMm.toFixed(2)} unit="mm" color={PALETTE.champagne} />
                <MiniStat label="Natural freq." value={d.fn.toFixed(2)} unit="Hz" color={PALETTE.champagne} />
                <MiniStat label="Damping ratio ζ" value={d.zeta.toFixed(2)} color={PALETTE.champagne} />
              </div>
            </Panel>

            <Panel title="Electrical response" eyebrow="SUPERCAPACITOR → 3.3 V RAIL" ticks>
              <div className="flex justify-center">
                <Gauge value={s.V} min={0} max={5} size={150} thickness={10} color={d.color} unit="V" label="VCAP" digits={2} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <MiniStat label="Terminal voltage" value={s.vTerm.toFixed(2)} unit="V" color={d.rail.color} />
                <MiniStat label="Sensor duty" value={(s.duty * 100).toFixed(0)} unit="%" color={PALETTE.electric} />
                <MiniStat label="Cap current" value={s.I.toFixed(3)} unit="A" color={PALETTE.electric} />
                <MiniStat label="Survival" value={(s.survival * 100).toFixed(0)} unit="%" color={s.survival > 0.6 ? PALETTE.emerald : PALETTE.amber} term="chance" />
              </div>
            </Panel>

            <Panel title="Power disposition" eyebrow="INSTANTANEOUS POWER FLOW" ticks>
              <div className="flex items-center justify-center gap-3">
                <Donut size={132} thickness={12} segments={segs}>
                  <div className="font-mono text-base font-semibold" style={{ color: PALETTE.gold }}>{s.harvest.toFixed(2)}<span className="text-[9px] text-muted"> W</span></div>
                  <div className="text-[8px] uppercase tracking-[0.16em] text-muted">IN</div>
                </Donut>
                <div className="min-w-0 flex-1 space-y-1.5">
                  {segs.map((sg) => (
                    <div key={sg.label} className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="flex items-center gap-1.5 text-muted"><span className="h-1.5 w-1.5 rounded-full" style={{ background: sg.color }} />{sg.label}</span>
                      <span className="font-mono" style={{ color: sg.color }}>{(sg.value * 1000).toFixed(0)} mW</span>
                    </div>
                  ))}
                  {!segs.length && <span className="text-[10px] text-muted">No flow</span>}
                </div>
              </div>
              <div className="mt-3 rounded-md border border-champagne/10 bg-obsidian/40 px-2.5 py-2 text-[10px] leading-relaxed text-muted">
                Stored: <span className="font-mono" style={{ color: d.color }}>{d.energyJ.toFixed(1)} J</span> · ESR {d.efficiency.toFixed(0)}% harvest efficiency · {params.capacitance.toFixed(1)} F
              </div>
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Storage response" eyebrow="SUPPLY VOLTAGE & POLICY GHOSTS" ticks right={<DataTag kind="SIMULATED" />}>
              <LineChart
                series={[
                  { name: 'Vcap', color: PALETTE.emerald, data: series.v, width: 2.1 },
                  { name: 'Terminal', color: PALETTE.gold, data: series.vTerm, width: 1.3, hideDot: true },
                  { name: 'Fixed duty', color: PALETTE.coral, data: series.fixed, dashed: true, width: 1.3, hideDot: true },
                  { name: 'VIBRATIQ', color: PALETTE.champagne, data: series.adapt, dashed: true, width: 1.3, hideDot: true },
                ]}
                height={215}
                yLabel="Voltage (V)"
                xLabel="Simulated time (s)"
                yDomain={[3.0, 5.05]}
                refY={[{ y: 3.2, color: PALETTE.coral, label: 'DROPOUT 3.2 V' }]}
                emptyText="Move the twin forward to build history…"
              />
            </Panel>

            <Panel title="Energy harvested vs consumed" eyebrow="CUMULATIVE ENERGY (J)" ticks right={<Badge color={PALETTE.gold}>∫ P dt</Badge>}>
              <LineChart
                series={[
                  { name: 'Harvested', color: PALETTE.emerald, data: cumulative.inS, area: true },
                  { name: 'Consumed', color: PALETTE.coral, data: cumulative.outS },
                ]}
                height={215}
                yLabel="Energy (J)"
                xLabel="Simulated time (s)"
                yDigits={1}
                emptyText="Move the twin forward to build history…"
              />
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
            <Panel title="Instantaneous power flow" eyebrow="HARVEST vs LOAD" ticks>
              <LineChart
                series={[
                  { name: 'Harvested', color: PALETTE.gold, data: series.harvest, area: true },
                  { name: 'Sensor load', color: PALETTE.champagne, data: series.load },
                ]}
                height={185}
                yLabel="Power (W)"
                xLabel="Simulated time (s)"
                yDigits={3}
                emptyText="Move the twin forward to build history…"
              />
            </Panel>

            <Panel title="Parameter sensitivity" eyebrow="MODELLED LOCAL SENSITIVITY AT CURRENT OPERATING POINT" ticks>
              <div className="space-y-2.5">
                {sensitivity.map((r) => {
                  const pos = r.delta >= 0;
                  return (
                    <div key={r.label} className="grid grid-cols-[1.4fr_1fr_58px] items-center gap-2.5">
                      <span className="truncate text-[10.5px] text-offwhite/80">{r.label}</span>
                      <div className="relative h-1.5 overflow-hidden rounded-full bg-offwhite/[0.07]">
                        <div className="absolute top-0 h-full transition-all duration-500" style={{
                          width: `${Math.min(100, Math.abs(r.delta) * 1.8)}%`,
                          background: pos ? PALETTE.emerald : PALETTE.coral,
                          boxShadow: `0 0 8px ${pos ? PALETTE.emerald : PALETTE.coral}88`,
                        }} />
                      </div>
                      <span className="text-right font-mono text-[10px]" style={{ color: pos ? PALETTE.emerald : PALETTE.coral }}>{pos ? '+' : ''}{r.delta.toFixed(1)}%</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center gap-2 text-[10px] text-muted">
                <InfoTip term="modelled" /> Effect on harvested power (last row: effect on load vs harvest balance). Values are modelled, not measured.
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
