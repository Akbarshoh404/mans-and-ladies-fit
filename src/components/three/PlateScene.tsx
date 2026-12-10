"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useInteraction } from "./Scene3D";
import { PointerLight, Studio, brandFont, damp, decal, fillet, lathe, mats } from "./studio";

const R = 1.5;
const T = 0.13; // half thickness at the rim
const FACE = 0.07; // half thickness of the recessed face

/** Rim text, embossed around the lip: drawn along a circle on a square canvas. */
function useRimDecal() {
  return useMemo(
    () =>
      decal("plate-rim", 1024, (ctx, s) => {
        const c = s / 2;
        const rad = (1.36 / (2 * R)) * s; // text baseline radius in px (ring UV spans 2R)
        ctx.fillStyle = "#fff";
        ctx.font = `italic 900 ${s * 0.034}px ${brandFont("accent")}`;
        ctx.textBaseline = "middle";
        const text = "MEN’S FIT · LADY FIT · TASHKENT · LIVE CROWD · ";
        const chars = [...(text + text)];
        const step = (Math.PI * 2) / chars.length;
        chars.forEach((ch, i) => {
          const a = -Math.PI / 2 + i * step;
          ctx.save();
          ctx.translate(c + Math.cos(a) * rad, c + Math.sin(a) * rad);
          ctx.rotate(a + Math.PI / 2);
          ctx.fillText(ch, -ctx.measureText(ch).width / 2, 0);
          ctx.restore();
        });
      }, "#8d8d95", 3),
    [],
  );
}

/** Weight plate whose glowing ring fills to the current occupancy (interaction.value, 0..1). */
export default function PlateScene() {
  const ix = useInteraction();
  const group = useRef<THREE.Group>(null);
  const arc = useRef<THREE.Mesh>(null);
  const shown = useRef(0);
  const lastArc = useRef(-1);
  const rim = useRimDecal();

  const m = useMemo(
    () => ({
      iron: mats.iron(),
      steel: mats.steel(),
      glow: mats.glow("#ff1a22", 3.2),
      track: new THREE.MeshStandardMaterial({ color: "#2a0507", roughness: 0.7 }),
      rim: new THREE.MeshPhysicalMaterial({ map: rim.map, normalMap: rim.normal, transparent: true, roughness: 0.5, metalness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }),
    }),
    [rim],
  );

  const geo = useMemo(
    () => ({
      // lathe axis = +y, rotated onto +z (facing the camera)
      body: lathe(
        [
          [0.3, -FACE],
          [1.22, -FACE],
          ...fillet(1.22 + 0.04, -FACE - 0.0, 0.04, Math.PI, Math.PI * 1.5, 3),
          [R - 0.04, -T],
          ...fillet(R - 0.04, -T + 0.04, 0.04, -Math.PI / 2, 0, 4),
          ...fillet(R - 0.04, T - 0.04, 0.04, 0, Math.PI / 2, 4),
          [1.26, T],
          ...fillet(1.26, FACE, 0.04, Math.PI / 2, Math.PI, 3),
          [0.66, FACE],
          [0.6, FACE + 0.06],
          [0.3, FACE + 0.06],
        ],
        160,
      ),
      hub: lathe([[0.14, -0.15], [0.3, -0.15], ...fillet(0.28, 0.17, 0.02, 0, Math.PI / 2, 3), [0.14, 0.19]], 64),
      rimFace: new THREE.RingGeometry(1.24, 1.48, 160, 1),
    }),
    [],
  );

  useFrame((_, dt) => {
    const s = ix.current;
    shown.current = damp(shown.current, Math.max(0.02, s.value), 2.5, dt);
    const a = Math.round(shown.current * 200) / 200;
    if (arc.current && a !== lastArc.current) {
      lastArc.current = a;
      arc.current.geometry.dispose();
      arc.current.geometry = new THREE.TorusGeometry(1.0, 0.045, 16, 220, Math.PI * 2 * a);
    }
    const g = group.current;
    const spin = s.step(dt, 0, 2.2);
    if (g) {
      g.rotation.y = damp(g.rotation.y, -0.55 + s.progress * 0.7 + s.px * 0.35 + spin, 3, dt);
      g.rotation.x = damp(g.rotation.x, -0.12 + s.py * 0.22, 3, dt);
    }
  });

  return (
    <>
      <Studio rimIntensity={5} envIntensity={0.7} />
      <PointerLight intensity={7} />
      <group ref={group}>
        <mesh rotation-x={Math.PI / 2} geometry={geo.body} material={m.iron} />
        <mesh rotation-x={Math.PI / 2} geometry={geo.hub} material={m.steel} />
        <mesh position-z={T + 0.002} geometry={geo.rimFace} material={m.rim} />
        {/* gauge track + fill on the recessed face (starts at 12 o'clock, runs clockwise) */}
        <mesh position-z={FACE + 0.02} material={m.track}>
          <torusGeometry args={[1.0, 0.03, 12, 160]} />
        </mesh>
        <mesh ref={arc} position-z={FACE + 0.04} rotation-z={Math.PI / 2} scale-x={-1} material={m.glow}>
          <torusGeometry args={[1.0, 0.045, 16, 220, 0.1]} />
        </mesh>
      </group>
    </>
  );
}
