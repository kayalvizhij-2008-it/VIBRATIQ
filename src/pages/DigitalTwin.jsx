import React, { useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Eye, Box, Activity, BatteryCharging, Truck, Crosshair, Layers } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { TruckStage } from '../three/TruckScene.jsx';
import { MOTION_SCALE } from '../three/truckParts.jsx';
import { Panel, SectionHeader, Badge, DataTag, Toggle, Segmented, StatusPill, MiniStat, Bar, InfoTip } from '../components/ui.jsx';
import ComponentExplorer from '../components/ComponentExplorer.jsx';
import EnergyPathway from '../components/EnergyPathway.jsx';
import { CAMERA_PRESETS, CAMERA_ORDER, findComponent } from '../data/content.js';
import { PALETTE, SCENARIOS, SCENARIO_ORDER, railStatus } from '../engine/simulation.js';

const VIEWS = [
  { id: 'exterior', label: 'Exterior', icon: <Truck size={12} /> },
  { id: 'engineering', label: 'Engineering', icon: <Eye size={12} /> },
  { id: 'suspension', label: 'Suspension', icon: <Activity size={12} /> },
  { id: 'energy', label: 'Energy', icon: <BatteryCharging size={12} /> },
  { id: 'exploded', label: 'Exploded', icon: <Box size={12} /> },
];

