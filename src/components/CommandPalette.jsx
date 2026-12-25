import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, CornerDownLeft, Eye, Repeat, RotateCcw, Pause, Play, FileJson, FileSpreadsheet,
  Sparkles, ArrowRight, Layers, Compass,
} from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { PAGES } from '../data/content.js';

/* Global command palette — Ctrl + K. Navigate anywhere, run frequent actions, search everything. */
export default function CommandPalette({ open, onClose, onReplayIntro }) {
  const sim = useSim();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
      const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 40);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open]);

  const actions = useMemo(() => [
    {
      id: 'xray', label: sim.ui.xray ? 'Disable X-ray cutaway' : 'Enable X-ray cutaway', sub: '3D Digital Twin', icon: Eye,
      run: () => { sim.updateUi({ xray: !sim.ui.xray }); sim.setPage('twin'); },
    },
    {
      id: 'exploded', label: sim.ui.exploded ? 'Assemble harvester module' : 'Explode harvester module', sub: '3D Digital Twin', icon: Layers,
      run: () => { sim.updateUi({ exploded: !sim.ui.exploded, xray: true }); sim.setPage('twin'); },
    },
    {
      id: 'orbit', label: sim.ui.autoRotate ? 'Stop auto-orbit camera' : 'Start auto-orbit camera', sub: 'Camera', icon: Compass,
      run: () => sim.updateUi({ autoRotate: !sim.ui.autoRotate }),
    },
    {
      id: 'run', label: sim.running ? 'Pause simulation' : 'Resume simulation', sub: `Rate ×${sim.rate}`, icon: sim.running ? Pause : Play,
      run: () => sim.toggleRun(),
    },
    {
      id: 'reset', label: 'Reset seeded simulation', sub: 'Restart from 4.65 V', icon: RotateCcw,
      run: () => sim.resetSim(),
    },
    {
      id: 'replay', label: 'Replay seeded simulation', sub: 'Same seed and scenario', icon: Repeat,
      run: () => { sim.replay(); if (sim.page !== 'simulation') sim.setPage('simulation'); },
    },
    {
      id: 'json', label: 'Export engineering audit JSON', sub: 'Current run + parameters', icon: FileJson,
      run: () => sim.exportJSON(),
    },
    {
      id: 'csv', label: 'Export telemetry CSV', sub: 'Voltage, harvesting, policies', icon: FileSpreadsheet,
      run: () => sim.exportCSV(),
    },
    {
      id: 'intro', label: 'Replay cinematic introduction', sub: '3.7 s · skippable', icon: Sparkles,
      run: () => onReplayIntro && onReplayIntro(),
    },
  ], [sim, onReplayIntro]);

  const results = useMemo(() => (q.trim() ? sim.search(q) : []), [q, sim]);

  const items = useMemo(() => {
    if (q.trim()) {
      return results.map((r, i) => ({ key: `${r.type}-${r.label}-${i}`, kind: 'result', r, label: r.label, sub: `${r.type} · ${r.sub}`, color: r.color }));
    }
    return [
      ...actions.map((a) => ({ key: `a-${a.id}`, kind: 'action', a, label: a.label, sub: a.sub, icon: a.icon })),
      ...PAGES.map((p) => ({ key: `p-${p.id}`, kind: 'page', p, label: p.title, sub: `Module ${p.num} · ${p.group}`, color: p.color })),
    ];
  }, [q, results, actions]);

  useEffect(() => {
    setIdx((i) => Math.min(Math.max(0, i), Math.max(0, items.length - 1)));
  }, [items.length]);

  const runItem = (it) => {
    if (!it) return;
    if (it.kind === 'action') it.a.run();
    else if (it.kind === 'page') sim.setPage(it.p.id);
    else if (it.kind === 'result') {
      const r = it.r;
      if (r.component) {
        sim.setPage('twin');
        sim.selectComponent(r.component);
      } else if (r.scenario) {
        sim.setScenario(r.scenario);
      } else if (r.page) {
        sim.setPage(r.page);
      }
    }
    onClose();
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIdx((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runItem(items[idx]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-idx="${idx}"]`);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [idx, open]);

  const actionCount = q.trim() ? 0 : actions.length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[95] flex items-start justify-center px-4 pt-[10vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Close command palette" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="panel corner-ticks relative z-10 w-full max-w-xl overflow-hidden"
            initial={{ opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-champagne/15 px-4 py-3">
              <Search size={16} className="shrink-0 text-champagne" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => { setQ(e.target.value); setIdx(0); }}
                placeholder="Search pages, components, scenarios, parameters, records…"
                className="w-full bg-transparent text-sm text-offwhite outline-none placeholder:text-muted/60"
                aria-label="Command palette search"
              />
              <kbd className="hidden shrink-0 rounded border border-champagne/20 px-1.5 py-0.5 font-mono text-[9px] text-muted sm:block">ESC</kbd>
            </div>

            <div ref={listRef} className="scroll-thin max-h-[52vh] overflow-y-auto p-2">
              {q.trim() && !items.length && (
                <div className="px-3 py-8 text-center text-xs text-muted">No matches for “{q.trim()}”. Try “supercap”, “rough”, “Pareto”, “X-ray”, or a simulation ID.</div>
              )}
              {items.length > 0 && !q.trim() && <div className="label-xs px-3 pb-1 pt-2">QUICK ACTIONS</div>}
              {items.map((it, i) => {
                if (!q.trim() && i === actionCount) {
                  return (
                    <React.Fragment key="nav-header">
                      <div className="label-xs px-3 pb-1 pt-3">NAVIGATE</div>
                      {renderRow(it, i)}
                    </React.Fragment>
                  );
                }
                return renderRow(it, i);
              })}
            </div>

            <div className="flex items-center justify-between border-t border-champagne/10 px-4 py-2 text-[9px] uppercase tracking-[0.14em] text-muted">
              <span className="flex items-center gap-3">
                <span><CornerDownLeft size={10} className="mr-1 inline" />select</span>
                <span>↑ ↓ navigate</span>
              </span>
              <span className="text-champagne/70">VIBRATIQ COMMAND</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  function renderRow(it, i) {
    const active = i === idx;
    const Icon = it.icon;
    return (
      <button
        key={it.key}
        type="button"
        data-idx={i}
        onMouseEnter={() => setIdx(i)}
        onClick={() => runItem(it)}
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${active ? 'bg-emerald/10' : 'hover:bg-offwhite/[0.03]'}`}
      >
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-champagne/15 bg-obsidian/60"
          style={{ color: it.color || '#CFA98A' }}
        >
          {it.kind === 'result' ? <ArrowRight size={13} /> : Icon ? <Icon size={13} /> : <ArrowRight size={13} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-xs font-medium ${active ? 'text-offwhite' : 'text-offwhite/80'}`}>{it.label}</span>
          <span className="block truncate text-[10px] uppercase tracking-[0.1em] text-muted">{it.sub}</span>
        </span>
        {it.kind === 'result' && (
          <span className="shrink-0 rounded border px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em]" style={{ color: it.color, borderColor: `${it.color}44` }}>
            {it.r.type}
          </span>
        )}
        {active && <CornerDownLeft size={12} className="shrink-0 text-champagne" />}
      </button>
    );
  }
}
