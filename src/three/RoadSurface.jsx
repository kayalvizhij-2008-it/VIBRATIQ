import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { TRUCK } from './truckParts.jsx';

const fract = (x) => x - Math.floor(x);
const rand = (i) => fract(Math.sin(i * 12.9898 + 78.233) * 43758.5453);

function ScenarioProps({ scenario }) {
  const items = [-8, -4, 0, 4, 8, 12, 16, 20, 24];
  if (scenario === 'rough') {
    return (
      <group>
        {items.map((x, i) => {
          const z = (rand(i + 1) - 0.5) * 3.0;
          const s = 0.55 + rand(i + 7) * 0.8;
          return (
            <mesh key={i} position={[x + rand(i + 3) * 2, 0.035, z]} scale={[s, 0.35 + rand(i + 9) * 0.4, s * 0.8]} castShadow>
              <dodecahedronGeometry args={[0.2, 0]} />
              <meshStandardMaterial color="#352732" roughness={0.96} metalness={0.05} flatShading />
            </mesh>
          );
        })}
        {items.map((x, i) => (
          <mesh key={`c${i}`} position={[x + 1.3, 0.011, 0.9 - rand(i + 4) * 1.8]} rotation={[-Math.PI / 2, 0, rand(i) * 1.4]}>
            <planeGeometry args={[0.9, 0.04]} />
            <meshBasicMaterial color="#0A0710" transparent opacity={0.75} />
          </mesh>
        ))}
      </group>
    );
  }
  if (scenario === 'highway') {
    return (
      <group>
        {items.map((x, i) => (
          <mesh key={i} position={[x, 0.012, 0]}>
            <boxGeometry args={[0.07, 0.005, 3.9]} />
            <meshBasicMaterial color="#0B0811" transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
    );
  }
  if (scenario === 'city') {
    return (
      <group>
        {items.map((x, i) => (
          <mesh key={i} position={[x + rand(i) * 2, 0.011, (rand(i + 2) - 0.5) * 2.2]}>
            <boxGeometry args={[2.0 + rand(i + 6), 0.004, 1.1 + rand(i + 8) * 0.7]} />
            <meshStandardMaterial color="#1F182A" roughness={0.92} metalness={0.1} />
          </mesh>
        ))}
        {[-5, 3, 11, 19].map((x, i) => (
          <mesh key={`m${i}`} position={[x, 0.014, i % 2 ? 0.7 : -0.6]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.34, 0.34, 0.014, 20]} />
            <meshStandardMaterial color="#4A364F" metalness={0.85} roughness={0.45} />
          </mesh>
        ))}
      </group>
    );
  }
  if (scenario === 'pothole') {
    return (
      <group>
        {items.map((x, i) => (
          <group key={i} position={[x + rand(i + 5) * 1.2, 0.012, i % 2 ? 0.42 : -0.38]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.4, 0.4, 0.008, 24]} />
              <meshStandardMaterial color="#060409" roughness={1} metalness={0} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
              <torusGeometry args={[0.44, 0.055, 6, 24]} />
              <meshStandardMaterial color="#3A2A33" roughness={0.95} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  if (scenario === 'speedbreaker') {
    return (
      <group>
        {items.map((x, i) => (
          <group key={i} position={[x, 0, 0]}>
            <RoundedBox args={[0.5, 0.11, 3.75]} radius={0.045} smoothness={2} position={[0, 0.05, 0]} castShadow>
              <meshStandardMaterial color="#CFA98A" roughness={0.6} metalness={0.25} />
            </RoundedBox>
            {[-0.14, 0.14].map((dx) => (
              <mesh key={dx} position={[dx, 0.108, 0]}>
                <boxGeometry args={[0.08, 0.008, 3.55]} />
                <meshBasicMaterial color="#1A1320" />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    );
  }
  return null;
}

export default function RoadSurface({ liveRef, quality = 'medium' }) {
  const initialScenario = liveRef.current?.scenario || 'rough';
  const [scenario, setScenario] = useState(initialScenario);
  const scenarioRef = useRef(initialScenario);
  const dashRef = useRef();
  const propsRef = useRef();
  const shockRef = useRef();
  const shockMat = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const perRow = 16;
  const spacing = 2.4;

  useLayoutEffect(() => {
    if (!dashRef.current) return;
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < perRow; i++) {
        dummy.position.set(-8 + i * spacing, 0.016, row === 0 ? 1.84 : -1.84);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dashRef.current.setMatrixAt(row * perRow + i, dummy.matrix);
      }
    }
    dashRef.current.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  useFrame((state, dt) => {
    const live = liveRef.current;
    if (!live) return;
    if (live.scenario !== scenarioRef.current) {
      scenarioRef.current = live.scenario;
      setScenario(live.scenario);
    }
    const off = live.roadOffset % spacing;
    if (dashRef.current) {
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < perRow; i++) {
          dummy.position.set(-8 + i * spacing - off, 0.016, row === 0 ? 1.84 : -1.84);
          dummy.updateMatrix();
          dashRef.current.setMatrixAt(row * perRow + i, dummy.matrix);
        }
      }
      dashRef.current.instanceMatrix.needsUpdate = true;
    }
    if (propsRef.current) propsRef.current.position.x = -(live.roadOffset % 4);
    if (shockRef.current) {
      if (live.shock >= 0) {
        shockRef.current.visible = true;
        const s = 0.45 + live.shock * 5.4;
        shockRef.current.scale.setScalar(s);
        if (shockMat.current) shockMat.current.opacity = Math.pow(1 - live.shock, 1.4) * 0.9;
      } else {
        shockRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color="#0E0B14" roughness={0.72} metalness={0.55} envMapIntensity={0.45} />
      </mesh>
      {/* road strip */}
      <mesh position={[0, 0.0, 0]} receiveShadow>
        <boxGeometry args={[90, 0.02, 4.02]} />
        <meshStandardMaterial color="#161020" roughness={0.88} metalness={0.18} envMapIntensity={0.4} />
      </mesh>
      {/* road edges */}
      {[-1.94, 1.94].map((z) => (
        <mesh key={z} position={[0, 0.013, z]}>
          <boxGeometry args={[90, 0.004, 0.06]} />
          <meshBasicMaterial color="#CFA98A" transparent opacity={0.38} />
        </mesh>
      ))}
      {/* lane dashes (instanced, scroll with distance travelled) */}
      <instancedMesh ref={dashRef} args={[null, null, perRow * 2]} frustumCulled={false}>
        <boxGeometry args={[1.1, 0.01, 0.11]} />
        <meshBasicMaterial color="#E2D7CD" transparent opacity={0.42} />
      </instancedMesh>
      {/* scenario-specific road geometry */}
      <group ref={propsRef}>
        <ScenarioProps scenario={scenario} />
      </group>
      {/* pothole shockwave ring */}
      <mesh ref={shockRef} position={[TRUCK.AXLE_R, 0.035, 0.72]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.84, 1.0, 64]} />
        <meshBasicMaterial ref={shockMat} color="#E8A04A" transparent opacity={0} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[TRUCK.AXLE_R, 0.03, 0.72]} rotation={[-Math.PI / 2, 0, 0]} ref={(m) => { if (m) m.userData._inner = true; }}>
        <ringGeometry args={[0.5, 0.58, 48]} />
        <meshBasicMaterial color="#CFA98A" transparent opacity={0.14} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}
