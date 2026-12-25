import React, { Component, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { PALETTE, clamp } from '../engine/simulation.js';

/* Lightweight 3D engineering panels. Each panel owns one small Canvas: no post-processing,
   low-poly meshes, fixed camera, direct reads from the shared simulation values.
   Every view is illustrative and labelled as such. */

function webglOk() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

class SceneBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div className="flex h-full items-center justify-center px-4 text-center text-[11px] text-muted">3D view unavailable. All values and charts stay active.</div>;
    return this.props.children;
  }
}

function Shell({ children, height = 220, label, note, fallback }) {
  const ok = useMemo(webglOk, []);
  if (!ok) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-champagne/15 bg-obsidian/60 px-4 text-center text-[11px] text-muted" style={{ height }}>
        {fallback || 'WebGL is not available. The 3D view is hidden; all results stay active.'}
      </div>
    );
  }
  return (
    <div className="relative overflow-hidden rounded-lg border border-champagne/12 bg-obsidian" style={{ height, minHeight: height, width: '100%' }}>
      <SceneBoundary>
        <Canvas
          style={{ width: '100%', height: '100%', display: 'block' }}
          dpr={[1, 1.5]} frameloop="always"
          camera={{ position: [0, 1.5, 5.4], fov: 40 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => { gl.setClearColor(0x000000, 0); }}
        >
          <ambientLight intensity={0.55} />
          <directionalLight position={[4, 6, 5]} intensity={2.1} color={PALETTE.gold} />
          <directionalLight position={[-5, 2, -3]} intensity={1.2} color={PALETTE.emerald} />
          {children}
        </Canvas>
      </SceneBoundary>
      {label && <div className="pointer-events-none absolute left-2.5 top-2 text-[8.5px] font-semibold uppercase tracking-[0.14em] text-champagne/80">{label}</div>}
      {note && <div className="pointer-events-none absolute bottom-2 right-2.5 font-mono text-[8.5px] text-muted">{note}</div>}
    </div>
  );
}

/* ---------------------------- 1. Road profile ---------------------------- */
function RoadBars({ data }) {
  const N = 32;
  const ref = useRef();
  const live = useRef(data); live.current = data;
  useFrame((state) => {
    if (!ref.current) return;
    const d = live.current || {};
    const amp = clamp((d.amp ?? 1) * 0.34, 0.04, 0.95);
    const freq = clamp((d.freq ?? 5) * 0.42, 0.6, 4.4);
    const t = state.clock.elapsedTime;
    ref.current.children.forEach((m, i) => {
      const x = (i / (N - 1) - 0.5) * 7.4;
      const y = Math.sin(x * freq + t * 1.7) * amp * 0.5 + Math.sin(x * freq * 2.1 - t * 1.05) * amp * 0.2;
      m.position.y = y;
      m.scale.y = 0.08 + Math.abs(y) * 0.7;
    });
  });
  return (
    <>
      <group ref={ref} rotation={[0.6, 0, 0]} position={[0, -0.2, 0]}>
        {Array.from({ length: N }, (_, i) => (
          <mesh key={i} position={[(i / (N - 1) - 0.5) * 7.4, 0, 0]}>
            <boxGeometry args={[0.16, 1, 0.42]} />
            <meshStandardMaterial color={PALETTE.emerald} emissive={PALETTE.emerald} emissiveIntensity={0.5} metalness={0.55} roughness={0.35} />
          </mesh>
        ))}
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.85, 0]}>
        <planeGeometry args={[8.6, 2.6]} />
        <meshStandardMaterial color="#2F223C" metalness={0.6} roughness={0.6} />
      </mesh>
    </>
  );
}

export function RoadScene({ data = {}, height = 220 }) {
  return (
    <Shell height={height} label="ROAD PROFILE · LIVE VIBRATION WAVE · SIMULATED" note="amplitude ← accel RMS · frequency ← dominant Hz">
      <RoadBars data={data} />
    </Shell>
  );
}

/* ---------------------------- 2. Risk outcome ---------------------------- */
const COPPER = new THREE.Color('#C9764A');
const CORAL = new THREE.Color('#E85C64');
const GOLD = new THREE.Color('#EBCFA6');

