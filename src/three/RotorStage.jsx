import React, { Component, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { PALETTE } from '../engine/simulation.js';

/* Lightweight procedural rotary harvester for energy pages.
   One Canvas, low-poly meshes, no post-processing. Visual motion is illustrative and scaled. */

function webglOk() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

function Rotor({ liveRef, paused }) {
  const rotorRef = useRef(null);
  const glowRef = useRef(null);
  const ringRef = useRef(null);
  const phase = useRef(0);

  const blades = useMemo(() => Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2), []);
  const coils = useMemo(() => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2), []);
  const dust = useMemo(() => Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return [Math.cos(a) * (1.7 + (i % 3) * 0.22), Math.sin(a * 3) * 0.35, Math.sin(a) * (1.7 + (i % 3) * 0.22)];
  }), []);

  useFrame((state, dt) => {
    const live = liveRef?.current;
    const harvest = Math.max(0, Math.min(2.4, live?.harvest ?? 0.6));
    const vib = Math.min(1.4, live?.aRms ?? 0.4);
    if (!paused) phase.current += dt * (0.35 + Math.min(2.6, harvest * 1.15));
    const p = phase.current;

    if (rotorRef.current) {
      rotorRef.current.rotation.z = p;
      rotorRef.current.position.x = Math.sin(p * 14) * 0.012 * vib;
      rotorRef.current.position.y = Math.cos(p * 11) * 0.008 * vib;
    }
    if (glowRef.current) {
      const k = 0.25 + (harvest / 2.4) * 1.9;
      glowRef.current.emissiveIntensity = k;
      glowRef.current.color.set(harvest > 1.4 ? PALETTE.gold : PALETTE.emerald);
      glowRef.current.emissive.set(harvest > 1.4 ? PALETTE.gold : PALETTE.emerald);
    }
    if (ringRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 2.2) * 0.025 * Math.min(1.5, vib);
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group rotation={[0.42, -0.35, -0.2]}>
      {/* outer housing rings */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.05, 0.09, 16, 72]} />
        <meshStandardMaterial color="#4B3451" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh ref={ringRef} rotation={[0, 0, 0]}>
        <torusGeometry args={[1.78, 0.035, 12, 72]} />
        <meshStandardMaterial ref={glowRef} color={PALETTE.emerald} emissive={PALETTE.emerald} emissiveIntensity={0.9} metalness={0.6} roughness={0.25} toneMapped={false} />
      </mesh>
      <mesh>
        <torusGeometry args={[1.3, 0.05, 12, 64]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.95} roughness={0.28} />
      </mesh>

      {/* rotating rotor: hub, blades, copper coils */}
      <group ref={rotorRef}>
        <mesh>
          <cylinderGeometry args={[0.34, 0.34, 0.62, 28]} />
          <meshStandardMaterial color={PALETTE.champagne} metalness={0.95} roughness={0.22} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.06, 1.06, 0.16, 40]} />
          <meshStandardMaterial color="#2F223C" metalness={0.85} roughness={0.35} />
        </mesh>
        {blades.map((a) => (
          <mesh key={a} position={[Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.03]} rotation={[0, 0, a]}>
            <boxGeometry args={[0.34, 0.11, 0.34]} />
            <meshStandardMaterial color={PALETTE.emerald} metalness={0.9} roughness={0.3} />
          </mesh>
        ))}
        {coils.map((a) => (
          <mesh key={a} position={[Math.cos(a) * 1.26, Math.sin(a) * 1.26, 0]} rotation={[0, 0, a]}>
            <boxGeometry args={[0.2, 0.16, 0.3]} />
            <meshStandardMaterial color={PALETTE.gold} metalness={0.95} roughness={0.2} emissive={PALETTE.amber} emissiveIntensity={0.22} />
          </mesh>
        ))}
        {/* shaft through the rotor */}
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 3.4, 20]} />
          <meshStandardMaterial color="#6E5A6A" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[1.45, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.26, 0.26, 0.2, 24]} />
          <meshStandardMaterial color={PALETTE.champagne} metalness={0.95} roughness={0.25} />
        </mesh>
      </group>

      {/* bearing housing blocks */}
      {[-1.55, 1.55].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.4, 0.4, 0.26, 24]} />
          <meshStandardMaterial color="#3C2C48" metalness={0.8} roughness={0.4} />
        </mesh>
      ))}

      {/* dust / energy particles */}
      {dust.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.022, 6, 6]} />
          <meshBasicMaterial color={i % 3 === 0 ? PALETTE.gold : PALETTE.emerald} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

class RotorBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div className="flex h-full items-center justify-center px-4 text-center text-[11px] text-muted">3D harvester view unavailable. Charts stay active.</div>;
    return this.props.children;
  }
}

export default function RotorStage({ liveRef, paused = false, height = 240, className = '' }) {
  const ok = useMemo(webglOk, []);
  if (!ok) {
    return (
      <div className={`flex items-center justify-center rounded-lg border border-champagne/15 bg-obsidian/60 px-4 text-center text-[11px] text-muted ${className}`} style={{ height }}>
        WebGL is not available. The 3D harvester view is hidden, all results stay active.
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden rounded-lg border border-champagne/12 bg-obsidian ${className}`} style={{ height }}>
      <RotorBoundary>
        <Canvas dpr={[1, 1.5]} camera={{ position: [3.6, 2.6, 4.6], fov: 38 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[4, 6, 5]} intensity={2.2} color={PALETTE.gold} />
          <directionalLight position={[-5, 2, -3]} intensity={1.3} color={PALETTE.emerald} />
          <pointLight position={[0, 0, 2.2]} intensity={4} distance={6} decay={2} color={PALETTE.gold} />
          <Rotor liveRef={liveRef} paused={paused} />
          <OrbitControls enablePan={false} enableZoom minDistance={3.4} maxDistance={8} autoRotate autoRotateSpeed={0.5} dampingFactor={0.08} />
        </Canvas>
      </RotorBoundary>
      <div className="pointer-events-none absolute left-2.5 top-2 text-[8.5px] font-semibold uppercase tracking-[0.14em] text-champagne/80">ROTARY HARVESTER · ILLUSTRATIVE MOTION ×30</div>
      <div className="pointer-events-none absolute bottom-2 right-2.5 font-mono text-[8.5px] text-muted">drag to rotate · scroll to zoom</div>
    </div>
  );
}
