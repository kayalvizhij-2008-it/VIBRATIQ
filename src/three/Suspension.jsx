import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CoilSpring, LeafSpring, Damper, TRUCK, MOTION_SCALE, C } from './truckParts.jsx';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* Physics-driven suspension visuals: coil compression, damper stroke, leaf spring packs. */
export default function SuspensionAssembly({ liveRef, highlight = false, quality = 'medium' }) {
  const coils = useRef([]);
  const dampers = useRef([]);

  useFrame((state, dt) => {
    const live = liveRef.current;
    if (!live) return;
    const travel = clamp(-live.disp * MOTION_SCALE, -0.17, 0.17);
    const k = Math.min(1, dt * 14);
    const coilTarget = clamp(1 + travel * 1.35, 0.62, 1.32);
    const damperTarget = clamp(1 + travel * 0.95, 0.74, 1.24);
    coils.current.forEach((g) => {
      if (g) g.scale.y += (coilTarget - g.scale.y) * k;
    });
    dampers.current.forEach((g) => {
      if (g) g.scale.y += (damperTarget - g.scale.y) * k;
    });
  });

  let ci = 0;
  let di = 0;
  const setCoil = (i) => (g) => { coils.current[i] = g; };
  const setDamper = (i) => (g) => { dampers.current[i] = g; };

  return (
    <group>
      {/* Rear axle coil springs */}
      {[-1, 1].map((s, i) => (
        <group key={`rc${s}`} position={[TRUCK.AXLE_R, 0.58, s * 0.74]}>
          <CoilSpring height={0.42} radius={0.085} turns={5} color={C.gold} highlight={highlight} groupRef={setCoil(ci++)} />
        </group>
      ))}
      {/* Front axle coil springs */}
      {[-1, 1].map((s) => (
        <group key={`fc${s}`} position={[TRUCK.AXLE_F, 0.62, s * 0.72]}>
          <CoilSpring height={0.38} radius={0.08} turns={4.5} color={C.gold} highlight={highlight} groupRef={setCoil(ci++)} />
        </group>
      ))}
      {/* Rear dampers */}
      {[-1, 1].map((s) => (
        <Damper key={`rd${s}`} position={[-1.78, 0.58, s * 0.6]} length={0.44} highlight={highlight} groupRef={setDamper(di++)} />
      ))}
      {/* Front dampers */}
      {[-1, 1].map((s) => (
        <Damper key={`fd${s}`} position={[2.72, 0.62, s * 0.62]} length={0.4} highlight={highlight} groupRef={setDamper(di++)} />
      ))}
      {/* Leaf spring packs on the rear axle */}
      {[-1, 1].map((s) => (
        <LeafSpring key={`ls${s}`} x={TRUCK.AXLE_R} z={s * 0.52} span={1.32} yTop={1.0} yLow={0.56} leaves={3} highlight={highlight} />
      ))}
      {/* Axle U-bolts and spring seats */}
      {[-1, 1].map((s) => (
        <group key={`seat${s}`}>
          <mesh position={[TRUCK.AXLE_R, 0.625, s * 0.52]} castShadow>
            <boxGeometry args={[0.24, 0.07, 0.2]} />
            <meshStandardMaterial color={C.gold} metalness={0.95} roughness={0.26} emissive={highlight ? C.emerald : '#000000'} emissiveIntensity={highlight ? 0.45 : 0} />
          </mesh>
          <mesh position={[TRUCK.AXLE_R, 0.72, s * 0.52]}>
            <cylinderGeometry args={[0.1, 0.1, 0.14, 14]} />
            <meshStandardMaterial color="#2F223C" metalness={0.9} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
