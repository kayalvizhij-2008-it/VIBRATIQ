import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Std, C, TRUCK } from './truckParts.jsx';
import { reserveColor, hexToRgbF, clamp } from '../engine/simulation.js';

/* ------------------------------ Rectifier ------------------------------ */
export function Rectifier({ exploded = false, highlight = false, liveRef, onSelect }) {
  const grp = useRef();
  const led = useRef();
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const fRef = useRef(0);
  const [x, y, z] = TRUCK.RECTIFIER;
  const hlE = highlight ? C.emerald : undefined;
  useFrame((state, dt) => {
    if (!grp.current) return;
    fRef.current += ((exploded ? 1 : 0) - fRef.current) * Math.min(1, dt * 6);
    const f = fRef.current;
    tmp.set(x + 0.42 * f, y + 0.42 * f, z + 0.32 * f);
    grp.current.position.lerp(tmp, Math.min(1, dt * 10));
    const live = liveRef.current;
    if (led.current && live) {
      led.current.emissiveIntensity = 0.5 + 2.6 * clamp(live.harvest / 1.5, 0, 1) * (0.75 + 0.25 * Math.sin(state.clock.elapsedTime * 8));
    }
  });
  return (
    <group ref={grp} position={[x, y, z]} onClick={(e) => { e.stopPropagation(); onSelect && onSelect('rectifier'); }}>
      <RoundedBox args={[0.3, 0.24, 0.4]} radius={0.03} smoothness={2} castShadow>
        <Std c="#1D1628" m={0.8} r={0.36} e={hlE} ei={highlight ? 0.35 : 0} />
      </RoundedBox>
      {[-0.1, -0.033, 0.033, 0.1].map((dz) => (
        <mesh key={dz} position={[0, 0.135, dz]} castShadow>
          <boxGeometry args={[0.25, 0.034, 0.022]} />
          <Std c={C.gold} m={0.95} r={0.25} />
        </mesh>
      ))}
      <mesh position={[0.152, 0.02, 0.09]}>
        <boxGeometry args={[0.02, 0.035, 0.1]} />
        <meshStandardMaterial ref={led} color={C.emerald} emissive={C.emerald} emissiveIntensity={1.2} toneMapped={false} />
      </mesh>
      {[-0.17, 0.17].map((dx) => (
        <mesh key={dx} position={[dx, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, 0.08, 12]} />
          <Std c={C.goldBright} m={0.95} r={0.25} />
        </mesh>
      ))}
      {[-0.1, 0.1].map((dx) => (
        <mesh key={`p${dx}`} position={[dx, -0.22, 0]}>
          <boxGeometry args={[0.05, 0.2, 0.12]} />
          <Std c="#372843" m={0.9} r={0.42} />
        </mesh>
      ))}
      <mesh position={[0.06, 0.0, 0.205]}>
        <boxGeometry args={[0.16, 0.1, 0.01]} />
        <Std c="#30233D" m={0.6} r={0.5} />
      </mesh>
    </group>
  );
}

