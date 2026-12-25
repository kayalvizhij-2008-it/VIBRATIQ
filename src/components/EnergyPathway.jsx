import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Zap, Sparkles } from 'lucide-react';
import { ENERGY_CHAIN } from '../data/content.js';
import { useSim } from '../state/SimulationContext.jsx';

function fillTemplate(str, { params, derived, ui }) {
  return String(str).replace(/\{(\w+)\}/g, (m, k) => {
    if (k === 'zeta') return derived.zeta.toFixed(2);
    if (k === 'scheduler') return String(ui.scheduler);
    if (k === 'esr') return (params.esr * 1000).toFixed(0);
    if (k === 'capacitance') return params.capacitance.toFixed(1);
    if (k === 'coupling') return params.coupling.toFixed(2);
    if (params[k] !== undefined) return String(params[k]);
    return m;
  });
}

function stageValue(stage, sim) {
  const { snapshot, derived } = sim;
  const m = stage.metric;
  let raw;
  if (m.key === 'dispMm') raw = derived.dispMm;
  else if (m.key === 'energyJ') raw = derived.energyJ;
  else raw = snapshot[m.key];
  if (raw === undefined || raw === null) return '—';
  const val = raw * (m.scale || 1);
  return `${Number(val).toFixed(m.digits)} ${m.unit}`;
}

/* Interactive energy chain: ROAD → SUSPENSION → HARVESTER → RECTIFIER → SUPERCAPACITOR → REGULATOR → 3.3 V SENSOR */
export default function EnergyPathway({ className = '', initial = 'supercap' }) {
  const sim = useSim();
  const [active, setActive] = useState(initial);
  const stage = ENERGY_CHAIN.find((s) => s.id === active) || ENERGY_CHAIN[4];
  const flowing = sim.snapshot.harvest > 0.02 || sim.snapshot.load > 0.02;

  return (
    <div className={className}>
      <div className="scroll-thin flex items-center gap-1 overflow-x-auto pb-2">
        {ENERGY_CHAIN.map((s, i) => {
          const on = s.id === active;
          return (
            <React.Fragment key={s.id}>
              <button
                type="button"
                onClick={() => setActive(s.id)}
                className="relative shrink-0 rounded-lg border px-2.5 py-2 text-left transition-all duration-200"
                style={{
                  borderColor: on ? `${s.color}99` : 'rgba(207,169,138,0.14)',
                  background: on ? `${s.color}14` : 'rgba(14,9,18,0.5)',
                  boxShadow: on ? `0 0 22px -10px ${s.color}` : 'none',
                }}
              >
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: on ? s.color : '#A998A8' }}>
                  <span className="font-mono text-[8px] opacity-70">{String(i + 1).padStart(2, '0')}</span>
                  {s.label}
                </span>
                <span className="mt-0.5 block font-mono text-[10px] text-offwhite/85">{stageValue(s, sim)}</span>
                {on && (
                  <motion.span layoutId="chain-active" className="absolute -bottom-px left-2 right-2 h-[2px] rounded" style={{ background: s.color, boxShadow: `0 0 8px ${s.color}` }} />
                )}
              </button>
              {i < ENERGY_CHAIN.length - 1 && (
                <ArrowRight size={12} className={`shrink-0 transition-colors ${flowing ? 'text-emerald/80' : 'text-champagne/25'}`} style={flowing ? { animation: 'pulseDot 1.8s ease-in-out infinite' } : undefined} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      <motion.div
        key={stage.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-lg border bg-obsidian/50 p-3.5"
        style={{ borderColor: `${stage.color}33` }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md" style={{ background: `${stage.color}18`, color: stage.color }}>
                {stage.id === 'sensor' ? <Sparkles size={13} /> : <Zap size={13} />}
              </span>
              <span className="font-display text-sm font-semibold tracking-wide" style={{ color: stage.color }}>{stage.label}</span>
              <span className="rounded border border-champagne/15 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.14em] text-muted">
                STAGE {String(ENERGY_CHAIN.indexOf(stage) + 1).padStart(2, '0')} / 07
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-[11.5px] leading-relaxed text-muted">{stage.fn}</p>
          </div>
          <div className="shrink-0 rounded-lg border px-3 py-2 text-right" style={{ borderColor: `${stage.color}44`, background: `${stage.color}0d` }}>
            <div className="label-xs">{stage.metric.label}</div>
            <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums" style={{ color: stage.color }}>{stageValue(stage, sim)}</div>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-offwhite/5 pt-2.5 text-[10px] text-muted">
          <span><span className="uppercase tracking-[0.14em] text-muted/60">MODELLED STATE · </span><span className="font-mono text-offwhite/75">{fillTemplate(stage.state, sim)}</span></span>
          <span className="ml-auto font-mono" style={{ color: flowing ? '#E6A374' : '#A998A8' }}>
            {flowing ? 'ENERGY FLOW ACTIVE' : 'NO FLOW — QUIET STRETCH'}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
