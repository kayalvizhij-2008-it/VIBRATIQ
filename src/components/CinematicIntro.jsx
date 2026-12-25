import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { motion } from 'framer-motion';
import { SkipForward } from 'lucide-react';
import TruckModel from '../three/TruckModel.jsx';
import { StudioEnvironment } from '../three/TruckScene.jsx';
import { downloadFile } from '../engine/simulation.js';

const DURATION = 3.7;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const INTRO_LIVE = {
  t: 0, wheelPhase: 0.6, disp: -0.004, dispNorm: 0.35, impulse: 0, impulseAge: 9, roadOffset: 0,
  scenario: 'rough', harvest: 1.55, load: 0.28, V: 4.72, vTerm: 4.71, brownoutRisk: 0.05,
  shock: -1, fDom: 6.2, aRms: 1.5, duty: 0.95, regime: 'rough', impulseAmp: 0, regimeConf: 0.9,
  burst: 0, leak: 0.002, I: 0.07, ghost: { fixed: 4.72, hysteresis: 4.72, adaptive: 4.72 },
};

function IntroDirector({ wireRef, solidRef, progressRef, riverVisRef }) {
  const { camera } = useThree();
  const wireMats = useRef([]);
  const solidMats = useRef([]);
  const done = useRef(false);
  const target = useMemo(() => new THREE.Vector3(1.2, 1.7, 0), []);

  useEffect(() => {
    wireMats.current = [];
    solidMats.current = [];
    if (wireRef.current) {
      wireRef.current.traverse((o) => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            m.wireframe = true;
            m.transparent = true;
            m.opacity = 0.85;
            m.depthWrite = false;
            m.toneMapped = false;
            if (m.color) m.color.set('#CFA98A');
            if (m.emissive) {
              m.emissive.set('#EBCFA6');
              m.emissiveIntensity = 0.85;
            }
            m.needsUpdate = true;
            wireMats.current.push(m);
          });
          o.castShadow = false;
        }
      });
    }
    if (solidRef.current) {
      solidRef.current.traverse((o) => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (m.__introBase === undefined) m.__introBase = m.opacity;
            m.transparent = true;
            m.opacity = 0;
            m.depthWrite = false;
            m.needsUpdate = true;
            solidMats.current.push(m);
          });
          o.castShadow = false;
        }
      });
    }
  }, [wireRef, solidRef]);

  useFrame((state, dt) => {
    if (done.current) return;
    const p = clamp01(progressRef.current || 0);
    const t = p * DURATION;
    // Wireframe → solid materialisation
    const pSolid = ease(clamp01((t - 0.5) / 1.6));
    solidMats.current.forEach((m) => {
      m.opacity = (m.__introBase === undefined || m.__introBase === 1 ? 1 : m.__introBase) * pSolid;
      m.depthWrite = pSolid > 0.6;
      m.needsUpdate = false;
    });
    wireMats.current.forEach((m) => {
      m.opacity = 0.85 * (1 - pSolid);
      m.visible = pSolid < 0.995;
    });
    if (wireRef.current) wireRef.current.visible = pSolid < 0.995;
    // Energy rivers appear after the camera settles
    if (riverVisRef) riverVisRef.current = clamp01((t - 2.05) / 0.75);

    // Camera sweep: front-right → around the truck → rear suspension
    const pe = ease(p);
    const theta = 0.72 + 1.72 * pe;
    const radius = 9.6 - 4.6 * pe;
    const height = 2.3 - 0.78 * pe;
    camera.position.set(Math.cos(theta) * radius, height, Math.sin(theta) * radius);
    target.set(1.5 - 3.55 * pe, 1.75 - 0.92 * pe, 0.45 * pe);
    camera.lookAt(target);
    camera.fov = 34;
    camera.updateProjectionMatrix();
  });
  return null;
}

