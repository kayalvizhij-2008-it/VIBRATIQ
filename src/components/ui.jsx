import React, { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Info, Play, Pause, RotateCcw, Repeat2, ChevronUp, ChevronDown } from 'lucide-react';
import { PALETTE } from '../engine/simulation.js';
import { GLOSSARY } from '../data/content.js';
import { useSim } from '../state/SimulationContext.jsx';

/* ------------------------------ Math helper ---------------------------- */
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/* ------------------------------- Panel --------------------------------- */
export function Panel({ children, className = '', title, eyebrow, right, pad = 'panel-pad', ticks = false, ...rest }) {
  return (
    <section className={`${pad} ${ticks ? 'corner-ticks' : ''} min-w-0 ${className}`} {...rest}>
      {(title || eyebrow || right) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && <div className="label-xs mb-1">{eyebrow}</div>}
            {title && <h3 className="font-display truncate text-[15px] font-semibold tracking-wide text-offwhite">{title}</h3>}
          </div>
          {right && <div className="flex min-w-0 flex-wrap items-center gap-2">{right}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/* ----------------------------- Section header -------------------------- */
export function SectionHeader({ eyebrow, title, desc, right, tag }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-2 flex items-center gap-2">
            <span className="h-px w-6 bg-champagne/60" />
            <span className="label-xs text-champagne">{eyebrow}</span>
          </div>
        )}
        <h2 className="font-display text-2xl font-semibold tracking-wide text-offwhite sm:text-[28px]">{title}</h2>
        {desc && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{desc}</p>}
      </div>
      {(right || tag) && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {tag}
          {right}
        </div>
      )}
    </div>
  );
}

