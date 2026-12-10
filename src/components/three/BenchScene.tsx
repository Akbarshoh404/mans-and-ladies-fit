"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { ContactShadows, RoundedBox } from "@react-three/drei";
import { useInteraction } from "./Scene3D";
import { PointerLight, Studio, damp, fillet, knurlNormal, lathe, lerp, mats } from "./studio";
import { Athlete, BAR_BOTTOM, BAR_TOP, BAR_X_BOTTOM, BAR_X_TOP, BENCH_REPS, benchDown } from "./Athlete";

export { BENCH_REPS };

const PAD_Y = 0.476; // top of the bench pad (the athlete's back rests on it)

/** Bumper plate (axis +y) with a raised lip. */
function plateGeometry(r: number, w: number) {
  const h = w / 2;
  const lip = 0.012;
  return lathe(
    [
      [0.026, -h * 0.7],
      [r * 0.7, -h * 0.7],
      [r * 0.82, -h],
      [r - lip, -h],
      ...fillet(r - lip, -h + lip, lip, -Math.PI / 2, 0, 3),
      ...fillet(r - lip, h - lip, lip, 0, Math.PI / 2, 3),
      [r * 0.82, h],
      [r * 0.7, h * 0.7],
      [0.026, h * 0.7],
    ],
    96,
  );
}

/**
 * Bench press, driven by scroll: ix.progress 0 → 1 runs BENCH_REPS reps.
 * The athlete is a rigged human (see Athlete.tsx) posed by IK so his hands stay on the bar.
 * Drag to orbit; the pointer tilts the camera rig a little.
 */