/* -------------------------- Supercapacitor core ------------------------ */
export function SupercapacitorCore({ highlight = false, liveRef, onSelect }) {
  const [x, y, z] = TRUCK.SUPERCAP;
  const fillRef = useRef();
  const surfRef = useRef();
  const fillMat = useRef();
  const surfMat = useRef();
  const ringRef = useRef();
  const fillSmooth = useRef(0.8);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const hlE = highlight ? C.emerald : undefined;

  useFrame((state, dt) => {
    const live = liveRef.current;
    if (!live) return;
    const k = Math.min(1, dt * 4);
    const target = clamp(Math.pow(live.V / 5, 2), 0.02, 0.99);
    fillSmooth.current += (target - fillSmooth.current) * k;
    const f = fillSmooth.current;
    if (fillRef.current) fillRef.current.scale.y = f;
    if (surfRef.current) surfRef.current.position.y = 0.1 + 0.72 * f;
    const col = reserveColor(live.V, live.brownoutRisk);
    const [r, g, b] = hexToRgbF(col);
    tmpColor.setRGB(r, g, b);
    const pulse = 0.85 + 0.15 * Math.sin(state.clock.elapsedTime * 3.2);
    if (fillMat.current) {
      fillMat.current.color.copy(tmpColor);
      fillMat.current.emissive.copy(tmpColor);
      fillMat.current.emissiveIntensity = (0.55 + 1.55 * f) * pulse;
    }
    if (surfMat.current) {
      surfMat.current.color.setRGB(Math.min(1, r * 1.6 + 0.25), Math.min(1, g * 1.6 + 0.25), Math.min(1, b * 1.6 + 0.2));
      surfMat.current.emissive.copy(tmpColor);
      surfMat.current.emissiveIntensity = 2.2 * pulse;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = state.clock.elapsedTime * 0.6;
      ringRef.current.material.emissive.copy(tmpColor);
      ringRef.current.material.color.copy(tmpColor);
    }
  });

  const fillGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.2, 0.2, 0.72, 32, 1, false);
    g.translate(0, 0.36, 0);
    return g;
  }, []);
  useEffect(() => () => fillGeo.dispose(), [fillGeo]);

  return (
    <group position={[x, y, z]} onClick={(e) => { e.stopPropagation(); onSelect && onSelect('supercap'); }}>
      {/* mounting platform */}
      <mesh position={[0, 0.01, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.64, 0.05, 0.64]} />
        <Std c="#251B31" m={0.85} r={0.4} e={hlE} ei={highlight ? 0.3 : 0} />
      </mesh>
      {[[-0.24, -0.24], [-0.24, 0.24], [0.24, -0.24], [0.24, 0.24]].map(([dx, dz], i) => (
        <mesh key={i} position={[dx, -0.17, dz]}>
          <boxGeometry args={[0.06, 0.3, 0.06]} />
          <Std c="#3E2E4A" m={0.9} r={0.4} />
        </mesh>
      ))}
      {/* bottom and top caps */}
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.29, 0.08, 32]} />
        <Std c={C.gold} m={0.95} r={0.26} env={1.2} />
      </mesh>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.065, 32]} />
        <Std c={C.gold} m={0.95} r={0.26} env={1.2} />
      </mesh>
      <mesh position={[0, 0.955, 0]}>
        <cylinderGeometry args={[0.2, 0.24, 0.05, 32]} />
        <Std c="#2C1F38" m={0.9} r={0.35} />
      </mesh>
      {/* glass enclosure */}
      <mesh position={[0, 0.48, 0]}>
        <cylinderGeometry args={[0.235, 0.235, 0.78, 36, 1, true]} />
        <meshPhysicalMaterial color="#1A1322" metalness={0.1} roughness={0.05} clearcoat={1} clearcoatRoughness={0.04}
          transparent opacity={0.2} depthWrite={false} envMapIntensity={1.9} side={THREE.DoubleSide} />
      </mesh>
      {/* dark inner liner */}
      <mesh position={[0, 0.48, 0]}>
        <cylinderGeometry args={[0.205, 0.205, 0.76, 28, 1, true]} />
        <meshStandardMaterial color="#12091A" roughness={0.7} metalness={0.2} transparent opacity={0.45} side={THREE.BackSide} />
      </mesh>
      {/* energy fill */}
      <group position={[0, 0.1, 0]}>
        <mesh ref={fillRef} geometry={fillGeo} scale={[1, 0.8, 1]}>
          <meshStandardMaterial ref={fillMat} color={C.emerald} emissive={C.emerald} emissiveIntensity={1.4} transparent opacity={0.82}
            roughness={0.2} metalness={0.1} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      {/* bright fill surface */}
      <mesh ref={surfRef} position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.198, 32]} />
        <meshStandardMaterial ref={surfMat} color={C.electric} emissive={C.emerald} emissiveIntensity={2} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {/* internal metallic rings */}
      {[0.24, 0.42, 0.6, 0.78].map((ry) => (
        <mesh key={ry} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.226, 0.011, 8, 40]} />
          <Std c={C.goldBright} m={0.95} r={0.22} e={C.gold} ei={0.25} />
        </mesh>
      ))}
      {/* electrode posts + bus bar */}
      {[-0.1, 0.1].map((dx) => (
        <group key={dx}>
          <mesh position={[dx, 1.0, 0]}>
            <cylinderGeometry args={[0.045, 0.05, 0.1, 14]} />
            <Std c={C.champagne} m={0.95} r={0.25} />
          </mesh>
          <mesh position={[dx, 1.06, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.03, 12]} />
            <Std c={C.offwhite} m={0.1} r={0.6} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[0.3, 0.025, 0.06]} />
        <Std c={C.goldBright} m={0.95} r={0.25} />
      </mesh>
      {/* highlight ring */}
      <mesh ref={ringRef} position={[0, 0.025, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.33, highlight ? 0.014 : 0.006, 8, 48]} />
        <meshStandardMaterial color={highlight ? C.emerald : C.gold} emissive={highlight ? C.emerald : C.gold}
          emissiveIntensity={highlight ? 1.6 : 0.25} toneMapped={false} transparent opacity={0.9} />
      </mesh>
    </group>
  );
}

