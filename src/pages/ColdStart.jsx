import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, RotateCcw, RefreshCw, Power, Radio, Cpu, BatteryCharging } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { Panel, SectionHeader, DataTag, Badge, MiniStat, StatusPill, InfoTip, EnergyCore } from '../components/ui.jsx';
import { LineChart, Gauge } from '../components/charts.jsx';
import { PALETTE, simulateColdStart, storedEnergy, clamp, V_LIM } from '../engine/simulation.js';

const HORIZON = 300;
const PLAY_RATE = 38; // simulated seconds per real second

export default function ColdStart() {
  const sim = useSim();
  const { params, derived: d } = sim;
  const [nonce, setNonce] = useState(0);
  const [tPlay, setTPlay] = useState(0);
  const [playing, setPlaying] = useState(true);
  const tRef = useRef(0);

  const result = useMemo(
    () => simulateColdStart({ params, horizon: HORIZON }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params.seed, params.capacitance, params.esr, params.temperature, params.coupling, params.stiffness, params.damping, nonce]
  );

  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      tRef.current = Math.min(HORIZON, tRef.current + dt * PLAY_RATE);
      setTPlay(tRef.current);
      if (tRef.current >= HORIZON) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, nonce]);

  const restart = () => {
    tRef.current = 0;
    setTPlay(0);
    setPlaying(true);
    setNonce((n) => n + 1);
  };

  const toggle = () => {
    if (tRef.current >= HORIZON) {
      restart();
      return;
    }
    setPlaying((p) => !p);
  };

  const visible = useMemo(() => {
    const i = Math.min(result.samples.length - 1, Math.max(0, Math.floor(tPlay / 0.5)));
    return result.samples.slice(0, i + 1);
  }, [result, tPlay]);

  const cur = visible[visible.length - 1] || { t: 0, v: 0, harvest: 0, load: 0, duty: 0, e: 0, started: false };
  const started = cur.started || cur.v >= V_LIM.STARTUP;
  const voltSeries = visible.map((x) => ({ x: x.t, y: x.v }));
  const powerSeries = visible.map((x) => ({ x: x.t, y: x.harvest * 1000 }));
  const loadSeries = visible.map((x) => ({ x: x.t, y: x.load * 1000 }));
  const color = cur.v < V_LIM.STARTUP ? PALETTE.champagne : started ? PALETTE.emerald : PALETTE.gold;
  const startupEnergy = storedEnergy(params.capacitance, V_LIM.STARTUP);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="09 · COLD START LAB"
        title="Charge from zero volts"
        desc={`The supercapacitor starts at 0.00 V. The sensor load is disconnected until the bank reaches the ${V_LIM.STARTUP.toFixed(1)} V startup threshold. Then the 3.3 V rail comes online.`}
        right={(
          <>
            <button type="button" className={`btn ${playing ? '' : 'btn-primary'}`} onClick={toggle}>
              {playing ? <Pause size={13} /> : <Play size={13} />} {playing ? 'PAUSE' : tPlay >= HORIZON ? 'REPLAY' : 'PLAY'}
            </button>
            <button type="button" className="btn" onClick={restart}><RotateCcw size={13} /> RESET</button>
            <button type="button" className="btn" onClick={() => { setNonce((n) => n + 1); tRef.current = 0; setTPlay(0); setPlaying(true); }}><RefreshCw size={13} /> RECOMPUTE</button>
            <DataTag kind="SIMULATED" />
          </>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[0.95fr_1.25fr]">
        {/* Gauge column */}
        <Panel title="Supercapacitor charging" eyebrow="0 V → STARTUP THRESHOLD → 5.0 V" ticks
          right={<StatusPill label={started ? 'SENSORS ONLINE' : 'WAITING FOR STARTUP'} color={started ? PALETTE.emerald : PALETTE.amber} />}>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <div className="relative">
              <Gauge
                value={cur.v} min={0} max={5} size={236} thickness={14} color={color}
                unit="V" label="SUPERCAP" digits={2}
                sublabel={started ? '3.3 V rail enabled' : `startup at ${V_LIM.STARTUP.toFixed(1)} V`}
                ticks={40}
              />
              {/* startup threshold marker on the ring */}
              <span className="pointer-events-none absolute left-1/2 top-1/2 h-[118px] w-[2px] origin-top -translate-x-1/2" style={{ transform: `rotate(${(V_LIM.STARTUP / 5) * 360}deg)`, background: 'transparent' }}>
                <span className="absolute -left-[3px] top-0 h-2 w-2 rounded-full bg-gold" style={{ boxShadow: '0 0 8px #EBCFA6' }} />
              </span>
            </div>
            <EnergyCore
              level={clamp((cur.v / 5) ** 2, 0, 1)}
              color={color}
              width={92}
              height={210}
              voltage={`${cur.v.toFixed(2)} V`}
              label="BANK"
              sublabel={`${cur.e.toFixed(1)} J stored`}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <MiniStat label="Elapsed" value={cur.t.toFixed(0)} unit="s" color={PALETTE.gold} />
            <MiniStat label="Time to startup" value={result.startupTime !== null ? result.startupTime.toFixed(1) : '—'} unit="s" color={PALETTE.emerald} />
            <MiniStat label="Charge time to 1 V" value={result.riseTime !== null ? result.riseTime.toFixed(1) : '—'} unit="s" color={PALETTE.champagne} />
            <MiniStat label="Energy at startup" value={startupEnergy.toFixed(1)} unit="J" color={PALETTE.gold} info="Energy stored in the bank when it reaches 3.4 V: ½CV²." />
          </div>

          <div className="mt-3 rounded-lg border border-champagne/12 bg-obsidian/45 p-3 text-[10px] leading-relaxed text-muted">
            <span className="font-semibold uppercase tracking-[0.14em] text-champagne/80">Harvest profile:</span> engine idle (0–25 s) → city pull-away (25–90 s) → rough patch (90 s+).
            Cold-start bypass keeps the sensor load at 0 W until Vcap ≥ {V_LIM.STARTUP.toFixed(1)} V. Ambient {params.temperature.toFixed(0)} °C · C = {params.capacitance.toFixed(1)} F · coupling ×{params.coupling.toFixed(2)}.
          </div>
        </Panel>

        {/* Charts column */}
        <div className="space-y-4">
          <Panel title="Charging progression" eyebrow="SUPERCAP VOLTAGE FROM 0 V" ticks right={<Badge color={color}>{cur.v.toFixed(2)} V</Badge>}>
            <LineChart
              series={[{ name: 'Supercapacitor voltage', color: PALETTE.emerald, data: voltSeries, area: true, width: 2.3 }]}
              height={230}
              yLabel="Voltage (V)"
              xLabel="Cold-start time (s)"
              yDomain={[0, 5.1]}
              xDomain={[0, HORIZON]}
              showLegend={false}
              refY={[
                { y: V_LIM.STARTUP, color: PALETTE.gold, label: `STARTUP ${V_LIM.STARTUP.toFixed(1)} V` },
                { y: V_LIM.MAX, color: PALETTE.champagne, label: 'RATED 5.0 V' },
              ]}
              refX={result.startupTime !== null ? [{ x: result.startupTime, color: PALETTE.emerald, label: `ONLINE ${result.startupTime.toFixed(0)} s` }] : []}
              zoomable={false}
            />
          </Panel>

          <Panel title="Harvested energy vs sensor load" eyebrow="POWER PROFILE (mW)" ticks right={<DataTag kind="SIMULATED" />}>
            <LineChart
              series={[
                { name: 'Harvested', color: PALETTE.gold, data: powerSeries, area: true },
                { name: 'Sensor load', color: PALETTE.champagne, data: loadSeries },
              ]}
              height={200}
              yLabel="Power (mW)"
              xLabel="Cold-start time (s)"
              yDigits={0}
              xDomain={[0, HORIZON]}
              zoomable={false}
              emptyText="Timeline is building…"
            />
          </Panel>
        </div>
      </div>

      {/* Subsystem activation cards */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Supercapacitor bank', desc: started ? 'Charged above startup threshold' : 'Charging — load disconnected', on: started, color: PALETTE.emerald, icon: <BatteryCharging size={15} /> },
          { label: '3.3 V rail regulator', desc: started ? 'Regulation active — rail nominal' : 'Off — awaiting 3.4 V', on: started, color: PALETTE.electric, icon: <Power size={15} /> },
          { label: 'Vibration sensor node', desc: started ? `Active at ${(cur.duty * 100).toFixed(0)}% scheduled duty` : 'Sleeping — cold-start bypass', on: started, color: PALETTE.gold, icon: <Cpu size={15} /> },
          { label: 'Radio / telemetry', desc: started ? 'Reporting energy state to the twin' : 'Off — no supply', on: started, color: PALETTE.champagne, icon: <Radio size={15} /> },
        ].map((card) => (
          <motion.div key={card.label} layout
            className="rounded-xl border p-3.5 transition-colors duration-500"
            style={{ borderColor: card.on ? `${card.color}55` : 'rgba(207,169,138,0.14)', background: card.on ? `${card.color}0d` : 'rgba(14,9,18,0.45)' }}>
            <div className="flex items-center justify-between">
              <span className="flex h-7 w-7 items-center justify-center rounded-md" style={{ background: `${card.color}18`, color: card.on ? card.color : '#A998A8' }}>{card.icon}</span>
              <Badge color={card.on ? card.color : PALETTE.muted} dot pulse={card.on}>{card.on ? 'ONLINE' : 'OFF'}</Badge>
            </div>
            <div className="mt-2.5 text-[11.5px] font-semibold text-offwhite/90">{card.label}</div>
            <div className="mt-0.5 text-[10px] leading-snug text-muted">{card.desc}</div>
          </motion.div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-champagne/12 bg-obsidian/40 px-4 py-3 text-[10px] text-muted">
        <InfoTip term="supercap" />
        <span>Cold-start result at model horizon: final voltage <span className="font-mono text-emerald">{result.finalV.toFixed(2)} V</span> · energy harvested <span className="font-mono text-gold">{result.energyIn.toFixed(1)} J</span>. All values are simulated from the seeded kernel.</span>
      </div>
    </motion.div>
  );
}
