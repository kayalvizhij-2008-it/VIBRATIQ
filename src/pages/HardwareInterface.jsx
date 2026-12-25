import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Usb, Plug, Unplug, PlayCircle, ShieldAlert, Radio, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { Panel, SectionHeader, DataTag, Badge, MiniStat, StatusPill } from '../components/ui.jsx';
import { LineChart } from '../components/charts.jsx';
import { PALETTE } from '../engine/simulation.js';

const STATUS_META = {
  disconnected: { color: PALETTE.muted, label: 'DISCONNECTED' },
  requesting: { color: PALETTE.amber, label: 'REQUESTING PORT' },
  connected: { color: PALETTE.emerald, label: 'CONNECTED' },
  error: { color: PALETTE.coral, label: 'ERROR' },
  unsupported: { color: PALETTE.coral, label: 'NOT SUPPORTED' },
  replaying: { color: PALETTE.gold, label: 'CSV REPLAY' },
  'csv-complete': { color: PALETTE.champagne, label: 'CSV REPLAY COMPLETE' },
};

export default function HardwareInterface() {
  const sim = useSim();
  const { hil } = sim;
  const meta = STATUS_META[hil.status] || STATUS_META.disconnected;
  const isHardware = hil.status === 'connected';
  const busy = hil.status === 'requesting';

  const accelSeries = useMemo(() => {
    const rows = hil.incoming || [];
    if (!rows.length) return [];
    return [{ name: 'Incoming acceleration', color: isHardware ? PALETTE.emerald : PALETTE.gold, data: rows.map((r, i) => ({ x: i / (hil.sampleRate || 50), y: r.a })), width: 1.6, glow: true }];
  }, [hil.incoming, hil.sampleRate, isHardware]);

  const voltSeries = useMemo(() => {
    const rows = (hil.incoming || []).filter((r) => r.v !== null && r.v !== undefined);
    if (!rows.length) return [];
    return [{ name: 'Incoming voltage', color: PALETTE.electric, data: rows.map((r, i) => ({ x: i / (hil.sampleRate || 50), y: r.v })), width: 1.6, area: true }];
  }, [hil.incoming, hil.sampleRate]);

  const sourceLabel = isHardware ? 'REAL SERIAL STREAM' : hil.mode === 'csv' ? 'CSV REPLAY — NOT HARDWARE' : 'NO HARDWARE — SIMULATION MODE';

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="15 · HARDWARE INTERFACE"
        title="Hardware-in-the-loop, without pretending"
        desc="This page reads a serial stream only when a browser serial port is actually open. If no hardware is connected, it says so. CSV replay is available for demonstration and is labelled as CSV replay, not hardware."
        right={(
          <>
            <StatusPill label={meta.label} color={meta.color} pulse={isHardware || hil.status === 'replaying'} />
            <DataTag kind={isHardware ? 'LIVE' : 'SIMULATED'} />
          </>
        )}
      />

      <div className="mb-4 flex items-start gap-3 rounded-xl border px-4 py-3"
        style={{ borderColor: `${isHardware ? PALETTE.emerald : hil.status === 'unsupported' || hil.status === 'error' ? PALETTE.coral : PALETTE.amber}44`, background: `${isHardware ? PALETTE.emerald : hil.status === 'unsupported' || hil.status === 'error' ? PALETTE.coral : PALETTE.amber}0d` }}>
        {isHardware ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald" /> : <ShieldAlert size={17} className="mt-0.5 shrink-0 text-amber" />}
        <div className="min-w-0">
          <div className="font-display text-sm font-semibold tracking-wide text-offwhite">
            {isHardware ? 'HARDWARE CONNECTED' : 'NO HARDWARE CONNECTED'}
          </div>
          <div className="mt-0.5 text-[11px] leading-relaxed text-muted">
            {hil.message}
            {hil.error && <span className="mt-1 block text-coral">Detail: {hil.error}</span>}
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        {/* Left: controls + protocol */}
        <div className="space-y-4">
          <Panel title="Connection" eyebrow="WEB SERIAL API · 115200 BAUD" ticks right={<Usb size={15} className="text-champagne" />}>
            <div className="space-y-2">
              <button type="button" className="btn btn-primary w-full" disabled={isHardware || busy}
                onClick={() => sim.connectHardware()}
                style={{ opacity: isHardware || busy ? 0.5 : 1 }}>
                <Plug size={13} /> {busy ? 'WAITING FOR PORT…' : isHardware ? 'PORT OPEN' : 'CONNECT SERIAL PORT'}
              </button>
              <button type="button" className="btn w-full" disabled={!isHardware && hil.status !== 'requesting'}
                onClick={() => sim.disconnectHardware()}
                style={{ opacity: !isHardware && hil.status !== 'requesting' ? 0.5 : 1 }}>
                <Unplug size={13} /> DISCONNECT
              </button>
              <button type="button" className="btn w-full" disabled={isHardware || hil.status === 'replaying'}
                onClick={() => sim.hilReplayCSV()}
                style={{ opacity: isHardware || hil.status === 'replaying' ? 0.5 : 1 }}>
                <PlayCircle size={13} /> {hil.status === 'replaying' ? 'REPLAYING CSV…' : 'REPLAY CSV STREAM (NOT HARDWARE)'}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <MiniStat label="Sample rate" value={hil.sampleRate} unit="Hz" color={PALETTE.gold} info="Nominal display rate for the incoming buffer. Real serial timestamps are measured on arrival." />
              <MiniStat label="Lines parsed" value={hil.lines} color={PALETTE.champagne} />
              <MiniStat label="Bytes received" value={hil.bytes} color={PALETTE.champagne} />
              <MiniStat label="Port" value={hil.portLabel || '—'} color={isHardware ? PALETTE.emerald : PALETTE.muted} />
            </div>
            {!isHardware && (
              <div className="mt-3 rounded-lg border border-amber/30 bg-amber/[0.06] px-3 py-2 text-[10.5px] leading-relaxed text-offwhite/80">
                The chart shows {hil.mode === 'csv' ? 'replayed CSV samples' : 'no incoming stream'} while the port is closed. It is not a hardware measurement.
              </div>
            )}
          </Panel>

          <Panel title="Serial protocol" eyebrow="WHAT THE DEVICE SHOULD SEND" ticks right={<Radio size={14} className="text-emerald" />}>
            <pre className="rounded-lg border border-champagne/12 bg-obsidian/70 px-3 py-2 font-mono text-[10px] leading-relaxed text-electric">
{`t_ms,accel_mps2,voltage_v
0,0.412,4.650
20,0.388,4.651
40,0.455,4.649`}
            </pre>
            <ul className="mt-3 space-y-1.5 text-[10.5px] leading-relaxed text-muted">
              <li>• One sample per line, comma-separated, 115200 baud.</li>
              <li>• Second field is acceleration in m/s². An optional third field is supercapacitor voltage in V.</li>
              <li>• Lines without a numeric second field are ignored.</li>
              <li>• Only one port can be open at a time. CSV replay needs the port closed.</li>
            </ul>
            <div className="mt-3 rounded-lg border border-champagne/12 bg-obsidian/45 px-3 py-2 text-[10px] leading-relaxed text-muted">
              Web Serial works in Chromium-based desktop browsers and requires a secure context (https or localhost). In other browsers the connect button reports that serial is unavailable.
            </div>
          </Panel>

          <Panel title="Related tools" eyebrow="WHERE THE DATA GOES" ticks>
            <p className="text-[11px] leading-relaxed text-muted">CSV replay uses your uploaded dataset when one is loaded in Dataset Studio. Otherwise it plays a seeded synthetic trace.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" className="btn flex-1" onClick={() => sim.setPage('dataset')}><FileSpreadsheet size={12} /> DATASET STUDIO</button>
              <button type="button" className="btn flex-1" onClick={() => sim.setPage('audit')}>AUDIT</button>
            </div>
          </Panel>
        </div>

        {/* Right: incoming stream */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MiniStat label="Interface state" value={meta.label} color={meta.color} />
            <MiniStat label="Source" value={sourceLabel} color={isHardware ? PALETTE.emerald : PALETTE.gold} />
            <MiniStat label="Samples in buffer" value={(hil.incoming || []).length} color={PALETTE.champagne} />
            <MiniStat label="Hardware claim" value={isHardware ? 'PORT IS OPEN' : 'NONE'} color={isHardware ? PALETTE.emerald : PALETTE.muted} />
          </div>

          <Panel title="Incoming acceleration" eyebrow={isHardware ? 'SERIAL STREAM · MEASURED BY YOUR DEVICE' : 'NOT HARDWARE · CSV REPLAY OR EMPTY'}
            ticks right={<Badge color={isHardware ? PALETTE.emerald : PALETTE.gold}>{isHardware ? 'LIVE SERIAL' : hil.mode === 'csv' ? 'CSV REPLAY' : 'SIMULATION MODE'}</Badge>}>
            {accelSeries.length ? (
              <LineChart
                series={accelSeries}
                height={250}
                xLabel="Buffer time (s)"
                yLabel="Acceleration (m/s²)"
                unit="m/s²"
                zoomable={false}
              />
            ) : (
              <div className="flex h-[250px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-champagne/20 text-center">
                <Radio size={22} className="text-muted/60" />
                <div className="font-display text-xs font-semibold tracking-wide text-offwhite/75">NO INCOMING STREAM</div>
                <p className="max-w-xs text-[10.5px] leading-relaxed text-muted">Connect a serial device or start a CSV replay. The page stays in simulation mode until then.</p>
              </div>
            )}
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Incoming voltage" eyebrow="OPTIONAL THIRD FIELD · V" ticks>
              {voltSeries.length ? (
                <LineChart
                  series={voltSeries}
                  height={200}
                  xLabel="Buffer time (s)"
                  yLabel="Voltage (V)"
                  unit="V"
                  zoomable={false}
                />
              ) : (
                <div className="flex h-[200px] items-center justify-center text-center text-xs text-muted">No voltage samples in the buffer.</div>
              )}
            </Panel>
            <Panel title="Channel summary" eyebrow="CURRENT BUFFER" ticks>
              {(() => {
                const rows = hil.incoming || [];
                if (!rows.length) return <div className="flex h-[200px] items-center justify-center text-center text-xs text-muted">Nothing received yet.</div>;
                const a = rows.map((r) => r.a);
                const v = rows.map((r) => r.v).filter((x) => x !== null && x !== undefined);
                const aRms = Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);
                const aPeak = Math.max(...a.map((x) => Math.abs(x)));
                const vMin = v.length ? Math.min(...v) : null;
                const vMax = v.length ? Math.max(...v) : null;
                return (
                  <div className="grid grid-cols-2 gap-2">
                    <MiniStat label="Samples" value={rows.length} color={PALETTE.champagne} />
                    <MiniStat label="Source tag" value={rows[rows.length - 1].src === 'serial' ? 'SERIAL' : 'CSV'} color={rows[rows.length - 1].src === 'serial' ? PALETTE.emerald : PALETTE.gold} />
                    <MiniStat label="Accel RMS" value={aRms.toFixed(3)} unit="m/s²" color={PALETTE.electric} term="rms" />
                    <MiniStat label="Accel peak" value={aPeak.toFixed(3)} unit="m/s²" color={PALETTE.amber} />
                    <MiniStat label="Voltage min" value={vMin !== null ? vMin.toFixed(3) : '—'} unit={vMin !== null ? 'V' : ''} color={PALETTE.gold} />
                    <MiniStat label="Voltage max" value={vMax !== null ? vMax.toFixed(3) : '—'} unit={vMax !== null ? 'V' : ''} color={PALETTE.gold} />
                  </div>
                );
              })()}
            </Panel>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
