import React from 'react';
import { EnergyCore, DataTag } from './ui.jsx';
import { LineChart } from './charts.jsx';
import { useSim } from '../state/SimulationContext.jsx';
import { PALETTE, reserveColor, clamp } from '../engine/simulation.js';

/* Ghost comparison: Fixed-duty vs Hysteresis vs VIBRATIQ chance-constrained scheduler.
   All three cores start at the same voltage, run the same scenario and see the same harvesting input. */
export default function GhostComparison({ showChart = true, chartHeight = 160, className = '', size = 'md' }) {
  const sim = useSim();
  const { snapshot, history } = sim;
  const g = snapshot.ghost;
  const level = (v) => clamp(v / 5, 0, 1) ** 2;
  const cores = [
    { id: 'fixed', label: 'CORE A', name: 'Fixed duty', v: g.fixed, color: g.fixed < 3.6 ? PALETTE.coral : PALETTE.amber },
    { id: 'hyst', label: 'CORE B', name: 'Hysteresis', v: g.hysteresis, color: reserveColor(g.hysteresis, g.hysteresis < 3.6 ? 0.35 : 0.1) },
    { id: 'adapt', label: 'CORE C', name: 'VIBRATIQ', v: g.adaptive, color: reserveColor(g.adaptive, snapshot.brownoutRisk) },
  ];
  const series = history.length > 1 ? [
    { name: 'Fixed duty', color: PALETTE.coral, data: history.map((h) => ({ x: h.t, y: h.gFixed })), dashed: true, width: 1.5 },
    { name: 'Hysteresis', color: PALETTE.champagne, data: history.map((h) => ({ x: h.t, y: h.gHyst })), dashed: true, width: 1.5 },
    { name: 'VIBRATIQ', color: PALETTE.emerald, data: history.map((h) => ({ x: h.t, y: h.gAdapt })), width: 2.1 },
  ] : [];
  const delta = g.adaptive - g.fixed;
  const width = size === 'sm' ? 56 : 76;
  const height = size === 'sm' ? 132 : 176;

  return (
    <div className={className}>
      <div className="grid grid-cols-3 items-end justify-items-center gap-2">
        {cores.map((c) => (
          <EnergyCore
            key={c.id}
            level={level(c.v)}
            color={c.color}
            width={width}
            height={height}
            voltage={`${c.v.toFixed(2)} V`}
            label={`${c.label} · ${c.name}`}
            sublabel={c.v < 3.2 ? 'BROWNOUT' : `${(clamp((c.v - 3.2) / (5 - 3.2), 0, 1) * 100).toFixed(0)}% reserve`}
            badge={c.id === 'adapt' ? 'PROPOSED' : undefined}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted">
        <span className="font-mono">
          VIBRATIQ − fixed duty = <span className={delta >= 0 ? 'text-emerald' : 'text-coral'}>{delta >= 0 ? '+' : ''}{delta.toFixed(2)} V</span>
        </span>
        <span className="flex items-center gap-1.5">Same start 4.65 V · same scenario <DataTag kind="MODELLED" /></span>
      </div>
      {showChart && (
        <div className="mt-3">
          <LineChart
            series={series}
            height={chartHeight}
            yLabel="Supercap voltage (V)"
            xLabel="Simulated time (s)"
            yDigits={2}
            xDigits={0}
            yDomain={[2.9, 5.05]}
            refY={[{ y: 3.2, color: PALETTE.coral, label: 'DROPOUT 3.2 V' }]}
            emptyText="Run the twin to compare voltage trajectories…"
          />
        </div>
      )}
    </div>
  );
}
