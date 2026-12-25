import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FileCheck2, FileJson, FileSpreadsheet, Camera, ChevronDown, ChevronRight, Lock, Copy, Check } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { Panel, SectionHeader, DataTag, Badge, MiniStat, StatusPill } from '../components/ui.jsx';
import { PALETTE, makeAuditRecord, fmtClock } from '../engine/simulation.js';

const LEVEL_COLORS = {
  'SESSION START': PALETTE.emerald,
  'MANUAL SNAPSHOT': PALETTE.gold,
  'JSON EXPORT': PALETTE.champagne,
  'CSV EXPORT': PALETTE.champagne,
  'QUIET-STRETCH COMPLETE': PALETTE.coral,
};

export default function EngineeringAudit() {
  const sim = useSim();
  const { audit, snapshot: s, params, ui } = sim;
  const [openId, setOpenId] = useState(null);
  const [flash, setFlash] = useState(null);
  const [copied, setCopied] = useState(false);

  // Live identity of the current run (not added to history).
  const current = useMemo(() => makeAuditRecord({
    params, scenario: ui.scenario, scheduler: ui.scheduler, live: sim.liveRef.current, label: 'CURRENT VIEW',
  }), [params, ui.scenario, ui.scheduler, s.t, s.V, s.duty]);

  const pulse = (key, msg) => {
    setFlash({ key, msg });
    setTimeout(() => setFlash((f) => (f && f.key === key ? null : f)), 2600);
  };

  const doJSON = () => { sim.exportJSON(); pulse('json', 'JSON export saved to your downloads.'); };
  const doCSV = () => { sim.exportCSV(); pulse('csv', 'CSV export saved to your downloads.'); };
  const doSnapshot = () => { sim.addAuditRecord('MANUAL SNAPSHOT'); pulse('snap', 'Manual snapshot added to the audit history.'); };

  const copyId = () => {
    try { navigator.clipboard?.writeText(current.simId); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch (e) { /* ignore */ }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="14 · ENGINEERING AUDIT"
        title="Every run is seeded, labelled and exportable"
        desc="Each record has a simulation ID derived from the seed, scenario, scheduler and key parameters. Exports include the parameters, the modelled outputs and the provenance label. Labels stay honest: simulated outputs are never presented as measurements."
        right={(
          <>
            <StatusPill label={`${audit.length} RECORDS`} color={PALETTE.gold} pulse={false} />
            <DataTag kind="SIMULATED" />
          </>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[350px_1fr]">
        {/* Left: identity + actions */}
        <div className="space-y-4">
          <Panel title="Current simulation identity" eyebrow="DERIVED FROM SEED + PARAMETERS" ticks right={<Lock size={14} className="text-gold" />}>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-gold/35 bg-gold/[0.08] px-3 py-2.5">
              <span className="font-mono text-base font-semibold tracking-wider text-gold">{current.simId}</span>
              <button type="button" className="btn-icon" title="Copy simulation ID" onClick={copyId} aria-label="Copy simulation ID">
                {copied ? <Check size={13} className="text-emerald" /> : <Copy size={13} />}
              </button>
            </div>
            <div className="mt-3 space-y-1.5 font-mono text-[10.5px]">
              {[
                ['Seed', String(params.seed)],
                ['Scenario', `${ui.scenario} · ${current.scenarioLabel}`],
                ['Scheduler', ui.scheduler],
                ['Sim time', `${fmtClock(s.t)} (${s.t.toFixed(1)} s)`],
                ['Capacitance / ESR', `${params.capacitance.toFixed(1)} F · ${(params.esr * 1000).toFixed(0)} mΩ`],
                ['Temperature', `${params.temperature.toFixed(0)} °C`],
                ['Data source', current.dataSource],
                ['Model tier', current.modelTier],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3 border-b border-offwhite/5 pb-1">
                  <span className="text-muted">{k}</span>
                  <span className="text-right text-offwhite/85">{v}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-muted">
              The ID is a hash of seed, scenario, scheduler, capacitance, coupling and temperature. The same inputs always give the same ID.
            </p>
          </Panel>

          <Panel title="Export and snapshot" eyebrow="DOWNLOADS STAY ON THIS DEVICE" ticks right={<FileCheck2 size={14} className="text-champagne" />}>
            <div className="space-y-2">
              <button type="button" className="btn btn-primary w-full" onClick={doJSON}>
                <FileJson size={13} /> EXPORT AUDIT JSON
              </button>
              <button type="button" className="btn w-full" onClick={doCSV}>
                <FileSpreadsheet size={13} /> EXPORT TELEMETRY CSV
              </button>
              <button type="button" className="btn w-full" onClick={doSnapshot}>
                <Camera size={13} /> ADD MANUAL SNAPSHOT
              </button>
            </div>
            {flash && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                className="mt-3 flex items-center gap-2 rounded-lg border border-emerald/35 bg-emerald/10 px-3 py-2 text-[10.5px] text-electric">
                <Check size={12} /> {flash.msg}
              </motion.div>
            )}
            <div className="mt-3 rounded-lg border border-champagne/12 bg-obsidian/45 px-3 py-2.5 text-[10px] leading-relaxed text-muted">
              <div className="mb-1 font-semibold uppercase tracking-[0.12em] text-champagne/80">Provenance in every export</div>
              JSON: classification, engine, dataset source and a notice that outputs are modelled, not measured. CSV: {audit.filter((a) => a.label === 'CSV EXPORT').length ? 'last export recorded' : 'one row every 0.5 simulated seconds'}, including ghost-policy voltages.
            </div>
          </Panel>

          <Panel title="Outputs at this instant" eyebrow="CURRENT VIEW · SEEDED" ticks>
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Bank voltage" value={current.outputs.voltage.toFixed(2)} unit="V" color={PALETTE.emerald} />
              <MiniStat label="Terminal voltage" value={current.outputs.terminalVoltage.toFixed(2)} unit="V" color={PALETTE.electric} />
              <MiniStat label="Harvested power" value={current.outputs.harvestedPowerW.toFixed(3)} unit="W" color={PALETTE.gold} />
              <MiniStat label="Load power" value={current.outputs.loadPowerW.toFixed(3)} unit="W" color={PALETTE.amber} />
              <MiniStat label="Survival probability" value={(current.outputs.survivalProbability * 100).toFixed(0)} unit="%" color={PALETTE.emerald} />
              <MiniStat label="Brownout risk" value={(current.outputs.brownoutRisk * 100).toFixed(0)} unit="%" color={PALETTE.coral} />
            </div>
          </Panel>
        </div>

        {/* Right: history */}
        <div className="space-y-4">
          <Panel title="Audit history" eyebrow={`${audit.length} OF 30 RECORDS · NEWEST FIRST`} ticks
            right={<Badge color={PALETTE.champagne}>CLICK A RECORD TO EXPAND</Badge>}>
            {audit.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted">No records yet. Add a manual snapshot or export to create one.</div>
            ) : (
              <div className="scroll-thin max-h-[640px] space-y-1.5 overflow-y-auto pr-1">
                {audit.map((rec) => {
                  const isOpen = openId === rec.simId + rec.createdAt;
                  const key = rec.simId + rec.createdAt;
                  const col = LEVEL_COLORS[rec.label] || PALETTE.champagne;
                  const d = new Date(rec.createdAt);
                  return (
                    <div key={key} className={`rounded-lg border transition-colors ${isOpen ? 'border-champagne/35 bg-obsidian/60' : 'border-champagne/10 bg-obsidian/30 hover:border-champagne/25'}`}>
                      <button type="button" onClick={() => setOpenId(isOpen ? null : key)}
                        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left">
                        {isOpen ? <ChevronDown size={13} className="shrink-0 text-champagne" /> : <ChevronRight size={13} className="shrink-0 text-muted" />}
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: col, boxShadow: `0 0 8px ${col}` }} />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-mono text-[11px] font-semibold text-gold">{rec.simId}</span>
                            <span className="text-[9px] font-semibold uppercase tracking-[0.12em]" style={{ color: col }}>{rec.label}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-[10px] text-muted">
                            seed {rec.seed} · {rec.scenarioLabel} · {rec.scheduler} · t = {rec.outputs.simTimeS.toFixed(1)} s · V {rec.outputs.voltage.toFixed(2)} V
                          </span>
                        </span>
                        <span className="shrink-0 text-right font-mono text-[9px] text-muted">
                          {d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </button>

                      {isOpen && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                          className="overflow-hidden border-t border-champagne/10 px-3 py-3">
                          <div className="grid gap-3 lg:grid-cols-2">
                            <div>
                              <div className="label-xs mb-1.5">OUTPUTS (MODELLED)</div>
                              <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[10px]">
                                {Object.entries(rec.outputs).map(([k, v]) => (
                                  <div key={k} className="flex justify-between gap-2 border-b border-offwhite/5 pb-0.5">
                                    <span className="truncate text-muted">{k}</span>
                                    <span className="text-offwhite/85">{typeof v === 'number' ? v : String(v)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div>
                              <div className="label-xs mb-1.5">PARAMETERS + PROVENANCE</div>
                              <pre className="scroll-thin max-h-[210px] overflow-auto rounded-lg border border-champagne/12 bg-obsidian/70 p-2.5 font-mono text-[9.5px] leading-relaxed text-offwhite/75">
{JSON.stringify({ dataSource: rec.dataSource, modelTier: rec.modelTier, createdAt: rec.createdAt, params: rec.params }, null, 2)}
                              </pre>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel title="What the audit trail proves" eyebrow="HONESTY RULES">
            <ul className="grid gap-2 text-[11px] leading-relaxed text-muted md:grid-cols-2">
              <li className="rounded-lg border border-champagne/10 px-3 py-2"><span className="font-semibold text-offwhite/85">Reproducible.</span> Same seed, scenario, scheduler and parameters give the same simulation ID and the same seeded run.</li>
              <li className="rounded-lg border border-champagne/10 px-3 py-2"><span className="font-semibold text-offwhite/85">Labelled.</span> Records say SIMULATED and Tier 2 modelled. Uploaded CSVs are marked REAL INPUT DATA and are never used to claim calibration.</li>
              <li className="rounded-lg border border-champagne/10 px-3 py-2"><span className="font-semibold text-offwhite/85">Portable.</span> JSON and CSV files are generated in the browser and downloaded directly. Nothing is sent to a server.</li>
              <li className="rounded-lg border border-champagne/10 px-3 py-2"><span className="font-semibold text-offwhite/85">Bounded.</span> History keeps the 30 newest records for this session and resets when the page is reloaded.</li>
            </ul>
          </Panel>
        </div>
      </div>
    </motion.div>
  );
}