function RiskBars({ data }) {
  const N = 21;
  const group = useRef();
  const thresh = useRef();
  const live = useRef(data); live.current = data;
  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const d = live.current || {};
    const risk = clamp(d.risk ?? 0.05, 0, 1);
    const eps = clamp(d.epsilon ?? 0.05, 0.01, 0.2);
    const t = state.clock.elapsedTime;
    const shift = risk * 5.2;
    const sigma = 4.4 - risk * 2.1;
    tmp.copy(COPPER).lerp(CORAL, clamp((risk - 0.2) * 1.5, 0, 1));
    g.children.forEach((m, i) => {
      const k = i - (N - 1) / 2 - shift;
      const p = Math.exp(-(k * k) / (2 * sigma * sigma));
      const h = 0.16 + p * 2.5 * (0.94 + 0.06 * Math.sin(t * 1.3 + i * 0.4));
      m.scale.y = h;
      m.position.y = h / 2 - 0.75;
      const mat = m.material;
      mat.color.copy(i < 4 + shift ? tmp : GOLD).lerp(tmp, 0.45);
      mat.emissive.copy(mat.color);
      mat.emissiveIntensity = 0.35 + p * 0.9 + risk * 0.4;
    });
    if (thresh.current) {
      thresh.current.position.x = -3.0 + eps * 30;
    }
    g.rotation.y = Math.sin(t * 0.25) * 0.22;
  });
  return (
    <group ref={group} position={[0, -0.35, 0]}>
      {Array.from({ length: N }, (_, i) => (
        <mesh key={i} position={[(i - (N - 1) / 2) * 0.3, 0, 0]}>
          <boxGeometry args={[0.22, 1, 0.34]} />
          <meshStandardMaterial color={PALETTE.champagne} metalness={0.55} roughness={0.35} />
        </mesh>
      ))}
      <mesh ref={thresh} position={[0, 1.45, 0]}>
        <boxGeometry args={[0.05, 0.34, 2.2]} />
        <meshBasicMaterial color={PALETTE.amber} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.76, 0]}>
        <planeGeometry args={[7.6, 1.6]} />
        <meshStandardMaterial color="#2F223C" metalness={0.5} roughness={0.6} />
      </mesh>
    </group>
  );
}

export function RiskScene({ data = {}, height = 220 }) {
  return (
    <Shell height={height} label="VOLTAGE OUTCOME DISTRIBUTION · MODELLED" note="bars shift with P(brownout) · amber line marks ε">
      <RiskBars data={data} />
    </Shell>
  );
}

/* --------------------------- 3. Thermal bank ---------------------------- */
const T_COLD = new THREE.Color('#EBCFA6');
const T_MID = new THREE.Color('#E8A04A');
const T_HOT = new THREE.Color('#E85C64');

