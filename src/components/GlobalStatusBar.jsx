import React from 'react';
import { Pause, Play, Repeat2 } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { fmtClock, SCENARIOS } from '../engine/simulation.js';

function Cell({ label, children, hideOnMobile = false }) {
  return (
    <div className={`flex items-center gap-1.5 border-r border-offwhite/5 px-3 py-1.5 last:border-r-0 ${hideOnMobile ? 'hidden md:flex' : ''}`}>
      <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</span>
      <span className="font-mono text-[11px] tabular-nums text-offwhite/90">{children}</span>
    </div>
  );
}

/* Persistent engineering status bar shown at the bottom of every page. */
export default function GlobalStatusBar() {
  const sim = useSim();
  const { snapshot, derived, params, running, replaying, challenge, dataSource, ui, toggleRun } = sim;
  const simState = challenge.active ? 'CHALLENGE' : replaying ? 'REPLAY' : running ? 'RUNNING' : 'PAUSED';
  const stateColor = challenge.active ? '#E85C64' : replaying ? '#CFA98A' : running ? '#C9764A' : '#E8A04A';
  const sc = SCENARIOS[ui.scenario] || SCENARIOS.city;

  return (
    <div className="sticky bottom-0 z-30 border-t border-champagne/15 bg-obsidian/90 backdrop-blur-md">
      <div className="scroll-thin flex items-center overflow-x-auto whitespace-nowrap">
        <button type="button" onClick={toggleRun} className="flex items-center gap-1.5 border-r border-offwhite/5 px-3 py-1.5 transition-colors hover:bg-champagne/10" title="Play / pause simulation">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: stateColor, boxShadow: `0 0 8px ${stateColor}` }} />
          <span className="text-[9px] font-semibold uppercase tracking-[0.16em]" style={{ color: stateColor }}>{simState}</span>
          {running ? <Pause size={10} className="text-muted" /> : <Play size={10} className="text-muted" />}
        </button>
        <Cell label="ROAD">
          <span style={{ color: sc.color }}>{sc.label}</span>
        </Cell>
        <Cell label="REGIME">
          <span style={{ color: derived.regimeInfo.color }}>{derived.regimeInfo.label}</span>
        </Cell>
        <Cell label="TEMP">{params.temperature.toFixed(0)} °C</Cell>
        <Cell label="VCAP">
          <span style={{ color: derived.color }}>{snapshot.V.toFixed(3)} V</span>
        </Cell>
        <Cell label="3.3V RAIL">
          <span style={{ color: derived.rail.color }}>{derived.rail.label}</span>
        </Cell>
        <Cell label="SOURCE">
          <span style={{ color: dataSource.color }}>{dataSource.label}</span>
        </Cell>
        <Cell label="DUTY">
          <span className="text-gold">{(snapshot.duty * 100).toFixed(0)}%</span>
        </Cell>
        <Cell label="SIM TIME" hideOnMobile>
          {fmtClock(snapshot.t)}
          <span className="ml-1 text-muted">×{sim.rate}</span>
          {replaying && <Repeat2 size={10} className="ml-1 inline text-gold" />}
        </Cell>
        <Cell label="ZONE" hideOnMobile>
          <span className="text-muted">SIMULATED</span>
        </Cell>
      </div>
    </div>
  );
}
