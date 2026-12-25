import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/* Shared truck dimensions. 1 unit = 1 m. Truck faces +X. */
export const TRUCK = {
  R: 0.52,
  W: 0.3,
  AXLE_F: 2.45,
  AXLE_R: -2.05,
  FRAME_Y: 1.02,
  CAB_X: 2.58,
  HARVESTER: [-1.22, 1.33, 0],
  RECTIFIER: [-0.55, 1.33, 0],
  SUPERCAP: [0.05, 1.3, 0],
  REGULATOR: [0.62, 1.33, 0],
  SENSOR: [1.05, 1.42, 0],
  WHEEL_REAR_R: [-2.05, 0.52, 0.8],
};

/* Illustrative visual exaggeration for suspension motion. Shown in the HUD. */
export const MOTION_SCALE = 30;

export const C = {
  body: '#181222',
  body2: '#20182B',
  black: '#0D0A13',
  dark: '#251B31',
  steel: '#5F4964',
  chrome: '#D3C4D3',
  alu: '#B7A6B7',
  gold: '#CFA98A',
  goldBright: '#EBCFA6',
  champagne: '#CFA98A',
  offwhite: '#F6EDE5',
  emerald: '#C9764A',
  electric: '#E6A374',
  amber: '#E8A04A',
  coral: '#E85C64',
  rubber: '#0F0C15',
};

/* PBR material helper. `op` makes the material translucent (x-ray for exteriors). */
export function Std({ c = C.body, m = 0.65, r = 0.38, op, e, ei = 0, env = 1, tm = true, side, flat, innerRef, wire }) {
  const transparent = op !== undefined;
  return (
    <meshStandardMaterial
      ref={innerRef}
      color={c}
      metalness={m}
      roughness={r}
      emissive={e || '#000000'}
      emissiveIntensity={ei}
      transparent={transparent}
      opacity={transparent ? op : 1}
      depthWrite={!transparent}
      envMapIntensity={env}
      toneMapped={tm}
      flatShading={!!flat}
      side={side}
      wireframe={!!wire}
    />
  );
}

export function GlassMat({ op = 0.62, clearcoat = 1 }) {
  return (
    <meshPhysicalMaterial
      color="#1A1322"
      metalness={0.15}
      roughness={0.06}
      clearcoat={clearcoat}
      clearcoatRoughness={0.04}
      transparent
      opacity={op}
      depthWrite={false}
      envMapIntensity={1.9}
    />
  );
}

/* ----------------------------- Wheel ---------------------------------- */
export function Wheel({ x, z, liveRef, xray = false, quality = 'medium', highlight = false }) {
  const posRef = useRef();
  const spinRef = useRef();
  const treadRef = useRef();
  const spokeRef = useRef();
  const lugRef = useRef();
  const R = TRUCK.R;
  const W = TRUCK.W;
  const treads = quality === 'high' ? 32 : quality === 'low' ? 18 : 26;
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    if (treadRef.current) {
      for (let i = 0; i < treads; i++) {
        const a = (i / treads) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * (R - 0.02), Math.sin(a) * (R - 0.02), 0);
        dummy.rotation.set(0, 0, a - Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        treadRef.current.setMatrixAt(i, dummy.matrix);
      }
      treadRef.current.instanceMatrix.needsUpdate = true;
    }
    if (spokeRef.current) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 0.185, Math.sin(a) * 0.185, 0);
        dummy.rotation.set(0, 0, a);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        spokeRef.current.setMatrixAt(i, dummy.matrix);
      }
      spokeRef.current.instanceMatrix.needsUpdate = true;
    }
    if (lugRef.current) {
      let n = 0;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          dummy.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, s * W * 0.4);
          dummy.rotation.set(Math.PI / 2, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          lugRef.current.setMatrixAt(n++, dummy.matrix);
        }
      }
      lugRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [treads, dummy, R, W]);

  useFrame((state, dt) => {
    const live = liveRef.current;
    if (!live) return;
    if (spinRef.current) spinRef.current.rotation.z = -live.wheelPhase;
    if (posRef.current) {
      const travel = Math.max(-0.17, Math.min(0.17, -live.disp * MOTION_SCALE));
      const bump = live.impulseAge < 1.2 ? Math.max(-0.05, Math.min(0.05, live.impulse * 0.012)) : 0;
      const road = live.roadOffset > 0.2 ? Math.sin(live.roadOffset * 2.3 + x * 0.4 + z * 0.25) * 0.007 : 0;
      const targetY = R + bump + road - (x < 0 ? travel * 0.3 : travel * 0.15);
      posRef.current.position.y += (targetY - posRef.current.position.y) * Math.min(1, dt * 14);
    }
  });

  const op = xray ? 0.1 : undefined;
  const hlE = highlight ? C.emerald : undefined;

  return (
    <group ref={posRef} position={[x, R, z]}>
      <group ref={spinRef}>
        {/* tire carcass */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[R - 0.035, R - 0.035, W, 36, 1]} />
          <Std c={C.rubber} m={0.03} r={0.93} op={op} e={hlE} ei={highlight ? 0.2 : 0} />
        </mesh>
        {/* sidewalls */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 0, s * (W / 2 - 0.015)]} castShadow>
            <torusGeometry args={[R - 0.08, 0.062, 10, 32]} />
            <Std c="#100C16" m={0.03} r={0.95} op={op} />
          </mesh>
        ))}
        {/* instanced tread blocks */}
        <instancedMesh ref={treadRef} args={[null, null, treads]} castShadow frustumCulled={false}>
          <boxGeometry args={[0.095, 0.032, W * 0.94]} />
          <Std c="#0B0811" m={0.02} r={0.98} op={op} />
        </instancedMesh>
        {/* rim barrel */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[R * 0.6, R * 0.6, W * 0.74, 28, 1]} />
          <Std c="#C8B8C8" m={1} r={0.3} env={1.25} op={xray ? 0.2 : undefined} e={hlE} ei={highlight ? 0.25 : 0} />
        </mesh>
        {/* rim dishes */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 0, s * W * 0.36]} rotation={[s * (Math.PI / 2), 0, 0]}>
            <cylinderGeometry args={[R * 0.52, R * 0.56, 0.03, 24]} />
            <Std c="#352743" m={0.85} r={0.36} />
          </mesh>
        ))}
        {/* gold spokes */}
        <instancedMesh ref={spokeRef} args={[null, null, 8]} castShadow frustumCulled={false}>
          <boxGeometry args={[0.2, 0.052, 0.05]} />
          <Std c={C.gold} m={0.95} r={0.26} env={1.15} />
        </instancedMesh>
        {/* hub + lug nuts */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.105, 0.115, W * 0.86, 18]} />
          <Std c={C.goldBright} m={0.95} r={0.22} />
        </mesh>
        <instancedMesh ref={lugRef} args={[null, null, 12]} frustumCulled={false}>
          <cylinderGeometry args={[0.018, 0.018, 0.06, 8]} />
          <Std c="#E3D8CE" m={1} r={0.2} />
        </instancedMesh>
      </group>
    </group>
  );
}