export default function DigitalTwin() {
  const sim = useSim();
  const { snapshot: s, derived: d, ui, params, selectedComponent } = sim;
  const { updateUi, setCameraPreset, selectComponent, setScenario } = sim;
  const comp = findComponent(selectedComponent);
  const sc = SCENARIOS[ui.scenario] || SCENARIOS.city;

  const currentView = ui.exploded ? 'exploded' : ui.xray ? (selectedComponent === 'suspension' ? 'suspension' : 'engineering') : 'exterior';

  const applyView = (id) => {
    if (id === 'exterior') {
      updateUi({ xray: false, exploded: false });
      setCameraPreset('full');
    } else if (id === 'engineering') {
      updateUi({ xray: true, exploded: false });
      setCameraPreset('full');
    } else if (id === 'suspension') {
      updateUi({ xray: true, exploded: false });
      selectComponent('suspension');
    } else if (id === 'energy') {
      updateUi({ xray: true, exploded: false });
      setCameraPreset('energy');
    } else if (id === 'exploded') {
      updateUi({ xray: true, exploded: true });
      selectComponent('harvester');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="02 · 3D DIGITAL TWIN"
        title="Anatomy of the energy twin"
        desc="A procedural heavy-duty truck with individually modelled parts. Orbit, zoom and pan the studio. Turn on X-ray to reveal the harvesting chain, explode the harvester module, or fly to any component."
        right={(
          <>
            <Toggle checked={ui.xray} onChange={(v) => updateUi({ xray: v })} label="X-Ray" color={PALETTE.emerald} />
            <Toggle checked={ui.exploded} onChange={(v) => updateUi({ exploded: v, xray: v ? true : ui.xray })} label="Exploded" color={PALETTE.gold} />
            <Toggle checked={ui.autoRotate} onChange={(v) => updateUi({ autoRotate: v })} label="Auto-orbit" color={PALETTE.champagne} />
            <DataTag kind="MODELLED" />
          </>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_370px]">
        {/* ----------------------------- Stage ----------------------------- */}
        <div className="space-y-3">
          <div className="relative">
            <TruckStage
              liveRef={sim.liveRef}
              paramsRef={sim.paramsRef}
              quality={ui.quality}
              xray={ui.xray}
              exploded={ui.exploded}
              selected={selectedComponent}
              showLabels={ui.showLabels}
              autoRotate={ui.autoRotate}
              cameraPreset={sim.camera.preset}
              cameraNonce={sim.camera.nonce}
              onSelect={selectComponent}
              onClear={sim.clearSelection}
              hudMode={ui.xray ? 'all' : 'core'}
              height={590}
            />
            <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
              <StatusPill label={ui.xray ? 'X-RAY CUTAWAY' : 'EXTERIOR VIEW'} color={ui.xray ? PALETTE.gold : PALETTE.emerald} />
              {ui.exploded && <Badge color={PALETTE.coral}>EXPLODED HARVESTER</Badge>}
              <DataTag kind="ILLUSTRATIVE" />
            </div>
            <div className="pointer-events-none absolute right-4 top-4">
              <span className="chip border-champagne/25 bg-obsidian/70 text-champagne">
                <InfoTip title="Motion multiplier" body={`Suspension displacement in 3D is multiplied by ×${MOTION_SCALE} so it is visible. The real modelled displacement is ${d.dispMm.toFixed(2)} mm.`} />
                MOTION ×{MOTION_SCALE} (ILLUSTRATIVE)
              </span>
            </div>

            {/* bottom-left: live road-condition indicator */}
            <div className="pointer-events-none absolute bottom-4 left-4 max-w-[62%]">
              <div className="rounded-lg border border-champagne/20 bg-obsidian/75 px-3 py-2 backdrop-blur">
                <div className="flex items-center gap-2">
                  <span className="label-xs">Live road condition</span>
                  <span className="chip border-transparent bg-transparent px-0 text-[10px]" style={{ color: d.regimeInfo.color }}>{d.regimeInfo.label}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex gap-1">
                    {SCENARIO_ORDER.map((id) => (
                      <span key={id} title={SCENARIOS[id].label} className="h-1.5 w-4 rounded-full transition-all" style={{ background: ui.scenario === id ? SCENARIOS[id].color : 'rgba(246,237,229,0.12)', boxShadow: ui.scenario === id ? `0 0 8px ${SCENARIOS[id].color}` : 'none' }} />
                    ))}
                  </div>
                  <span className="font-mono text-[10px] text-offwhite/80">{sc.label} · {s.aRms.toFixed(2)} m/s² · {s.fDom.toFixed(1)} Hz</span>
                </div>
                <div className="mt-1.5 w-44">
                  <Bar value={Math.min(100, (s.aRms / 2.2) * 100)} color={d.regimeInfo.color} height={4} />
                </div>
              </div>
            </div>

            {comp && (
              <div className="pointer-events-none absolute bottom-4 right-4">
                <div className="rounded-lg border px-3 py-2 text-right backdrop-blur" style={{ borderColor: `${comp.groupColor}55`, background: 'rgba(14,9,18,0.78)' }}>
                  <div className="label-xs">Selected component</div>
                  <div className="font-display text-xs font-semibold tracking-wide" style={{ color: comp.groupColor }}>{comp.name}</div>
                </div>
              </div>
            )}
          </div>

          {/* view modes + camera presets */}
          <div className="panel flex flex-wrap items-center gap-2 p-3">
            <Segmented options={VIEWS} value={currentView} onChange={applyView} />
            <div className="mx-1 hidden h-5 w-px bg-offwhite/10 sm:block" />
            <div className="flex flex-1 flex-wrap items-center gap-1.5">
              {CAMERA_ORDER.map((id) => {
                const on = sim.camera.preset === id;
                return (
                  <button key={id} type="button" onClick={() => setCameraPreset(id)}
                    className={`rounded-md border px-2 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] transition-all ${
                      on ? 'border-emerald/50 bg-emerald/15 text-electric' : 'border-champagne/12 text-muted hover:border-champagne/40 hover:text-offwhite'
                    }`}>
                    {CAMERA_PRESETS[id].label}
                  </button>
                );
              })}
              <button type="button" className="btn ml-auto px-2 py-1.5 text-[9px]" onClick={() => setCameraPreset('full')}><Crosshair size={11} /> RESET CAMERA</button>
            </div>
          </div>
        </div>

        {/* -------------------------- Right column -------------------------- */}
        <div className="space-y-4">
          <Panel title="Component explorer" eyebrow="HIERARCHY · CLICK TO INSPECT" ticks
            right={<Badge color={PALETTE.emerald}>{comp ? 'LINKED TO 3D' : 'SELECT A PART'}</Badge>}>
            <ComponentExplorer />
          </Panel>

          <Panel title="Live telemetry" eyebrow="CHASSIS-LOCAL SENSORS" right={<DataTag kind="SIMULATED" />}>
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Harvest power" value={s.harvest.toFixed(3)} unit="W" color={PALETTE.gold} />
              <MiniStat label="Supply voltage" value={s.V.toFixed(3)} unit="V" color={d.color} />
              <MiniStat label="Terminal voltage" value={s.vTerm.toFixed(3)} unit="V" color={d.rail.color} />
              <MiniStat label="Stored energy" value={d.energyJ.toFixed(1)} unit="J" color={PALETTE.emerald} />
              <MiniStat label="Susp. displacement" value={d.dispMm.toFixed(2)} unit="mm" color={PALETTE.champagne} term="disp" />
              <MiniStat label="Accel RMS" value={s.aRms.toFixed(2)} unit="m/s²" color={PALETTE.amber} term="rms" />
              <MiniStat label="Sensor duty" value={(s.duty * 100).toFixed(0)} unit="%" color={PALETTE.electric} term="duty" />
              <MiniStat label="Ambient" value={params.temperature.toFixed(0)} unit="°C" color={PALETTE.amber} />
            </div>
            <div className="mt-3 rounded-lg border border-champagne/12 bg-obsidian/40 p-2.5 text-[10px] leading-relaxed text-muted">
              <span className="font-semibold uppercase tracking-[0.14em] text-champagne/80">Rendering:</span> procedural PBR meshes · local HDR studio environment · selective bloom on energy objects only · quality {ui.quality.toUpperCase()}.
            </div>
          </Panel>
        </div>
      </div>

      {/* Energy pathway + legend */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Energy pathway explorer" eyebrow="ROAD → SUSPENSION → HARVESTER → RECTIFIER → SUPERCAPACITOR → REGULATOR → 3.3 V" ticks>
          <EnergyPathway initial={selectedComponent || 'supercap'} />
        </Panel>
        <Panel title="Studio legend" eyebrow="SUBSYSTEM COLOUR CODE" ticks>
          <div className="grid grid-cols-2 gap-2">
            {[
              ['Mechanical / suspension', PALETTE.champagne],
              ['Harvested energy / healthy rail', PALETTE.emerald],
              ['Engineering intelligence', PALETTE.gold],
              ['Elevated risk / thermal', PALETTE.amber],
              ['Brownout / critical', PALETTE.coral],
              ['Electrical flow', PALETTE.electric],
            ].map(([label, color]) => (
              <div key={label} className="flex items-center gap-2 rounded-md border border-champagne/10 bg-obsidian/40 px-2.5 py-2 text-[10.5px] text-offwhite/80">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
                {label}
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="label-xs">Quick scenario</span>
            {SCENARIO_ORDER.map((id) => (
              <button key={id} type="button" onClick={() => setScenario(id)}
                className="rounded border px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] transition-colors"
                style={{ borderColor: ui.scenario === id ? `${SCENARIOS[id].color}99` : 'rgba(207,169,138,0.14)', color: ui.scenario === id ? SCENARIOS[id].color : '#A998A8' }}>
                {SCENARIOS[id].short}
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </motion.div>
  );
}
