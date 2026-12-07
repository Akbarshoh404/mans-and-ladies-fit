"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { useInteraction } from "./Scene3D";
import { Studio, brandFont, damp, decal, drawFF, fillet, knurlNormal, lathe, mats } from "./studio";

const R = 0.62; // hex circumradius
const DEPTH = 0.68; // straight part of the head; bevel adds 2 × 0.05
const HEAD_X = 1.25;
const INNER = HEAD_X - DEPTH / 2 - 0.05; // inner face of a head

/** Hexagon with rounded corners and a flat base, like a real rubber hex dumbbell. */
function hexShape(radius: number, round: number) {
  const pts = Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos((i * Math.PI) / 3) * radius, Math.sin((i * Math.PI) / 3) * radius));
  const k = round / radius;
  const s = new THREE.Shape();
  pts.forEach((p, i) => {
    const prev = pts[(i + 5) % 6];
    const next = pts[(i + 1) % 6];
    const a = p.clone().lerp(prev, k);
    const b = p.clone().lerp(next, k);
    if (i === 0) s.moveTo(a.x, a.y);
    else s.lineTo(a.x, a.y);
    s.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  s.closePath();
  return s;
}

function headGeometry() {
  const g = new THREE.ExtrudeGeometry(hexShape(R, 0.09), {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.045,
    bevelSegments: 5,
    curveSegments: 6,
  });
  g.translate(0, 0, -DEPTH / 2);
  // Cap UVs come out in shape units; remap group 0 (caps) to 0..1 so the face decal fits.
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const caps = g.groups[0];
  const span = (R + 0.06) * 2;
  for (let i = caps.start; i < caps.start + caps.count; i++) uv.setXY(i, uv.getX(i) / span + 0.5, uv.getY(i) / span + 0.5);
  uv.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/** Face artwork: FF mark + weight, embossed and painted. */
function useFaceDecal() {
  return useMemo(
    () =>
      decal(
        "dumbbell-face",
        512,
        (ctx, s) => {
          ctx.fillStyle = "#fff";
          drawFF(ctx, s / 2 - 68, s * 0.24, 2);
          ctx.textAlign = "center";
          ctx.textBaseline = "alphabetic";
          ctx.font = `400 ${s * 0.2}px ${brandFont("display")}`;
          ctx.fillText("22.5", s / 2, s * 0.66);
          ctx.font = `italic 900 ${s * 0.09}px ${brandFont("accent")}`;
          ctx.fillText("KG", s / 2, s * 0.78);
          ctx.lineWidth = 6;
          ctx.strokeStyle = "#fff";
          ctx.beginPath();
          ctx.arc(s / 2, s / 2, s * 0.41, 0, Math.PI * 2);
          ctx.stroke();
        },
        "#cfcfd4",
        5,
        "#151517",
      ),
    [],
  );
}

/** Hex dumbbell: beveled rubber heads with embossed faces, knurled chrome handle, machined collars. */
export function Dumbbell({ scale = 1 }: { scale?: number }) {
  const face = useFaceDecal();
  const m = useMemo(() => {
    const cap = mats.rubber("#ffffff");
    cap.map = face.map;
    cap.normalMap = face.normal;
    cap.normalScale.set(1.2, 1.2);
    return {
      cap,
      side: mats.rubber(),
      knurl: mats.chrome(knurlNormal(26, 4)),
      chrome: mats.chrome(),
      red: mats.red(),
    };
  }, [face]);

  const geo = useMemo(() => {
    const grip = 0.56;
    return {
      head: headGeometry(),
      // knurled grip zone
      grip: new THREE.CylinderGeometry(0.128, 0.128, grip * 2, 48, 1, true),
      // smooth shaft ends that flare into the collars
      shaftEnd: lathe([[0.128, 0], [0.128, INNER - grip - 0.06], ...fillet(0.128 + 0.05, INNER - grip - 0.06, 0.05, Math.PI, Math.PI * 0.5, 4).map(([r, y]) => [r, y] as [number, number]), [0.2, INNER - grip - 0.01], [0.2, INNER - grip]], 48),
      collar: lathe([[0.15, 0], [0.205, 0], ...fillet(0.205, 0.02, 0.02, -Math.PI / 2, 0, 3), [0.225, 0.1], ...fillet(0.205, 0.1, 0.02, 0, Math.PI / 2, 3), [0.15, 0.12]], 64),
    };
  }, []);

  return (
    <group scale={scale}>
      <mesh rotation-z={Math.PI / 2} geometry={geo.grip} material={m.knurl} />
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* head: two-material extrude — [caps, sides] */}
          <mesh position-x={s * HEAD_X} rotation-y={(s * Math.PI) / 2} geometry={geo.head} material={[m.cap, m.side]} />
          {/* shaft from the grip edge to the head (lathe runs along +y; rotate onto ±x) */}
          <mesh position-x={s * 0.56} rotation-z={-s * (Math.PI / 2)} geometry={geo.shaftEnd} material={m.chrome} />
          {/* collar seated against the head */}
          <mesh position-x={s * (INNER - 0.12)} rotation-z={-s * (Math.PI / 2)} geometry={geo.collar} material={m.chrome} />
          {/* thin brand-red ring between collar and grip */}
          <mesh position-x={s * 0.575} rotation-z={Math.PI / 2} material={m.red}>
            <cylinderGeometry args={[0.136, 0.136, 0.025, 48]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function DumbbellScene() {
  const ix = useInteraction();
  const group = useRef<THREE.Group>(null);
  const t0 = useRef(0);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const s = ix.current;
    t0.current += dt;
    const spin = s.step(dt, 0.25, 3);
    const p = s.progress; // 0..1 hero scroll
    g.rotation.y = spin;
    g.rotation.z = damp(g.rotation.z, -0.42 + p * 1.1 + s.py * 0.12, 4, dt);
    g.rotation.x = damp(g.rotation.x, 0.25 + s.px * 0.15, 4, dt);
    g.position.y = Math.sin(t0.current * 1.2) * 0.06 - p * 1.6;
    g.scale.setScalar(1 + Math.sin(p * Math.PI) * 0.12 - p * 0.15);
  });

  return (
    <>
      <Studio />
      <group ref={group}>
        <Dumbbell />
      </group>
      <ContactShadows position={[0, -1.35, 0]} scale={6} blur={2.6} far={2.4} opacity={0.55} resolution={256} color="#000000" />
    </>
  );
}
