import React, { useEffect, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import { PALETTE, storedEnergy, railStatus, reserveColor } from '../engine/simulation.js';

/* Floating 3D engineering label with a thin leader line to its anchor. */
export function Label3D({ position, anchor, color = PALETTE.gold, title, value, distance = 11 }) {
  return (
    <group>
      {anchor && <Line points={[anchor, position]} color={color} lineWidth={1} transparent opacity={0.55} />}
      <mesh position={anchor || position}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <Html position={position} center distanceFactor={distance} zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
        <div
          className="pointer-events-none select-none whitespace-nowrap rounded-md border bg-obsidian/85 px-2 py-1 font-mono shadow-xl backdrop-blur-sm"
          style={{ borderColor: `${color}66`, boxShadow: `0 0 18px -6px ${color}88` }}
        >
          <div className="text-[9px] font-semibold uppercase tracking-[0.16em]" style={{ color }}>{title}</div>
          {value && <div className="text-[11px] font-semibold text-offwhite">{value}</div>}
        </div>
      </Html>
    </group>
  );
}

function readHud(live, params) {
  if (!live) return null;
  const energy = storedEnergy(params?.capacitance ?? 2.5, live.V);
  const rail = railStatus(live.vTerm);
  return {
    harvest: live.harvest,
    V: live.V,
    energy,
    vTerm: live.vTerm,
    duty: live.duty,
    dispMm: live.disp * 1000,
    temp: params?.temperature ?? 35,
    color: reserveColor(live.V, live.brownoutRisk),
    rail,
    risk: live.brownoutRisk,
    paused: false,
  };
}

/* Attached to actual 3D coordinates of the truck modules. */
export default function SpatialHUD({ liveRef, paramsRef, mode = 'core' }) {
  const [v, setV] = useState(() => readHud(liveRef.current, paramsRef?.current));
  useEffect(() => {
    const id = setInterval(() => setV(readHud(liveRef.current, paramsRef?.current)), 160);
    return () => clearInterval(id);
  }, [liveRef, paramsRef]);
  if (!v) return null;
  const showAll = mode === 'all';
  return (
    <group>
      <Label3D position={[-2.1, 2.12, 0.82]} anchor={[-1.22, 1.64, 0.12]} color={PALETTE.gold}
        title="P = F × v" value={`${v.harvest.toFixed(2)} W harvested`} />
      <Label3D position={[-0.1, 2.92, 0.45]} anchor={[0.08, 2.22, 0]} color={v.color}
        title="Supercapacitor" value={`${v.V.toFixed(2)} V · ${v.energy.toFixed(1)} J`} />
      <Label3D position={[1.02, 1.72, 1.28]} anchor={[0.66, 1.44, 0.16]} color={v.rail.color}
        title="3.3 V rail" value={`${v.vTerm.toFixed(2)} V · ${v.rail.label}`} />
      <Label3D position={[1.62, 2.62, 1.02]} anchor={[1.12, 1.66, 0.2]} color={PALETTE.electric}
        title="Sensor duty" value={`${(v.duty * 100).toFixed(0)}% · risk ${(v.risk * 100).toFixed(0)}%`} />
      {showAll && (
        <>
          <Label3D position={[-4.1, 1.68, 1.0]} anchor={[-2.3, 0.96, 0.55]} color={PALETTE.champagne}
            title="Suspension" value={`MOTION ×30 · ${v.dispMm.toFixed(1)} mm`} />
          <Label3D position={[0.55, 3.55, 0.55]} anchor={[1.5, 3.15, 0.2]} color={PALETTE.amber}
            title="Thermal" value={`${v.temp.toFixed(0)} °C ambient`} />
        </>
      )}
    </group>
  );
}
