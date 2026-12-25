import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronRight, Crosshair, Zap, Layers } from 'lucide-react';
import { COMPONENT_TREE, findComponent, CAMERA_PRESETS } from '../data/content.js';
import { useSim } from '../state/SimulationContext.jsx';

function fillTemplate(str, { params, derived, ui }) {
  return String(str).replace(/\{(\w+)\}/g, (m, k) => {
    if (k === 'loadCurrentMA') return (params.loadCurrent * 1000).toFixed(0);
    if (k === 'zeta') return derived.zeta.toFixed(2);
    if (k === 'scheduler') return String(ui.scheduler);
    if (params[k] !== undefined) {
      const v = params[k];
      return typeof v === 'number' ? String(Number(v.toFixed(3))) : String(v);
    }
    return m;
  });
}

function liveMetric(metric, sim) {
  if (!metric) return null;
  const { snapshot, derived } = sim;
  let raw;
  if (metric.key === 'dispMm') raw = derived.dispMm;
  else if (metric.key === 'energyJ') raw = derived.energyJ;
  else raw = snapshot[metric.key];
  if (raw === undefined || raw === null) return null;
  const val = raw * (metric.scale || 1);
  return { label: metric.label, text: `${Number(val).toFixed(metric.digits)} ${metric.unit}` };
}

export function ComponentDetail({ id, className = '' }) {
  const sim = useSim();
  const comp = findComponent(id);
  if (!comp) {
    return (
      <div className={`rounded-lg border border-dashed border-champagne/20 bg-obsidian/30 p-4 text-center ${className}`}>
        <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-lg border border-champagne/20 text-champagne/70">
          <Crosshair size={15} />
        </div>
        <div className="text-xs font-medium text-offwhite/80">No component selected</div>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          Pick a part from the tree or click the truck. The camera flies to the part and the 3D scene highlights it.
        </p>
      </div>
    );
  }
  const m = liveMetric(comp.metric, sim);
  const params = comp.params.map((p) => fillTemplate(p, sim));
  return (
    <motion.div key={comp.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`rounded-lg border border-emerald/25 bg-obsidian/50 p-3.5 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="label-xs" style={{ color: comp.groupColor }}>{comp.group}</div>
          <div className="font-display mt-0.5 text-sm font-semibold tracking-wide text-offwhite">{comp.name}</div>
        </div>
        <button type="button" className="btn px-2 py-1.5 text-[9px]" onClick={() => sim.selectComponent(comp.id)} title="Fly the camera to this component">
          <Crosshair size={11} /> FLY TO
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted">{comp.fn}</p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-md border border-champagne/12 bg-obsidian/50 px-2.5 py-2">
          <div className="label-xs">Camera</div>
          <div className="mt-0.5 font-mono text-[11px] text-gold">{CAMERA_PRESETS[comp.camera]?.label || comp.camera}</div>
        </div>
        <div className="rounded-md border border-emerald/20 bg-emerald/[0.06] px-2.5 py-2">
          <div className="label-xs">{m ? m.label : 'State'}</div>
          <div className="mt-0.5 font-mono text-[11px] text-electric">{m ? m.text : 'STRUCTURAL · N/A'}</div>
        </div>
      </div>

      <div className="mt-3">
        <div className="label-xs mb-1.5">Engineering parameters</div>
        <ul className="space-y-1">
          {params.map((p, i) => (
            <li key={i} className="flex items-center gap-2 font-mono text-[10.5px] text-offwhite/75">
              <span className="h-1 w-1 rounded-full bg-champagne/70" />
              {p}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-md border border-emerald/15 bg-emerald/[0.04] px-2.5 py-2">
        <Zap size={12} className="shrink-0 text-emerald" />
        <div className="min-w-0">
          <div className="label-xs">Energy flow relationship</div>
          <div className="truncate font-mono text-[10px] text-electric">{comp.flow}</div>
        </div>
      </div>
      <div className="mt-2 text-[9px] uppercase tracking-[0.14em] text-muted/60">MODELLED STATE · SIMULATED</div>
    </motion.div>
  );
}

/* Expandable engineering component hierarchy. */
export default function ComponentExplorer({ className = '', showTree = true, showDetail = true }) {
  const sim = useSim();
  const [open, setOpen] = useState(() => Object.fromEntries(COMPONENT_TREE.map((g) => [g.group, true])));
  const selected = sim.selectedComponent;

  return (
    <div className={className}>
      {showTree && (
        <div className="space-y-2">
          {COMPONENT_TREE.map((g) => {
            const isOpen = open[g.group] !== false;
            return (
              <div key={g.group} className="overflow-hidden rounded-lg border border-champagne/12 bg-obsidian/40">
                <button
                  type="button"
                  onClick={() => setOpen((o) => ({ ...o, [g.group]: !isOpen }))}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-champagne/[0.05]"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: g.color, boxShadow: `0 0 6px ${g.color}` }} />
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-offwhite/80">{g.group}</span>
                    <span className="font-mono text-[9px] text-muted/60">{g.items.length}</span>
                  </span>
                  {isOpen ? <ChevronDown size={13} className="text-muted" /> : <ChevronRight size={13} className="text-muted" />}
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
                      <div className="space-y-0.5 px-1.5 pb-2">
                        {g.items.map((c) => {
                          const active = selected === c.id;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => sim.selectComponent(c.id)}
                              className={`flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors ${
                                active ? 'bg-emerald/12 text-offwhite' : 'text-muted hover:bg-offwhite/[0.04] hover:text-offwhite'
                              }`}
                            >
                              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border ${active ? 'border-emerald/50 bg-emerald/15 text-electric' : 'border-champagne/12 bg-offwhite/[0.02]'}`}>
                                <Layers size={12} />
                              </span>
                              <span className="min-w-0 flex-1 truncate text-[11.5px] font-medium">{c.name}</span>
                              {active && <span className="h-1.5 w-1.5 rounded-full bg-emerald" style={{ boxShadow: '0 0 8px #C9764A' }} />}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
      {showDetail && <ComponentDetail id={selected} className={showTree ? 'mt-3' : ''} />}
    </div>
  );
}
