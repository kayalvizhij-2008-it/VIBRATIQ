import React from 'react';
import { RoundedBox } from '@react-three/drei';
import { Std, GlassMat, C, TRUCK } from './truckParts.jsx';

/* ------------------------------- Frame -------------------------------- */
export function ChassisFrame({ xray = false, highlight = false }) {
  const xs = [-3.1, -2.3, -1.5, -0.7, 0.1, 0.9, 1.6, 2.4, 3.1];
  const e = highlight ? C.emerald : undefined;
  return (
    <group>
      {[-0.46, 0.46].map((z) => (
        <mesh key={z} position={[-0.05, TRUCK.FRAME_Y, z]} castShadow receiveShadow>
          <boxGeometry args={[6.6, 0.22, 0.1]} />
          <Std c="#402F4C" m={0.9} r={0.42} op={xray ? 0.28 : undefined} e={e} ei={highlight ? 0.35 : 0} />
        </mesh>
      ))}
      {xs.map((x) => (
        <mesh key={x} position={[x, TRUCK.FRAME_Y, 0]} castShadow>
          <boxGeometry args={[0.1, 0.14, 0.9]} />
          <Std c="#352743" m={0.9} r={0.45} op={xray ? 0.25 : undefined} e={e} ei={highlight ? 0.25 : 0} />
        </mesh>
      ))}
      {/* rear cross beam + underrun bar */}
      <mesh position={[-3.32, 0.96, 0]} castShadow>
        <boxGeometry args={[0.14, 0.32, 2.2]} />
        <Std c="#2E203A" m={0.85} r={0.42} />
      </mesh>
      <mesh position={[-3.4, 0.6, 0]} castShadow>
        <boxGeometry args={[0.1, 0.16, 2.34]} />
        <Std c={C.alu} m={0.9} r={0.32} />
      </mesh>
      {[-0.86, 0.86].map((z) => (
        <mesh key={z} position={[-3.4, 1.04, z]}>
          <boxGeometry args={[0.05, 0.14, 0.34]} />
          <Std c={C.coral} m={0.2} r={0.4} e={C.coral} ei={1.5} tm={false} />
        </mesh>
      ))}
    </group>
  );
}

