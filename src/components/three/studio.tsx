"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useInteraction } from "./Scene3D";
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

/**
 * A light that follows the pointer in front of the subject, so highlights slide across chrome
 * and rubber as the mouse moves. Flares on interaction.kick().
 */
export function PointerLight({ color = "#ffe9e0", intensity = 9, depth = 2.6, range = [3.2, 2.2] as [number, number] }: { color?: string; intensity?: number; depth?: number; range?: [number, number] }) {
  const ix = useInteraction();
  const light = useRef<THREE.PointLight>(null);
  useFrame((_, dt) => {
    const l = light.current;
    if (!l) return;
    const s = ix.current;
    l.position.x = damp(l.position.x, s.px * range[0], 6, dt);
    l.position.y = damp(l.position.y, -s.py * range[1] + 0.4, 6, dt);
    l.intensity = damp(l.intensity, intensity * (1 + s.pulse * 1.5), 8, dt);
  });
  return <pointLight ref={light} position={[0, 0.4, depth]} intensity={intensity} color={color} distance={9} decay={1.4} />;
}

const dustVert = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixel;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixel * (6.0 / -mv.z);
    vColor = aColor;
    vAlpha = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.6 + aSeed) + aSeed * 40.0));
  }
`;
const dustFrag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, a * a * vAlpha);
  }
`;

/**
 * Floating chalk dust / embers around a subject. Particles drift and swirl, get pushed away
 * from the pointer and burst outwards on interaction.kick().
 */
export function ChalkDust({ count = 360, radius = [1.4, 3.6] as [number, number], red = 0.22 }: { count?: number; radius?: [number, number]; red?: number }) {
  const ix = useInteraction();
  const dpr = useThree((st) => st.viewport.dpr);
  const pts = useRef<THREE.Points>(null);
  const data = useMemo(() => {
    const r = rng(99);
    const base = new Float32Array(count * 3);
    const pos = new Float32Array(count * 3);
    const off = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const color = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    const white = new THREE.Color("#f5f2ed");
    const hot = new THREE.Color("#ff2a2a");
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2;
      const rad = radius[0] + r() * (radius[1] - radius[0]);
      base[i * 3] = Math.cos(a) * rad;
      base[i * 3 + 1] = (r() - 0.5) * 3.4;
      base[i * 3 + 2] = Math.sin(a) * rad * 0.6 - 0.4;
      size[i] = 0.6 + r() * r() * 3.2;
      seed[i] = r();
      (r() < red ? hot : white).toArray(color, i * 3);
    }
    pos.set(base);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geo.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      uniforms: { uTime: { value: 0 }, uPixel: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { base, pos, off, seed, geo, mat };
  }, [count, radius, red]);

  // mutable per-frame access goes through a ref (memo values stay immutable for the compiler)
  const live = useRef(data);
  useEffect(() => {
    live.current = data;
    return () => {
      data.geo.dispose();
      data.mat.dispose();
    };
  }, [data]);

  const lastPulse = useRef(0);
  useFrame((st, dt) => {
    const s = ix.current;
    const t = st.clock.elapsedTime;
    const d = live.current;
    d.mat.uniforms.uTime.value = t;
    d.mat.uniforms.uPixel.value = dpr;
    // pointer in scene units on the z = 0 plane (approximate, good enough for a soft push)
    const mx = s.px * 3.0;
    const my = -s.py * 1.9;
    const burst = s.pulse > lastPulse.current + 0.5 ? 1 : 0;
    lastPulse.current = s.pulse;
    const { base, pos, off, seed } = d;
    const k = 1 - Math.exp(-dt * 3);
    for (let i = 0; i < base.length / 3; i++) {
      const j = i * 3;
      const sd = seed[i];
      // slow orbit + rise, wrapping vertically
      const ang = t * (0.05 + sd * 0.08);
      const bx = base[j] * Math.cos(ang) - base[j + 2] * Math.sin(ang) * 0.6;
      const bz = base[j] * Math.sin(ang) * 0.6 + base[j + 2] * Math.cos(ang);
      let by = base[j + 1] + ((t * (0.05 + sd * 0.1)) % 3.4);
      if (by > 1.7) by -= 3.4;
      // pointer repulsion
      const dx = bx - mx;
      const dy = by - my;
      const d2 = dx * dx + dy * dy + 0.25;
      const push = 0.55 / d2;
      let tx = (dx / Math.sqrt(d2)) * push;
      let ty = (dy / Math.sqrt(d2)) * push;
      let tz = 0;
      if (burst) {
        const len = Math.hypot(bx, by, bz) || 1;
        off[j] += (bx / len) * (0.8 + sd);
        off[j + 1] += (by / len) * (0.8 + sd);
        off[j + 2] += (bz / len) * (0.8 + sd);
      }
      tx = Math.max(-1.2, Math.min(1.2, tx));
      ty = Math.max(-1.2, Math.min(1.2, ty));
      tz = 0;
      off[j] += (tx - off[j]) * k;
      off[j + 1] += (ty - off[j + 1]) * k;
      off[j + 2] += (tz - off[j + 2]) * k;
      pos[j] = bx + off[j];
      pos[j + 1] = by + off[j + 1];
      pos[j + 2] = bz + off[j + 2];
    }
    (d.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    if (pts.current) pts.current.rotation.z = Math.sin(t * 0.1) * 0.05;
  });

  return <points ref={pts} geometry={data.geo} material={data.mat} frustumCulled={false} />;
}

/** Soft radial floor shadow (cheap; unlike ContactShadows it ignores particles). */
export function SoftShadow({ y = -1.4, size = 4, opacity = 0.6, stretch = 1.6 }: { y?: number; size?: number; opacity?: number; stretch?: number }) {
  const tex = useMemo(
    () =>
      cached("softShadow", () => {
        const [c, ctx] = canvas(256);
        const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(0.45, "rgba(0,0,0,0.55)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }),
    [],
  );
  return (
    <mesh position-y={y} rotation-x={-Math.PI / 2} scale={[size * stretch, size, 1]} renderOrder={-1}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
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