function IntroScene({ progressRef }) {
  const wireRef = useRef();
  const solidRef = useRef();
  const riverVisRef = useRef(0);
  return (
    <>
      <color attach="background" args={['#0E0912']} />
      <fog attach="fog" args={['#0E0912', 20, 46]} />
      <StudioEnvironment quality="medium" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]}>
        <planeGeometry args={[70, 70]} />
        <meshStandardMaterial color="#0E0B14" roughness={0.72} metalness={0.55} envMapIntensity={0.45} />
      </mesh>
      <group ref={wireRef}>
        <TruckModel liveRef={{ current: INTRO_LIVE }} paramsRef={{ current: null }} quality="medium" showHud={false} showLabels={false} showRivers={false} />
      </group>
      <group ref={solidRef}>
        <TruckModel liveRef={{ current: INTRO_LIVE }} paramsRef={{ current: null }} quality="medium" showHud={false} showLabels={false} showRivers riverVisibilityRef={riverVisRef} />
      </group>
      <IntroDirector wireRef={wireRef} solidRef={solidRef} progressRef={progressRef} riverVisRef={riverVisRef} />
    </>
  );
}

const STATUS = [
  [0.0, 'GENERATING GOLD WIREFRAME'],
  [0.2, 'MATERIALISING PBR SURFACES'],
  [0.56, 'ENERGISING HARVESTING PATHWAYS'],
  [0.86, 'ENTERING VIBRATIQ STUDIO'],
];

export default function CinematicIntro({ onDone }) {
  const progressRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const finished = useRef(false);
  const supported = useMemo(() => {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) {
      return false;
    }
  }, []);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now) => {
      const local = Math.min(1, (now - start) / 1000 / (supported ? DURATION : 1.6));
      progressRef.current = local;
      setProgress(local);
      if (local >= 1) {
        if (!finished.current) {
          finished.current = true;
          // Hold briefly so the home truck renders behind the fading intro.
          setTimeout(() => { onDone && onDone(); }, 450);
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onDone, progressRef, supported]);

  const skip = () => {
    if (finished.current) return;
    finished.current = true;
    progressRef.current = 1;
    onDone && onDone();
  };

  const status = STATUS.reduce((acc, [at, label]) => (progress >= at ? label : acc), STATUS[0][1]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] overflow-hidden bg-obsidian"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.22, 0.61, 0.36, 1] } }}
    >
      {supported ? (
        <Canvas
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
          camera={{ position: [7.4, 2.3, 6.2], fov: 34, near: 0.1, far: 120 }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.05;
          }}
        >
          <IntroScene progressRef={progressRef} />
        </Canvas>
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(34,17,38,0.9),#090C0A_70%)]" />
      )}

      {/* cinematic bars + typography */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-obsidian via-obsidian/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-obsidian via-obsidian/80 to-transparent" />

      <div className="absolute left-5 top-5 sm:left-8 sm:top-7">
        <div className="font-display text-2xl font-bold tracking-[0.22em] text-gold">VIBRATIQ</div>
        <div className="mt-1 text-[10px] uppercase tracking-[0.28em] text-muted">Chance-Constrained Energy Twin · ImpactMinds</div>
      </div>

      <div className="absolute bottom-6 left-5 right-5 sm:bottom-8 sm:left-8 sm:right-8">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-[0.24em] text-champagne/80">Cinematic introduction</div>
            <div className="mt-1 font-display text-lg font-semibold tracking-wide text-offwhite sm:text-2xl">
              FOLLOW THE ENERGY<span className="ml-2 text-emerald">·</span>
              <span className="ml-2 text-[11px] font-normal uppercase tracking-[0.2em] text-muted">modelled twin · simulated data</span>
            </div>
          </div>
          <button type="button" onClick={skip} className="btn btn-gold pointer-events-auto shrink-0" id="skip-intro">
            <SkipForward size={13} /> SKIP INTRO
          </button>
        </div>
        <div className="h-[3px] w-full overflow-hidden rounded-full bg-offwhite/10">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald via-champagne to-amber transition-[width] duration-100"
            style={{ width: `${(progress * 100).toFixed(1)}%`, boxShadow: '0 0 12px rgba(201,118,74,0.6)' }} />
        </div>
        <div className="mt-2 flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-muted">
          <span>{status}</span>
          <span className="text-gold">{(progress * 100).toFixed(0)}%</span>
        </div>
      </div>
    </motion.div>
  );
}
