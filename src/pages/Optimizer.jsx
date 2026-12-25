import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BatteryCharging, Target, Check, ArrowRight } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { Panel, SectionHeader, DataTag, Badge, MiniStat, Slider, InfoTip, StatusPill } from '../components/ui.jsx';
import { ScatterChart } from '../components/charts.jsx';
import {
  PALETTE, computePareto, capCost, esrForCap, storedEnergy, usableEnergy, V_LIM, clamp,
} from '../engine/simulation.js';

const CANDIDATES = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8, 10, 12, 15, 20];

export default function Optimizer() {
  const sim = useSim();
  const { params, updateParams } = sim;
  const [target, setTarget] = useState(0.95);
  const [seedNonce, setSeedNonce] = useState(0);

  const pareto = useMemo(
    () => computePareto({ seed: (params.seed + 7 + seedNonce * 97) >>> 0, params, candidates: CANDIDATES, rollouts: 96 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params.seed, seedNonce, params.coupling, params.temperature, params.loadCurrent, params.epsilon, params.amplitudeScale, params.freqScale, params.stiffness, params.damping, params.horizon, params.esr]
  );

  const nearest = pareto.points.reduce((best, p) => (Math.abs(p.C - params.capacitance) < Math.abs(best.C - params.capacitance) ? p : best), pareto.points[0]);
  const selected = nearest;
  const onFrontier = selected.pareto;

  const scatterPoints = pareto.points.map((p) => ({
    key: String(p.C),
    x: p.cost,
    y: p.survival,
    frontier: p.pareto,
    name: `C = ${p.C} F`,
    tooltip: (
      <div>
        <div className="font-display text-[11px] font-semibold text-gold">C = {p.C} F · {p.pareto ? 'PARETO' : 'DOMINATED'}</div>
        <div className="mt-1 space-y-0.5 font-mono text-[10px] text-offwhite/80">
          <div>Cost: ${p.cost.toFixed(2)} (modelled)</div>
          <div>ESR: {(p.esr * 1000).toFixed(1)} mΩ</div>
          <div>Stored: {p.stored.toFixed(1)} J at 5 V</div>
          <div>Survival: {(p.survival * 100).toFixed(1)}%</div>
          <div>Brownout: {(p.brownout * 100).toFixed(1)}%</div>
        </div>
      </div>
    ),
  }));

  const frontier = pareto.frontier;
  const bestMeetingTarget = pareto.points.filter((p) => p.survival >= target).sort((a, b) => a.cost - b.cost)[0] || null;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="08 · SUPERCAPACITOR OPTIMIZER"
        title="Cost versus reliability frontier"
        desc="Candidate capacitances are evaluated with a modelled cost, ESR, stored energy and seeded survival probability. The Pareto frontier marks designs that are not dominated on both cost and reliability."
        right={(
          <>
            <StatusPill label={`${frontier.length} PARETO DESIGNS`} color={PALETTE.gold} pulse={false} />
            <button type="button" className="btn" onClick={() => setSeedNonce((n) => n + 1)}>RE-SAMPLE FRONTIER</button>
            <DataTag kind="MODELLED" />
          </>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_350px]">
        <div className="space-y-4">
          <Panel title="Pareto frontier" eyebrow="COST (USD, MODELLED) vs SEEDED SURVIVAL PROBABILITY" ticks
            right={<Badge color={PALETTE.gold}>HOVER · CLICK TO SELECT</Badge>}>
            <ScatterChart
              points={scatterPoints}
              height={370}
              xLabel="Estimated component cost (USD, modelled)"
              yLabel="Survival probability"
              xDigits={1}
              yDigits={2}
              selectedKey={String(selected.C)}
              onSelect={(p) => {
                const cand = pareto.points.find((x) => String(x.C) === String(p.key));
                if (cand) updateParams({ capacitance: cand.C, esr: cand.esr });
              }}
              refY={target}
            />
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[10px] text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald" /> Pareto design</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-muted" /> Dominated design</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-gold" /> Selected candidate</span>
              <span className="ml-auto">Click a point to apply C and ESR to the live twin.</span>
            </div>
          </Panel>

          <Panel title="Candidate table" eyebrow={`${CANDIDATES.length} CANDIDATES · 96 ROLLOUTS EACH · SEEDED`} ticks>
            <div className="scroll-thin -mx-1 overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-champagne/15 text-[9px] uppercase tracking-[0.14em] text-muted">
                    <th className="px-2 py-2 font-semibold">Capacitance</th>
                    <th className="px-2 py-2 font-semibold">Cost (modelled)</th>
                    <th className="px-2 py-2 font-semibold">ESR</th>
                    <th className="px-2 py-2 font-semibold">Stored @ 5 V</th>
                    <th className="px-2 py-2 font-semibold">Survival</th>
                    <th className="px-2 py-2 font-semibold">Status</th>
                    <th className="px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {pareto.points.map((p) => {
                    const isSel = p.C === selected.C;
                    return (
                      <tr key={p.C} className={`border-b border-offwhite/5 text-[11px] transition-colors ${isSel ? 'bg-gold/[0.08]' : 'hover:bg-offwhite/[0.025]'}`}>
                        <td className="px-2 py-2 font-mono" style={{ color: isSel ? PALETTE.gold : PALETTE.offwhite }}>{p.C.toFixed(1)} F</td>
                        <td className="px-2 py-2 font-mono text-offwhite/80">${p.cost.toFixed(2)}</td>
                        <td className="px-2 py-2 font-mono text-offwhite/80">{(p.esr * 1000).toFixed(1)} mΩ</td>
                        <td className="px-2 py-2 font-mono text-offwhite/80">{p.stored.toFixed(1)} J</td>
                        <td className="px-2 py-2">
                          <div className="flex items-center gap-2">
                            <span className="w-10 font-mono" style={{ color: p.survival >= 0.99 ? PALETTE.emerald : p.survival >= target ? PALETTE.gold : p.survival >= 0.8 ? PALETTE.champagne : PALETTE.coral }}>
                              {(p.survival * 100).toFixed(1)}%
                            </span>
                            <div className="h-1 w-16 overflow-hidden rounded-full bg-offwhite/10">
                              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${p.survival * 100}%`, background: p.survival >= target ? PALETTE.emerald : PALETTE.amber }} />
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-2">
                          {p.pareto ? <span className="chip border-emerald/40 bg-emerald/10 text-electric">PARETO</span> : <span className="chip border-champagne/15 text-muted">DOMINATED</span>}
                          {isSel && <span className="chip ml-1 border-gold/50 bg-gold/10 text-gold">SELECTED</span>}
                        </td>
                        <td className="px-2 py-2 text-right">
                          <button type="button" onClick={() => updateParams({ capacitance: p.C, esr: p.esr })}
                            className="rounded border border-champagne/20 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-champagne transition-colors hover:border-champagne/60 hover:text-gold">
                            APPLY
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          <Panel title="Design variables" eyebrow="LIVE TWIN PARAMETERS" ticks right={<BatteryCharging size={14} className="text-gold" />}>
            <div className="space-y-3.5">
              <Slider label="Selected capacitance" value={params.capacitance} min={0.5} max={20} step={0.5} digits={1} unit="F" color="gold" term="supercap"
                onChange={(v) => updateParams({ capacitance: v })} />
              <div className="grid grid-cols-2 gap-2">
                <MiniStat label="Estimated cost" value={`$${capCost(params.capacitance).toFixed(2)}`} color={PALETTE.gold} info="Modelled component and enclosure cost (USD equivalent). Illustrative only." />
                <MiniStat label="ESR (cost model)" value={`${(esrForCap(params.capacitance) * 1000).toFixed(1)}`} unit="mΩ" color={PALETTE.champagne} term="esr" />
                <MiniStat label="Stored @ 5 V" value={storedEnergy(params.capacitance, V_LIM.MAX).toFixed(1)} unit="J" color={PALETTE.emerald} />
                <MiniStat label="Usable energy" value={usableEnergy(params.capacitance, V_LIM.MAX).toFixed(1)} unit="J" color={PALETTE.emerald} info="Energy between 5.0 V and the 3.2 V drop-out: ½C(Vmax² − Vcut²)." />
              </div>
              <div className="rounded-lg border border-champagne/12 bg-obsidian/45 px-3 py-2.5 text-[10px] leading-relaxed text-muted">
                Twin ESR is currently <span className="font-mono text-gold">{(params.esr * 1000).toFixed(1)} mΩ</span>.
                Candidate evaluations use the cost-model ESR. Apply a candidate to set both C and ESR.
              </div>
              <Slider label="Reliability target" value={target} min={0.5} max={1} step={0.01} digits={2} color="emerald" info="Dashed gold line on the frontier. Candidates at or above this survival meet the target."
                onChange={setTarget} />
              {bestMeetingTarget ? (
                <div className="rounded-lg border border-emerald/25 bg-emerald/[0.06] px-3 py-2.5 text-[11px]">
                  <div className="label-xs flex items-center gap-1.5"><Target size={11} className="text-emerald" /> CHEAPEST DESIGN MEETING TARGET</div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-electric">{bestMeetingTarget.C.toFixed(1)} F · ${bestMeetingTarget.cost.toFixed(2)} · {(bestMeetingTarget.survival * 100).toFixed(1)}% survival</span>
                    <button type="button" className="btn px-2 py-1 text-[9px]" onClick={() => updateParams({ capacitance: bestMeetingTarget.C, esr: bestMeetingTarget.esr })}>APPLY</button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-coral/25 bg-coral/[0.06] px-3 py-2.5 text-[11px] text-offwhite/80">
                  No candidate reaches {(target * 100).toFixed(0)}% modelled survival. Lower the target or raise rollouts.
                </div>
              )}
            </div>
          </Panel>

          <Panel title="Selected candidate" eyebrow="CURRENT DESIGN POINT" ticks
            right={onFrontier ? <Badge color={PALETTE.emerald}>ON FRONTIER</Badge> : <Badge color={PALETTE.amber}>DOMINATED</Badge>}>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-gold/10 font-mono text-lg font-semibold text-gold">
                {selected.C.toFixed(1)}
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm font-semibold tracking-wide text-offwhite">{selected.C.toFixed(1)} F supercapacitor bank</div>
                <div className="mt-1 text-[10.5px] leading-relaxed text-muted">
                  Cost ${selected.cost.toFixed(2)} (modelled) · ESR {(selected.esr * 1000).toFixed(1)} mΩ · {selected.stored.toFixed(1)} J at 5 V
                </div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <MiniStat label="Survival probability" value={(selected.survival * 100).toFixed(1)} unit="%" color={selected.survival >= target ? PALETTE.emerald : PALETTE.amber} />
              <MiniStat label="Brownout probability" value={(selected.brownout * 100).toFixed(1)} unit="%" color={selected.brownout > params.epsilon ? PALETTE.coral : PALETTE.emerald} />
              <MiniStat label="P5 final voltage" value={selected.p5.toFixed(2)} unit="V" color={PALETTE.amber} />
              <MiniStat label="Twin C / ESR" value={`${params.capacitance.toFixed(1)} F · ${(params.esr * 1000).toFixed(0)} mΩ`} color={PALETTE.champagne} />
            </div>
            <button type="button" className="btn btn-primary mt-3 w-full" onClick={() => updateParams({ capacitance: selected.C, esr: selected.esr })}>
              <Check size={13} /> APPLY SELECTED CANDIDATE TO TWIN
            </button>
            <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-muted">
              <InfoTip term="pareto" /> Cost and reliability are modelled estimates, not quotes or field measurements. Survival comes from 96 seeded rollouts per candidate over 240 s.
            </p>
          </Panel>

          <Panel title="Frontier designs" eyebrow="NON-DOMINATED SET" ticks right={<Badge color={PALETTE.emerald}>{frontier.length}</Badge>}>
            <div className="space-y-1.5">
              {frontier.map((p) => (
                <button key={p.C} type="button" onClick={() => updateParams({ capacitance: p.C, esr: p.esr })}
                  className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[10.5px] transition-colors ${p.C === selected.C ? 'border-gold/50 bg-gold/10' : 'border-champagne/12 hover:border-champagne/35'}`}>
                  <ArrowRight size={11} className="text-gold" />
                  <span className="font-mono text-gold">{p.C.toFixed(1)} F</span>
                  <span className="font-mono text-muted">${p.cost.toFixed(2)}</span>
                  <span className="ml-auto font-mono text-electric">{(p.survival * 100).toFixed(1)}%</span>
                </button>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </motion.div>
  );
}
