import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, RotateCcw, Square, ShieldAlert, ShieldCheck, Flag, Zap, BatteryCharging } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { TruckStage } from '../three/TruckScene.jsx';
import {
  Panel, SectionHeader, DataTag, Badge, StatusPill, MiniStat, EnergyCore, InfoTip,
} from '../components/ui.jsx';
import { LineChart, Gauge } from '../components/charts.jsx';
import GhostComparison from '../components/GhostComparison.jsx';
import {
  PALETTE, QUIET_PHASES, QUIET_SCHEDULE, quietPhaseAt, reserveColor, clamp, storedEnergy,
} from '../engine/simulation.js';

export default function QuietStretch() {
  const sim = useSim();
  const { snapshot: s, derived: d, params, ui, history, challenge } = sim;
  const { startChallenge, exitChallenge, setPage, updateUi, setCameraPreset, toggleRun, running } = sim;

  const phase = challenge.completed ? 11 : challenge.active ? quietPhaseAt(s.t, s.V, s.duty) : 0;
  const phaseInfo = QUIET_PHASES[Math.max(0, phase - 1)] || QUIET_PHASES[0];

  useEffect(() => {
    if (!challenge.active) return;
    const cam = phase <= 4 ? 'energy' : phase <= 8 ? 'rear' : 'supercap';
    setCameraPreset(cam);
  }, [phase, challenge.active, setCameraPreset]);

  useEffect(() => {
    if (!challenge.active && !challenge.completed) setCameraPreset('full');
  }, [challenge.active, challenge.completed, setCameraPreset]);

  const begin = () => {
    updateUi({ xray: true, exploded: false, autoRotate: false });
    startChallenge();
  };

  const quit = () => {
    exitChallenge();
    setPage('command');
  };

  const phaseStart = phase > 0 ? QUIET_SCHEDULE.phases[phase - 1] : 0;
  const phaseEnd = phase > 0 && phase < 11 ? QUIET_SCHEDULE.phases[phase] : QUIET_SCHEDULE.end;
  const phaseProgress = challenge.active ? clamp((s.t - phaseStart) / Math.max(1, phaseEnd - phaseStart), 0, 1) : challenge.completed ? 1 : 0;
  const overall = clamp(s.t / QUIET_SCHEDULE.end, 0, 1);

  const series = useMemo(() => ({
    v: history.map((h) => ({ x: h.t, y: h.v })),
    fixed: history.map((h) => ({ x: h.t, y: h.gFixed })),
    hyst: history.map((h) => ({ x: h.t, y: h.gHyst })),
    adapt: history.map((h) => ({ x: h.t, y: h.gAdapt })),
    duty: history.map((h) => ({ x: h.t, y: h.duty * 100 })),
    risk: history.map((h) => ({ x: h.t, y: h.risk * 100 })),
  }), [history]);

  const g = s.ghost;
  const outcomes = [
    { name: 'Fixed duty', v: g.fixed, color: g.fixed < 3.6 ? PALETTE.coral : PALETTE.amber, desc: 'Sensor stays at 100% duty until drop-out.' },
    { name: 'Hysteresis', v: g.hysteresis, color: reserveColor(g.hysteresis, g.hysteresis < 3.6 ? 0.4 : 0.1), desc: 'Duty steps at fixed voltage thresholds.' },
    { name: 'VIBRATIQ', v: g.adaptive, color: reserveColor(g.adaptive, s.brownoutRisk), desc: 'Chance-constrained duty control under ε budget.' },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="06 · QUIET-STRETCH SURVIVAL CHALLENGE"
        title="Survive the stop"
        desc="Rough road charges the bank. Then the truck stops: harvesting falls to zero, stored energy drops, brownout risk rises, and the scheduler cuts sensor duty. Compare fixed-duty, hysteresis and VIBRATIQ policies from the same starting point."
        right={(
          <>
            {challenge.active && <StatusPill label={`PHASE ${String(phase).padStart(2, '0')} / 11`} color={phaseInfo.color} />}
            {challenge.active && (
              <button type="button" className={`btn ${running ? '' : 'btn-primary'}`} onClick={toggleRun}>{running ? 'PAUSE' : 'RESUME'}</button>
            )}
            {(challenge.active || challenge.completed) && (
              <button type="button" className="btn btn-gold" onClick={begin}><RotateCcw size={13} /> RESTART</button>
            )}
            <button type="button" className="btn" onClick={quit}><Square size={12} /> EXIT</button>
            <DataTag kind="SIMULATED" />
          </>
        )}
      />

      {/* ------------------------- Idle / launch state ------------------------- */}
      {!challenge.active && !challenge.completed && (
        <div className="relative">
          <TruckStage
            liveRef={sim.liveRef}
            paramsRef={sim.paramsRef}
            quality={ui.quality}
            xray={ui.xray}
            exploded={false}
            selected={sim.selectedComponent}
            showLabels={ui.showLabels}
            autoRotate={false}
            cameraPreset={sim.camera.preset}
            cameraNonce={sim.camera.nonce}
            onSelect={sim.selectComponent}
            height={520}
          />
          <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-t from-obsidian via-obsidian/55 to-obsidian/20" />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
            <Badge color={PALETTE.coral} dot pulse>CHALLENGE · 11 PHASES · ~30 s</Badge>
            <h3 className="font-display mt-3 text-2xl font-semibold tracking-wide text-offwhite sm:text-4xl">
              Can the twin survive the <span className="text-gradient-gold">quiet stretch</span>?
            </h3>
            <p className="mt-3 max-w-xl text-xs leading-relaxed text-muted sm:text-sm">
              The truck drives a rough road, harvests energy and fills the supercapacitor. Then it stops dead.
              Incoming energy stops. Stored energy drains. Watch the scheduler protect the 3.3 V sensor rail.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button type="button" className="btn btn-primary px-5 py-3 text-sm" onClick={begin}>
                <Play size={16} /> BEGIN CHALLENGE
              </button>
            </div>
            <div className="mt-6 grid max-w-3xl grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
              {QUIET_PHASES.map((p) => (
                <div key={p.id} className="rounded-md border border-champagne/10 bg-obsidian/60 px-2 py-1.5 text-[9px] font-semibold uppercase tracking-[0.1em]" style={{ color: p.color }}>
                  {String(p.id).padStart(2, '0')} · {p.title}
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[9px] uppercase tracking-[0.14em] text-muted/70">
              <span>Same seed &amp; starting voltage for all policies</span>
              <span>·</span>
              <span>MODELLED · SIMULATED</span>
              <span>·</span>
              <span>RATE ×5</span>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------ Active run ------------------------------ */}
      {(challenge.active || challenge.completed) && (
        <>
          {/* completion banner */}
          {challenge.completed && challenge.result && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
              className="mb-4 rounded-xl border border-emerald/35 bg-gradient-to-r from-emerald/15 via-forest/40 to-obsidian/60 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald/40 bg-emerald/15 text-electric"><ShieldCheck size={18} /></span>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm font-semibold tracking-[0.14em] text-electric">QUIET-STRETCH CHALLENGE COMPLETE</div>
                  <div className="mt-0.5 text-[11px] text-offwhite/75">
                    At t = {challenge.result.duration.toFixed(0)} s: VIBRATIQ policy <span className="font-mono text-emerald">{challenge.result.finalV.toFixed(2)} V</span> ·
                    hysteresis <span className="font-mono text-champagne">{challenge.result.ghost.hysteresis.toFixed(2)} V</span> ·
                    fixed duty <span className="font-mono text-coral">{challenge.result.ghost.fixed.toFixed(2)} V</span> ·
                    sensor duty {(challenge.result.duty * 100).toFixed(0)}% · brownout risk {(challenge.result.risk * 100).toFixed(0)}%
                  </div>
                </div>
                <Badge color={PALETTE.emerald}>SURVIVED · MODELLED</Badge>
                <Badge color={PALETTE.champagne}>SAME SEED · SAME SCENARIO</Badge>
              </div>
            </motion.div>
          )}

          {/* 11-phase timeline */}
          <div className="panel mb-4 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="label-xs">Challenge timeline · 11 phases</span>
              <span className="font-mono text-[10px] text-muted">t = <span className="text-gold">{s.t.toFixed(1)} s</span> / {QUIET_SCHEDULE.end} s · rate ×{sim.rate}</span>
            </div>
            <div className="scroll-thin flex gap-1.5 overflow-x-auto pb-1">
              {QUIET_PHASES.map((p) => {
                const done = phase > p.id || challenge.completed;
                const active = phase === p.id && !challenge.completed;
                return (
                  <div key={p.id} title={p.caption}
                    className="relative min-w-[96px] flex-1 shrink-0 overflow-hidden rounded-lg border px-2 py-2 transition-all duration-300"
                    style={{
                      borderColor: active ? `${p.color}cc` : done ? 'rgba(201,118,74,0.28)' : 'rgba(207,169,138,0.12)',
                      background: active ? `${p.color}16` : done ? 'rgba(201,118,74,0.05)' : 'rgba(14,9,18,0.45)',
                      boxShadow: active ? `0 0 22px -10px ${p.color}` : 'none',
                    }}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px]" style={{ color: active ? p.color : done ? PALETTE.emerald : '#A998A8' }}>{String(p.id).padStart(2, '0')}</span>
                      {done && <span className="h-1.5 w-1.5 rounded-full bg-emerald" style={{ boxShadow: '0 0 6px #C9764A' }} />}
                      {active && <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: p.color, boxShadow: `0 0 8px ${p.color}` }} />}
                    </div>
                    <div className="mt-1 text-[9px] font-semibold uppercase leading-tight tracking-[0.08em]" style={{ color: active ? p.color : done ? 'rgba(246,237,229,0.7)' : '#A998A8' }}>
                      {p.title}
                    </div>
                    {active && (
                      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-offwhite/10">
                        <div className="h-full transition-[width] duration-150" style={{ width: `${phaseProgress * 100}%`, background: p.color, boxShadow: `0 0 8px ${p.color}` }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-offwhite/[0.06]">
              <div className="h-full rounded-full bg-gradient-to-r from-emerald via-champagne to-coral transition-[width] duration-200" style={{ width: `${overall * 100}%` }} />
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
            {/* Cinematic stage */}
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-xl">
                <TruckStage
                  liveRef={sim.liveRef}
                  paramsRef={sim.paramsRef}
                  quality={ui.quality}
                  xray={ui.xray}
                  exploded={false}
                  selected={sim.selectedComponent}
                  showLabels={ui.showLabels}
                  autoRotate={false}
                  cameraPreset={sim.camera.preset}
                  cameraNonce={sim.camera.nonce}
                  onSelect={sim.selectComponent}
                  hudMode="all"
                  height={450}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-transparent" />
                <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
                  <span className="chip bg-obsidian/75" style={{ borderColor: `${phaseInfo.color}66`, color: phaseInfo.color }}>
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: phaseInfo.color, boxShadow: `0 0 8px ${phaseInfo.color}` }} />
                    PHASE {String(phase).padStart(2, '0')} / 11
                  </span>
                  {s.harvest < 0.01 && <Badge color={PALETTE.coral} dot pulse>HARVESTING = 0.000 W</Badge>}
                  <Badge color={PALETTE.champagne}>MODELLED · SIMULATED</Badge>
                </div>
                <div className="pointer-events-none absolute inset-x-4 bottom-4">
                  <AnimatePresence mode="wait">
                    <motion.div key={phase}
                      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}
                      className="rounded-xl border bg-obsidian/80 p-4 backdrop-blur-md" style={{ borderColor: `${phaseInfo.color}44` }}>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px]" style={{ color: phaseInfo.color }}>PHASE {String(phaseInfo.id).padStart(2, '0')}</span>
                        <span className="h-px flex-1" style={{ background: `${phaseInfo.color}44` }} />
                        <span className="font-mono text-[10px] text-muted">{s.t.toFixed(1)} s</span>
                      </div>
                      <div className="font-display mt-1 text-xl font-semibold tracking-wide text-offwhite sm:text-2xl" style={{ textShadow: `0 0 24px ${phaseInfo.color}55` }}>
                        {phaseInfo.title}
                      </div>
                      <p className="mt-1 max-w-2xl text-[11.5px] leading-relaxed text-offwhite/75">{phaseInfo.caption}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Voltage trajectories" eyebrow="LIVE TWIN vs GHOST POLICIES" ticks>
                  <LineChart
                    series={[
                      { name: 'Live twin', color: PALETTE.emerald, data: series.v, width: 2.3 },
                      { name: 'Fixed duty', color: PALETTE.coral, data: series.fixed, dashed: true, width: 1.5, hideDot: true },
                      { name: 'Hysteresis', color: PALETTE.champagne, data: series.hyst, dashed: true, width: 1.5, hideDot: true },
                      { name: 'VIBRATIQ', color: PALETTE.gold, data: series.adapt, width: 1.6, hideDot: true },
                    ]}
                    height={220}
                    yLabel="Voltage (V)"
                    xLabel="Simulated time (s)"
                    yDomain={[3.0, 5.05]}
                    refX={[{ x: QUIET_SCHEDULE.stopAt, color: PALETTE.coral, label: 'STOP' }]}
                    refY={[{ y: 3.2, color: PALETTE.coral, label: 'DROPOUT 3.2 V' }]}
                    emptyText="History builds during the run…"
                  />
                </Panel>
                <Panel title="Duty cycle & brownout risk" eyebrow="SCHEDULER RESPONSE" ticks>
                  <LineChart
                    series={[
                      { name: 'Sensor duty (%)', color: PALETTE.electric, data: series.duty, area: true },
                      { name: 'Brownout risk (%)', color: PALETTE.coral, data: series.risk },
                    ]}
                    height={220}
                    yLabel="Percent (%)"
                    xLabel="Simulated time (s)"
                    yDomain={[0, 100]}
                    xDigits={0}
                    refX={[{ x: QUIET_SCHEDULE.stopAt, color: PALETTE.coral, label: 'STOP' }]}
                    emptyText="History builds during the run…"
                  />
                </Panel>
              </div>
            </div>

            {/* Live core + state */}
            <div className="space-y-4">
              <Panel title="Supercapacitor core" eyebrow="STORED ENERGY" ticks right={<Badge color={d.color} dot pulse>{d.rail.label}</Badge>}>
                <div className="flex items-center justify-center gap-5">
                  <EnergyCore
                    level={clamp((s.V / 5) ** 2, 0, 1)}
                    color={d.color}
                    width={108}
                    height={230}
                    voltage={`${s.V.toFixed(2)} V`}
                    label="LIVE TWIN"
                    sublabel={`${d.energyJ.toFixed(1)} J stored · ${(d.energyPct).toFixed(0)}%`}
                  />
                  <div className="flex-1 space-y-2">
                    <MiniStat label="Harvested power" value={s.harvest.toFixed(3)} unit="W" color={PALETTE.gold} />
                    <MiniStat label="Stored energy" value={d.energyJ.toFixed(1)} unit="J" color={PALETTE.emerald} />
                    <MiniStat label="Sensor duty" value={(s.duty * 100).toFixed(0)} unit="%" color={PALETTE.electric} term="duty" />
                    <MiniStat label="Brownout risk" value={(s.brownoutRisk * 100).toFixed(0)} unit="%" color={s.brownoutRisk > 0.5 ? PALETTE.coral : s.brownoutRisk > 0.3 ? PALETTE.amber : PALETTE.emerald} term="brownout" />
                    <MiniStat label="Survival probability" value={(s.survival * 100).toFixed(0)} unit="%" color={s.survival > 0.6 ? PALETTE.emerald : PALETTE.amber} />
                    <MiniStat label="Terminal voltage" value={s.vTerm.toFixed(2)} unit="V" color={d.rail.color} />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-center">
                  <Gauge value={s.survival * 100} min={0} max={100} size={118} thickness={8} color={s.survival > 0.6 ? PALETTE.emerald : PALETTE.amber} unit="%" label="SURVIVAL" digits={0} />
                </div>
              </Panel>

              <Panel title="Policy outcomes" eyebrow="SAME SCENARIO · SAME START" ticks right={<DataTag kind="MODELLED" />}>
                <div className="grid grid-cols-3 gap-2">
                  {outcomes.map((o) => (
                    <div key={o.name} className="rounded-lg border p-2.5" style={{ borderColor: `${o.color}55`, background: `${o.color}0d` }}>
                      <div className="text-[9px] font-semibold uppercase tracking-[0.12em]" style={{ color: o.color }}>{o.name}</div>
                      <div className="mt-1 font-mono text-lg font-semibold" style={{ color: o.color }}>{o.v.toFixed(2)}<span className="text-[10px] text-muted"> V</span></div>
                      <div className="mt-1 text-[9px] leading-snug text-muted">{o.v < 3.2 ? 'BROWNOUT · below 3.2 V' : `${(clamp((o.v - 3.2) / 1.8, 0, 1) * 100).toFixed(0)}% reserve above drop-out`}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-2.5 text-[10px] leading-relaxed text-muted">
                  Fixed duty and hysteresis policies are driven by the same harvesting input and the same seed. They are modelled predictions, not measured hardware results.
                </p>
              </Panel>

              <Panel title="Ghost cores" eyebrow="FIXED vs HYSTERESIS vs VIBRATIQ" ticks>
                <GhostComparison showChart={false} size="sm" />
              </Panel>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
