"use client";

import { useEffect } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* ------------------------------------------------------------------ */
/* Lighting                                                            */
/* ------------------------------------------------------------------ */

/**
 * Physically based studio: three's RoomEnvironment (softbox-lit room) plus two brand-coloured
 * light panels, pre-filtered through PMREM so every metal/rubber surface gets real reflections.
 * A key light and coloured rim lights add the dramatic edge. No network HDRI.
 */
export function Studio({ rim = "#ff2a2a", rimIntensity = 6, lady = false, envIntensity = 0.55 }: { rim?: string; rimIntensity?: number; lady?: boolean; envIntensity?: number }) {
  const rimColor = lady ? "#ff4f7f" : rim;
  const get = useThree((s) => s.get);

  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const panelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(rimColor).multiplyScalar(4) });
    const panelGeo = new THREE.BoxGeometry(1, 1, 1);
    const right = new THREE.Mesh(panelGeo, panelMat);
    right.position.set(5.5, 1.5, -5);
    right.scale.set(0.4, 7, 2.2);
    const left = new THREE.Mesh(panelGeo, panelMat);
    left.position.set(-5.5, 0.5, -5);
    left.scale.set(0.4, 5, 1.2);
    room.add(right, left);
    const rt = pmrem.fromScene(room, 0.035);
    scene.environment = rt.texture;
    scene.environmentIntensity = envIntensity;
    room.dispose();
    panelGeo.dispose();
    panelMat.dispose();
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [get, rimColor, envIntensity]);

  return (
    <>
      <hemisphereLight args={["#ffffff", "#1a0a0b", 0.25]} />
      <directionalLight position={[2.5, 5, 4]} intensity={1.6} color="#fff6ee" />
      {/* rims sit behind the subject so they trace silhouettes instead of flooding faces */}
      <directionalLight position={[4, 1, -5]} intensity={rimIntensity} color={rimColor} />
      <directionalLight position={[-4, 1.5, -5]} intensity={rimIntensity * 0.4} color={rimColor} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Procedural textures (cached per page: generated once, shared)       */
/* ------------------------------------------------------------------ */

const cache = new Map<string, THREE.Texture>();
function cached<T extends THREE.Texture>(key: string, make: () => T): T {
  let t = cache.get(key) as T | undefined;
  if (!t) {
    t = make();
    cache.set(key, t);
  }
  return t;
}

/** Deterministic PRNG so textures look identical on every load. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** Sobel-filter a greyscale height canvas into a tangent-space normal map. */
function heightToNormal(h: HTMLCanvasElement, strength: number) {
  const w = h.width,
    ht = h.height;
  const src = h.getContext("2d")!.getImageData(0, 0, w, ht).data;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = ht;
  const octx = out.getContext("2d")!;
  const img = octx.createImageData(w, ht);
  const H = (x: number, y: number) => src[(((y + ht) % ht) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < ht; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1)) * strength;
      const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

function canvas(w: number, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function dataTex(c: HTMLCanvasElement, repeat: [number, number] = [1, 1], color = false) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Diamond knurling (the cross-hatched grip on bars and handles), as a normal map. */
export function knurlNormal(repeatU: number, repeatV: number) {
  const base = cached("knurl", () => {
    const [c, ctx] = canvas(128);
    // pyramids: height = 1 - (|u| + |v|) inside each diamond cell
    const img = ctx.createImageData(128, 128);
    const cell = 16;
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const u = ((x + y) % cell) / cell - 0.5;
        const v = ((x - y + 256) % cell) / cell - 0.5;
        const hgt = 1 - Math.min(1, (Math.abs(u) + Math.abs(v)) * 1.25);
        const i = (y * 128 + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = hgt * 255;
        img.data[i + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
    return dataTex(heightToNormal(c, 2.2));
  });
  const t = base.clone();
  t.repeat.set(repeatU, repeatV);
  t.needsUpdate = true;
  return t;
}

/** Fine speckle for rubber and cast iron: normal + roughness variation. */
function grain(key: string, size: number, blobs: number, maxR: number, strength: number, seed: number) {
  return cached(key, () => {
    const r = rng(seed);
    const [c, ctx] = canvas(size);
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < blobs; i++) {
      const x = r() * size,
        y = r() * size,
        rad = 0.6 + r() * maxR;
      const g = Math.round(90 + r() * 90);
      ctx.fillStyle = `rgba(${g},${g},${g},${0.35 + r() * 0.5})`;
      // draw wrapped so the texture tiles seamlessly
      for (const ox of [-size, 0, size])
        for (const oy of [-size, 0, size]) {
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
    }
    ctx.filter = "blur(0.6px)";
    ctx.drawImage(c, 0, 0);
    ctx.filter = "none";
    return dataTex(heightToNormal(c, strength));
  });
}
export const rubberNormal = () => grain("rubber", 256, 2600, 1.2, 1.4, 7);
export const castIronNormal = () => grain("iron", 256, 5200, 0.9, 1.6, 23);

/** Roughness variation for cast iron (patches of wear). */
export const ironRoughness = () =>
  cached("ironRough", () => {
    const r = rng(41);
    const [c, ctx] = canvas(256);
    ctx.fillStyle = "#b8b8b8";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
      const g = Math.round(120 + r() * 110);
      ctx.fillStyle = `rgba(${g},${g},${g},0.25)`;
      ctx.beginPath();
      ctx.arc(r() * 256, r() * 256, 4 + r() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
    return dataTex(c);
  });

/** Vertical ribs for screw lids. */
export const ribNormal = (count: number) =>
  cached(`ribs${count}`, () => {
    const [c, ctx] = canvas(512, 8);
    for (let x = 0; x < 512; x++) {
      const v = 0.5 + 0.5 * Math.cos(((x / 512) * count * Math.PI * 2) % (Math.PI * 2));
      const g = Math.round(v * 255);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(x, 0, 1, 8);
    }
    return dataTex(heightToNormal(c, 3));
  });

/**
 * Draws an embossed decal: `draw` paints white shapes on black; returns
 * { map } (colour, transparent outside the shapes) and { normal } (raised edges).
 */
export function decal(key: string, size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, fill = "#f5f2ed", strength = 4, bg?: string) {
  return {
    map: cached(`${key}:map`, () => {
      const [c, ctx] = canvas(size);
      draw(ctx, size);
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, size, size);
      if (bg) {
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, size, size);
      }
      const t = dataTex(c, [1, 1], true);
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      return t;
    }),
    normal: cached(`${key}:normal`, () => {
      const [c, ctx] = canvas(size);
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, size, size);
      draw(ctx, size);
      const [b, bctx] = canvas(size);
      bctx.filter = "blur(1.5px)";
      bctx.drawImage(c, 0, 0);
      const t = dataTex(heightToNormal(b, strength));
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      return t;
    }),
  };
}

/** Brand font stacks resolved from next/font CSS variables (fonts are loaded before canvases mount). */
export function brandFont(kind: "display" | "accent" | "sans") {
  const v = { display: "--font-dela", accent: "--font-sofia", sans: "--font-geologica" }[kind];
  const fam = typeof document !== "undefined" ? getComputedStyle(document.documentElement).getPropertyValue(v).trim() : "";
  const fb = { display: '"Arial Black", Impact, sans-serif', accent: '"Arial Narrow", Arial, sans-serif', sans: "Arial, sans-serif" }[kind];
  return fam ? `${fam}, ${fb}` : fb;
}

/** The FF mark as canvas paths (48×44 units). */
export function drawFF(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, left = "#fff", right = "#fff") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const p = (d: string, f: string) => {
    ctx.fillStyle = f;
    ctx.fill(new Path2D(d));
  };
  p("M8 4H34V13H4Z", left);
  p("M14 19H34V27H10Z", left);
  p("M26 4H34V44H26Z", left);
  p("M38 4H64L68 13H38Z", right);
  p("M38 19H58L62 27H38Z", right);
  p("M38 4H46V44H38Z", right);
  ctx.restore();
}

/** Same image, different tiling (shares the GPU upload). */
const tiled = (t: THREE.Texture, u: number, v: number) => {
  const c = t.clone();
  c.repeat.set(u, v);
  return c;
};

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */

export const mats = {
  /** Virgin rubber: near-black, satin, fine fleck. */
  rubber: (color = "#151517") =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.68,
      metalness: 0,
      normalMap: rubberNormal(),
      normalScale: new THREE.Vector2(0.35, 0.35),
      sheen: 0.25,
      sheenColor: new THREE.Color("#3a3a40"),
      sheenRoughness: 0.8,
    }),
  /** Polished hard chrome. */
  chrome: (normal?: THREE.Texture) =>
    new THREE.MeshPhysicalMaterial({
      color: "#e8e9ee",
      metalness: 1,
      roughness: normal ? 0.28 : 0.12,
      normalMap: normal ?? null,
      normalScale: new THREE.Vector2(0.9, 0.9),
    }),
  /** Brushed / satin steel (sleeves, hubs). */
  steel: () => new THREE.MeshPhysicalMaterial({ color: "#c9ccd2", metalness: 1, roughness: 0.32, anisotropy: 0.6 }),
  /** Painted cast iron, powder-coat black. */
  iron: () =>
    new THREE.MeshPhysicalMaterial({
      color: "#18181b",
      metalness: 0.55,
      roughness: 0.6,
      roughnessMap: tiled(ironRoughness(), 3, 2),
      normalMap: tiled(castIronNormal(), 5, 3),
      normalScale: new THREE.Vector2(0.22, 0.22),
      clearcoat: 0.35,
      clearcoatRoughness: 0.45,
    }),
  /** Brand red, glossy powder coat / plastic. */
  red: () => new THREE.MeshPhysicalMaterial({ color: "#d4121a", roughness: 0.32, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  glow: (color = "#ff1a22", intensity = 3) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4, toneMapped: false, side: THREE.DoubleSide }),
  /** Black piano-gloss podium. */
  gloss: () => new THREE.MeshPhysicalMaterial({ color: "#0a0a0b", roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 }),
};

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

/** Lathe from [radius, y] pairs, with optional fillet subdivision for soft machined edges. */
export function lathe(profile: [number, number][], segments = 96) {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)),
    segments,
  );
}

/** Rounded profile corner: returns points of a quarter arc from (r0,y0) direction. */
export function fillet(cx: number, cy: number, radius: number, a0: number, a1: number, steps = 5): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius]);
  }
  return pts;
}

export const damp = THREE.MathUtils.damp;
export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