function ThermalBank({ data }) {
  const rings = useRef();
  const fill = useRef();
  const orbs = useRef();
  const live = useRef(data); live.current = data;
  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame((state, dt) => {
    const d = live.current || {};
    const temp = clamp(d.temp ?? 35, 0, 70);
    const k = temp / 70;
    tmp.copy(k < 0.5 ? T_COLD : T_MID).lerp(k < 0.5 ? T_MID : T_HOT, k < 0.5 ? k * 2 : (k - 0.5) * 2);
    const t = state.clock.elapsedTime;
    if (rings.current) {
      rings.current.children.forEach((m, i) => {
        m.rotation.z = t * (0.25 + i * 0.05) * (i % 2 ? -1 : 1);
        m.material.color.copy(tmp);
        m.material.emissive.copy(tmp);
        m.material.emissiveIntensity = 0.35 + k * 1.4 + Math.sin(t * 1.6 + i) * 0.08;
      });
    }
    if (fill.current) {
      const h = 0.25 + (1 - k * 0.55) * 1.9;
      fill.current.scale.y += (h - fill.current.scale.y) * Math.min(1, dt * 2.2);
      fill.current.material.color.copy(tmp);
      fill.current.material.emissive.copy(tmp);
      fill.current.material.emissiveIntensity = 0.25 + k * 0.9;
    }
    if (orbs.current) {
      orbs.current.children.forEach((m, i) => {
        const ph = (t * (0.18 + k * 0.45) + i / 10) % 1;
        m.position.y = -0.9 + ph * 2.1;
        m.position.x = Math.sin(i * 2.1 + t * 0.3) * (0.55 + k * 0.25);
        m.position.z = Math.cos(i * 1.7) * 0.4;
        m.scale.setScalar(1 - ph * 0.6);
        m.material.color.copy(tmp);
      });
    }
  });
  return (
    <group position={[0, -0.15, 0]} rotation={[0.12, 0, 0]}>
      {/* bank body */}
      <mesh>
        <cylinderGeometry args={[0.78, 0.78, 2.3, 24, 1, true]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.85} roughness={0.25} transparent opacity={0.22} side={THREE.DoubleSide} />
      </mesh>
      {/* inner fill column */}
      <mesh ref={fill} position={[0, -0.85, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 1, 20]} />
        <meshStandardMaterial color={PALETTE.emerald} emissive={PALETTE.emerald} emissiveIntensity={0.5} metalness={0.4} roughness={0.3} toneMapped={false} />
      </mesh>
      <group ref={rings}>
        {[-0.7, -0.2, 0.3, 0.8].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.86, 0.035, 10, 44]} />
            <meshStandardMaterial color={PALETTE.champagne} emissive={PALETTE.champagne} emissiveIntensity={0.4} metalness={0.7} roughness={0.25} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <group ref={orbs}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshBasicMaterial color={PALETTE.amber} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function ThermalScene({ data = {}, height = 220 }) {
  return (
    <Shell height={height} label="THERMAL BANK · 0–70 °C · MODELLED" note="colour and leakage glow follow ambient temperature">
      <ThermalBank data={data} />
    </Shell>
  );
}

/* --------------------------- 4. Load burst sag --------------------------- */
function BurstCore({ data }) {
  const core = useRef();
  const cells = useRef();
  const live = useRef(data); live.current = data;
  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame((state, dt) => {
    const d = live.current || {};
    const interval = Math.max(1, d.interval ?? 10);
    const duration = Math.max(0.1, d.duration ?? 1.2);
    const current = clamp(d.current ?? 0.6, 0, 1.5);
    const t = state.clock.elapsedTime;
    const inBurst = (t % interval) < duration;
    const sag = inBurst ? 0.1 + current * 0.16 : 0;
    const stress = inBurst ? clamp(current / 1.2, 0, 1) : 0.12;
    tmp.copy(COPPER).lerp(CORAL, clamp(stress * 1.15 + ((d.minV ?? 3.6) < 3.2 ? 0.4 : 0), 0, 1));
    if (core.current) {
      core.current.position.y += ((-sag) - core.current.position.y) * Math.min(1, dt * 3);
      core.current.material.color.copy(tmp);
      core.current.material.emissive.copy(tmp);
      core.current.material.emissiveIntensity = 0.3 + stress * 1.6;
    }
    if (cells.current) {
      cells.current.rotation.y = t * 0.18;
      cells.current.children.forEach((m, i) => {
        const s = 1 + (inBurst ? Math.sin(t * 9 + i) * 0.07 : Math.sin(t * 1.2 + i) * 0.025);
        m.scale.setScalar(s);
        m.material.emissiveIntensity = 0.25 + stress * 1.3 + (inBurst ? 0.35 : 0);
        m.material.color.copy(tmp);
        m.material.emissive.copy(tmp);
      });
    }
  });
  return (
    <group position={[0, -0.1, 0]} rotation={[0.25, 0, 0]}>
      <mesh ref={core}>
        <cylinderGeometry args={[0.55, 0.55, 1.5, 24]} />
        <meshStandardMaterial color={PALETTE.emerald} emissive={PALETTE.emerald} emissiveIntensity={0.6} metalness={0.7} roughness={0.25} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.72, 0.045, 12, 48]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[0, -0.98, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.72, 0.045, 12, 48]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.9} roughness={0.25} />
      </mesh>
      <group ref={cells}>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.35, Math.sin(a * 2) * 0.2, Math.sin(a) * 1.35]}>
              <boxGeometry args={[0.3, 0.46, 0.3]} />
              <meshStandardMaterial color={PALETTE.gold} emissive={PALETTE.gold} emissiveIntensity={0.3} metalness={0.85} roughness={0.25} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

export function BurstScene({ data = {}, height = 220 }) {
  return (
    <Shell height={height} label="SUPERCAPACITOR UNDER LOAD BURSTS · MODELLED" note="core sags during each pulse · ring = sensor cells">
      <BurstCore data={data} />
    </Shell>
  );
}
