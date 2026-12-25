import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { TRUCK, C } from './truckParts.jsx';
import { clamp, reserveColor, hexToRgbF } from '../engine/simulation.js';

const fract = (x) => x - Math.floor(x);
const hash = (i) => fract(Math.sin(i * 127.1 + 311.7) * 43758.5453);

function makeDotTexture() {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

/* Follow the energy: WHEEL → HARVESTER → RECTIFIER → SUPERCAP → REGULATOR → 3.3 V.
   Emission density follows harvested power; speed follows energy flow.
   Zero harvested power stops the incoming stream completely. */
export default function EnergyRivers({ liveRef, quality = 'medium', visibilityRef = null, showRivers = true }) {
  const countIn = quality === 'high' ? 110 : quality === 'low' ? 36 : 72;
  const countOut = quality === 'high' ? 48 : quality === 'low' ? 14 : 30;
  const timeRef = useRef(0);
  const outMatRef = useRef();
  const v = useMemo(() => new THREE.Vector3(), []);
  const dot = useMemo(() => makeDotTexture(), []);

  const { inGeo, outGeo, curveIn, curveOut } = useMemo(() => {
    const cIn = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.05, 0.66, 0.62),
      new THREE.Vector3(-1.8, 0.94, 0.36),
      new THREE.Vector3(-1.54, 1.08, 0.15),
      new THREE.Vector3(TRUCK.HARVESTER[0], 1.34, 0),
      new THREE.Vector3(-0.88, 1.33, 0),
      new THREE.Vector3(TRUCK.RECTIFIER[0], 1.36, 0),
      new THREE.Vector3(-0.28, 1.3, 0),
      new THREE.Vector3(-0.08, 1.36, 0),
      new THREE.Vector3(0.05, 1.65, 0),
      new THREE.Vector3(0.05, 2.12, 0),
    ], false, 'catmullrom', 0.35);
    const cOut = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 2.2, 0),
      new THREE.Vector3(0.34, 2.1, 0.04),
      new THREE.Vector3(0.56, 1.78, 0.06),
      new THREE.Vector3(0.62, 1.44, 0.04),
      new THREE.Vector3(0.84, 1.4, 0.05),
      new THREE.Vector3(1.05, 1.5, 0.06),
    ], false, 'catmullrom', 0.35);

    const gIn = new THREE.BufferGeometry();
    const posIn = new Float32Array(countIn * 3);
    const colIn = new Float32Array(countIn * 3);
    const gold = hexToRgbF(C.goldBright);
    const em = hexToRgbF(C.emerald);
    const el = hexToRgbF(C.electric);
    for (let i = 0; i < countIn; i++) {
      const u = i / countIn;
      let c;
      if (u < 0.28) c = gold;
      else if (u < 0.45) c = em;
      else c = el;
      colIn[i * 3] = c[0] * 2.0;
      colIn[i * 3 + 1] = c[1] * 2.0;
      colIn[i * 3 + 2] = c[2] * 2.0;
      posIn[i * 3 + 1] = -50;
    }
    gIn.setAttribute('position', new THREE.BufferAttribute(posIn, 3));
    gIn.setAttribute('color', new THREE.BufferAttribute(colIn, 3));
    gIn.setDrawRange(0, 0);

    const gOut = new THREE.BufferGeometry();
    const posOut = new Float32Array(countOut * 3);
    for (let i = 0; i < countOut; i++) posOut[i * 3 + 1] = -50;
    gOut.setAttribute('position', new THREE.BufferAttribute(posOut, 3));
    gOut.setDrawRange(0, 0);

    return { inGeo: gIn, outGeo: gOut, curveIn: cIn, curveOut: cOut };
  }, [countIn, countOut]);

  useEffect(() => () => {
    inGeo.dispose();
    outGeo.dispose();
    dot.dispose();
  }, [inGeo, outGeo, dot]);

  useFrame((state, dt) => {
    const live = liveRef.current;
    if (!live) return;
    timeRef.current += dt;
    const t = timeRef.current;
    const vis = visibilityRef ? clamp(visibilityRef.current, 0, 1) : 1;

    // ---------------- Incoming: mechanical → stored energy ----------------
    const hN = clamp(live.harvest / 1.5, 0, 1);
    const inActive = showRivers && vis > 0.01 ? Math.floor(countIn * hN * vis) : 0;
    const posIn = inGeo.attributes.position.array;
    const inSpeed = 0.045 + 0.24 * hN;
    for (let i = 0; i < inActive; i++) {
      const off = (i * 0.6180339887) % 1;
      const speedJit = 0.8 + 0.45 * hash(i);
      const u = (off + t * inSpeed * speedJit) % 1;
      curveIn.getPointAt(u, v);
      const lane = (hash(i + 17) - 0.5) * (u < 0.1 ? 0.34 : 0.07);
      posIn[i * 3] = v.x + Math.sin(t * 2.2 + i) * 0.012;
      posIn[i * 3 + 1] = v.y + Math.cos(t * 2.6 + i * 1.3) * 0.012;
      posIn[i * 3 + 2] = v.z + lane + Math.sin(t * 2.0 + i * 0.7) * 0.018;
    }
    inGeo.setDrawRange(0, inActive);
    inGeo.attributes.position.needsUpdate = true;

    // ---------------- Outgoing: stored energy → 3.3 V rail ----------------
    const loadN = clamp(live.load / 0.3, 0, 1);
    const outActive = showRivers && vis > 0.01 ? Math.floor(countOut * clamp(loadN * 1.05, 0.12, 1) * vis) : 0;
    const posOut = outGeo.attributes.position.array;
    const outSpeed = 0.08 + 0.24 * loadN;
    for (let i = 0; i < outActive; i++) {
      const off = (i * 0.6180339887 + 0.31) % 1;
      const u = (off + t * outSpeed * (0.85 + 0.3 * hash(i + 5))) % 1;
      curveOut.getPointAt(u, v);
      posOut[i * 3] = v.x + Math.sin(t * 2.4 + i) * 0.01;
      posOut[i * 3 + 1] = v.y + Math.cos(t * 2.1 + i * 1.1) * 0.01;
      posOut[i * 3 + 2] = v.z + (hash(i + 23) - 0.5) * 0.06;
    }
    outGeo.setDrawRange(0, outActive);
    outGeo.attributes.position.needsUpdate = true;
    if (outMatRef.current) {
      const col = reserveColor(live.V, live.brownoutRisk);
      const [r, g, b] = hexToRgbF(col);
      outMatRef.current.color.setRGB(r * 1.9, g * 1.9, b * 1.9);
    }
  });

  return (
    <group>
      <points geometry={inGeo} frustumCulled={false} renderOrder={6}>
        <pointsMaterial map={dot} size={0.13} sizeAttenuation transparent depthWrite={false}
          blending={THREE.AdditiveBlending} vertexColors toneMapped={false} opacity={0.95} />
      </points>
      <points geometry={outGeo} frustumCulled={false} renderOrder={6}>
        <pointsMaterial ref={outMatRef} map={dot} size={0.115} sizeAttenuation transparent depthWrite={false}
          blending={THREE.AdditiveBlending} color="#E6A374" toneMapped={false} opacity={0.95} />
      </points>
    </group>
  );
}
