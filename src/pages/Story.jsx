import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowLeft, ArrowRight, Truck } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { TruckStage } from '../three/TruckScene.jsx';
import { Badge, DataTag } from '../components/ui.jsx';
import { STORY_STAGES } from '../data/content.js';
import { PALETTE } from '../engine/simulation.js';

gsap.registerPlugin(ScrollTrigger);

/* Scroll-driven story: the camera travels through the truck as you scroll. */
export default function Story() {
  const sim = useSim();
  const { ui, snapshot: s } = sim;
  const containerRef = useRef(null);
  const storyRef = useRef(0);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          const k = self.progress * (STORY_STAGES.length - 1);
          storyRef.current = k;
          setProgress(self.progress);
          setActive(Math.round(k));
        },
        onRefresh: (self) => {
          const k = self.progress * (STORY_STAGES.length - 1);
          storyRef.current = k;
          setProgress(self.progress);
          setActive(Math.round(k));
        },
      });
    }, el);
    const t = setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => { clearTimeout(t); ctx.revert(); };
  }, []);

  // Start at the top of the story unless the page was just opened.
  useEffect(() => {
    storyRef.current = 0;
    setActive(0);
    setProgress(0);
  }, []);

  const stage = STORY_STAGES[active] || STORY_STAGES[0];

  return (
    <div ref={containerRef} className="relative" style={{ height: `${STORY_STAGES.length * 100}vh` }}>
      {/* Sticky stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <TruckStage
          liveRef={sim.liveRef}
          paramsRef={sim.paramsRef}
          quality={ui.quality}
          xray
          exploded={false}
          selected={null}
          showLabels={false}
          autoRotate={false}
          cameraPreset="full"
          cameraNonce={0}
          showRoad
          storyRef={storyRef}
          hudMode="core"
          showHud={false}
          height="100vh"
          className="!rounded-none !border-0"
        />

        {/* Vignettes for legibility */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/35 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-obsidian/70" />

        {/* Top left: title */}
        <div className="absolute left-4 top-[72px] z-10 sm:left-8 sm:top-[76px]">
          <div className="mb-2 flex items-center gap-2">
            <span className="h-px w-7 bg-gold/70" />
            <span className="label-xs text-gold">FOLLOW THE ENERGY · SCROLL STORY</span>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-wide text-offwhite sm:text-3xl">
            From road vibration to a <span className="text-gradient-gold">live sensor rail</span>
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge color={stage.color} dot>{stage.num} · {stage.title.toUpperCase()} · {stage.tag}</Badge>
            <DataTag kind="MODELLED" />
          </div>
        </div>

        {/* Top right: live readout */}
        <div className="absolute right-4 top-[72px] z-10 hidden rounded-xl border border-champagne/15 bg-obsidian/70 px-4 py-3 backdrop-blur-md sm:right-8 sm:top-[76px] sm:block">
          <div className="label-xs mb-2">LIVE TWIN · SIMULATED</div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="text-[9px] uppercase tracking-[0.12em] text-muted">Bank</div>
              <div className="font-mono text-sm font-semibold" style={{ color: sim.derived.color }}>{s.V.toFixed(2)} V</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-[0.12em] text-muted">Harvest</div>
              <div className="font-mono text-sm font-semibold text-gold">{s.harvest.toFixed(3)} W</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-[0.12em] text-muted">Duty</div>
              <div className="font-mono text-sm font-semibold text-electric">{(s.duty * 100).toFixed(0)}%</div>
            </div>
          </div>
        </div>

        {/* Right rail: stage dots */}
        <div className="absolute right-4 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-2.5 md:flex lg:right-8">
          {STORY_STAGES.map((st, i) => (
            <div key={st.id} className="flex items-center gap-2" title={`${st.num} ${st.title}`}>
              <span className={`text-right font-mono text-[9px] transition-opacity ${i === active ? 'opacity-100' : 'opacity-0'}`}
                style={{ color: st.color }}>{st.num}</span>
              <span className="rounded-full transition-all duration-300"
                style={{
                  width: i === active ? 10 : 5, height: i === active ? 10 : 5,
                  background: i <= active ? st.color : 'rgba(246,237,229,0.22)',
                  boxShadow: i === active ? `0 0 10px ${st.color}` : 'none',
                }} />
            </div>
          ))}
        </div>

        {/* Bottom left: stage card */}
        <div className="absolute inset-x-4 bottom-12 z-10 sm:inset-x-auto sm:bottom-14 sm:left-8 sm:max-w-md">
          <AnimatePresence mode="wait">
            <motion.div key={stage.id}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.28 }}
              className="panel corner-ticks border-champagne/20 p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-display text-[11px] font-bold tracking-[0.2em]" style={{ color: stage.color }}>
                  {stage.num} / {String(STORY_STAGES.length).padStart(2, '0')} · {stage.tag}
                </span>
                <span className="h-2 w-2 rounded-full" style={{ background: stage.color, boxShadow: `0 0 8px ${stage.color}` }} />
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-wide text-offwhite">{stage.title}</h2>
              <p className="mt-2 text-[12.5px] leading-relaxed text-offwhite/75">{stage.text}</p>
              <ul className="mt-3 space-y-1">
                {stage.caption.map((c) => (
                  <li key={c} className="flex items-start gap-2 text-[10.5px] leading-relaxed text-muted">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full" style={{ background: stage.color }} />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom right: progress + exits */}
        <div className="absolute bottom-12 right-4 z-10 flex flex-col items-end gap-2.5 sm:bottom-14 sm:right-8">
          <div className="flex items-center gap-2">
            <button type="button" className="btn" onClick={() => sim.setPage('twin')}><Truck size={13} /> DIGITAL TWIN</button>
            <button type="button" className="btn" onClick={() => sim.setPage('command')}><ArrowLeft size={13} /> COMMAND CENTER</button>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-champagne/15 bg-obsidian/70 px-3 py-1.5 backdrop-blur-md">
            <div className="h-1 w-28 overflow-hidden rounded-full bg-offwhite/10 sm:w-40">
              <div className="h-full rounded-full bg-gradient-to-r from-emerald to-gold transition-[width] duration-150"
                style={{ width: `${Math.max(2, progress * 100)}%` }} />
            </div>
            <span className="font-mono text-[9px] text-muted">{Math.round(progress * 100)}%</span>
          </div>
          {active === 0 && progress < 0.05 && (
            <motion.div animate={{ y: [0, 4, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}
              className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-champagne">
              <ArrowDown size={12} /> SCROLL TO FOLLOW THE ENERGY
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
