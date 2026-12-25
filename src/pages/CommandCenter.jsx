import React, { useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Zap, BatteryCharging, ShieldCheck, ShieldAlert, Radio, Gauge, ArrowUpRight,
  Cpu, Thermometer, Clock, Layers,
} from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import LandingHero, { ProductStory } from '../components/LandingHero.jsx';
import {
  Panel, SectionHeader, MetricTile, DataTag, StatusPill, SimulationControls, Badge,
} from '../components/ui.jsx';
import GhostComparison from '../components/GhostComparison.jsx';
import EnergyPathway from '../components/EnergyPathway.jsx';
import { PALETTE, SCENARIOS, SCENARIO_ORDER, fmtClock } from '../engine/simulation.js';
import { PAGES } from '../data/content.js';

export default function CommandCenter() {
  const sim = useSim();
  const { snapshot: s, derived: d, params, ui, history, audit, notifications, dataSource } = sim;
  const { setCameraPreset, setScenario, setPage } = sim;

  useEffect(() => {
    setCameraPreset('full');
  }, [setCameraPreset]);

  const ticker = useMemo(() => ([
    ['VCAP', `${s.V.toFixed(3)} V`, d.color],
    ['TERMINAL', `${s.vTerm.toFixed(3)} V`, d.rail.color],
    ['HARVEST', `${s.harvest.toFixed(3)} W`, PALETTE.gold],
    ['LOAD', `${s.load.toFixed(3)} W`, PALETTE.champagne],
    ['ACCEL RMS', `${s.aRms.toFixed(2)} m/s²`, PALETTE.amber],
    ['DOMINANT FREQ', `${s.fDom.toFixed(1)} Hz`, PALETTE.gold],
    ['SENSOR DUTY', `${(s.duty * 100).toFixed(0)} %`, PALETTE.electric],
    ['SURVIVAL', `${(s.survival * 100).toFixed(0)} %`, s.survival > 0.7 ? PALETTE.emerald : s.survival > 0.4 ? PALETTE.amber : PALETTE.coral],
    ['BROWNOUT RISK', `${(s.brownoutRisk * 100).toFixed(0)} %`, s.brownoutRisk < 0.3 ? PALETTE.emerald : s.brownoutRisk < 0.55 ? PALETTE.amber : PALETTE.coral],
    ['REGIME', d.regimeInfo.label, d.regimeInfo.color],
    ['TEMP', `${params.temperature.toFixed(0)} °C`, PALETTE.amber],
    ['DATA SOURCE', dataSource.label, dataSource.color],
  ]), [s, d, params.temperature, dataSource]);

  const sparkV = useMemo(() => history.slice(-60).map((h) => h.v), [history]);
  const sparkH = useMemo(() => history.slice(-60).map((h) => h.harvest), [history]);

  const activity = useMemo(() => {
    const a = audit.slice(0, 5).map((r) => ({
      key: r.createdAt + r.simId + r.label, time: r.createdAt, title: r.label, sub: `${r.simId} · ${r.scenarioLabel} · seed ${r.seed}`, color: PALETTE.gold,
    }));
    const n = notifications.slice(0, 3).map((x) => ({
      key: x.id, time: new Date(x.time).toISOString(), title: x.title, sub: x.body, color: x.level === 'critical' ? PALETTE.coral : x.level === 'warn' ? PALETTE.amber : x.level === 'success' ? PALETTE.emerald : PALETTE.electric,
    }));
    return [...a, ...n].sort((p, q) => String(q.time).localeCompare(String(p.time))).slice(0, 6);
  }, [audit, notifications]);

  const modules = PAGES.filter((p) => p.id !== 'command');

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, ease: [0.22, 0.61, 0.36, 1] }}>
      {/* Cinematic hero: 3D truck digital twin, telemetry and progressive feature cards */}
      <LandingHero />

      {/* Product story: problem, opportunity, intelligence, reliability, solution */}
      <ProductStory />

      {/* Live twin telemetry */}
      <SectionHeader
        eyebrow="COMMAND CENTER · LIVE SIMULATION STATE"
        title="Live twin telemetry"
        desc="Every value below comes from the same seeded engine that drives the 3D truck. Road vibration charges the supercapacitor. When the road goes quiet, the scheduler keeps the 3.3 V sensor rail alive."
        right={(
          <>
            <StatusPill label={sim.running ? 'TWIN RUNNING' : 'TWIN PAUSED'} color={sim.running ? PALETTE.emerald : PALETTE.amber} />
            <DataTag kind="SIMULATED" />
          </>
        )}
      />

      {/* live telemetry strip */}
      <div className="panel relative mb-4 overflow-hidden p-0">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-obsidian to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-obsidian to-transparent" />
        <div className="vq-scanline flex overflow-hidden py-1.5">
          <div className="vq-ticker flex w-max shrink-0">
            {[...ticker, ...ticker].map(([label, value, color], i) => (
              <div key={i} className="flex min-w-[148px] shrink-0 items-center gap-2.5 border-r border-offwhite/5 px-4 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
                <div>
                  <div className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</div>
                  <div className="font-mono text-[11px] tabular-nums" style={{ color }}>{value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* key metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricTile label="Harvested power" value={s.harvest} digits={2} unit="W" color={PALETTE.gold} icon={<Zap size={12} />} term="efficiency" onClick={() => setPage('energy')}
          sub={`Total ${s.energyHarvested.toFixed(1)} J · efficiency ${d.efficiency.toFixed(0)}%`} spark={sparkH} sparkColor={PALETTE.gold} />
        <MetricTile label="Supercapacitor voltage" value={s.V} digits={2} unit="V" color={d.color} icon={<BatteryCharging size={12} />} term="supercap" onClick={() => { setPage('twin'); sim.selectComponent('supercap'); }}
          sub={`Rated 5.0 V · terminal ${s.vTerm.toFixed(2)} V`} spark={sparkV} sparkColor={d.color} />
        <MetricTile label="Stored energy" value={d.energyJ} digits={1} unit="J" color={PALETTE.emerald} icon={<Layers size={12} />} onClick={() => setPage('optimizer')}
          info="Stored energy E = ½CV². The bar shows energy as a share of the maximum at 5.0 V."
          sub={`${d.energyPct.toFixed(0)}% of ½CV² max · ${d.usableJ.toFixed(1)} J usable`}>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-offwhite/10">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${d.energyPct}%`, background: d.color, boxShadow: `0 0 10px ${d.color}` }} />
          </div>
        </MetricTile>
        <MetricTile label="3.3 V rail status" value={d.rail.label} color={d.rail.color} icon={<Cpu size={12} />} info="Rail status from the modelled terminal voltage. NOMINAL ≥ 3.50 V, MARGINAL ≥ 3.25 V, BROWNOUT below 3.25 V." onClick={() => setPage('simulation')}
          sub={`Regulator drop-out ${s.vTerm < 3.2 ? 'REACHED' : '3.20 V'} · load ${(s.load * 1000).toFixed(0)} mW`} />
        <MetricTile label="Survival probability" value={s.survival * 100} digits={0} unit="%" color={s.survival > 0.7 ? PALETTE.emerald : s.survival > 0.4 ? PALETTE.amber : PALETTE.coral}
          icon={<ShieldCheck size={12} />} info="Modelled probability that the supercapacitor stays above the 3.2 V drop-out over the prediction horizon. Seeded live estimate." sub={`Horizon ${params.horizon} s · ε budget ${(params.epsilon * 100).toFixed(0)}%`} onClick={() => setPage('risk')} />
        <MetricTile label="Brownout risk" value={s.brownoutRisk * 100} digits={0} unit="%" color={s.brownoutRisk < 0.3 ? PALETTE.emerald : s.brownoutRisk < 0.55 ? PALETTE.amber : PALETTE.coral}
          icon={<ShieldAlert size={12} />} term="brownout" sub={`${s.brownoutEvents} drop-out event${s.brownoutEvents === 1 ? '' : 's'} this run`} onClick={() => setPage('risk')} />
        <MetricTile label="Detected road regime" value={d.regimeInfo.label} color={d.regimeInfo.color} icon={<Radio size={12} />} term="regime" onClick={() => setPage('road')}
          sub={`HMM confidence ${(s.regimeConf * 100).toFixed(0)}% · ${s.fDom.toFixed(1)} Hz dominant`} />
        <MetricTile label="Recommended duty cycle" value={s.duty * 100} digits={0} unit="%" color={PALETTE.electric} icon={<Gauge size={12} />} term="duty" onClick={() => setPage('quiet')}
          sub={`Policy: ${ui.scheduler.toUpperCase()} · ${ui.scheduler === 'adaptive' ? 'chance-constrained' : 'reference policy'}`} />
      </div>

      {/* Controls + energy pathway */}
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <Panel title="Scenario & scheduler" eyebrow="SIMULATION CONTROL" ticks
          right={<SimulationControls compact />}
        >
          <div className="mb-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {SCENARIO_ORDER.map((id) => {
              const sc = SCENARIOS[id];
              const on = ui.scenario === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setScenario(id)}
                  className="rounded-lg border px-2.5 py-2 text-left transition-all duration-700"
                  style={{ borderColor: on ? `${sc.color}99` : 'rgba(207,169,138,0.14)', background: on ? `${sc.color}14` : 'rgba(14,9,18,0.45)' }}
                >
                  <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: on ? sc.color : '#F6EDE5' }}>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: sc.color, boxShadow: on ? `0 0 8px ${sc.color}` : 'none' }} />
                    {sc.label}
                  </span>
                  <span className="mt-0.5 block font-mono text-[9px] text-muted">{Math.round(sc.speedKmh * params.speedScale)} km/h · {sc.freq ? `${(sc.freq * params.freqScale).toFixed(1)} Hz` : 'stationary'}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="label-xs">Scheduler</span>
            {['fixed', 'hysteresis', 'adaptive'].map((p) => {
              const on = ui.scheduler === p;
              const c = p === 'adaptive' ? PALETTE.emerald : p === 'hysteresis' ? PALETTE.champagne : PALETTE.coral;
              return (
                <button key={p} type="button" onClick={() => sim.setScheduler(p)}
                  className="rounded-md border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-all duration-500"
                  style={{ borderColor: on ? `${c}aa` : 'rgba(207,169,138,0.15)', background: on ? `${c}18` : 'transparent', color: on ? c : '#A998A8' }}>
                  {p === 'adaptive' ? 'VIBRATIQ' : p}
                </button>
              );
            })}
            <span className="ml-auto font-mono text-[10px] text-muted">t = {fmtClock(s.t)} · ×{sim.rate}</span>
          </div>
        </Panel>

        <Panel title="Energy pathway explorer" eyebrow="FOLLOW THE ENERGY" ticks
          right={<DataTag kind="MODELLED" />}>
          <EnergyPathway initial="supercap" />
        </Panel>
      </div>

      {/* Ghost comparison + activity */}
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[1.25fr_1fr]">
        <Panel title="Policy comparison — ghost cores" eyebrow="SAME SCENARIO · SAME START" ticks right={<Badge color={PALETTE.emerald}>VIBRATIQ vs REFERENCE</Badge>}>
          <GhostComparison chartHeight={150} />
        </Panel>

        <Panel title="Recent activity" eyebrow="AUDIT TIMELINE" ticks
          right={<button type="button" className="btn px-2 py-1.5 text-[9px]" onClick={() => setPage('audit')}>OPEN AUDIT <ArrowUpRight size={11} /></button>}>
          <ol className="relative ml-2 space-y-3 border-l border-champagne/15 pl-4">
            {activity.map((ev) => (
              <li key={ev.key} className="relative">
                <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full border-2 border-obsidian" style={{ background: ev.color, boxShadow: `0 0 8px ${ev.color}` }} />
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[11.5px] font-medium text-offwhite/90">{ev.title}</span>
                  <span className="shrink-0 font-mono text-[9px] text-muted/70">{new Date(ev.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                </div>
                <div className="mt-0.5 line-clamp-1 text-[10px] text-muted">{ev.sub}</div>
              </li>
            ))}
            {!activity.length && <li className="text-xs text-muted">No activity yet. Run the simulation to generate records.</li>}
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-offwhite/5 pt-3 text-[10px] text-muted">
            <Thermometer size={12} className="text-amber" /> Ambient {params.temperature.toFixed(0)} °C
            <span className="text-muted/40">|</span>
            <BatteryCharging size={12} className="text-electric" /> {params.capacitance.toFixed(1)} F · ESR {(params.esr * 1000).toFixed(0)} mΩ
            <span className="text-muted/40">|</span>
            <Clock size={12} className="text-champagne" /> Seed {params.seed}
          </div>
        </Panel>
      </div>

      {/* Quick access */}
      <Panel className="mt-4" title="Quick access" eyebrow="ALL ENGINES & MODULES" ticks>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {modules.map((p) => (
            <button key={p.id} type="button" onClick={() => setPage(p.id)}
              className="group flex items-center gap-3 rounded-lg border border-champagne/12 bg-obsidian/40 px-3 py-2.5 text-left transition-all duration-500 hover:border-champagne/40 hover:bg-champagne/[0.05]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-champagne/15 font-mono text-[9px]" style={{ color: p.color }}>{p.num}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11.5px] font-medium text-offwhite/90">{p.title}</span>
                <span className="block truncate text-[9px] uppercase tracking-[0.14em] text-muted">{p.group}</span>
              </span>
              <ArrowUpRight size={13} className="shrink-0 text-muted/50 transition-colors duration-500 group-hover:text-gold" />
            </button>
          ))}
        </div>
        <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-muted/60">
          Tier 2 modelled digital twin · all values simulated from the seeded kernel · no physical measurements claimed
        </p>
      </Panel>
    </motion.div>
  );
}
