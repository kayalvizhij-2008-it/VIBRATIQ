import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Std, CoilSpring, Damper, C, TRUCK } from './truckParts.jsx';
import { Label3D } from './SpatialHUD.jsx';

const BASE = TRUCK.HARVESTER; // [-1.22, 1.33, 0]

/* Base (static) exploded positions and offsets for each internal part */
const PARTS = {
  mass: { base: [0, 0.0, 0], off: [0.06, 0.36, 0.6] },
  spring: { base: [-0.16, -0.16, -0.14], off: [-0.36, 0.44, 0.3] },
  damper: { base: [0.16, -0.18, -0.14], off: [0.36, 0.16, 0.28] },
  trans: { base: [0, -0.18, 0], off: [0, -0.44, 0.56] },
  conn: { base: [0.22, -0.1, 0.2], off: [0.56, -0.08, -0.44] },
};

export default function HarvesterModule({ exploded = false, highlight = false, liveRef, onSelect }) {
  const coverRef = useRef();
  const massRef = useRef();
  const springRef = useRef();
  const damperRef = useRef();
  const transRef = useRef();
  const connRef = useRef();
  const transMat = useRef();
  const fRef = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const [x, y, z] = BASE;
  const hlE = highlight ? C.emerald : undefined;

  useFrame((state, dt) => {
    const live = liveRef.current;
    if (!live) return;
    const k = Math.min(1, dt * 6);
    fRef.current += ((exploded ? 1 : 0) - fRef.current) * k;
    const f = fRef.current;
    const setPos = (ref, p, extraY = 0) => {
      if (!ref.current) return;
      tmp.set(x + p.base[0] + p.off[0] * f, y + p.base[1] + p.off[1] * f + extraY, z + p.base[2] + p.off[2] * f);
      ref.current.position.lerp(tmp, Math.min(1, dt * 12));
    };
    if (coverRef.current) {
      tmp.set(x, y + 0.22 + 0.66 * f, z);
      coverRef.current.position.lerp(tmp, Math.min(1, dt * 10));
    }
    // moving mass responds to the modelled suspension displacement
    const bob = Math.max(-0.05, Math.min(0.05, -live.dispNorm * 0.05)) + Math.sin(state.clock.elapsedTime * (5 + live.fDom)) * 0.006 * Math.min(1, live.aRms);
    setPos(massRef, PARTS.mass, bob);
    setPos(transRef, PARTS.trans);
    setPos(springRef, PARTS.spring);
    setPos(damperRef, PARTS.damper);
    setPos(connRef, PARTS.conn);
    if (springRef.current) {
      const comp = Math.max(0.6, Math.min(1.25, 1 - bob * 1.6));
      springRef.current.scale.y = comp;
    }
    if (transMat.current) {
      const glow = Math.min(1, live.harvest / 1.5);
      transMat.current.emissiveIntensity = 0.5 + glow * 2.9 + Math.sin(state.clock.elapsedTime * 6) * 0.25 * glow;
    }
  });

  return (
    <group
      ref={(g) => { if (g) g.userData.pick = 'harvester'; }}
      onClick={(e) => { e.stopPropagation(); onSelect && onSelect('harvester'); }}
    >
      {/* ---------------- Housing base (open top) ---------------- */}
      <mesh position={[x, y - 0.21, z]} castShadow>
        <boxGeometry args={[0.6, 0.04, 0.6]} />
        <Std c="#231A2F" m={0.85} r={0.4} e={hlE} ei={highlight ? 0.3 : 0} />
      </mesh>
      {[-0.285, 0.285].map((dz) => (
        <mesh key={`z${dz}`} position={[x, y - 0.02, z + dz]} castShadow>
          <boxGeometry args={[0.6, 0.36, 0.03]} />
          <Std c="#271D33" m={0.85} r={0.38} e={hlE} ei={highlight ? 0.3 : 0} />
        </mesh>
      ))}
      {[-0.285, 0.285].map((dx) => (
        <mesh key={`x${dx}`} position={[x + dx, y - 0.02, z]} castShadow>
          <boxGeometry args={[0.03, 0.36, 0.6]} />
          <Std c="#271D33" m={0.85} r={0.38} e={hlE} ei={highlight ? 0.3 : 0} />
        </mesh>
      ))}
      {/* corner posts + mounting feet */}
      {[[-0.285, -0.285], [-0.285, 0.285], [0.285, -0.285], [0.285, 0.285]].map(([dx, dz], i) => (
        <mesh key={i} position={[x + dx, y - 0.02, z + dz]}>
          <boxGeometry args={[0.036, 0.38, 0.036]} />
          <Std c={C.gold} m={0.95} r={0.26} />
        </mesh>
      ))}
      {[-0.2, 0.2].map((dx) => (
        <mesh key={`f${dx}`} position={[x + dx, y - 0.27, z]}>
          <boxGeometry args={[0.07, 0.14, 0.56]} />
          <Std c="#3D2D49" m={0.9} r={0.42} />
        </mesh>
      ))}

      {/* ---------------- Cover (separates upward) ---------------- */}
      <group ref={coverRef} position={[x, y + 0.22, z]}>
        <RoundedBox args={[0.64, 0.055, 0.64]} radius={0.02} smoothness={2} castShadow>
          <Std c={C.body2} m={0.8} r={0.38} e={hlE} ei={highlight ? 0.3 : 0} />
        </RoundedBox>
        <mesh position={[0, 0.042, 0]}>
          <boxGeometry args={[0.48, 0.022, 0.48]} />
          <Std c={C.gold} m={0.95} r={0.25} />
        </mesh>
        {[-0.16, -0.08, 0, 0.08, 0.16].map((dz) => (
          <mesh key={dz} position={[0, 0.062, dz]}>
            <boxGeometry args={[0.44, 0.032, 0.02]} />
            <Std c={C.goldBright} m={0.95} r={0.22} />
          </mesh>
        ))}
        <mesh position={[0, 0.06, 0.21]}>
          <boxGeometry args={[0.34, 0.014, 0.035]} />
          <Std c={C.emerald} m={0.2} r={0.3} e={C.emerald} ei={2.0} tm={false} />
        </mesh>
        {[[-0.27, -0.27], [-0.27, 0.27], [0.27, -0.27], [0.27, 0.27]].map(([dx, dz], i) => (
          <mesh key={i} position={[dx, 0.035, dz]}>
            <cylinderGeometry args={[0.02, 0.02, 0.03, 8]} />
            <Std c={C.chrome} m={1} r={0.2} />
          </mesh>
        ))}
      </group>

      {/* ---------------- Transducer (bottom coil) ---------------- */}
      <group ref={transRef} position={[x, y - 0.18, z]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.155, 0.038, 12, 32]} />
          <meshStandardMaterial ref={transMat} color="#5A2E2A" metalness={0.7} roughness={0.3}
            emissive={C.emerald} emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.09, 0.022, 10, 24]} />
          <Std c={C.gold} m={0.95} r={0.28} e={C.gold} ei={0.35} />
        </mesh>
        {[-0.05, 0.05].map((dy) => (
          <mesh key={dy} position={[0, dy, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.028, 18]} />
            <Std c="#2C2038" m={0.85} r={0.4} />
          </mesh>
        ))}
      </group>

      {/* ---------------- Moving mass ---------------- */}
      <group ref={massRef} position={[x, y, z]}>
        <mesh position={[0, 0.075, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.095, 0.14, 20]} />
          <Std c={C.gold} m={0.95} r={0.24} env={1.2} />
        </mesh>
        <mesh position={[0, 0.155, 0]}>
          <cylinderGeometry args={[0.105, 0.105, 0.022, 20]} />
          <Std c={C.goldBright} m={1} r={0.2} />
        </mesh>
        <mesh position={[0, 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.112, 0.017, 8, 24]} />
          <Std c={C.goldBright} m={0.95} r={0.24} e={C.goldBright} ei={0.3} />
        </mesh>
      </group>

      {/* ---------------- Spring + rod ---------------- */}
      <group ref={springRef} position={[x - 0.16, y - 0.16, z - 0.14]}>
        <CoilSpring height={0.3} radius={0.058} turns={4.5} color={C.gold} highlight={highlight} />
        <mesh position={[0, 0.17, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.34, 8]} />
          <Std c={C.chrome} m={1} r={0.18} />
        </mesh>
      </group>

      {/* ---------------- Internal damper ---------------- */}
      <group ref={damperRef} position={[x + 0.16, y - 0.18, z - 0.14]}>
        <Damper position={[0, 0, 0]} length={0.3} highlight={highlight} />
      </group>

      {/* ---------------- Electrical connector ---------------- */}
      <group ref={connRef} position={[x + 0.22, y - 0.1, z + 0.2]}>
        {[-0.035, 0.035].map((dz) => (
          <mesh key={dz} position={[0, 0, dz]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.028, 0.028, 0.09, 12]} />
            <Std c={C.goldBright} m={0.95} r={0.25} />
          </mesh>
        ))}
        <mesh position={[0.07, 0, 0]}>
          <boxGeometry args={[0.1, 0.035, 0.14]} />
          <Std c="#1D1628" m={0.5} r={0.5} />
        </mesh>
        <mesh position={[0.06, 0.025, 0]}>
          <boxGeometry args={[0.04, 0.015, 0.04]} />
          <Std c={C.emerald} m={0.2} r={0.3} e={C.emerald} ei={2.2} tm={false} />
        </mesh>
      </group>

      {/* ---------------- Exploded view labels ---------------- */}
      {exploded && (
        <group>
          <Label3D position={[-2.0, 1.98, 0.0]} anchor={[x - 0.28, y + 0.12, 0.1]} color={C.gold} title="HOUSING" value="Mechanical housing" />
          <Label3D position={[-0.55, 2.5, 0.8]} anchor={[x + 0.06, y + 0.43, 0.6]} color={C.goldBright} title="MOVING MASS" value="0.6 kg proof mass" />
          <Label3D position={[-2.3, 2.25, 0.3]} anchor={[x - 0.52, y + 0.28, 0.16]} color={C.champagne} title="SPRING" value="Resonance tuning" />
          <Label3D position={[0.0, 1.98, 0.3]} anchor={[x + 0.5, y + 0.0, 0.14]} color={C.champagne} title="DAMPER" value="Hydraulic damper" />
          <Label3D position={[-1.95, 0.62, 0.75]} anchor={[x, y - 0.62, 0.56]} color={C.emerald} title="TRANSDUCER" value="EM coil + piezo" />
          <Label3D position={[-0.05, 2.36, 0.5]} anchor={[x + 0.42, y + 0.41, 0.3]} color={C.coral} title="RECTIFIER" value="AC → DC link" />
          <Label3D position={[-0.5, 1.08, -0.6]} anchor={[x + 0.78, y - 0.18, -0.24]} color={C.electric} title="CONNECTOR" value="IP67 output" />
        </group>
      )}
    </group>
  );
}
