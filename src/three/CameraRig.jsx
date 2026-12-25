import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CAMERA_PRESETS, STORY_STAGES } from '../data/content.js';

const lerp = (a, b, t) => a + (b - a) * t;

/* Cinematic camera: preset fly-to, orbit, constrained zoom/pan, story scroll, micro-shake. */
export default function CameraRig({ preset = 'full', nonce = 0, autoRotate = true, storyRef = null, liveRef = null, parallaxRef = null, enabled = true }) {
  const controls = useRef();
  const { camera } = useThree();
  const goal = useRef(null);
  const animating = useRef(false);
  const appliedShake = useRef(new THREE.Vector3());
  const appliedParallax = useRef(new THREE.Vector3());
  const appliedFit = useRef(new THREE.Vector3());
  const pSmooth = useRef({ x: 0, y: 0 });
  const pRight = useRef(new THREE.Vector3());
  const pUp = useRef(new THREE.Vector3());
  const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const storySmooth = useRef(0);
  const started = useRef(false);

  // Fly to a new preset when requested
  useEffect(() => {
    const p = CAMERA_PRESETS[preset] || CAMERA_PRESETS.full;
    goal.current = { pos: new THREE.Vector3(...p.pos), target: new THREE.Vector3(...p.target) };
    animating.current = true;
  }, [preset, nonce]);

  // Set initial pose once controls exist
  useEffect(() => {
    if (!controls.current) return;
    const p = CAMERA_PRESETS[preset] || CAMERA_PRESETS.full;
    camera.position.set(...p.pos);
    controls.current.target.set(...p.target);
    controls.current.update();
    animating.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls.current]);

  useFrame((state, dt) => {
    const c = controls.current;
    if (!c) return;
    // undo previous micro-shake
    if (appliedShake.current.lengthSq() > 0) {
      camera.position.sub(appliedShake.current);
      appliedShake.current.set(0, 0, 0);
    }
    // undo previous cursor parallax offset
    if (appliedParallax.current.lengthSq() > 0) {
      camera.position.sub(appliedParallax.current);
      appliedParallax.current.set(0, 0, 0);
    }
    // undo previous narrow-stage framing offset
    if (appliedFit.current.lengthSq() > 0) {
      camera.position.sub(appliedFit.current);
      appliedFit.current.set(0, 0, 0);
    }

    // --------- Scroll storytelling camera ---------
    if (storyRef) {
      const raw = Math.min(STORY_STAGES.length - 0.001, Math.max(0, storyRef.current || 0));
      storySmooth.current += (raw - storySmooth.current) * Math.min(1, dt * 3.4);
      const k = storySmooth.current;
      const i = Math.floor(k);
      const f = k - i;
      const a = STORY_STAGES[i].camera;
      const b = STORY_STAGES[Math.min(STORY_STAGES.length - 1, i + 1)].camera;
      const e = f * f * (3 - 2 * f);
      camera.position.set(lerp(a.pos[0], b.pos[0], e), lerp(a.pos[1], b.pos[1], e), lerp(a.pos[2], b.pos[2], e));
      c.target.set(lerp(a.target[0], b.target[0], e), lerp(a.target[1], b.target[1], e), lerp(a.target[2], b.target[2], e));
      camera.lookAt(c.target);
      c.update();
      return;
    }

    // --------- Fly-to animation ---------
    if (animating.current && goal.current) {
      const k = 1 - Math.exp(-dt * 2.2);
      camera.position.lerp(goal.current.pos, k);
      c.target.lerp(goal.current.target, k);
      if (camera.position.distanceTo(goal.current.pos) < 0.035 && c.target.distanceTo(goal.current.target) < 0.02) {
        camera.position.copy(goal.current.pos);
        c.target.copy(goal.current.target);
        animating.current = false;
      }
    }

    // --------- Restrained micro-shake on a pothole impact ---------
    const live = liveRef?.current;
    if (live && live.shock >= 0 && live.shock < 0.28) {
      const amp = (1 - live.shock / 0.28) * 0.011;
      const t = state.clock.elapsedTime;
      appliedShake.current.set(Math.sin(t * 72) * amp, Math.cos(t * 57) * amp * 0.6, Math.sin(t * 64) * amp * 0.4);
      camera.position.add(appliedShake.current);
    }
    c.update();

    // --------- Cursor parallax: gentle, damped camera offset ---------
    if (parallaxRef && !reduced) {
      const tx = Math.max(-1, Math.min(1, parallaxRef.current?.x || 0));
      const ty = Math.max(-1, Math.min(1, parallaxRef.current?.y || 0));
      const kp = Math.min(1, dt * 2.4);
      pSmooth.current.x += (tx - pSmooth.current.x) * kp;
      pSmooth.current.y += (ty - pSmooth.current.y) * kp;
      pRight.current.set(1, 0, 0).applyQuaternion(camera.quaternion);
      pUp.current.set(0, 1, 0).applyQuaternion(camera.quaternion);
      appliedParallax.current
        .copy(pRight.current).multiplyScalar(pSmooth.current.x * 0.85)
        .addScaledVector(pUp.current, pSmooth.current.y * 0.45);
      camera.position.add(appliedParallax.current);
    }

    // --------- Pull back in narrow stages so the whole truck stays in frame ---------
    const aspect = state.size.width / Math.max(1, state.size.height);
    const fit = Math.min(1.7, Math.max(1, 1.68 / Math.max(0.2, aspect)));
    if (fit > 1.002) {
      appliedFit.current.copy(camera.position).sub(c.target).multiplyScalar(fit - 1);
      camera.position.add(appliedFit.current);
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={enabled && !storyRef}
      enableDamping
      dampingFactor={0.062}
      enablePan
      panSpeed={0.7}
      zoomSpeed={0.7}
      rotateSpeed={0.55}
      minDistance={2.0}
      maxDistance={24}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI / 2 - 0.015}
      autoRotate={!!autoRotate && !storyRef && !reduced}
      autoRotateSpeed={0.34}
      onStart={() => { animating.current = false; }}
    />
  );
}
