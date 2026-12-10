"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { useInteraction } from "./Scene3D";
import { PointerLight, Studio, brandFont, clamp, damp, decal, drawFF, easeOut, fillet, knurlNormal, lathe, mats } from "./studio";

const PLATES = [
  { r: 1.15, w: 0.2, kg: "20" },
  { r: 1.15, w: 0.2, kg: "20" },
  { r: 0.95, w: 0.15, kg: "15" },
  { r: 0.72, w: 0.11, kg: "10" },
];
const INNER = 2.05; // where the first plate sits on each sleeve
const HUB = 0.2;

/** Bumper plate cross-section: recessed face, raised rim lip, soft fillets. Axis = +y. */
function bumperGeometry(r: number, w: number) {
  const h = w / 2;
  const lip = Math.min(0.035, w * 0.18);
  return lathe(
    [
      [HUB, -h * 0.72],
      [r * 0.74, -h * 0.72],
      [r * 0.84, -h],
      [r - lip, -h],
      ...fillet(r - lip, -h + lip, lip, -Math.PI / 2, 0, 4),
      ...fillet(r - lip, h - lip, lip, 0, Math.PI / 2, 4),
      [r * 0.84, h],
      [r * 0.74, h * 0.72],
      [HUB, h * 0.72],
    ],
    128,
  );
}

/** Steel insert: the bright ring around the sleeve hole. */
function hubGeometry(w: number) {
  const h = w / 2 + 0.012;
  return lathe([[0.105, -h], [HUB + 0.012, -h], ...fillet(HUB, -h + 0.012, 0.012, -Math.PI / 2, 0, 2), ...fillet(HUB, h - 0.012, 0.012, 0, Math.PI / 2, 2), [0.105, h]], 64);
}

function usePlateDecal(kg: string, outer: number) {
  return useMemo(
    () =>
      decal(`bumper-${kg}`, 512, (ctx, s) => {
        // RingGeometry UVs are planar over a square of side 2·outer; centre = s/2.
        const px = (u: number) => (u / (2 * outer)) * s;
        const c = s / 2;
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `400 ${px(0.26)}px ${brandFont("display")}`;
        ctx.fillText(kg, c, c - px(outer * 0.62));
        ctx.font = `italic 900 ${px(0.24)}px ${brandFont("accent")}`;
        ctx.fillText("KG", c, c + px(outer * 0.62));
        const ff = px(0.0042);
        drawFF(ctx, c - px(outer * 0.6) - 34 * ff, c - 24 * ff, ff);
        drawFF(ctx, c + px(outer * 0.6) - 34 * ff, c - 24 * ff, ff);
      }, "#f1ede6", 3),
    [kg, outer],
  );
}