/* -------------------------------- Cab --------------------------------- */
export function CabAssembly({ xray = false, highlight = false, glassOp }) {
  const op = xray ? 0.09 : undefined;
  const gOp = xray ? 0.04 : glassOp;
  const e = highlight ? C.emerald : undefined;
  const ei = highlight ? 0.28 : 0;
  return (
    <group>
      {/* main cab shell */}
      <RoundedBox args={[1.72, 1.92, 2.34]} radius={0.1} smoothness={3} position={[2.58, 2.22, 0]} castShadow receiveShadow>
        <Std c={C.body} m={0.5} r={0.5} op={op} e={e} ei={ei} env={1.05} />
      </RoundedBox>
      {/* front lower fascia */}
      <mesh position={[3.44, 1.68, 0]} castShadow>
        <boxGeometry args={[0.12, 0.86, 2.16]} />
        <Std c={C.body2} m={0.55} r={0.45} op={op} e={e} ei={ei} />
      </mesh>
      {/* windshield frame + glass */}
      <mesh position={[3.43, 2.67, 0]} rotation={[0, 0, 0.075]}>
        <boxGeometry args={[0.04, 0.96, 2.12]} />
        <Std c={C.black} m={0.3} r={0.55} op={op} />
      </mesh>
      <RoundedBox args={[0.03, 0.84, 2.0]} radius={0.015} smoothness={2} position={[3.448, 2.67, 0]} rotation={[0, 0, 0.075]}>
        <GlassMat op={gOp} />
      </RoundedBox>
      {/* side windows */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[2.72, 2.56, s * 1.158]}>
            <boxGeometry args={[0.98, 0.68, 0.02]} />
            <Std c={C.black} m={0.3} r={0.55} op={op} />
          </mesh>
          <RoundedBox args={[0.88, 0.58, 0.03]} radius={0.02} smoothness={2} position={[2.72, 2.56, s * 1.17]}>
            <GlassMat op={gOp} />
          </RoundedBox>
          {/* door seams + handle */}
          {[2.1, 3.24].map((x) => (
            <mesh key={x} position={[x, 1.98, s * 1.172]}>
              <boxGeometry args={[0.014, 1.26, 0.02]} />
              <Std c="#0C0912" m={0.4} r={0.6} op={op} />
            </mesh>
          ))}
          <mesh position={[2.27, 2.1, s * 1.19]}>
            <boxGeometry args={[0.17, 0.04, 0.04]} />
            <Std c={C.chrome} m={1} r={0.2} />
          </mesh>
          {/* steps */}
          <mesh position={[2.62, 0.86, s * 1.22]}>
            <boxGeometry args={[0.74, 0.05, 0.1]} />
            <Std c="#4B3451" m={0.8} r={0.45} op={op} />
          </mesh>
          <mesh position={[2.62, 1.06, s * 1.2]}>
            <boxGeometry args={[0.74, 0.05, 0.1]} />
            <Std c="#4B3451" m={0.8} r={0.45} op={op} />
          </mesh>
        </group>
      ))}
      {/* bumper + fog lights */}
      <RoundedBox args={[0.36, 0.4, 2.42]} radius={0.06} smoothness={2} position={[3.5, 1.08, 0]} castShadow>
        <Std c="#2C1F38" m={0.86} r={0.36} op={op} e={e} ei={ei} />
      </RoundedBox>
      <mesh position={[3.52, 0.86, 0]}>
        <boxGeometry args={[0.2, 0.1, 2.3]} />
        <Std c={C.black} m={0.5} r={0.6} op={op} />
      </mesh>
      {[-0.68, 0.68].map((z) => (
        <mesh key={z} position={[3.68, 1.03, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.04, 16]} />
          <Std c="#F3E2C6" m={0.2} r={0.3} e="#F3E2C6" ei={1.4} tm={false} />
        </mesh>
      ))}
      {/* grille */}
      <mesh position={[3.505, 1.95, 0]}>
        <boxGeometry args={[0.04, 0.52, 1.54]} />
        <Std c={C.black} m={0.5} r={0.55} op={op} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[3.532, 1.74 + i * 0.105, 0]}>
          <boxGeometry args={[0.035, 0.04, 1.44]} />
          <Std c={C.chrome} m={1} r={0.18} env={1.3} />
        </mesh>
      ))}
      <mesh position={[3.555, 1.95, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.095, 0.095, 0.04, 6]} />
        <Std c={C.goldBright} m={1} r={0.2} />
      </mesh>
      {/* headlights + indicators */}
      {[-0.86, 0.86].map((z) => (
        <group key={z}>
          <mesh position={[3.5, 1.42, z]}>
            <boxGeometry args={[0.06, 0.26, 0.48]} />
            <Std c={C.black} m={0.5} r={0.5} op={op} />
          </mesh>
          <mesh position={[3.535, 1.42, z]}>
            <boxGeometry args={[0.04, 0.18, 0.38]} />
            <Std c="#F3E2C6" m={0.2} r={0.25} e="#F3E2C6" ei={2.2} tm={false} />
          </mesh>
          <mesh position={[3.535, 1.42, z > 0 ? 1.13 : -1.13]}>
            <boxGeometry args={[0.04, 0.09, 0.13]} />
            <Std c={C.amber} m={0.2} r={0.3} e={C.amber} ei={1.6} tm={false} />
          </mesh>
        </group>
      ))}
      {/* roof + air deflector + visor + markers */}
      <RoundedBox args={[1.48, 0.12, 2.18]} radius={0.05} smoothness={2} position={[2.56, 3.22, 0]} castShadow>
        <Std c={C.body2} m={0.5} r={0.5} op={op} e={e} ei={ei} />
      </RoundedBox>
      <RoundedBox args={[0.82, 0.42, 2.0]} radius={0.08} smoothness={2} position={[1.98, 3.42, 0]} rotation={[0, 0, -0.24]} castShadow>
        <Std c={C.body} m={0.5} r={0.5} op={op} e={e} ei={ei} />
      </RoundedBox>
      <mesh position={[3.5, 3.03, 0]} rotation={[0, 0, -0.16]}>
        <boxGeometry args={[0.3, 0.04, 2.1]} />
        <Std c={C.black} m={0.4} r={0.55} op={op} />
      </mesh>
      {[-0.42, 0, 0.42].map((z) => (
        <mesh key={z} position={[3.22, 3.3, z]}>
          <boxGeometry args={[0.05, 0.03, 0.12]} />
          <Std c={C.amber} m={0.2} r={0.3} e={C.amber} ei={1.3} tm={false} />
        </mesh>
      ))}
      {/* mirrors */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[3.3, 2.72, s * 1.31]}>
            <boxGeometry args={[0.045, 0.045, 0.3]} />
            <Std c={C.black} m={0.6} r={0.45} op={op} />
          </mesh>
          <mesh position={[3.26, 2.56, s * 1.45]}>
            <boxGeometry args={[0.045, 0.32, 0.045]} />
            <Std c={C.black} m={0.6} r={0.45} op={op} />
          </mesh>
          <RoundedBox args={[0.09, 0.46, 0.22]} radius={0.028} smoothness={2} position={[3.3, 2.5, s * 1.5]}>
            <Std c={C.black} m={0.55} r={0.45} op={op} />
          </RoundedBox>
          <mesh position={[3.252, 2.5, s * 1.5]}>
            <boxGeometry args={[0.012, 0.36, 0.16]} />
            <Std c={C.chrome} m={1} r={0.08} env={1.4} />
          </mesh>
        </group>
      ))}
      {/* wipers */}
      {[-0.45, 0.45].map((z) => (
        <mesh key={z} position={[3.49, 2.3, z]} rotation={[0, 0, 0.28]}>
          <boxGeometry args={[0.02, 0.03, 0.62]} />
          <Std c={C.black} m={0.5} r={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/* --------------------------- Side equipment --------------------------- */
export function SideEquipment({ xray = false }) {
  const op = xray ? 0.12 : undefined;
  return (
    <group>
      {/* fuel tanks */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0.55, 0.8, s * 1.02]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.27, 0.27, 1.05, 24, 1]} />
            <Std c="#B09FB0" m={0.92} r={0.34} env={1.15} op={op} />
          </mesh>
          {[0.25, 0.85].map((x) => (
            <mesh key={x} position={[x, 0.8, s * 1.02]}>
              <boxGeometry args={[0.05, 0.57, 0.57]} />
              <Std c="#261C32" m={0.7} r={0.5} op={op} />
            </mesh>
          ))}
          <mesh position={[0.62, 1.08, s * 1.02]}>
            <cylinderGeometry args={[0.055, 0.055, 0.05, 12]} />
            <Std c={C.gold} m={0.95} r={0.25} />
          </mesh>
        </group>
      ))}
      {/* battery box (right) */}
      <mesh position={[1.4, 0.88, 1.0]} castShadow>
        <boxGeometry args={[0.46, 0.42, 0.4]} />
        <Std c="#281E34" m={0.75} r={0.42} op={op} />
      </mesh>
      {[-0.13, 0.13].map((dx) => (
        <mesh key={dx} position={[1.4 + dx, 0.88, 1.21]}>
          <boxGeometry args={[0.05, 0.2, 0.02]} />
          <Std c={C.gold} m={0.95} r={0.28} />
        </mesh>
      ))}
      {/* air tank (left) */}
      <mesh position={[1.4, 0.84, -1.0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.62, 18]} />
        <Std c="#B09FB0" m={0.92} r={0.36} op={op} />
      </mesh>
      {/* exhaust stack */}
      <mesh position={[1.6, 2.25, 0.95]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 2.1, 16]} />
        <Std c={C.chrome} m={1} r={0.2} env={1.35} op={op} />
      </mesh>
      <mesh position={[1.6, 2.55, 0.95]}>
        <cylinderGeometry args={[0.1, 0.1, 0.9, 16, 1, true]} />
        <Std c="#3C2C48" m={0.9} r={0.45} side={2} />
      </mesh>
      <mesh position={[1.6, 3.3, 0.95]} rotation={[0.5, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.24, 14, 1, true]} />
        <Std c={C.chrome} m={1} r={0.2} />
      </mesh>
    </group>
  );
}

/* ------------------------- Fenders & mudguards ------------------------ */
export function Fenders({ xray = false }) {
  const op = xray ? 0.12 : undefined;
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[TRUCK.AXLE_F, 0.54, s * 1.03]} castShadow>
            <torusGeometry args={[0.67, 0.038, 8, 22, Math.PI]} />
            <Std c={C.body2} m={0.55} r={0.45} op={op} />
          </mesh>
          <mesh position={[TRUCK.AXLE_R, 0.55, s * 0.98]} castShadow>
            <torusGeometry args={[0.66, 0.036, 8, 22, Math.PI]} />
            <Std c={C.body2} m={0.55} r={0.45} op={op} />
          </mesh>
          <mesh position={[-2.8, 0.42, s * 0.98]} castShadow>
            <boxGeometry args={[0.04, 0.5, 0.58]} />
            <Std c={C.rubber} m={0.05} r={0.9} op={op} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
