import React, { useEffect, useRef } from 'react';
import { mulberry32 } from '../engine/simulation.js';

/* VIBRATIQ signature background. Mounted once at app level and kept alive across page changes.
   Flowing energy particles, curved trails, network links, moving grid and pulses.
   Respects reduced-motion and the performance mode. */
export default function GlobalParticleBackground({ quality = 'medium', performanceMode = false, dim = false }) {
  const canvasRef = useRef(null);
  const dimRef = useRef(dim);
  dimRef.current = dim;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const reduced = (mq && mq.matches) || performanceMode;
    const count = reduced ? 24 : quality === 'high' ? 96 : quality === 'low' ? 44 : 72;
    const rng = mulberry32(99173);
    const palette = ['#C9764A', '#CFA98A', '#E8A04A', '#F6EDE5', '#E6A374', '#E85C64'];
    const state = { w: 1, h: 1, dpr: 1, mx: 0.5, my: 0.5, tx: 0.5, ty: 0.5, t: 0 };

    const particles = Array.from({ length: count }, (_, i) => ({
      x: rng(), y: rng(), z: 0.3 + rng() * 0.7,
      r: 0.7 + rng() * 2.0,
      vx: (rng() - 0.5) * 0.02,
      vy: (rng() - 0.5) * 0.016,
      phase: rng() * Math.PI * 2,
      freq: 0.25 + rng() * 0.85,
      amp: 6 + rng() * 22,
      color: palette[Math.floor(rng() * palette.length)],
      alpha: 0.22 + rng() * 0.42,
      trail: rng() < 0.3,
    }));
    const rivers = [
      { y: 0.2, amp: 0.05, freq: 1.2, speed: 0.03, color: '#C9764A' },
      { y: 0.42, amp: 0.04, freq: 0.9, speed: 0.022, color: '#CFA98A' },
      { y: 0.64, amp: 0.055, freq: 1.5, speed: 0.026, color: '#E8A04A' },
      { y: 0.83, amp: 0.035, freq: 1.1, speed: 0.018, color: '#E6A374' },
    ];

    const resize = () => {
      state.w = window.innerWidth;
      state.h = window.innerHeight;
      state.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(state.w * state.dpr));
      canvas.height = Math.max(1, Math.floor(state.h * state.dpr));
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      if (reduced) drawFrame(0, true);
    };

    const drawFrame = (dt, staticFrame = false) => {
      const { w, h } = state;
      const t = state.t;
      const dimK = dimRef.current ? 0.45 : 1;
      state.mx += (state.tx - state.mx) * 0.045;
      state.my += (state.ty - state.my) * 0.045;
      const px = (state.mx - 0.5) * 2;
      const py = (state.my - 0.5) * 2;
      ctx.clearRect(0, 0, w, h);

      // ----- slowly moving engineering grid -----
      const gs = 78;
      const gx = (t * 3.5) % gs;
      const gy = (t * 1.8) % gs;
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(207,169,138,0.045)';
      ctx.beginPath();
      for (let x = -gs + gx; x < w + gs; x += gs) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = -gs + gy; y < h + gs; y += gs) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // ----- curved energy trails (rivers) + travelling pulse -----
      rivers.forEach((r, i) => {
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.25, r.color);
        grad.addColorStop(0.75, r.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = 0.12 * dimK;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 26) {
          const u = x / w;
          const y = (r.y + Math.sin(u * Math.PI * 2 * r.freq + t * r.speed * 8 + i * 1.7) * r.amp) * h + py * 8 * (i % 2 ? -1 : 1);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        // pulse travelling along the river
        const pt = (t * r.speed * 4.5 + i * 0.27) % 1.25 - 0.12;
        if (pt > 0 && pt < 1) {
          const x = pt * w;
          const y = (r.y + Math.sin(pt * Math.PI * 2 * r.freq + t * r.speed * 8 + i * 1.7) * r.amp) * h + py * 8 * (i % 2 ? -1 : 1);
          const g = ctx.createRadialGradient(x, y, 0, x, y, 64);
          g.addColorStop(0, r.color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.2 * dimK;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, 64, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      // ----- particle positions -----
      const pts = [];
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!staticFrame) {
          p.x += p.vx * dt * 60 * (0.4 + p.z);
          p.y += p.vy * dt * 60 * (0.4 + p.z);
          if (p.x < -0.02) p.x += 1.04;
          if (p.x > 1.02) p.x -= 1.04;
          if (p.y < -0.02) p.y += 1.04;
          if (p.y > 1.02) p.y -= 1.04;
        }
        const flow = Math.sin(t * p.freq + p.phase);
        const x = p.x * w + flow * p.amp + px * 22 * p.z;
        const y = p.y * h + Math.cos(t * p.freq * 0.8 + p.phase) * p.amp * 0.55 + py * 14 * p.z;
        pts.push({ x, y, p, flow });
      }

      // ----- connected particle network -----
      const linkDist = reduced ? 0 : quality === 'low' ? 95 : 118;
      if (linkDist > 0) {
        ctx.save();
        ctx.lineWidth = 0.6;
        for (let i = 0; i < pts.length; i++) {
          for (let j = i + 1; j < pts.length; j++) {
            const a = pts[i];
            const b = pts[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < linkDist * linkDist) {
              const alpha = (1 - Math.sqrt(d2) / linkDist) * 0.14 * dimK;
              ctx.strokeStyle = i % 3 === 0 ? `rgba(207,169,138,${alpha})` : `rgba(201,118,74,${alpha})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      }

      // ----- particles with soft halos and short trails -----
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < pts.length; i++) {
        const { x, y, p, flow } = pts[i];
        const r = p.r * (0.65 + 0.35 * p.z);
        const a = p.alpha * dimK * (0.7 + 0.3 * flow) * (0.45 + 0.55 * p.z);
        if (p.trail && !staticFrame) {
          ctx.globalAlpha = a * 0.45;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(0.6, r * 0.55);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - p.vx * 60 * 22 * (0.5 + p.z), y - p.vy * 60 * 22 * (0.5 + p.z));
          ctx.stroke();
        }
        if (p.r > 2.0) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, r * 7);
          g.addColorStop(0, p.color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = a * 0.32;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, r * 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    let raf = 0;
    let last = 0;
    let running = true;
    const loop = (now) => {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      if (now - last < 32) return; // ~30 fps cap keeps this background cheap
      const dt = Math.min(0.07, (now - last) / 1000 || 0.016);
      last = now;
      state.t += dt;
      drawFrame(dt, false);
    };

    const onMove = (e) => {
      state.tx = e.clientX / Math.max(1, window.innerWidth);
      state.ty = e.clientY / Math.max(1, window.innerHeight);
    };

    resize();
    drawFrame(0, true);
    if (!reduced) {
      raf = requestAnimationFrame(loop);
    }
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, [quality, performanceMode]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse at 18% 8%, rgba(34,17,38,0.62), transparent 52%), radial-gradient(ellipse at 86% 92%, rgba(207,169,138,0.10), transparent 55%), #0E0912',
      }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(14,9,18,0.35) 0%, transparent 20%, transparent 80%, rgba(14,9,18,0.55) 100%)' }}
      />
    </div>
  );
}