function Plate({ r, w, kg, side, m }: { r: number; w: number; kg: string; side: number; m: Record<string, THREE.Material> }) {
  const geo = useMemo(() => ({ body: bumperGeometry(r, w), hub: hubGeometry(w), face: new THREE.RingGeometry(HUB + 0.02, r * 0.73, 96, 1) }), [r, w]);
  const art = usePlateDecal(kg, r * 0.73);
  const faceMat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ map: art.map, normalMap: art.normal, transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }),
    [art],
  );
  const faceX = side * (w / 2) * 0.72 + side * 0.002;
  return (
    <>
      <mesh rotation-z={Math.PI / 2} geometry={geo.body} material={m.rubber} />
      <mesh rotation-z={Math.PI / 2} geometry={geo.hub} material={m.steel} />
      {/* print on both faces: the camera mostly sees the inner face of the first plate */}
      {[1, -1].map((f) => (
        <group key={f}>
          <mesh position-x={f * faceX} rotation-y={(f * side * Math.PI) / 2} geometry={geo.face} material={faceMat} />
          <mesh position-x={f * side * (w / 2 + 0.002)} rotation-y={(f * side * Math.PI) / 2} material={m.redPrint}>
            <ringGeometry args={[r * 0.88, r * 0.9, 128]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Plates fly in from both sides and lock on as progress goes 0 → 1; collars snap last. */
export default function BarbellScene() {
  const ix = useInteraction();
  const root = useRef<THREE.Group>(null);
  const plates = useRef<(THREE.Group | null)[]>([]);
  const collars = useRef<(THREE.Group | null)[]>([]);
  const m = useMemo(
    () => ({
      rubber: mats.rubber(),
      shaft: mats.chrome(),
      knurl: mats.chrome(knurlNormal(40, 3)),
      steel: mats.steel(),
      red: mats.red(),
      redPrint: new THREE.MeshStandardMaterial({ color: "#d4121a", roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }),
    }),
    [],
  );

  const geo = useMemo(
    () => ({
      // sleeve: shoulder flange, sleeve tube, chamfered end
      sleeve: lathe([[0.06, 0], [0.16, 0], ...fillet(0.15, 0.01, 0.01, -Math.PI / 2, 0, 2), [0.16, 0.08], [0.1, 0.1], [0.1, 1.42], [0.092, 1.48], [0.0005, 1.48]], 64),
      collar: lathe([[0.1, -0.08], [0.19, -0.08], ...fillet(0.19, -0.06, 0.02, -Math.PI / 2, 0, 3), ...fillet(0.19, 0.06, 0.02, 0, Math.PI / 2, 3), [0.1, 0.08]], 64),
    }),
    [],
  );

  // target x for plate i
  const targets = useMemo(() => {
    const xs: number[] = [];
    let x = INNER;
    PLATES.forEach((p) => {
      xs.push(x + p.w / 2);
      x += p.w + 0.006;
    });
    return { xs, collar: x + 0.09 };
  }, []);

  useFrame((_, dt) => {
    const p = ix.current.progress;
    PLATES.forEach((_, i) => {
      const start = i * 0.17;
      const local = easeOut(clamp((p - start) / 0.3, 0, 1));
      [-1, 1].forEach((s, k) => {
        const g = plates.current[i * 2 + k];
        if (!g) return;
        const from = 6.5 + i * 1.4;
        g.position.x = s * (targets.xs[i] + (1 - local) * (from - targets.xs[i]));
        g.rotation.x = (1 - local) * s * 2.4;
        g.visible = local > 0.001;
      });
    });
    const c = easeOut(clamp((p - 0.78) / 0.18, 0, 1));
    collars.current.forEach((grp, k) => {
      if (!grp) return;
      const s = k === 0 ? -1 : 1;
      grp.position.x = s * (targets.collar + (1 - c) * 1.2);
      grp.scale.setScalar(0.6 + c * 0.4);
      grp.visible = c > 0.001;
    });
    const g = root.current;
    if (g) {
      g.rotation.y = damp(g.rotation.y, -0.35 + p * 0.5 + ix.current.px * 0.22, 3, dt);
      g.rotation.x = damp(g.rotation.x, 0.12 + ix.current.py * 0.14, 3, dt);
    }
  });

  return (
    <>
      <Studio rimIntensity={4.5} />
      <PointerLight intensity={8} range={[5, 2]} depth={3.2} />
      <group ref={root}>
        {/* shaft + knurl zones (two grip zones, short centre knurl) */}
        <mesh rotation-z={Math.PI / 2} material={m.shaft}>
          <cylinderGeometry args={[0.058, 0.058, 3.9, 32]} />
        </mesh>
        {[-0.98, 0.98].map((x) => (
          <mesh key={x} position-x={x} rotation-z={Math.PI / 2} material={m.knurl}>
            <cylinderGeometry args={[0.06, 0.06, 1.1, 32, 1, true]} />
          </mesh>
        ))}
        <mesh rotation-z={Math.PI / 2} material={m.knurl}>
          <cylinderGeometry args={[0.06, 0.06, 0.24, 32, 1, true]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position-x={s * 1.92} rotation-z={-s * (Math.PI / 2)} geometry={geo.sleeve} material={m.steel} />
        ))}
        {PLATES.flatMap((pl, i) =>
          [-1, 1].map((s, k) => (
            <group key={`${i}-${s}`} ref={(el) => { plates.current[i * 2 + k] = el; }} position-x={s * 7} visible={false}>
              <Plate r={pl.r} w={pl.w} kg={pl.kg} side={s} m={m} />
            </group>
          )),
        )}
        {[-1, 1].map((s, k) => (
          <group key={s} ref={(el) => { collars.current[k] = el; }} position-x={s * 4} visible={false}>
            <mesh rotation-z={Math.PI / 2} geometry={geo.collar} material={m.red} />
            {/* lock-jaw lever */}
            <mesh position={[0, 0.2, 0]} material={m.red}>
              <boxGeometry args={[0.1, 0.08, 0.1]} />
            </mesh>
          </group>
        ))}
      </group>
      <ContactShadows position={[0, -1.3, 0]} scale={[11, 4]} blur={2.4} far={2.6} opacity={0.5} resolution={256} color="#000000" />
    </>
  );
}
