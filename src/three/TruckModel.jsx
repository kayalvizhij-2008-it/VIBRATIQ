import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Wheel, Std, TRUCK, MOTION_SCALE, C } from './truckParts.jsx';
import { ChassisFrame, CabAssembly, SideEquipment, Fenders } from './VehicleBody.jsx';
import SuspensionAssembly from './Suspension.jsx';
import HarvesterModule from './Harvester.jsx';
import { Rectifier, SupercapacitorCore, Regulator, SensorElectronics, Cabling } from './EnergyModules.jsx';
import EnergyRivers from './EnergyRivers.jsx';
import SpatialHUD from './SpatialHUD.jsx';

const WHEELS = [
  { x: TRUCK.AXLE_F, z: 1.04 },
  { x: TRUCK.AXLE_F, z: -1.04 },
  { x: TRUCK.AXLE_R, z: 0.8 },
  { x: TRUCK.AXLE_R, z: -0.8 },
  { x: TRUCK.AXLE_R, z: 1.12 },
  { x: TRUCK.AXLE_R, z: -1.12 },
];

export default function TruckModel({
  liveRef, paramsRef, quality = 'medium', xray = false, exploded = false, selected = null,
  showLabels = true, hudMode = 'core', onSelect, showRivers = true, riverVisibilityRef = null, showHud = true,
}) {
  const chassisRef = useRef();
  useFrame((state, dt) => {
    const live = liveRef.current;
    const ch = chassisRef.current;
    if (!live || !ch) return;
    const k = Math.min(1, dt * 12);
    const travel = Math.max(-0.17, Math.min(0.17, -live.disp * MOTION_SCALE));
    const idle = live.scenario === 'idle' ? Math.sin(state.clock.elapsedTime * 52) * 0.0018 : 0;
    ch.position.y += (travel * 0.8 + idle - ch.position.y) * k;
    ch.rotation.z += (travel * 0.03 - ch.rotation.z) * k;
    ch.rotation.x = live.scenario === 'idle' ? Math.sin(state.clock.elapsedTime * 43) * 0.0011 : 0;
  });

  const isSel = (id) => selected === id;

  return (
    <group>
      {/* ------------------- Sprung mass: bounces on suspension ------------------- */}
      <group ref={chassisRef}>
        <ChassisFrame xray={xray} highlight={isSel('chassis')} />
        <CabAssembly xray={xray} highlight={isSel('cab')} />
        <SideEquipment xray={xray} />
        <Fenders xray={xray} />
        <SuspensionAssembly liveRef={liveRef} highlight={isSel('suspension')} quality={quality} />
        <HarvesterModule exploded={exploded} highlight={isSel('harvester')} liveRef={liveRef} onSelect={onSelect} />
        <Rectifier exploded={exploded} highlight={isSel('rectifier')} liveRef={liveRef} onSelect={onSelect} />
        <SupercapacitorCore highlight={isSel('supercap')} liveRef={liveRef} onSelect={onSelect} />
        <Regulator highlight={isSel('regulator')} liveRef={liveRef} onSelect={onSelect} />
        <SensorElectronics highlight={isSel('electronics')} liveRef={liveRef} onSelect={onSelect} />
        <Cabling liveRef={liveRef} xray={xray} highlight={isSel('cabling')} />
        <EnergyRivers liveRef={liveRef} quality={quality} visibilityRef={riverVisibilityRef} showRivers={showRivers} />
        {showHud && showLabels && !exploded && <SpatialHUD liveRef={liveRef} paramsRef={paramsRef} mode={hudMode} />}
      </group>

      {/* ------------------- Unsprung mass: wheels follow the road ------------------- */}
      {WHEELS.map((w, i) => (
        <Wheel key={i} x={w.x} z={w.z} liveRef={liveRef} xray={xray} quality={quality} highlight={isSel('wheels')} />
      ))}

      {/* Axles, differential and prop shaft */}
      <group onClick={(e) => { e.stopPropagation(); onSelect && onSelect('wheels'); }}>
        <mesh position={[TRUCK.AXLE_F, TRUCK.R, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.085, 2.12, 16]} />
          <Std c="#402F4C" m={0.9} r={0.4} e={isSel('wheels') ? C.emerald : undefined} ei={isSel('wheels') ? 0.4 : 0} />
        </mesh>
        <mesh position={[TRUCK.AXLE_R, TRUCK.R, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 2.32, 16]} />
          <Std c="#402F4C" m={0.9} r={0.4} e={isSel('wheels') ? C.emerald : undefined} ei={isSel('wheels') ? 0.4 : 0} />
        </mesh>
        <mesh position={[TRUCK.AXLE_R, TRUCK.R, 0]} castShadow>
          <sphereGeometry args={[0.21, 18, 14]} />
          <Std c="#2E203A" m={0.88} r={0.42} />
        </mesh>
        <mesh position={[-0.82, 0.62, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 2.36, 12]} />
          <Std c="#4B3451" m={0.9} r={0.35} />
        </mesh>
      </group>
    </group>
  );
}
