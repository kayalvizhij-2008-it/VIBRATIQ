import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { PALETTE } from '../engine/simulation.js';

/* ------------------------------ Utilities ------------------------------ */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function niceNum(range, round) {
  const exp = Math.floor(Math.log10(Math.max(range, 1e-12)));
  const frac = range / Math.pow(10, exp);
  let nice;
  if (round) {
    if (frac < 1.5) nice = 1;
    else if (frac < 3) nice = 2;
    else if (frac < 7) nice = 5;
    else nice = 10;
  } else if (frac <= 1) nice = 1;
  else if (frac <= 2) nice = 2;
  else if (frac <= 5) nice = 5;
  else nice = 10;
  return nice * Math.pow(10, exp);
}

function niceTicks(min, max, count = 5) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) return [min - 0.5, min + 0.5];
  const range = niceNum(max - min, false);
  const step = niceNum(range / Math.max(1, count - 1), true);
  const nMin = Math.floor(min / step) * step;
  const nMax = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = nMin; v <= nMax + step * 0.5; v += step) ticks.push(Number(v.toFixed(10)));
  return ticks;
}

export function useElementWidth(initial = 640) {
  const ref = useRef(null);
  const [w, setW] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => {
      const nw = el.getBoundingClientRect().width;
      if (nw > 0) setW(Math.round(nw));
    };
    update();
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      ro.observe(el);
    }
    return () => { if (ro) ro.disconnect(); };
  }, []);
  return [ref, w];
}

function toPoints(data) {
  if (!Array.isArray(data)) return [];
  return data
    .map((d) => (Array.isArray(d) ? { x: d[0], y: d[1] } : d))
    .filter((d) => d && Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.y)))
    .map((d) => ({ x: Number(d.x), y: Number(d.y) }));
}

