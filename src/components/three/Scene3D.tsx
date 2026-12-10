"use client";

import { createContext, Suspense, useContext, useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { useInView, useReducedMotion, useWebGL } from "@/lib/hooks";
import { whenReady } from "@/components/layout/Preloader";

/* Canvases are created one at a time during idle time after the intro, so shader compilation
   and texture upload never land in the middle of a scroll. */
let warmChain: Promise<void> = Promise.resolve();
function enqueueWarm(fn: () => void) {
  warmChain = warmChain.then(
    () =>
      new Promise<void>((done) => {
        const run = () => {
          fn();
          window.setTimeout(done, 450);
        };
        if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 2500 });
        else globalThis.setTimeout(run, 200);
      }),
  );
}
const canPrewarm = () => {
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return mem === undefined || mem >= 4;
};

/** Compiles every program and uploads textures once the scene graph exists, then renders one frame. */
function Prewarm() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    let tries = 0;
    const id = window.setInterval(() => {
      let meshes = 0;
      scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) meshes++;
      });
      if (meshes > 0 || ++tries > 25) {
        window.clearInterval(id);
        gl.compile(scene, camera);
        advance(performance.now());
      }
    }, 120);
    return () => window.clearInterval(id);
  }, [gl, scene, camera, advance]);
  return null;
}

/**
 * Shared mutable interaction state read inside useFrame (no React re-renders).
 * Mutations go through methods so render code never assigns to hook values directly.
 */
export class Interaction {
  /** 0..1 scroll progress written by GSAP */
  progress = 0;
  /** generic value (e.g. occupancy share) */
  value = 0;
  velocity = 0;
  dragging = false;
  spin = 0;
  /** pointer position −1..1 over the canvas (or the whole section with globalPointer) */
  px = 0;
  py = 0;
  /** 0..1 burst set by kick(), decays every frame — scenes use it for bounces/flashes */
  pulse = 0;
  setProgress(p: number) {
    this.progress = p;
  }
  setValue(v: number) {
    this.value = v;
  }
  pointer(x: number, y: number) {
    this.px = x;
    this.py = y;
  }
  startDrag() {
    this.dragging = true;
  }
  drag(dx: number) {
    this.spin += dx;
    this.velocity = dx;
  }
  endDrag() {
    this.dragging = false;
  }
  /** Click / tap impulse: adds spin and a decaying pulse. */
  kick(amount = 1) {
    this.velocity += 0.35 * amount;
    this.pulse = 1;
  }
  /** Extra spin from outside (e.g. scroll velocity). */
  nudge(v: number) {
    if (!this.dragging) this.velocity += v;
  }
  /** Inertia + idle auto-rotation; returns the current spin angle. */
  step(dt: number, idleSpeed: number, damping: number) {
    this.pulse = Math.max(0, this.pulse - dt * 1.6);
    if (!this.dragging) {
      this.velocity *= Math.exp(-damping * dt);
      this.spin += this.velocity + dt * idleSpeed;
    }
    return this.spin;
  }
}

const InteractionContext = createContext<React.RefObject<Interaction> | null>(null);
export const useInteraction = () => {
  const ctx = useContext(InteractionContext);
  if (!ctx) throw new Error("useInteraction outside Scene3D");
  return ctx;
};

export const newInteraction = () => new Interaction();

type Props = {
  children: React.ReactNode;
  fallback: string;
  fallbackAlt: string;
  className?: string;
  interaction?: React.RefObject<Interaction>;
  draggable?: boolean;
  camera?: { position: [number, number, number]; fov?: number };
  cursor?: string;
  sizes?: string;
  /** The parent section feeds pointer position itself (canvas ignores pointer move/leave). */
  globalPointer?: boolean;
  /** Click without dragging fires interaction.kick(). */
  kickOnClick?: boolean;
  /** enable shadow maps for this canvas (lights/meshes still opt in with castShadow) */
  shadows?: boolean;
};

/**
 * Mounts a WebGL canvas only near the viewport, pauses rendering off-screen,
 * and shows the still render for reduced motion / no WebGL / while loading.
 */
export function Scene3D({ children, fallback, fallbackAlt, className = "", interaction, draggable = false, camera = { position: [0, 0, 6], fov: 35 }, cursor, sizes = "50vw", globalPointer = false, kickOnClick = false, shadows = false }: Props) {
  const [wrap, near, mounted] = useInView<HTMLDivElement>("300px");
  const reduced = useReducedMotion();
  const gl = useWebGL();
  const [ready, setReady] = useState(false);
  const own = useRef<Interaction>(newInteraction());
  const state = interaction ?? own;
  const last = useRef<{ x: number; t: number } | null>(null);
  const travel = useRef(0);
  const [warm, setWarm] = useState(false);

  const use3D = gl === true && !reduced;

  useEffect(() => {
    if (!use3D || !canPrewarm()) return;
    let alive = true;
    const off = whenReady(() => enqueueWarm(() => alive && setWarm(true)));
    return () => {
      alive = false;
      off();
    };
  }, [use3D]);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!globalPointer) {
      const r = e.currentTarget.getBoundingClientRect();
      state.current.pointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    }
    if (state.current.dragging && last.current) {
      travel.current += Math.abs(e.clientX - last.current.x);
      state.current.drag((e.clientX - last.current.x) * 0.012);
      last.current = { x: e.clientX, t: performance.now() };
    }
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    travel.current = 0;
    if (!draggable) return;
    state.current.startDrag();
    last.current = { x: e.clientX, t: performance.now() };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const end = () => {
    state.current.endDrag();
    last.current = null;
  };
  const up = () => {
    if (kickOnClick && travel.current < 6) state.current.kick(1);
    end();
  };

  return (
    <div
      ref={wrap}
      className={`relative ${draggable && use3D ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""} ${className}`}
      onPointerMove={use3D ? onPointerMove : undefined}
      onPointerDown={use3D ? onPointerDown : undefined}
      onPointerUp={use3D ? up : undefined}
      onPointerCancel={end}
      onPointerLeave={() => !globalPointer && state.current.pointer(0, 0)}
      data-cursor={draggable && use3D ? cursor : undefined}
      role="img"
      aria-label={fallbackAlt}
    >
      <Image
        src={fallback}
        alt={fallbackAlt}
        fill
        sizes={sizes}
        className={`object-contain transition-opacity duration-700 ${use3D && ready ? "opacity-0" : "opacity-100"} mix-blend-screen`}
      />
      {use3D && (mounted || warm) && (
        // Fixed-size, contained layer: the canvas can never push layout around while it resizes.
        <div className="absolute inset-0 overflow-hidden" style={{ contain: "strict" }}>
          <InteractionContext.Provider value={state}>
            <Canvas
              dpr={[1, 2]}
              shadows={shadows ? "percentage" : false}
              frameloop={near ? "always" : "never"}
              gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
              camera={{ position: camera.position, fov: camera.fov ?? 35, near: 0.1, far: 100 }}
              onCreated={({ gl: r }) => {
                r.toneMapping = THREE.NeutralToneMapping;
                r.toneMappingExposure = 1.05;
                setReady(true);
              }}
            >
              <Suspense fallback={null}>
                {children}
                <Prewarm />
              </Suspense>
            </Canvas>
          </InteractionContext.Provider>
        </div>
      )}
    </div>
  );
}
