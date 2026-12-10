"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useInteraction } from "./Scene3D";
import { ChalkDust, PointerLight, SoftShadow, Studio, damp, fillet, ironRoughness, knurlNormal, lathe, mats, rubberNormal } from "./studio";

/* Proportions follow the Figma cover render: big chamfered hex heads, short thick handle. */
const R = 0.74; // hex circumradius
const DEPTH = 0.6; // straight part of the head; the chamfer adds 2 × CH
const CH = 0.085; // chamfer size on both faces
const HALF_GRIP = 0.5; // half length of the knurled zone
const BAND = 0.05; // smooth chrome band between knurl and collars
const C1 = 0.06; // first collar step
const C2 = 0.05; // second collar step (against the head)
const INNER = HALF_GRIP + BAND + C1 + C2; // inner face of a head
const HEAD_X = INNER + CH + DEPTH / 2; // head centre
const HANDLE_R = 0.158;

/** Hexagon with softly rounded corners. */
function hexShape(radius: number, round: number) {
  const pts = Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos((i * Math.PI) / 3 + Math.PI / 6) * radius, Math.sin((i * Math.PI) / 3 + Math.PI / 6) * radius));
  const k = round / radius;
  const sh = new THREE.Shape();
  pts.forEach((pt, i) => {
    const a = pt.clone().lerp(pts[(i + 5) % 6], k);
    const b = pt.clone().lerp(pts[(i + 1) % 6], k);
    if (i === 0) sh.moveTo(a.x, a.y);
    else sh.lineTo(a.x, a.y);
    sh.quadraticCurveTo(pt.x, pt.y, b.x, b.y);
  });
  sh.closePath();
  return sh;
}

/** Rubber hex head: straight prism + wide chamfer on both faces (axis = z, centred). */
function headGeometry() {
  const g = new THREE.ExtrudeGeometry(hexShape(R - CH, 0.07), {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: CH,
    bevelSize: CH,
    bevelOffset: 0,
    bevelSegments: 4,
    curveSegments: 10,
  });
  g.translate(0, 0, -DEPTH / 2);
  g.computeVertexNormals();
  return g;
}

/** Hex dumbbell modelled on the cover render: textured rubber heads, knurled chrome handle, stepped collars. */
export function Dumbbell({ scale = 1 }: { scale?: number }) {
  const m = useMemo(() => {
    const grain = rubberNormal().clone();
    grain.repeat.set(2.4, 2.4);
    grain.needsUpdate = true;
    const rubber = new THREE.MeshPhysicalMaterial({
      color: "#161618",
      roughness: 0.82,
      metalness: 0,
      normalMap: grain,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: ironRoughness(),
      sheen: 0.35,
      sheenColor: new THREE.Color("#4a4a52"),
      sheenRoughness: 0.7,
    });
    return {
      rubber,
      knurl: new THREE.MeshPhysicalMaterial({ color: "#d9dbe0", metalness: 1, roughness: 0.34, normalMap: knurlNormal(34, 5), normalScale: new THREE.Vector2(1.4, 1.4) }),
      chrome: new THREE.MeshPhysicalMaterial({ color: "#eceef2", metalness: 1, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 }),
      satin: new THREE.MeshPhysicalMaterial({ color: "#c4c7cd", metalness: 1, roughness: 0.22 }),
    };
  }, []);

  const geo = useMemo(() => {
    const f = 0.012; // edge fillet on machined parts
    const ring = (r0: number, r1: number, w: number) =>
      lathe([[r0, 0], [r1 - f, 0], ...fillet(r1 - f, f, f, -Math.PI / 2, 0, 3), ...fillet(r1 - f, w - f, f, 0, Math.PI / 2, 3), [r0, w]], 96);
    return {
      head: headGeometry(),
      grip: new THREE.CylinderGeometry(HANDLE_R, HANDLE_R, HALF_GRIP * 2, 96, 1, true),
      band: new THREE.CylinderGeometry(HANDLE_R + 0.004, HANDLE_R + 0.004, BAND, 96, 1, true),
      c1: ring(HANDLE_R, 0.205, C1),
      c2: ring(HANDLE_R, 0.245, C2),
      // steel hub visible where the handle enters the rubber
      hub: ring(0.12, 0.27, 0.012),
    };
  }, []);

  return (
    <group scale={scale}>
      <mesh rotation-z={Math.PI / 2} geometry={geo.grip} material={m.knurl} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position-x={s * HEAD_X} rotation-y={Math.PI / 2} geometry={geo.head} material={m.rubber} />
          <mesh position-x={s * (HALF_GRIP + BAND / 2)} rotation-z={Math.PI / 2} geometry={geo.band} material={m.chrome} />
          {/* lathe runs along +y: rotate onto ±x so each ring starts at its inner edge */}
          <mesh position-x={s * (HALF_GRIP + BAND)} rotation-z={-s * (Math.PI / 2)} geometry={geo.c1} material={m.chrome} />
          <mesh position-x={s * (HALF_GRIP + BAND + C1)} rotation-z={-s * (Math.PI / 2)} geometry={geo.c2} material={m.satin} />
          <mesh position-x={s * (INNER - 0.002)} rotation-z={-s * (Math.PI / 2)} geometry={geo.hub} material={m.satin} />
        </group>
      ))}
    </group>
  );
}