/* ------------------------------- LineChart ----------------------------- */
export function LineChart({
  series = [], height = 240, xLabel = '', yLabel = '', unit = '',
  xDomain, yDomain, yDigits = 2, xDigits = 0, showLegend = true, band = null,
  refX = [], refY = [], zoomable = true, className = '', padLeft = 48, emptyText = 'Waiting for data…',
}) {
  const [wrapRef, width] = useElementWidth(640);
  const gid = useId().replace(/:/g, '');
  const [zoom, setZoom] = useState(null);
  const [hover, setHover] = useState(null);
  const dragRef = useRef(null);
  const W = Math.max(280, width);
  const H = height;
  const m = { l: padLeft, r: 12, t: 10, b: 30 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;

  const clean = useMemo(() => series.map((s) => ({ ...s, pts: toPoints(s.data) })).filter((s) => s.pts.length > 0), [series]);
  const allPts = useMemo(() => clean.flatMap((s) => s.pts), [clean]);

  const fullX = useMemo(() => {
    if (xDomain) return xDomain;
    if (!allPts.length) return [0, 1];
    const xs = allPts.map((p) => p.x);
    const a = Math.min(...xs);
    const b = Math.max(...xs);
    return a === b ? [a - 1, a + 1] : [a, b];
  }, [allPts, xDomain]);

  const dx0 = zoom ? zoom.x0 : fullX[0];
  const dx1 = zoom ? zoom.x1 : fullX[1];

  const fullY = useMemo(() => {
    if (yDomain) return yDomain;
    if (!allPts.length) return [0, 1];
    const ys = allPts.map((p) => p.y);
    let a = Math.min(...ys);
    let b = Math.max(...ys);
    if (band?.lo) a = Math.min(a, ...band.lo);
    if (band?.hi) b = Math.max(b, ...band.hi);
    if (refY.length) {
      refY.forEach((r) => { a = Math.min(a, r.y); b = Math.max(b, r.y); });
    }
    if (a === b) { a -= 0.5; b += 0.5; }
    const padY = (b - a) * 0.08;
    return [a - padY, b + padY];
  }, [allPts, yDomain, band, refY]);

  const dy0 = fullY[0];
  const dy1 = fullY[1];
  const sx = (x) => m.l + ((x - dx0) / (dx1 - dx0 || 1)) * iw;
  const sy = (y) => m.t + ih - ((y - dy0) / (dy1 - dy0 || 1)) * ih;

  const xTicks = useMemo(() => niceTicks(dx0, dx1, 5), [dx0, dx1]);
  const yTicks = useMemo(() => niceTicks(dy0, dy1, 5), [dy0, dy1]);

  // Native wheel zoom (Ctrl + wheel) — avoids hijacking page scroll
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !zoomable) return undefined;
    const onWheel = (ev) => {
      if (!ev.ctrlKey) return;
      const rect = el.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const frac = clamp((px - m.l) / iw, 0, 1);
      const xAt = dx0 + frac * (dx1 - dx0);
      const factor = ev.deltaY < 0 ? 0.82 : 1.22;
      let nx0 = xAt - (xAt - dx0) * factor;
      let nx1 = xAt + (dx1 - xAt) * factor;
      const span = nx1 - nx0;
      const fullSpan = fullX[1] - fullX[0];
      if (span < fullSpan * 0.03) return;
      if (nx0 < fullX[0]) { nx1 += fullX[0] - nx0; nx0 = fullX[0]; }
      if (nx1 > fullX[1]) { nx0 -= nx1 - fullX[1]; nx1 = fullX[1]; }
      ev.preventDefault();
      setZoom({ x0: Math.max(fullX[0], nx0), x1: Math.min(fullX[1], nx1) });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomable, dx0, dx1, fullX[0], fullX[1], iw]);

  const pointerMove = (ev) => {
    if (!clean.length) return;
    const rect = ev.currentTarget.getBoundingClientRect();
    const px = clamp(ev.clientX - rect.left, m.l, m.l + iw);
    if (dragRef.current) {
      const dx = px - dragRef.current.startPx;
      const span = dragRef.current.x1 - dragRef.current.x0;
      let nx0 = dragRef.current.x0 - (dx / iw) * span;
      let nx1 = dragRef.current.x1 - (dx / iw) * span;
      const fullSpan = fullX[1] - fullX[0];
      if (nx0 < fullX[0]) { nx1 += fullX[0] - nx0; nx0 = fullX[0]; }
      if (nx1 > fullX[1]) { nx0 -= nx1 - fullX[1]; nx1 = fullX[1]; }
      if (nx1 - nx0 >= fullSpan * 0.03) setZoom({ x0: nx0, x1: nx1 });
      dragRef.current.moved = true;
      setHover(null);
      return;
    }
    const xVal = dx0 + ((px - m.l) / iw) * (dx1 - dx0);
    setHover({ px, xVal });
  };

  const pointerDown = (ev) => {
    if (!zoomable) return;
    const rect = ev.currentTarget.getBoundingClientRect();
    const px = clamp(ev.clientX - rect.left, m.l, m.l + iw);
    dragRef.current = { startPx: px, x0: dx0, x1: dx1, moved: false };
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
  };
  const pointerUp = () => {
    dragRef.current = null;
  };

  const tooltip = useMemo(() => {
    if (!hover || !clean.length) return null;
    const rows = clean.map((s) => {
      const p = s.pts.reduce((best, cur) => (Math.abs(cur.x - hover.xVal) < Math.abs(best.x - hover.xVal) ? cur : best), s.pts[0]);
      return { name: s.name, color: s.color || PALETTE.emerald, value: p.y, x: p.x };
    });
    return rows;
  }, [hover, clean]);

  const bandPath = useMemo(() => {
    if (!band || !band.x?.length) return null;
    const pts = [];
    band.x.forEach((x, i) => { if (x >= dx0 && x <= dx1) pts.push({ x, hi: band.hi[i], lo: band.lo[i] }); });
    if (pts.length < 2) return null;
    const up = pts.map((p) => `${sx(p.x)},${sy(p.hi)}`);
    const down = pts.slice().reverse().map((p) => `${sx(p.x)},${sy(p.lo)}`);
    return `M ${up.join(' L ')} L ${down.join(' L ')} Z`;
  }, [band, dx0, dx1, dy0, dy1, iw, ih, W, H]);

  if (!clean.length) {
    return (
      <div ref={wrapRef} className={`flex w-full items-center justify-center rounded-lg border border-dashed border-champagne/15 bg-obsidian/30 text-xs text-muted ${className}`} style={{ height }}>
        {emptyText}
      </div>
    );
  }

  return (
    <div ref={wrapRef} className={`relative w-full select-none ${className}`}>
      {showLegend && (
        <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 pr-1">
          {clean.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.1em] text-muted">
              <span className="inline-block h-[3px] w-4 rounded-full" style={{ background: s.color || PALETTE.emerald, boxShadow: `0 0 6px ${s.color || PALETTE.emerald}88` }} />
              {s.name}
            </span>
          ))}
          {zoom && (
            <button type="button" onClick={() => setZoom(null)} className="ml-auto rounded border border-champagne/25 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-gold hover:bg-champagne/10">
              Reset zoom
            </button>
          )}
        </div>
      )}
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="block touch-none"
        onMouseMove={pointerMove}
        onMouseLeave={() => { setHover(null); dragRef.current = null; }}
        onMouseDown={pointerDown}
        onMouseUp={pointerUp}
        onDoubleClick={() => setZoom(null)}
        style={{ cursor: zoomable ? 'crosshair' : 'default' }}
      >
        <defs>
          <clipPath id={`clip-${gid}`}>
            <rect x={m.l} y={m.t} width={iw} height={ih} />
          </clipPath>
          {clean.map((s, i) => (
            <linearGradient key={i} id={`grad-${gid}-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color || PALETTE.emerald} stopOpacity="0.28" />
              <stop offset="100%" stopColor={s.color || PALETTE.emerald} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {/* grid */}
        {yTicks.map((t) => (
          <g key={`y-${t}`}>
            <line x1={m.l} x2={m.l + iw} y1={sy(t)} y2={sy(t)} stroke="rgba(246,237,229,0.07)" strokeWidth="1" />
            <text x={m.l - 7} y={sy(t) + 3} textAnchor="end" fontSize="9.5" fill="#A998A8" fontFamily="Consolas, monospace">
              {t.toFixed(yDigits)}
            </text>
          </g>
        ))}
        {xTicks.map((t) => {
          const x = sx(t);
          if (x < m.l - 1 || x > m.l + iw + 1) return null;
          return (
            <g key={`x-${t}`}>
              <line x1={x} x2={x} y1={m.t} y2={m.t + ih} stroke="rgba(246,237,229,0.045)" strokeWidth="1" />
              <text x={x} y={m.t + ih + 15} textAnchor="middle" fontSize="9.5" fill="#A998A8" fontFamily="Consolas, monospace">
                {t.toFixed(xDigits)}
              </text>
            </g>
          );
        })}

        {/* reference lines */}
        {refY.map((r, i) => (
          <g key={`ry-${i}`}>
            <line x1={m.l} x2={m.l + iw} y1={sy(r.y)} y2={sy(r.y)} stroke={r.color || PALETTE.coral} strokeWidth="1" strokeDasharray="5 4" opacity="0.7" />
            {r.label && (
              <text x={m.l + iw - 4} y={sy(r.y) - 4} textAnchor="end" fontSize="8.5" fill={r.color || PALETTE.coral} fontFamily="Consolas, monospace" letterSpacing="0.06em">
                {r.label}
              </text>
            )}
          </g>
        ))}
        {refX.map((r, i) => {
          const x = sx(r.x);
          if (x < m.l || x > m.l + iw) return null;
          return (
            <g key={`rx-${i}`}>
              <line x1={x} x2={x} y1={m.t} y2={m.t + ih} stroke={r.color || PALETTE.champagne} strokeWidth="1" strokeDasharray="4 4" opacity="0.65" />
              {r.label && (
                <text x={x + 4} y={m.t + 10 + (i % 2) * 11} fontSize="8.5" fill={r.color || PALETTE.champagne} fontFamily="Consolas, monospace" letterSpacing="0.06em">
                  {r.label}
                </text>
              )}
            </g>
          );
        })}

        {/* band */}
        {bandPath && (
          <path d={bandPath} fill={band.color || PALETTE.champagne} opacity="0.14" clipPath={`url(#clip-${gid})`} />
        )}
        {bandPath && band?.edges !== false && (
          <>
            <polyline points={band.x.map((x, i) => `${sx(x)},${sy(band.hi[i])}`).join(' ')} fill="none" stroke={band.color || PALETTE.champagne} strokeWidth="1" opacity="0.4" clipPath={`url(#clip-${gid})`} />
            <polyline points={band.x.map((x, i) => `${sx(x)},${sy(band.lo[i])}`).join(' ')} fill="none" stroke={band.color || PALETTE.champagne} strokeWidth="1" opacity="0.4" clipPath={`url(#clip-${gid})`} />
          </>
        )}

        {/* series */}
        {clean.map((s, i) => {
          const pts = s.pts.filter((p) => p.x >= dx0 - (dx1 - dx0) * 0.02 && p.x <= dx1 + (dx1 - dx0) * 0.02);
          if (!pts.length) return null;
          const poly = pts.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ');
          const color = s.color || PALETTE.emerald;
          const last = pts[pts.length - 1];
          return (
            <g key={s.name} clipPath={`url(#clip-${gid})`}>
              {s.area && (
                <polygon
                  points={`${sx(pts[0].x)},${m.t + ih} ${poly} ${sx(last.x)},${m.t + ih}`}
                  fill={`url(#grad-${gid}-${i})`}
                />
              )}
              <polyline
                points={poly}
                fill="none"
                stroke={color}
                strokeWidth={s.width || 1.9}
                strokeDasharray={s.dashed ? '5 4' : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
                opacity={s.opacity ?? 1}
                style={{ filter: s.glow === false ? 'none' : `drop-shadow(0 0 3px ${color}55)` }}
              />
              {s.dots && pts.filter((_, k) => k % Math.max(1, Math.floor(pts.length / 40)) === 0).map((p, k) => (
                <circle key={k} cx={sx(p.x)} cy={sy(p.y)} r="2" fill={color} />
              ))}
              {!s.hideDot && <circle cx={sx(last.x)} cy={sy(last.y)} r="3" fill={color} stroke="#0E0912" strokeWidth="1" />}
            </g>
          );
        })}

        {/* hover crosshair */}
        {hover && tooltip && (
          <g pointerEvents="none">
            <line x1={hover.px} x2={hover.px} y1={m.t} y2={m.t + ih} stroke="rgba(246,237,229,0.35)" strokeWidth="1" strokeDasharray="3 3" />
            {tooltip.map((r) => (
              r.x >= dx0 && r.x <= dx1 ? (
                <circle key={r.name} cx={sx(r.x)} cy={sy(r.value)} r="3.4" fill="#0E0912" stroke={r.color} strokeWidth="1.8" />
              ) : null
            ))}
          </g>
        )}

        {/* axis labels */}
        {xLabel && (
          <text x={m.l + iw / 2} y={H - 2} textAnchor="middle" fontSize="9.5" fill="#A998A8" letterSpacing="0.12em" style={{ textTransform: 'uppercase' }}>
            {xLabel}
          </text>
        )}
        {yLabel && (
          <text x={10} y={m.t + ih / 2} textAnchor="middle" fontSize="9.5" fill="#A998A8" letterSpacing="0.1em" transform={`rotate(-90 10 ${m.t + ih / 2})`}>
            {yLabel}
          </text>
        )}
      </svg>

      {/* tooltip */}
      {hover && tooltip && (
        <div
          className="pointer-events-none absolute z-20 min-w-[128px] rounded-lg border border-champagne/25 bg-obsidian/95 px-2.5 py-2 shadow-xl backdrop-blur"
          style={{ left: clamp(hover.px + 12, 6, Math.max(6, W - 160)), top: 22 }}
        >
          <div className="mb-1 font-mono text-[9px] text-muted">x = {hover.xVal.toFixed(1)}</div>
          {tooltip.map((r) => (
            <div key={r.name} className="flex items-center justify-between gap-3 text-[10px]">
              <span className="flex items-center gap-1.5 text-offwhite/75">
                <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: r.color }} />
                {r.name}
              </span>
              <span className="font-mono" style={{ color: r.color }}>{r.value.toFixed(yDigits)}{unit}</span>
            </div>
          ))}
        </div>
      )}
      {zoomable && (
        <div className="mt-0.5 text-right text-[9px] tracking-wider text-muted/70">CTRL + WHEEL ZOOM · DRAG TO PAN · DOUBLE-CLICK RESET</div>
      )}
    </div>
  );
}