/* ------------------------------- Badges -------------------------------- */
export function Badge({ children, color = PALETTE.champagne, dot = false, pulse = false, className = '' }) {
  return (
    <span
      className={`chip ${className}`}
      style={{ color, borderColor: `${color}55`, background: `${color}14` }}
    >
      {dot && (
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${pulse ? 'animate-pulse' : ''}`}
          style={{ background: color, boxShadow: `0 0 8px ${color}` }}
        />
      )}
      {children}
    </span>
  );
}

const TAG_COLORS = {
  SIMULATED: PALETTE.champagne,
  MODELLED: PALETTE.champagne,
  ILLUSTRATIVE: PALETTE.muted,
  'REAL INPUT DATA': PALETTE.emerald,
  SYNTHETIC: PALETTE.amber,
  LIVE: PALETTE.electric,
};

export function DataTag({ kind = 'SIMULATED', className = '' }) {
  const c = TAG_COLORS[kind] || PALETTE.champagne;
  return <Badge color={c} className={className}>{kind}</Badge>;
}

export function StatusPill({ label, color = PALETTE.emerald, pulse = true }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]"
      style={{ color, borderColor: `${color}44`, background: `${color}10` }}>
      <span className={`h-1.5 w-1.5 rounded-full ${pulse ? 'animate-pulseDot' : ''}`} style={{ background: color, boxShadow: `0 0 10px ${color}` }} />
      {label}
    </span>
  );
}

/* ------------------------------ Animated number ------------------------ */
export function AnimatedNumber({ value, digits = 2, prefix = '', suffix = '', className = '', duration = 320 }) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [display, setDisplay] = useState(target);
  const curRef = useRef(target);
  const rafRef = useRef(0);
  useEffect(() => {
    const from = curRef.current;
    if (from === target) return undefined;
    const start = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      const v = from + (target - from) * eased;
      curRef.current = v;
      setDisplay(v);
      if (k < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);
  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {prefix}{display.toFixed(digits)}{suffix}
    </span>
  );
}

/* -------------------------------- InfoTip ------------------------------ */
export function InfoTip({ term, title, body, children, className = '', width = 'w-64', as = 'button' }) {
  const g = term ? GLOSSARY[term] : null;
  const t = title || g?.term || 'Definition';
  const b = body || g?.body || '';
  const Trigger = as === 'span' ? 'span' : 'button';
  return (
    <span className={`group/tip relative inline-flex align-middle ${className}`}>
      <Trigger
        {...(as === 'span' ? { role: 'img', 'aria-label': `Definition: ${t}` } : { type: 'button', 'aria-label': `Definition: ${t}` })}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-champagne/30 text-champagne/80 transition-colors hover:border-champagne hover:bg-champagne/15 hover:text-gold focus:outline-none focus-visible:ring-1 focus-visible:ring-gold"
      >
        {children || <Info size={10} />}
      </Trigger>
      <span className={`pointer-events-none invisible absolute bottom-full left-1/2 z-[70] mb-2 -translate-x-1/2 ${width} rounded-lg border border-champagne/30 bg-obsidian/95 p-3 text-left opacity-0 shadow-2xl backdrop-blur-md transition-all duration-150 group-hover/tip:visible group-hover/tip:opacity-100 group-focus-within/tip:visible group-focus-within/tip:opacity-100`}>
        <span className="block font-display text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">{t}</span>
        <span className="mt-1 block text-[11px] normal-case leading-relaxed tracking-normal text-offwhite/80">{b}</span>
      </span>
    </span>
  );
}

/* -------------------------------- Slider ------------------------------- */
export function Slider({
  label, value, min, max, step = 1, onChange, unit = '', digits = 2, color = 'emerald',
  info, term, disabled = false, format,
}) {
  const pct = clamp01((value - min) / (max - min || 1)) * 100;
  const shown = format ? format(value) : `${Number(value).toFixed(digits)}${unit ? ` ${unit}` : ''}`;
  return (
    <label className={`block ${disabled ? 'opacity-50' : ''}`}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-offwhite/80">
          {label}
          {(info || term) && <InfoTip term={term} body={info} />}
        </span>
        <span className="font-mono text-xs tabular-nums text-gold">{shown}</span>
      </div>
      <input
        type="range"
        className={`vq-range ${color}`}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={{ '--fill': `${pct}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

/* ------------------------------- Segmented ----------------------------- */
export function Segmented({ options = [], value, onChange, size = 'sm', className = '', full = false }) {
  const id = useId();
  return (
    <div className={`inline-flex rounded-lg border border-champagne/15 bg-obsidian/60 p-0.5 ${full ? 'w-full' : ''} ${className}`}>
      {options.map((opt) => {
        const o = typeof opt === 'string' ? { id: opt, label: opt } : opt;
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={`relative flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
              size === 'xs' ? 'px-2 py-1 text-[9px]' : ''
            } ${active ? 'text-obsidian' : 'text-muted hover:text-offwhite'}`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-md"
                style={{ background: 'linear-gradient(135deg, #EBCFA6, #CFA98A)' }}
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative z-10 flex items-center justify-center gap-1">{o.icon}{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------- Toggle ------------------------------- */
export function Toggle({ checked, onChange, label, info, color = PALETTE.emerald, className = '' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2.5 text-left ${className}`}
    >
      <span
        className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200"
        style={{ borderColor: checked ? color : 'rgba(207,169,138,0.25)', background: checked ? `${color}33` : 'rgba(14,9,18,0.7)' }}
      >
        <span
          className="inline-block h-3.5 w-3.5 rounded-full transition-all duration-200"
          style={{
            transform: `translateX(${checked ? 17 : 3}px)`,
            background: checked ? color : '#A998A8',
            boxShadow: checked ? `0 0 10px ${color}` : 'none',
          }}
        />
      </span>
      {label && (
        <span className="flex items-center gap-1.5 text-xs font-medium text-offwhite/85">
          {label}
          {info && <InfoTip body={info} title={label} />}
        </span>
      )}
    </button>
  );
}

/* ------------------------------ Metric tile ---------------------------- */
export function MetricTile({
  label, value, unit = '', digits = 2, color = PALETTE.gold, sub, icon, info, term, kind, size = 'md',
  className = '', prefix = '', spark, sparkColor, onClick, active = false, children,
}) {
  const big = size === 'lg' ? 'text-[30px]' : size === 'sm' ? 'text-lg' : 'text-2xl';
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`panel relative overflow-hidden p-4 text-left transition-all duration-200 ${onClick ? 'hover:border-champagne/40' : ''} ${
        active ? 'border-emerald/50 shadow-glow' : ''
      } ${className}`}
    >
      <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full opacity-20 blur-2xl" style={{ background: color }} />
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          {icon && <span style={{ color }}>{icon}</span>}
          {label}
          {(info || term) && <InfoTip term={term} body={info} width="w-60" as={onClick ? 'span' : 'button'} />}
        </div>
        {kind && <span className="rounded border px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.14em] text-muted">{kind}</span>}
      </div>
      <div className={`mt-2 flex items-baseline gap-1.5 ${big}`} style={{ color }}>
        {value !== undefined && Number.isFinite(Number(value)) ? (
          <AnimatedNumber value={value} digits={digits} prefix={prefix} />
        ) : (
          <span className="font-mono">{value}</span>
        )}
        {unit && <span className="text-[11px] font-medium uppercase tracking-wider text-muted">{unit}</span>}
      </div>
      {sub && <div className="mt-1 text-[11px] leading-snug text-muted">{sub}</div>}
      {children}
      {spark && spark.length > 1 && <Sparkline data={spark} color={sparkColor || color} className="mt-2" />}
    </Comp>
  );
}

export function Sparkline({ data = [], color = PALETTE.emerald, height = 30, className = '' }) {
  if (!data || data.length < 2) return null;
  const W = 100;
  const H = 28;
  const nums = data.map((d) => (typeof d === 'number' ? d : d.y)).filter((n) => Number.isFinite(n));
  if (nums.length < 2) return null;
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  const span = hi - lo || 1;
  const pts = nums.map((v, i) => `${(i / (nums.length - 1)) * W},${H - 2 - ((v - lo) / span) * (H - 4)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={`h-8 w-full ${className}`} style={{ height }} aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

/* ------------------------------ Small stats ---------------------------- */
export function MiniStat({ label, value, unit = '', color = PALETTE.offwhite, info, term, className = '' }) {
  return (
    <div className={`rounded-lg border border-champagne/10 bg-obsidian/45 px-3 py-2 ${className}`}>
      <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-muted">
        {label}
        {(info || term) && <InfoTip term={term} body={info} width="w-56" />}
      </div>
      <div className="mt-0.5 font-mono text-sm tabular-nums" style={{ color }}>
        {value}
        {unit && <span className="ml-1 text-[10px] text-muted">{unit}</span>}
      </div>
    </div>
  );
}

export function KeyValue({ label, value, color = PALETTE.offwhite, mono = true, className = '' }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 border-b border-offwhite/5 py-1.5 last:border-0 ${className}`}>
      <span className="text-[11px] uppercase tracking-[0.1em] text-muted">{label}</span>
      <span className={`${mono ? 'font-mono' : ''} text-right text-xs text-offwhite/90`} style={{ color }}>{value}</span>
    </div>
  );
}

export function Bar({ value, max = 100, color = PALETTE.emerald, height = 6, className = '', showTrack = true }) {
  const pct = clamp01(value / (max || 1)) * 100;
  return (
    <div className={`w-full overflow-hidden rounded-full ${className}`} style={{ height, background: showTrack ? 'rgba(246,237,229,0.08)' : 'transparent' }}>
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}88, ${color})`, boxShadow: `0 0 12px ${color}66` }}
      />
    </div>
  );
}

export function EmptyState({ icon, title, body, children, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-champagne/20 bg-obsidian/30 px-6 py-10 text-center ${className}`}>
      {icon && <div className="mb-3 text-champagne/70">{icon}</div>}
      <div className="font-display text-sm font-semibold tracking-wide text-offwhite/90">{title}</div>
      {body && <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted">{body}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

/* --------------------------- Energy core (HTML) ------------------------ */
export function EnergyCore({ level = 0.5, color = PALETTE.emerald, label, sublabel, voltage, height = 188, width = 84, badge }) {
  const pct = clamp01(level) * 100;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width, height }}>
        {/* glass shell */}
        <div className="absolute inset-0 rounded-[38px/24px] border border-offwhite/20 bg-white/[0.03] shadow-[inset_0_0_24px_rgba(246,237,229,0.08)]" />
        {/* fill */}
        <div className="absolute inset-x-[6px] bottom-[7px] overflow-hidden rounded-b-[30px] transition-all duration-500 ease-out"
          style={{ height: `max(0px, calc(${pct}% - 14px))` }}>
          <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${color}bb 0%, ${color}55 55%, ${color}22 100%)` }} />
          <div className="absolute inset-x-0 top-0 h-[2px] transition-colors duration-500" style={{ background: color, boxShadow: `0 0 14px ${color}, 0 0 26px ${color}88` }} />
          <div className="vq-scanline absolute inset-0 opacity-40" />
        </div>
        {/* rings */}
        {[0.25, 0.5, 0.75].map((p) => (
          <div key={p} className="absolute left-[7px] right-[7px] h-px bg-offwhite/15" style={{ bottom: `${p * 100}%` }} />
        ))}
        {/* caps */}
        <div className="absolute -top-[3px] left-1/2 h-[7px] w-[68%] -translate-x-1/2 rounded-sm bg-gradient-to-r from-champagne/30 via-champagne to-champagne/30 shadow-[0_0_10px_rgba(207,169,138,0.45)]" />
        <div className="absolute -bottom-[3px] left-1/2 h-[7px] w-[74%] -translate-x-1/2 rounded-sm bg-gradient-to-r from-champagne/20 via-champagne/80 to-champagne/20" />
        {/* voltage readout */}
        {voltage !== undefined && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-sm font-bold text-offwhite" style={{ textShadow: '0 1px 10px rgba(0,0,0,0.95)' }}>{voltage}</span>
          </div>
        )}
        {badge && <div className="absolute -right-3 top-2 text-[8px] font-semibold uppercase tracking-[0.14em]" style={{ color }}>{badge}</div>}
      </div>
      {label && <div className="text-center text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color }}>{label}</div>}
      {sublabel && <div className="text-center text-[10px] leading-tight text-muted">{sublabel}</div>}
    </div>
  );
}

/* ------------------------- Simulation control bar ---------------------- */
export function SimulationControls({ compact = false, className = '' }) {
  const sim = useSim();
  const { running, rate, replaying, snapshot, history, toggleRun, resetSim, replay, setRate } = sim;
  const rates = [1, 2, 4, 8];
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <button type="button" className={`btn ${running ? '' : 'btn-primary'}`} onClick={toggleRun} aria-label={running ? 'Pause simulation' : 'Resume simulation'}>
        {running ? <Pause size={13} /> : <Play size={13} />}
        {running ? 'PAUSE' : 'RESUME'}
      </button>
      <button type="button" className="btn" onClick={resetSim} aria-label="Reset simulation">
        <RotateCcw size={13} /> RESET
      </button>
      <button type="button" className={`btn ${replaying ? 'btn-gold' : ''}`} onClick={replay} aria-label="Replay seeded simulation">
        <Repeat2 size={13} /> {replaying ? 'REPLAYING' : 'REPLAY'}
      </button>
      <div className="flex items-center gap-1 rounded-lg border border-champagne/15 bg-obsidian/50 p-0.5">
        <span className="px-1.5 text-[9px] uppercase tracking-[0.14em] text-muted">RATE</span>
        {rates.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRate(r)}
            className={`rounded px-2 py-1 font-mono text-[10px] transition-colors ${rate === r ? 'bg-emerald/25 text-electric' : 'text-muted hover:text-offwhite'}`}
          >
            {r}×
          </button>
        ))}
      </div>
      {!compact && (
        <span className="ml-auto font-mono text-[11px] text-muted">
          t = <span className="text-gold">{snapshot.t.toFixed(1)}</span> s · {history.length} samples
        </span>
      )}
    </div>
  );
}

/* ------------------------- Telemetry strip item ------------------------ */
export function TelemetryItem({ label, value, unit = '', color = PALETTE.offwhite, dot = false, delta }) {
  return (
    <div className="flex min-w-[124px] shrink-0 items-center gap-2.5 border-r border-offwhite/5 px-4 py-2 last:border-r-0">
      {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />}
      <div>
        <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</div>
        <div className="font-mono text-xs tabular-nums" style={{ color }}>
          {value}
          {unit && <span className="ml-1 text-[9px] text-muted">{unit}</span>}
        </div>
      </div>
      {delta !== undefined && (
        <span className={`ml-auto flex items-center text-[9px] font-mono ${delta >= 0 ? 'text-emerald' : 'text-coral'}`}>
          {delta >= 0 ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
          {Math.abs(delta).toFixed(2)}
        </span>
      )}
    </div>
  );
}

/* --------------------------------- Modal ------------------------------- */
export function Modal({ open, onClose, title, children, width = 'max-w-2xl' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className={`panel relative z-10 max-h-[86vh] w-full ${width} overflow-auto p-5 corner-ticks`}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold tracking-wide text-offwhite">{title}</h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