export default function BenchScene() {
  const ix = useInteraction();
  const rig = useRef<THREE.Group>(null);
  const bar = useRef<THREE.Group>(null);
  const flash = useRef<THREE.MeshStandardMaterial>(null);
  const lastRep = useRef(0);
  const pulse = useRef(0);
  const m = useMemo(
    () => ({
      vinyl: new THREE.MeshPhysicalMaterial({ color: "#121214", roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
      steel: mats.steel(),
      frame: mats.iron(),
      red: mats.red(),
      rubber: mats.rubber(),
      chrome: mats.chrome(),
      knurl: mats.chrome(knurlNormal(30, 2)),
    }),
    [],
  );

  const geo = useMemo(
    () => ({
      big: plateGeometry(0.225, 0.065),
      mid: plateGeometry(0.2, 0.05),
      collar: lathe([[0.016, -0.03], [0.04, -0.03], ...fillet(0.04, -0.02, 0.01, -Math.PI / 2, 0, 2), ...fillet(0.04, 0.02, 0.01, 0, Math.PI / 2, 2), [0.016, 0.03]], 40),
      sleeve: new THREE.CylinderGeometry(0.025, 0.025, 0.44, 32),
    }),
    [],
  );

  // equipment casts + receives shadows (the athlete sets his own up)
  useEffect(() => {
    rig.current?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });
  }, []);

  useFrame((state, dt) => {
    const s = ix.current;
    const phase = s.progress * BENCH_REPS;
    const down = benchDown(s.progress); // 0 lockout → 1 chest → 0
    const t = state.clock.elapsedTime;

    const by = lerp(BAR_TOP, BAR_BOTTOM, down);
    const bx = lerp(BAR_X_TOP, BAR_X_BOTTOM, down);
    const strain = Math.sin(down * Math.PI);
    if (bar.current) {
      bar.current.position.set(bx, by, 0);
      bar.current.rotation.x = Math.sin(t * 9) * 0.004 * strain; // tiny shake under load
    }

    const rep = Math.floor(phase + 0.5);
    if (rep !== lastRep.current) {
      if (rep > lastRep.current) pulse.current = 1;
      lastRep.current = rep;
    }
    pulse.current = Math.max(0, pulse.current - dt * 1.8);
    if (flash.current) flash.current.emissiveIntensity = 0.6 + pulse.current * 5;

    const spin = s.step(dt, 0, 3);
    if (rig.current) {
      rig.current.rotation.y = damp(rig.current.rotation.y, -0.32 + spin + s.px * 0.18, 4, dt);
      rig.current.rotation.x = damp(rig.current.rotation.x, 0.12 + s.py * 0.05, 4, dt);
    }
  });

  return (
    <>
      <Studio rimIntensity={7} envIntensity={0.6} />
      <PointerLight intensity={6} range={[3, 1.6]} depth={3} />
      {/* warm key from above the bench, like a gym spotlight, plus a soft fill from the front */}
      <spotLight
        position={[-0.4, 4, 1.5]}
        angle={0.5}
        penumbra={0.8}
        intensity={30}
        color="#fff3ea"
        distance={10}
        decay={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-near={1.5}
        shadow-camera-far={7}
      />
      <directionalLight position={[1.5, 1.2, 3]} intensity={0.5} color="#ffe2d6" />
      <group ref={rig} position={[-0.05, -0.62, 0]} scale={1.06}>
        {/* ---------- bench ---------- */}
        <RoundedBox args={[1.12, 0.07, 0.3]} radius={0.03} smoothness={4} position={[-0.08, PAD_Y - 0.035, 0]} material={m.vinyl} />
        {/* red piping along the pad */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[-0.08, PAD_Y - 0.06, s * 0.151]} material={m.red}>
            <boxGeometry args={[1.1, 0.012, 0.004]} />
          </mesh>
        ))}
        <mesh position={[-0.08, PAD_Y - 0.085, 0]} material={m.frame}>
          <boxGeometry args={[1.0, 0.035, 0.12]} />
        </mesh>
        {[-0.5, 0.36].map((x) => (
          <group key={x} position-x={x}>
            <mesh position-y={(PAD_Y - 0.1) / 2} material={m.frame}>
              <boxGeometry args={[0.06, PAD_Y - 0.1, 0.06]} />
            </mesh>
            <mesh position-y={0.02} material={m.frame}>
              <boxGeometry args={[0.07, 0.04, 0.5]} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[0, 0.006, s * 0.24]} material={m.rubber}>
                <boxGeometry args={[0.08, 0.012, 0.06]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* ---------- rack uprights + J-hooks ---------- */}
        {[-1, 1].map((s) => (
          <group key={s} position={[-0.42, 0, s * 0.56]}>
            <mesh position-y={0.7} material={m.frame}>
              <boxGeometry args={[0.075, 1.4, 0.075]} />
            </mesh>
            {/* hole pattern */}
            {Array.from({ length: 12 }).map((_, i) => (
              <mesh key={i} position={[0.0385, 0.55 + i * 0.065, 0]} material={m.steel}>
                <boxGeometry args={[0.002, 0.018, 0.018]} />
              </mesh>
            ))}
            <mesh position={[0, 0.006, 0]} material={m.frame}>
              <boxGeometry args={[0.5, 0.012, 0.09]} />
            </mesh>
            {/* J-hook */}
            <mesh position={[0.07, BAR_TOP - 0.06, 0]} material={m.red}>
              <boxGeometry args={[0.09, 0.03, 0.06]} />
            </mesh>
            <mesh position={[0.11, BAR_TOP - 0.03, 0]} material={m.red}>
              <boxGeometry args={[0.018, 0.07, 0.06]} />
            </mesh>
            {/* top cap glows on each rep */}
            <mesh position-y={1.405}>
              <boxGeometry args={[0.078, 0.012, 0.078]} />
              <meshStandardMaterial ref={s === 1 ? flash : undefined} color="#ff1a22" emissive="#ff1a22" emissiveIntensity={0.6} toneMapped={false} />
            </mesh>
          </group>
        ))}

        {/* ---------- athlete (streams in; the equipment shows meanwhile) ---------- */}
        <Suspense fallback={null}>
          <Athlete />
        </Suspense>

        {/* ---------- barbell (moves) ---------- */}
        <group ref={bar} position={[BAR_X_TOP, BAR_TOP, 0]}>
          <group rotation-x={Math.PI / 2}>
            <mesh material={m.chrome}>
              <cylinderGeometry args={[0.014, 0.014, 1.32, 24]} />
            </mesh>
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position-y={s * 0.36} material={m.knurl}>
                  <cylinderGeometry args={[0.0145, 0.0145, 0.34, 24, 1, true]} />
                </mesh>
                <mesh position-y={s * 0.68} material={m.steel}>
                  <cylinderGeometry args={[0.03, 0.03, 0.04, 32]} />
                </mesh>
                <mesh position-y={s * 0.9} geometry={geo.sleeve} material={m.steel} />
                <mesh position-y={s * 0.735} geometry={geo.big} material={m.rubber} />
                <mesh position-y={s * 0.802} geometry={geo.big} material={m.rubber} />
                <mesh position-y={s * 0.861} geometry={geo.mid} material={m.rubber} />
                {/* red rim print on the outer faces */}
                {[[0.701, 0.2], [0.887, 0.175]].map(([y, r]) => (
                  <mesh key={y} position-y={s * y} rotation-x={Math.PI / 2} material={m.red}>
                    <torusGeometry args={[r, 0.004, 8, 96]} />
                  </mesh>
                ))}
                <mesh position-y={s * 0.92} geometry={geo.collar} material={m.red} />
              </group>
            ))}
          </group>
        </group>
      </group>
      <ContactShadows position={[0, -0.61, 0]} scale={[7, 5]} blur={2.2} far={2.4} opacity={0.65} resolution={512} color="#000000" />
    </>
  );
}