/* ------------------------------- BarChart ------------------------------ */
export function BarChart({ data = [], height = 230, xLabel = '', yLabel = '', yDomain, yDigits = 2, xDigits = 1, thresholdLines = [], className = '', barColor = PALETTE.emerald, padLeft = 44 }) {
  const [wrapRef, width] = useElementWidth(640);
  const [hover, setHover] = useState(null);
  const W = Math.max(280, width);
  const H = height;
  const m = { l: padLeft, r: 10, t: 10, b: 30 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const clean = (data || []).filter((d) => Number.isFinite(d.x) && Number.isFinite(d.y));
  if (!clean.length) {
    return (
      <div ref={wrapRef} className={`flex w-full items-center justify-center rounded-lg border border-dashed border-champagne/15 bg-obsidian/30 text-xs text-muted ${className}`} style={{ height }}>
        No data
      </div>
    );
  }
  const ys = clean.map((d) => d.y);
  let dy0 = yDomain ? yDomain[0] : Math.min(0, ...ys);
  let dy1 = yDomain ? yDomain[1] : Math.max(...ys) * 1.12;
  if (thresholdLines.length && !yDomain) {
    dy0 = Math.min(dy0, ...thresholdLines.map((t) => t.y));
    dy1 = Math.max(dy1, ...thresholdLines.map((t) => t.y));
    if (dy1 === dy0) dy1 = dy0 + 1;
  }
  const yTicks = niceTicks(dy0, dy1, 5);
  const sy = (y) => m.t + ih - ((y - dy0) / (dy1 - dy0 || 1)) * ih;
  const bw = iw / clean.length;
  const barW = Math.max(2, bw * 0.72);
  const hovered = hover !== null ? clean[hover] : null;
  return (
    <div ref={wrapRef} className={`relative w-full ${className}`}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" onMouseLeave={() => setHover(null)}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={m.l + iw} y1={sy(t)} y2={sy(t)} stroke="rgba(246,237,229,0.07)" />
            <text x={m.l - 6} y={sy(t) + 3} textAnchor="end" fontSize="9.5" fill="#A998A8" fontFamily="Consolas, monospace">{t.toFixed(yDigits)}</text>
          </g>
        ))}
        {thresholdLines.map((t, i) => (
          <g key={i}>
            <line x1={m.l} x2={m.l + iw} y1={sy(t.y)} y2={sy(t.y)} stroke={t.color || PALETTE.coral} strokeDasharray="5 4" strokeWidth="1" opacity="0.8" />
            {t.label && <text x={m.l + iw - 2} y={sy(t.y) - 4} textAnchor="end" fontSize="8.5" fill={t.color || PALETTE.coral} fontFamily="Consolas, monospace">{t.label}</text>}
          </g>
        ))}
        {clean.map((d, i) => {
          const x = m.l + i * bw + (bw - barW) / 2;
          const y0 = sy(Math.max(dy0, 0));
          const y1 = sy(Math.max(d.y, dy0));
          const h = Math.max(1, y0 - y1);
          const c = d.color || barColor;
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={m.l + i * bw} y={m.t} width={bw} height={ih} fill="transparent" />
              <rect
                x={x} y={y1} width={barW} height={h} rx={Math.min(3, barW / 3)}
                fill={c} opacity={hover === null || hover === i ? 0.92 : 0.35}
                style={{ transition: 'y 280ms ease, height 280ms ease, opacity 160ms ease', filter: hover === i ? `drop-shadow(0 0 6px ${c})` : 'none' }}
              />
            </g>
          );
        })}
        {clean.map((d, i) => {
          const step = Math.max(1, Math.ceil(clean.length / 7));
          if (i % step !== 0 && i !== clean.length - 1) return null;
          return (
            <text key={`x-${i}`} x={m.l + i * bw + bw / 2} y={m.t + ih + 15} textAnchor="middle" fontSize="9" fill="#A998A8" fontFamily="Consolas, monospace">
              {d.x.toFixed(xDigits)}
            </text>
          );
        })}
        {xLabel && <text x={m.l + iw / 2} y={H - 2} textAnchor="middle" fontSize="9.5" fill="#A998A8" letterSpacing="0.1em">{xLabel}</text>}
        {yLabel && <text x={10} y={m.t + ih / 2} textAnchor="middle" fontSize="9.5" fill="#A998A8" transform={`rotate(-90 10 ${m.t + ih / 2})`}>{yLabel}</text>}
      </svg>
      {hovered && (
        <div className="pointer-events-none absolute right-2 top-1 z-10 rounded-md border border-champagne/25 bg-obsidian/95 px-2 py-1.5 text-[10px] shadow-lg">
          <div className="font-mono text-muted">{hovered.label || `x = ${hovered.x.toFixed(xDigits)}`}</div>
          <div className="font-mono" style={{ color: hovered.color || barColor }}>{hovered.y.toFixed(yDigits)}</div>
        </div>
      )}
    </div>
  );
}