/* --------------------------- Coil spring ------------------------------ */
export function CoilSpring({ height = 0.4, radius = 0.085, turns = 5, color = C.gold, groupRef, highlight = false, wire = false }) {
  const geo = useMemo(() => {
    const pts = [];
    const N = 90;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const a = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, t * height, Math.sin(a) * radius));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 110, 0.019, 6, false);
  }, [height, radius, turns]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group ref={groupRef}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial
          color={color}
          metalness={0.95}
          roughness={0.28}
          envMapIntensity={1.25}
          emissive={highlight ? C.emerald : color}
          emissiveIntensity={highlight ? 0.5 : 0.06}
        />
      </mesh>
    </group>
  );
}

/* --------------------------- Leaf spring ------------------------------ */
export function LeafSpring({ x = TRUCK.AXLE_R, z = 0.5, span = 1.32, yTop = 1.0, yLow = 0.56, leaves = 3, color = C.gold, highlight = false }) {
  const geos = useMemo(() => {
    return Array.from({ length: leaves }).map((_, i) => {
      const s = span - i * 0.2;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x - s / 2, yTop - i * 0.036, z),
        new THREE.Vector3(x, yLow - i * 0.012, z),
        new THREE.Vector3(x + s / 2, yTop - i * 0.036, z)
      );
      return new THREE.TubeGeometry(curve, 20, 0.027 - i * 0.005, 6, false);
    });
  }, [x, z, span, yTop, yLow, leaves]);
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <meshStandardMaterial color={color} metalness={0.92} roughness={0.3} envMapIntensity={1.2}
            emissive={highlight ? C.emerald : '#000000'} emissiveIntensity={highlight ? 0.45 : 0} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------ Damper -------------------------------- */
export function Damper({ position = [0, 0.58, 0], length = 0.44, groupRef, highlight = false, scaleY = null }) {
  return (
    <group ref={groupRef} position={position}>
      <mesh position={[0, length * 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, length * 0.52, 14]} />
        <Std c="#2E203A" m={0.9} r={0.35} e={highlight ? C.emerald : undefined} ei={highlight ? 0.45 : 0} />
      </mesh>
      <mesh position={[0, length * 0.74, 0]} castShadow>
        <cylinderGeometry args={[0.021, 0.021, length * 0.58, 10]} />
        <Std c="#DFD2DD" m={1} r={0.14} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.046, 0.018, 8, 16]} />
        <Std c={C.gold} m={0.92} r={0.3} />
      </mesh>
      <mesh position={[0, length * 0.56, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.036, 14]} />
        <Std c={C.gold} m={0.95} r={0.25} />
      </mesh>
    </group>
  );
}
