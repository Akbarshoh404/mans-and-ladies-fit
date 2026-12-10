"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useInteraction } from "./Scene3D";
import { ChalkDust, PointerLight, SoftShadow, Studio, brandFont, damp, decal, drawFF, fillet, lathe, mats } from "./studio";

const RX = 0.95; // bell radii (ellipsoid)
const RY = 0.85;
const CY = -0.05;
const BASE = -0.76;

function bodyGeometry() {
  const pts: [number, number][] = [[0.0005, BASE], [0.46, BASE], ...fillet(0.46, BASE + 0.06, 0.06, -Math.PI / 2, -0.35, 3)];
  const a0 = Math.asin((BASE + 0.05 - CY) / RY);
  const a1 = 1.32;
  for (let i = 0; i <= 40; i++) {
    const a = a0 + ((a1 - a0) * i) / 40;
    pts.push([Math.cos(a) * RX, CY + Math.sin(a) * RY]);
  }
  pts.push([0.16, CY + RY + 0.005], [0.0005, CY + RY + 0.01]);
  return lathe(pts, 128);
}

/** Handle: one swept tube from horn to horn, flaring into the shoulders. */
function handleGeometry() {
  const curve = new THREE.CatmullRomCurve3(
    [
      [-0.36, 0.5],
      [-0.47, 0.78],
      [-0.5, 1.08],
      [-0.4, 1.34],
      [-0.18, 1.47],
      [0, 1.49],
      [0.18, 1.47],
      [0.4, 1.34],
      [0.5, 1.08],
      [0.47, 0.78],
      [0.36, 0.5],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    "centripetal",
  );
  const g = new THREE.TubeGeometry(curve, 160, 0.11, 32, false);
  // thicken the horns near the body (real handles flare where they are cast into the bell)
  const pos = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const segs = 160;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const flare = 1 + 0.45 * Math.max(0, 1 - Math.min(t, 1 - t) / 0.16) ** 2;
    const c = curve.getPointAt(t);
    for (let j = 0; j <= 32; j++) {
      const k = i * 33 + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(flare).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** Red painted weight mark wrapping the front of the bell. */
function useMark() {
  return useMemo(
    () =>
      decal("kb-24", 512, (ctx, s) => {
        // the patch is ~1.7× wider than tall: pre-squash horizontally so glyphs keep their shape
        ctx.save();
        ctx.translate(s / 2, s / 2);
        ctx.scale(0.6, 1);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `400 ${s * 0.42}px ${brandFont("display")}`;
        ctx.fillText("24", 0, -s * 0.06);
        ctx.font = `italic 900 ${s * 0.2}px ${brandFont("accent")}`;
        ctx.fillText("KG", 0, s * 0.27);
        ctx.restore();
        drawFF(ctx, s / 2 - 34 * 1.4, s * 0.02, 1.4);
      }, "#d4121a", 3),
    [],
  );
}

/** Cast-iron kettlebell; floats, turns with scroll, leans toward the cursor. */
export default function KettlebellScene() {
  const ix = useInteraction();
  const group = useRef<THREE.Group>(null);
  const t = useRef(0);
  const mark = useMark();
  const m = useMemo(
    () => ({
      iron: mats.iron(),
      mark: new THREE.MeshPhysicalMaterial({ map: mark.map, normalMap: mark.normal, transparent: true, roughness: 0.35, clearcoat: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }),
    }),
    [mark],
  );
  const geo = useMemo(
    () => ({
      body: bodyGeometry(),
      handle: handleGeometry(),
      // ellipsoid patch hugging the bell at the front (+z), slightly proud of the surface
      mark: new THREE.SphereGeometry(1, 48, 24, Math.PI / 2 - 0.5, 1.0, Math.PI / 2 - 0.36, 0.72),
    }),
    [],
  );

  useFrame((_, dt) => {
    t.current += dt;
    const s = ix.current;
    const g = group.current;
    if (!g) return;
    const spin = s.step(dt, 0, 2.4);
    // click = a swing: the bell arcs up and rocks back like a kettlebell swing
    const swing = Math.sin(s.pulse * Math.PI * 2.5) * s.pulse;
    g.position.y = -0.3 + Math.sin(t.current * 1.4) * 0.08 + Math.sin(s.pulse * Math.PI) * 0.2;
    g.rotation.y = damp(g.rotation.y, -0.6 + s.progress * 2.2 + s.px * 0.45 + spin, 3, dt);
    g.rotation.z = damp(g.rotation.z, 0.18 - s.px * 0.18, 3, dt);
    g.rotation.x = damp(g.rotation.x, 0.1 + s.py * 0.25 + swing * 0.9, 6, dt);
  });

  return (
    <>
      <Studio rimIntensity={6} envIntensity={0.65} />
      <PointerLight intensity={7} />
      <ChalkDust count={140} radius={[1.3, 2.4]} />
      <group ref={group} position-y={-0.3}>
        <mesh geometry={geo.body} material={m.iron} />
        <mesh geometry={geo.handle} material={m.iron} />
        <mesh position-y={CY} scale={[RX + 0.004, RY + 0.004, RX + 0.004]} geometry={geo.mark} material={m.mark} />
      </group>
      <SoftShadow y={-1.05} size={2.2} stretch={1.15} opacity={0.6} />
    </>
  );
}