/* ----------------------------- Spectrum chart -------------------------- */
export function SpectrumChart({ data = [], height = 200, fDom, className = '' }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(0.1, ...data.map((d) => d.a));
  const colorFor = (d, i) => {
    const rel = d.a / max;
    if (rel > 0.72) return PALETTE.coral;
    if (rel > 0.45) return PALETTE.amber;
    if (rel > 0.22) return PALETTE.gold;
    return i % 2 ? PALETTE.electric : PALETTE.emerald;
  };
  return (
    <div className={`relative w-full ${className}`}>
      <div className="relative flex items-end gap-[2px] border-b border-offwhite/10 pl-7" style={{ height }}>
        {[0.25, 0.5, 0.75, 1].map((p) => (
          <div key={p} className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-offwhite/5" style={{ bottom: `${p * 100}%` }}>
            <span className="absolute -left-0 -top-2 w-6 text-right font-mono text-[8px] text-muted">{(max * p).toFixed(1)}</span>
          </div>
        ))}
        {data.map((d, i) => {
          const c = colorFor(d, i);
          const h = Math.max(1.5, (d.a / max) * 100);
          const isPeak = fDom && Math.abs(d.f - fDom) < 0.75;
          return (
            <div
              key={i}
              className="group relative flex-1 cursor-crosshair"
              style={{ height: '100%' }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <div
                className="absolute bottom-0 w-full rounded-t-[2px]"
                style={{
                  height: `${h}%`,
                  background: `linear-gradient(180deg, ${c}, ${c}44)`,
                  boxShadow: isPeak ? `0 0 14px ${c}aa` : `0 0 6px ${c}44`,
                  opacity: hover === null || hover === i ? 1 : 0.5,
                  transition: 'height 380ms cubic-bezier(.2,.8,.2,1), opacity 150ms ease',
                }}
              />
              {isPeak && <div className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rotate-45 bg-coral" style={{ boxShadow: '0 0 8px #E85C64', bottom: `${h}%`, top: 'auto' }} />}
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between pl-7 font-mono text-[9px] text-muted">
        <span>0 Hz</span><span>8</span><span>13</span><span>19</span><span>26 Hz</span>
      </div>
      {hover !== null && data[hover] && (
        <div className="pointer-events-none absolute right-2 top-1 rounded-md border border-champagne/25 bg-obsidian/95 px-2 py-1 font-mono text-[10px]">
          <span className="text-muted">{data[hover].f.toFixed(1)} Hz · </span>
          <span className="text-gold">{data[hover].a.toFixed(2)} m/s²</span>
        </div>
      )}
    </div>
  );
}

/* ----------------------------- Scatter chart --------------------------- */
export function ScatterChart({
  points = [], height = 300, xLabel = '', yLabel = '', xUnit = '', yUnit = '',
  selectedKey, onSelect, xDigits = 1, yDigits = 2, refX = null, refY = null, className = '',
}) {
  const [wrapRef, width] = useElementWidth(640);
  const [hover, setHover] = useState(null);
  const W = Math.max(300, width);
  const H = height;
  const m = { l: 50, r: 18, t: 14, b: 34 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  if (!points.length) {
    return <div ref={wrapRef} className="flex items-center justify-center rounded-lg border border-dashed border-champagne/15 text-xs text-muted" style={{ height }}>No candidates</div>;
  }
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  let dx0 = Math.min(...xs);
  let dx1 = Math.max(...xs);
  let dy0 = Math.min(...ys);
  let dy1 = Math.max(...ys);
  const xPad = (dx1 - dx0) * 0.14 || 1;
  const yPad = (dy1 - dy0) * 0.16 || 0.05;
  dx0 -= xPad; dx1 += xPad; dy0 -= yPad; dy1 += yPad;
  if (refY !== null) { dy0 = Math.min(dy0, refY - 0.05); dy1 = Math.max(dy1, refY + 0.05); }
  if (refX !== null) { dx0 = Math.min(dx0, refX); dx1 = Math.max(dx1, refX); }
  dy0 = clamp(dy0, 0, 1);
  dy1 = clamp(dy1, 0, 1.05);
  const sx = (x) => m.l + ((x - dx0) / (dx1 - dx0 || 1)) * iw;
  const sy = (y) => m.t + ih - ((y - dy0) / (dy1 - dy0 || 1)) * ih;
  const xTicks = niceTicks(dx0, dx1, 5);
  const yTicks = niceTicks(dy0, dy1, 5);
  const frontier = points.filter((p) => p.frontier).sort((a, b) => a.x - b.x);
  const hp = hover !== null ? points[hover] : null;
  return (
    <div ref={wrapRef} className={`relative w-full select-none ${className}`}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" onMouseLeave={() => setHover(null)}>
        {yTicks.map((t) => (
          <g key={`y-${t}`}>
            <line x1={m.l} x2={m.l + iw} y1={sy(t)} y2={sy(t)} stroke="rgba(246,237,229,0.07)" />
            <text x={m.l - 7} y={sy(t) + 3} textAnchor="end" fontSize="9.5" fill="#A998A8" fontFamily="Consolas, monospace">{t.toFixed(yDigits)}</text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={`x-${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={m.t} y2={m.t + ih} stroke="rgba(246,237,229,0.045)" />
            <text x={sx(t)} y={m.t + ih + 15} textAnchor="middle" fontSize="9.5" fill="#A998A8" fontFamily="Consolas, monospace">{t.toFixed(xDigits)}</text>
          </g>
        ))}
        {refY !== null && (
          <g>
            <line x1={m.l} x2={m.l + iw} y1={sy(refY)} y2={sy(refY)} stroke={PALETTE.gold} strokeDasharray="5 4" opacity="0.8" />
            <text x={m.l + iw - 2} y={sy(refY) - 4} textAnchor="end" fontSize="8.5" fill={PALETTE.gold} fontFamily="Consolas, monospace">TARGET {(refY * 100).toFixed(0)}%</text>
          </g>
        )}
        {frontier.length > 1 && (
          <polyline
            points={frontier.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')}
            fill="none" stroke={PALETTE.gold} strokeWidth="1.4" strokeDasharray="6 4" opacity="0.75"
            style={{ filter: `drop-shadow(0 0 4px ${PALETTE.gold}66)` }}
          />
        )}
        {points.map((p, i) => {
          const cx = sx(p.x);
          const cy = sy(p.y);
          const isSel = selectedKey !== undefined && p.key === selectedKey;
          const isFront = p.frontier;
          const c = isSel ? PALETTE.gold : isFront ? PALETTE.emerald : PALETTE.muted;
          const r = isSel ? 8 : isFront ? 6 : 4.5;
          return (
            <g key={p.key ?? i} onMouseEnter={() => setHover(i)} onClick={() => onSelect && onSelect(p)} style={{ cursor: onSelect ? 'pointer' : 'default' }}>
              {isSel && <circle cx={cx} cy={cy} r={r + 6} fill="none" stroke={PALETTE.gold} strokeWidth="1.2" opacity="0.6" style={{ animation: 'pulseDot 2s infinite' }} />}
              {isSel && <circle cx={cx} cy={cy} r={r + 11} fill="none" stroke={PALETTE.gold} strokeWidth="0.8" opacity="0.3" />}
              <circle cx={cx} cy={cy} r={r} fill={c} fillOpacity={hover === null || hover === i ? 0.92 : 0.45} stroke="#0E0912" strokeWidth="1.5" style={{ transition: 'r 200ms ease, fill-opacity 150ms ease', filter: `drop-shadow(0 0 6px ${c}88)` }} />
              {isSel && <text x={cx} y={cy - r - 8} textAnchor="middle" fontSize="9" fill={PALETTE.gold} fontFamily="Consolas, monospace">SELECTED</text>}
            </g>
          );
        })}
        {xLabel && <text x={m.l + iw / 2} y={H - 2} textAnchor="middle" fontSize="9.5" fill="#A998A8" letterSpacing="0.1em">{xLabel}</text>}
        {yLabel && <text x={11} y={m.t + ih / 2} textAnchor="middle" fontSize="9.5" fill="#A998A8" transform={`rotate(-90 11 ${m.t + ih / 2})`}>{yLabel}</text>}
      </svg>
      {hp && (
        <div className="pointer-events-none absolute right-2 top-1 z-10 max-w-[220px] rounded-lg border border-champagne/25 bg-obsidian/95 px-2.5 py-2 text-[10px] shadow-xl">
          {hp.tooltip || (
            <>
              <div className="font-display text-[11px] font-semibold text-gold">{hp.name}</div>
              <div className="mt-1 font-mono text-offwhite/80">x: {Number(hp.x).toFixed(xDigits)}{xUnit} · y: {(hp.y * 100).toFixed(1)}%</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------- Gauge -------------------------------- */
export function Gauge({
  value = 0, min = 0, max = 1, size = 170, thickness = 11, color = PALETTE.emerald,
  label, unit = '', digits = 2, sublabel, trackColor = 'rgba(246,237,229,0.08)', children, ticks = 24,
}) {
  const frac = clamp((value - min) / (max - min || 1), 0, 1);
  const r = (size - thickness) / 2 - 6;
  const c = 2 * Math.PI * r;
  const cx = size / 2;
  const cy = size / 2;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block">
        <defs>
          <filter id={`glow-${color.replace('#', '')}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={trackColor} strokeWidth={thickness} />
        {/* ticks */}
        {Array.from({ length: ticks }).map((_, i) => {
          const a = (i / ticks) * 2 * Math.PI - Math.PI / 2;
          const r0 = r + thickness / 2 + 3;
          const r1 = r + thickness / 2 + (i % 4 === 0 ? 9 : 5);
          return (
            <line key={i} x1={cx + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0} x2={cx + Math.cos(a) * r1} y2={cy + Math.sin(a) * r1}
              stroke={i / ticks <= frac ? color : 'rgba(246,237,229,0.16)'} strokeWidth="1.2" opacity={i / ticks <= frac ? 0.85 : 0.5} />
          );
        })}
        <circle
          cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={thickness} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)}
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(.2,.8,.2,1), stroke 400ms ease', filter: `url(#glow-${color.replace('#', '')})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children || (
          <>
            <div className="font-mono text-2xl font-semibold tabular-nums" style={{ color }}>
              {Number(value).toFixed(digits)}
            </div>
            {(unit || label) && (
              <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">
                {unit}{label ? ` · ${label}` : ''}
              </div>
            )}
            {sublabel && <div className="mt-1 max-w-[70%] text-[9px] leading-tight text-muted">{sublabel}</div>}
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------- Donut -------------------------------- */
export function Donut({ segments = [], size = 120, thickness = 12, children }) {
  const total = segments.reduce((a, s) => a + Math.max(0, s.value), 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(246,237,229,0.07)" strokeWidth={thickness} />
        {segments.map((s, i) => {
          const len = (Math.max(0, s.value) / total) * c;
          const el = (
            <circle
              key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={thickness}
              strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`} strokeLinecap="butt"
              style={{ transition: 'stroke-dasharray 500ms ease, stroke-dashoffset 500ms ease', filter: `drop-shadow(0 0 4px ${s.color}66)` }}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