export default function DumbbellScene() {
  const ix = useInteraction();
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const ringMat = useMemo(() => mats.glow("#ff1a22", 2.2), []);
  const ringLive = useRef(ringMat);
  useEffect(() => {
    ringLive.current = ringMat;
  }, [ringMat]);
  const ringMat2 = useMemo(() => new THREE.MeshBasicMaterial({ color: "#f5f2ed", transparent: true, opacity: 0.18, toneMapped: false }), []);
  const hovered = useRef(false);
  const hoverAmt = useRef(0);
  const t0 = useRef(0);

  useFrame((_, dt) => {
    const g = group.current;
    const gi = inner.current;
    if (!g || !gi) return;
    const s = ix.current;
    t0.current += dt;
    hoverAmt.current = damp(hoverAmt.current, hovered.current ? 1 : 0, 6, dt);
    const spin = s.step(dt, 0.25 + hoverAmt.current * 0.5, 3);
    const p = s.progress; // 0..1 hero scroll
    const pulse = s.pulse;

    // the bell turns to "look" at the pointer, on top of its spin
    gi.rotation.y = spin;
    g.rotation.y = damp(g.rotation.y, s.px * 0.55, 4, dt);
    g.rotation.z = damp(g.rotation.z, 0.4 - p * 1.1 + s.py * 0.25, 4, dt);
    g.rotation.x = damp(g.rotation.x, 0.25 + s.py * 0.35, 4, dt);
    g.position.x = damp(g.position.x, s.px * 0.35, 3, dt);
    g.position.y = damp(g.position.y, Math.sin(t0.current * 1.2) * 0.06 - p * 1.6 - s.py * 0.18 + Math.sin(pulse * Math.PI) * 0.35, 8, dt);
    const sc = 1 + Math.sin(p * Math.PI) * 0.12 - p * 0.15 + hoverAmt.current * 0.06;
    // squash & stretch on click
    const squash = Math.sin(pulse * Math.PI * 3) * pulse * 0.08;
    g.scale.set(sc * (1 + squash), sc * (1 - squash), sc * (1 + squash));

    const r = rings.current;
    if (r) {
      r.rotation.z += dt * (0.15 + hoverAmt.current * 0.6 + pulse * 3);
      r.rotation.x = damp(r.rotation.x, 1.15 + s.py * 0.3, 3, dt);
      r.rotation.y = damp(r.rotation.y, s.px * 0.4, 3, dt);
      r.position.y = g.position.y * 0.6;
      const rs = 1 + pulse * 0.25 + hoverAmt.current * 0.05;
      r.scale.setScalar(rs * (1 - p * 0.3));
      ringLive.current.emissiveIntensity = 2.2 + pulse * 6 + hoverAmt.current * 2;
    }
  });

  return (
    <>
      <Studio rimIntensity={9} envIntensity={0.6} />
      <PointerLight intensity={10} />
      <group ref={rings}>
        <mesh material={ringMat}>
          <torusGeometry args={[2.05, 0.008, 8, 220]} />
        </mesh>
        <mesh rotation-x={0.35} material={ringMat2}>
          <torusGeometry args={[2.4, 0.004, 6, 220]} />
        </mesh>
        {/* orbiting marker on the red ring */}
        <mesh position-x={2.05} material={ringMat}>
          <sphereGeometry args={[0.045, 16, 12]} />
        </mesh>
      </group>
      <group ref={group}>
        <group
          ref={inner}
          onPointerOver={() => (hovered.current = true)}
          onPointerOut={() => (hovered.current = false)}
        >
          <Dumbbell />
        </group>
      </group>
      <ChalkDust />
      <SoftShadow y={-1.55} size={2.6} stretch={1.9} opacity={0.55} />
    </>
  );
}