/* ------------------------------ Regulator ------------------------------ */
export function Regulator({ highlight = false, liveRef, onSelect }) {
  const [x, y, z] = TRUCK.REGULATOR;
  const led = useRef();
  const hlE = highlight ? C.emerald : undefined;
  useFrame((state) => {
    const live = liveRef.current;
    if (!led.current || !live) return;
    const loadNorm = clamp(live.load / 0.3, 0, 1.2);
    led.current.emissiveIntensity = 0.5 + 2.2 * loadNorm * (0.7 + 0.3 * Math.sin(state.clock.elapsedTime * 5));
  });
  return (
    <group position={[x, y, z]} onClick={(e) => { e.stopPropagation(); onSelect && onSelect('regulator'); }}>
      <RoundedBox args={[0.24, 0.2, 0.34]} radius={0.03} smoothness={2} castShadow>
        <Std c="#1E1729" m={0.8} r={0.36} e={hlE} ei={highlight ? 0.35 : 0} />
      </RoundedBox>
      <mesh position={[0, 0.11, 0]}>
        <boxGeometry args={[0.2, 0.02, 0.3]} />
        <Std c={C.gold} m={0.95} r={0.25} />
      </mesh>
      {[-0.1, -0.033, 0.033, 0.1].map((dz) => (
        <mesh key={dz} position={[0, 0.135, dz]}>
          <boxGeometry args={[0.2, 0.03, 0.02]} />
          <Std c={C.goldBright} m={0.95} r={0.24} />
        </mesh>
      ))}
      <mesh position={[0.122, 0.0, 0.07]}>
        <boxGeometry args={[0.02, 0.04, 0.08]} />
        <meshStandardMaterial ref={led} color={C.electric} emissive={C.electric} emissiveIntensity={1.4} toneMapped={false} />
      </mesh>
      {[-0.13, 0.13].map((dx) => (
        <mesh key={dx} position={[dx, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.033, 0.033, 0.07, 12]} />
          <Std c={C.goldBright} m={0.95} r={0.25} />
        </mesh>
      ))}
      <mesh position={[0, -0.21, 0]}>
        <boxGeometry args={[0.08, 0.22, 0.2]} />
        <Std c="#372843" m={0.9} r={0.42} />
      </mesh>
    </group>
  );
}

/* --------------------------- Sensor electronics ------------------------ */
export function SensorElectronics({ highlight = false, liveRef, onSelect }) {
  const [x, y, z] = TRUCK.SENSOR;
  const led = useRef();
  const ant = useRef();
  const hlE = highlight ? C.emerald : undefined;
  useFrame((state) => {
    const live = liveRef.current;
    if (!live) return;
    const duty = clamp(live.duty, 0, 1);
    const blink = 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * (2 + duty * 9));
    if (led.current) led.current.emissiveIntensity = 0.3 + (1.8 + duty * 0.8) * blink;
    if (ant.current) ant.current.emissiveIntensity = 0.6 + duty * 2.2 * (0.7 + 0.3 * Math.sin(state.clock.elapsedTime * 4));
  });
  return (
    <group position={[x, y, z]} onClick={(e) => { e.stopPropagation(); onSelect && onSelect('electronics'); }}>
      <RoundedBox args={[0.28, 0.3, 0.42]} radius={0.035} smoothness={2} castShadow>
        <Std c="#1C1527" m={0.75} r={0.4} e={hlE} ei={highlight ? 0.35 : 0} />
      </RoundedBox>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[0.22, 0.025, 0.34]} />
        <Std c={C.gold} m={0.95} r={0.26} />
      </mesh>
      {[[-0.06, C.emerald], [0, C.gold], [0.06, C.amber]].map(([dz, col], i) => (
        <mesh key={i} position={[0.03, 0.178, dz]}>
          <boxGeometry args={[0.035, 0.016, 0.035]} />
          {i === 0 ? (
            <meshStandardMaterial ref={led} color={col} emissive={col} emissiveIntensity={1.5} toneMapped={false} />
          ) : (
            <Std c={col} m={0.2} r={0.3} e={col} ei={1.2} tm={false} />
          )}
        </mesh>
      ))}
      {/* antenna */}
      <mesh position={[0.06, 0.34, -0.14]}>
        <cylinderGeometry args={[0.008, 0.008, 0.34, 8]} />
        <Std c={C.chrome} m={1} r={0.2} />
      </mesh>
      <mesh position={[0.06, 0.52, -0.14]}>
        <sphereGeometry args={[0.02, 10, 10]} />
        <meshStandardMaterial ref={ant} color={C.emerald} emissive={C.emerald} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
      {[-0.08, 0.08].map((dz) => (
        <mesh key={dz} position={[-0.145, 0.0, dz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, 0.06, 12]} />
          <Std c={C.goldBright} m={0.95} r={0.25} />
        </mesh>
      ))}
      <mesh position={[0, -0.29, 0]}>
        <boxGeometry args={[0.07, 0.28, 0.2]} />
        <Std c="#372843" m={0.9} r={0.42} />
      </mesh>
    </group>
  );
}

