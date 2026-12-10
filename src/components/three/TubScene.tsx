"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useInteraction } from "./Scene3D";
import { ContactShadows } from "@react-three/drei";
import { PointerLight, Studio, brandFont, damp, fillet, lathe, mats, ribNormal } from "./studio";

function useLabelTexture() {
  return useMemo(() => {
    const W = 3584, H = 1024; // ≈ circumference : height of the label band, so type is not stretched
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#111113";
    ctx.fillRect(0, 0, W, H);
    // label panel centred at u = 0.25 (front facing the camera at rotation 0)
    const cx = W * 0.25;
    ctx.fillStyle = "#16161a";
    ctx.fillRect(cx - 360, 120, 720, 780);
    ctx.fillStyle = "#e3141b";
    ctx.fillRect(cx - 360, 120, 720, 10);
    ctx.fillRect(cx - 360, 890, 720, 10);
    // mirrored FF mark
    ctx.save();
    ctx.translate(cx - 54, 190);
    ctx.scale(1.5, 1.5);
    const p = (d: string, f: string) => { ctx.fillStyle = f; ctx.fill(new Path2D(d)); };
    p("M8 4H34V13H4Z", "#f5f2ed"); p("M14 19H34V27H10Z", "#f5f2ed"); p("M26 4H34V44H26Z", "#f5f2ed");
    p("M38 4H64L68 13H38Z", "#e3141b"); p("M38 19H58L62 27H38Z", "#e3141b"); p("M38 4H46V44H38Z", "#e3141b");
    ctx.restore();
    ctx.textAlign = "center";
    ctx.fillStyle = "#f5f2ed";
    ctx.font = `400 190px ${brandFont("display")}`;
    ctx.fillText("WHEY", cx, 540);
    ctx.fillStyle = "#e3141b";
    ctx.font = `italic 900 110px ${brandFont("accent")}`;
    ctx.fillText("PROTEIN", cx, 650);
    ctx.fillStyle = "#8c8c93";
    ctx.font = `600 36px ${brandFont("sans")}`;
    ctx.fillText("24G PROTEIN  ·  5G BCAA  ·  2.27 KG", cx, 760);
    ctx.fillStyle = "#55555c";
    ctx.fillRect(cx - 250, 800, 500, 3);
    // back: nutrition panel + barcode
    const bx = W * 0.75;
    ctx.fillStyle = "#1b1b1f";
    ctx.fillRect(bx - 300, 160, 600, 700);
    ctx.fillStyle = "#c9c9cf";
    ctx.textAlign = "left";
    ctx.font = `700 44px ${brandFont("sans")}`;
    ctx.fillText("NUTRITION FACTS", bx - 260, 240);
    ctx.font = `400 30px ${brandFont("sans")}`;
    [["Serving", "30 g"], ["Energy", "120 kcal"], ["Protein", "24 g"], ["Carbs", "3 g"], ["Fat", "1.5 g"], ["BCAA", "5 g"]].forEach(([k, v], i) => {
      const y = 320 + i * 62;
      ctx.fillText(k, bx - 260, y);
      ctx.textAlign = "right";
      ctx.fillText(v, bx + 260, y);
      ctx.textAlign = "left";
      ctx.fillRect(bx - 260, y + 18, 520, 2);
    });
    for (let i = 0; i < 46; i++) {
      const w = i % 3 === 0 ? 6 : i % 5 === 0 ? 4 : 2;
      ctx.fillRect(bx - 150 + i * 6.5, 720, w, 100);
    }
    ctx.fillStyle = "#e3141b";
    ctx.fillRect(W * 0.5 - 6, 0, 12, H);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, []);
}

/** Protein tub on a glossy podium. Auto-spins; drag to rotate 360°. */
export default function TubScene() {
  const ix = useInteraction();
  const tub = useRef<THREE.Group>(null);
  const label = useLabelTexture();
  const m = useMemo(() => {
    const ribs = ribNormal(90);
    return {
      plastic: new THREE.MeshPhysicalMaterial({ color: "#0d0d0f", roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
      label: new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.4, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 }),
      lidSide: new THREE.MeshPhysicalMaterial({ color: "#d4121a", roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, normalMap: ribs, normalScale: new THREE.Vector2(0.8, 0.8) }),
      lidTop: new THREE.MeshPhysicalMaterial({ color: "#d4121a", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
      gloss: mats.gloss(),
      glow: mats.glow("#ff1a22", 3),
    };
  }, [label]);

  const geo = useMemo(
    () => ({
      body: lathe([[0.0005, -0.92], [0.76, -0.92], ...fillet(0.76, -0.84, 0.08, -Math.PI / 2, 0, 5), [0.85, -0.76], [0.85, 0.76], ...fillet(0.79, 0.76, 0.06, 0, Math.PI / 2, 4), [0.77, 0.9]], 128),
      label: new THREE.CylinderGeometry(0.856, 0.856, 1.42, 128, 1, true),
      lidSide: new THREE.CylinderGeometry(0.835, 0.835, 0.26, 128, 1, true),
      lidTop: lathe([[0.835, 0], ...fillet(0.795, 0, 0.04, 0, Math.PI / 2, 4), [0.4, 0.05], [0.0005, 0.055]], 128),
      lidBottom: lathe([[0.77, 0], [0.835, 0]], 128),
      podium: lathe([[0.0005, -0.36], [1.56, -0.36], ...fillet(1.52, -0.32, 0.04, -Math.PI / 2, 0, 3), [1.56, -0.04], ...fillet(1.52, -0.04, 0.04, 0, Math.PI / 2, 3), [0.0005, 0]], 128),
    }),
    [],
  );

  useFrame((_, dt) => {
    const s = ix.current;
    const spin = s.step(dt, 0.3, 2.5);
    const g = tub.current;
    if (g) {
      g.rotation.y = spin;
      g.rotation.x = damp(g.rotation.x, s.py * 0.06, 3, dt);
    }
  });

  return (
    <>
      <Studio rimIntensity={6} />
      <PointerLight intensity={7} />
      <group position-y={-0.2}>
        <group ref={tub} position-y={0.52}>
          <mesh geometry={geo.body} material={m.plastic} />
          <mesh geometry={geo.label} material={m.label} rotation-y={-Math.PI / 2} />
          <group position-y={0.9}>
            <mesh geometry={geo.lidBottom} material={m.lidTop} />
            <mesh position-y={0.13} geometry={geo.lidSide} material={m.lidSide} />
            <mesh position-y={0.26} geometry={geo.lidTop} material={m.lidTop} />
          </group>
        </group>
        {/* podium (top surface at y = -0.4) */}
        <mesh position-y={-0.4} geometry={geo.podium} material={m.gloss} />
        <ContactShadows position={[0, -0.395, 0]} scale={3.2} blur={2} far={1.6} opacity={0.75} resolution={256} color="#000000" />
        <mesh position-y={-0.42} rotation-x={Math.PI / 2} material={m.glow}>
          <torusGeometry args={[1.565, 0.012, 8, 160]} />
        </mesh>
        <mesh position-y={-0.78} rotation-x={Math.PI / 2} material={m.glow}>
          <torusGeometry args={[1.5, 0.01, 8, 160]} />
        </mesh>
      </group>
    </>
  );
}
