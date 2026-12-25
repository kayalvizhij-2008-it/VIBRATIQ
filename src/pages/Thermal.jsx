import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Thermometer, Flame, Droplets, TimerOff } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { Panel, SectionHeader, DataTag, Badge, MiniStat, Slider, MetricTile, InfoTip } from '../components/ui.jsx';
import { LineChart, BarChart } from '../components/charts.jsx';
import { ThermalScene } from '../three/MiniScenes.jsx';
import {
  PALETTE, simulateThermal, thermalCurve, THERMAL_POINTS, V_LIM, clamp,
} from '../engine/simulation.js';

const HORIZON = 600;

export default function Thermal() {
  const sim = useSim();
  const { params, updateParams } = sim;
  const [duty, setDuty] = useState(0.6);
  const temp = params.temperature;

  const res = useMemo(
    () => simulateThermal({ params, temp, horizon: HORIZON, duty }),
    [params, temp, duty]
  );

  const tempResults = useMemo(
    () => THERMAL_POINTS.map((T) => ({ T, ...simulateThermal({ params, temp: T, horizon: HORIZON, duty }) })),
    [params, duty]
  );

  const color = thermalCurve(temp, params.capacitance);

  const decaySeries = useMemo(() => [
    {
      name: `Bank voltage at ${temp} °C`,
      color,
      data: res.samples.filter((s) => s.t % 4 === 0).map((s) => ({ x: s.t, y: s.v })),
      glow: true,
      width: 2.2,
      area: true,
    },
  ], [res, temp, color]);

  const curveSeries = useMemo(() => tempResults.map((r) => ({
    name: `${r.T} °C`,
    color: thermalCurve(r.T, params.capacitance),
    data: r.samples.filter((s) => s.t % 8 === 0).map((s) => ({ x: s.t, y: s.v })),
    width: r.T === temp ? 2.6 : 1.3,
    opacity: r.T === temp ? 1 : 0.62,
    glow: r.T === temp,
  })), [tempResults, temp, params.capacitance]);

  const leakBars = useMemo(() => tempResults.map((r) => ({
    x: r.T, y: r.leakAtFull * 1000, color: thermalCurve(r.T, params.capacitance), label: `${r.T}°C`,
  })), [tempResults, params.capacitance]);

  const retentionBars = useMemo(() => tempResults.map((r) => ({
    x: r.T, y: clamp(r.retention, 0, 1) * 100, color: r.retention > 0.6 ? PALETTE.emerald : r.retention > 0.3 ? PALETTE.amber : PALETTE.coral, label: `${r.T}°C`,
  })), [tempResults]);

  const hot = temp >= 55;
  const cold = temp <= 5;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="10 · THERMAL INTELLIGENCE"
        title="Heat, leakage and the quiet supercapacitor"
        desc="Ambient temperature changes self-discharge, ESR loss and harvesting efficiency in the modelled bank. The sweep runs from 0 °C to 70 °C with a constant sensor duty and no incoming harvesting."
        right={(
          <>
            <Badge color={color} dot>{temp.toFixed(0)} °C</Badge>
            <DataTag kind="MODELLED" />
          </>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[330px_1fr]">
        {/* Controls + summary */}
        <div className="space-y-4">
          <Panel title="Ambient temperature" eyebrow="SET ON THE LIVE TWIN" ticks
            right={<Thermometer size={15} style={{ color }} />}>
            <div className="mb-4 flex items-end justify-between gap-3">
              <div className="font-mono text-4xl font-semibold tabular-nums" style={{ color }}>
                {temp.toFixed(0)}<span className="ml-1 text-lg text-muted">°C</span>
              </div>
              <Badge color={hot ? PALETTE.coral : cold ? PALETTE.gold : PALETTE.emerald}>
                {hot ? 'HOT' : cold ? 'COLD' : 'NOMINAL'}
              </Badge>
            </div>
            <div className="relative mb-3 h-2.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-gold via-emerald to-coral">
              <div className="absolute top-1/2 h-4 w-1 -translate-y-1/2 rounded-full bg-offwhite shadow-[0_0_8px_#F6EDE5]" style={{ left: `${(temp / 70) * 100}%` }} />
            </div>
            <div className="mb-3 flex justify-between font-mono text-[9px] text-muted"><span>0 °C</span><span>25 °C</span><span>45 °C</span><span>70 °C</span></div>
            <Slider label="Temperature" value={temp} min={0} max={70} step={1} digits={0} unit="°C" color="amber"
              info="Changes the live twin temperature. Leakage, ESR and harvesting efficiency update across the whole app."
              onChange={(v) => updateParams({ temperature: v })} />
            <Slider label="Constant sensor duty (sweep)" value={duty} min={0.2} max={1} step={0.05} digits={2} unit="×" color="emerald" term="duty"
              onChange={setDuty} />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[0, 15, 25, 35, 45, 55, 70].map((T) => (
                <button key={T} type="button" onClick={() => updateParams({ temperature: T })}
                  className={`rounded-md border px-2 py-1 font-mono text-[10px] transition-colors ${T === temp ? 'border-gold/60 bg-gold/10 text-gold' : 'border-champagne/15 text-muted hover:border-champagne/40 hover:text-offwhite'}`}>
                  {T} °C
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Thermal summary" eyebrow={`ZERO HARVEST · ${HORIZON} s HORIZON · DUTY ${duty.toFixed(2)}`} ticks>
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Leakage at 5.0 V" value={(res.leakAtFull * 1000).toFixed(2)} unit="mW" color={color} term="leakage" />
              <MiniStat label="Energy retained" value={(res.retention * 100).toFixed(1)} unit="%" color={res.retention > 0.6 ? PALETTE.emerald : PALETTE.amber} />
              <MiniStat label="Harvest derating" value={(res.harvestDerate * 100).toFixed(1)} unit="%" color={PALETTE.gold} info="Modelled harvesting power at this temperature relative to 25 °C." />
              <MiniStat label="Final voltage" value={res.finalV.toFixed(2)} unit="V" color={res.finalV >= V_LIM.CUTOFF ? PALETTE.emerald : PALETTE.coral} />
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[11px] leading-relaxed"
              style={{ borderColor: `${res.brownoutAt !== null ? PALETTE.coral : PALETTE.emerald}44`, background: `${res.brownoutAt !== null ? PALETTE.coral : PALETTE.emerald}0d` }}>
              {res.brownoutAt !== null ? <TimerOff size={14} className="mt-0.5 shrink-0 text-coral" /> : <Droplets size={14} className="mt-0.5 shrink-0 text-emerald" />}
              <div>
                {res.brownoutAt !== null
                  ? <>Terminal voltage reaches the <span className="font-mono text-coral">3.20 V</span> drop-out at <span className="font-mono text-offwhite">{res.brownoutAt} s</span>.</>
                  : <>The bank stays above the <span className="font-mono text-emerald">3.20 V</span> drop-out for the full {HORIZON} s horizon.</>}
                <div className="mt-1 text-[10px] text-muted">Leakage grows with temperature and is modelled as a self-discharge current. No harvesting is assumed.</div>
              </div>
            </div>
          </Panel>

          <Panel title="Why it matters" eyebrow="ENGINEERING NOTE">
            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
              <InfoTip term="leakage" />
              <span>Heat lowers the time a stored charge can carry the sensor alone. Cold reduces leakage but also derates the harvester. The scheduler sees the current temperature through the twin parameters.</span>
            </p>
            {hot && <div className="mt-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-coral"><Flame size={11} /> HIGH TEMPERATURE ACTIVE ON LIVE TWIN</div>}
          </Panel>
        </div>

        {/* Charts */}
        <div className="space-y-4">
          <Panel title="Thermal bank" eyebrow="0–70 °C · 3D RESPONSE TO TEMPERATURE" ticks right={<DataTag kind="ILLUSTRATIVE" />}>
            <ThermalScene data={{ temp, retention: res.retention, duty }} height={190} />
            <div className="mt-2 text-[10px] leading-relaxed text-muted">
              Ring colour and glow follow the selected ambient temperature ({temp.toFixed(0)} °C). Leakage and retention values come from the modelled sweep beside it.
            </div>
          </Panel>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricTile label="Ambient" value={temp} digits={0} unit="°C" color={color} icon={<Thermometer size={12} />} sub={`Duty ${(duty * 100).toFixed(0)}% · zero harvest`} />
            <MetricTile label="Leakage at 5 V" value={res.leakAtFull * 1000} digits={2} unit="mW" color={PALETTE.amber} icon={<Droplets size={12} />} term="leakage" sub="Self-discharge at full charge" />
            <MetricTile label="Retention" value={res.retention * 100} digits={1} unit="%" color={res.retention > 0.6 ? PALETTE.emerald : PALETTE.amber} sub={`Energy left after ${HORIZON} s`} />
            <MetricTile label="Drop-out time" value={res.brownoutAt === null ? 'SAFE' : res.brownoutAt} digits={0} unit={res.brownoutAt === null ? '' : 's'} color={res.brownoutAt === null ? PALETTE.emerald : PALETTE.coral} icon={<TimerOff size={12} />} term="brownout" sub={res.brownoutAt === null ? `Stays above ${V_LIM.CUTOFF.toFixed(2)} V` : `Crosses ${V_LIM.CUTOFF.toFixed(2)} V`} />
          </div>

          <Panel title="Voltage decay at selected temperature" eyebrow="NO HARVESTING · CONSTANT SENSOR DUTY"
            ticks right={<Badge color={color}>{temp.toFixed(0)} °C · DUTY {duty.toFixed(2)}</Badge>}>
            <LineChart
              series={decaySeries}
              height={250}
              xLabel="Time (s)"
              yLabel="Supercapacitor voltage (V)"
              unit="V"
              yDomain={[2.9, 5.05]}
              refY={[{ y: V_LIM.CUTOFF, color: PALETTE.coral, label: 'Drop-out 3.2 V' }]}
              zoomable={false}
            />
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Temperature sweep" eyebrow={`BANK VOLTAGE OVER ${HORIZON} s · 0–70 °C`} ticks>
              <LineChart
                series={curveSeries}
                height={230}
                xLabel="Time (s)"
                yLabel="Bank voltage (V)"
                unit="V"
                yDomain={[2.9, 5.05]}
                refY={[{ y: V_LIM.CUTOFF, color: PALETTE.coral, label: 'Drop-out 3.2 V' }]}
                zoomable={false}
              />
            </Panel>
            <div className="space-y-4">
              <Panel title="Leakage at full charge" eyebrow="mW · MODELLED" ticks>
                <BarChart
                  data={leakBars}
                  height={118}
                  xLabel="Temperature (°C)"
                  yLabel="Leakage (mW)"
                  yDigits={2}
                  xDigits={0}
                />
              </Panel>
              <Panel title="Energy retained after horizon" eyebrow="% OF INITIAL STORED ENERGY" ticks>
                <BarChart
                  data={retentionBars}
                  height={118}
                  xLabel="Temperature (°C)"
                  yLabel="Retention (%)"
                  yDigits={0}
                  xDigits={0}
                  yDomain={[0, 100]}
                />
              </Panel>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