/* ------------------------------- Cabling ------------------------------- */
const CABLES_IN = [
  { p: [[-2.05, 0.66, 0.55], [-1.82, 0.9, 0.38], [-1.55, 1.05, 0.16], [-1.3, 1.16, 0]] },
  { p: [[-0.93, 1.3, 0], [-0.78, 1.26, 0.08], [-0.62, 1.3, 0.06]] },
  { p: [[-0.39, 1.29, 0.04], [-0.24, 1.2, 0.1], [-0.08, 1.26, 0.06], [0.02, 1.34, 0]] },
];
const CABLES_OUT = [
  { p: [[0.08, 2.2, 0], [0.32, 2.08, 0.05], [0.52, 1.8, 0.08], [0.61, 1.44, 0.04]] },
  { p: [[0.74, 1.36, 0.02], [0.86, 1.4, 0.05], [1.0, 1.44, 0.08]] },
  { p: [[0.62, 1.41, -0.12], [0.86, 1.62, -0.42], [1.25, 1.72, -0.62], [1.55, 1.74, -0.66]] },
];

function buildTube(points) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, 36, 0.024, 7, false);
}

export function Cabling({ liveRef, xray = false, highlight = false }) {
  const geosIn = useMemo(() => CABLES_IN.map((c) => buildTube(c.p)), []);
  const geosOut = useMemo(() => CABLES_OUT.map((c) => buildTube(c.p)), []);
  const matIn = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2E1730', metalness: 0.4, roughness: 0.4, emissive: C.emerald, emissiveIntensity: 0.6, toneMapped: false }), []);
  const matOut = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2E1730', metalness: 0.4, roughness: 0.4, emissive: C.emerald, emissiveIntensity: 0.6, toneMapped: false }), []);
  useEffect(() => () => {
    geosIn.forEach((g) => g.dispose());
    geosOut.forEach((g) => g.dispose());
    matIn.dispose();
    matOut.dispose();
  }, [geosIn, geosOut, matIn, matOut]);

  const rgb = useMemo(() => [0, 1, 0], []);
  useFrame((state, dt) => {
    const live = liveRef.current;
    if (!live) return;
    const hNorm = clamp(live.harvest / 1.5, 0, 1);
    const lNorm = clamp(live.load / 0.3, 0, 1);
    const pulse = 0.85 + 0.15 * Math.sin(state.clock.elapsedTime * 5);
    matIn.emissiveIntensity = (0.35 + 1.9 * hNorm + (highlight ? 0.8 : 0) + (xray ? 0.5 : 0)) * pulse;
    const col = reserveColor(live.V, live.brownoutRisk);
    const [r, g, b] = col.startsWith('#') ? hexToRgbF(col) : [0.3, 0.8, 0.5];
    rgb[0] = r; rgb[1] = g; rgb[2] = b;
    matOut.color.setRGB(r * 0.25, g * 0.25, b * 0.25);
    matOut.emissive.setRGB(r, g, b);
    matOut.emissiveIntensity = (0.45 + 1.3 * lNorm + (highlight ? 0.8 : 0) + (xray ? 0.5 : 0)) * pulse;
  });

  const ends = [...CABLES_IN, ...CABLES_OUT].map((c) => c.p);
  return (
    <group onClick={(e) => { e.stopPropagation(); }}>
      {geosIn.map((g, i) => (
        <mesh key={`in${i}`} geometry={g} material={matIn} castShadow />
      ))}
      {geosOut.map((g, i) => (
        <mesh key={`out${i}`} geometry={g} material={matOut} castShadow />
      ))}
      {ends.map((pts, i) => (
        <group key={`e${i}`}>
          {[pts[0], pts[pts.length - 1]].map((p, k) => (
            <mesh key={k} position={p}>
              <sphereGeometry args={[0.036, 10, 10]} />
              <Std c={C.goldBright} m={0.95} r={0.25} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
