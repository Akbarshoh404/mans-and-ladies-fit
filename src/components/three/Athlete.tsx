"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useInteraction } from "./Scene3D";

/*
 * Bench-press athlete: a rigged human (Quaternius "Universal Base Characters", CC0 — see
 * public/models/THIRD_PARTY_NOTICES.md) posed procedurally every frame:
 *   – the T-pose body is laid supine on the pad, neck extended so the head rests on the bench
 *   – legs: two-bone IK to feet planted on the floor, feet flattened
 *   – arms: clavicles protract at lockout, two-bone IK puts the wrist where the palm cradles the bar,
 *     forearm twist is shared between forearm and wrist, and all five fingers curl round the bar
 *   – tank top, shorts, socks and shoes are painted onto the skin in a shader (rest-pose masks)
 *
 * Scene frame (the parent group's space): y up, the athlete lies along x with the head towards −x,
 * the face up (+y); z is left (−) / right (+).
 */

export const ATHLETE_URL = "/models/athlete.glb";

// bar path (scene frame) — the bar touches the lower chest and locks out over the shoulders
export const BAR_TOP = 1.22;
export const BAR_BOTTOM = 0.852;
export const BAR_X_TOP = -0.2;
export const BAR_X_BOTTOM = -0.03;
export const GRIP = 0.44; // hand distance from the centre line
export const BENCH_REPS = 10;

/** 0 at lockout → 1 bar on chest → 0, for scroll progress 0…1 over `reps` reps. */
export const benchDown = (progress: number, reps = BENCH_REPS) => (1 - Math.cos(progress * reps * Math.PI * 2)) / 2;

/* ---------------- placement: model (metres, T-pose, y up, facing +z) → scene frame ---------------- */
const S = 1.22;
const ROOT_POS = new THREE.Vector3(1.56, 0.675, 0);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
// model +x (character's left) → −z, model +y (up) → −x (towards the head end), model +z (front) → +y
const ROOT_Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0)));
const UP = V(0, 1, 0); // model front (face, chest, kneecaps, toes)
const HEADWARD = V(-1, 0, 0); // model up
const PALM_OUT = V(1, 0, 0); // model −y: palms face down in the T-pose
const X = V(1, 0, 0);
const Z = V(0, 0, 1);

// feet: ankle joint target (z mirrored per side) and toe-out
const ANKLE = V(0.93, 0.126, 0.27); // high enough that the trainer's sole sits on the floor
const TOE_OUT = 0.14;

const FINGERS = ["index", "middle", "ring", "pinky"] as const;
// curl per joint (rad): knuckle, middle, tip — enough to close round a 29 mm bar
const CURL = [1.05, 1.35, 0.85];

type Arm = {
  side: number;
  clav: THREE.Bone;
  upper: THREE.Bone;
  fore: THREE.Bone;
  hand: THREE.Bone;
  fingers: THREE.Bone[][];
  thumb: THREE.Bone[];
  l1: number;
  l2: number;
  a0: THREE.Vector3; // rest shoulder → elbow
  h0: THREE.Vector3; // rest wrist → middle knuckle
};
type Leg = { side: number; thigh: THREE.Bone; calf: THREE.Bone; foot: THREE.Bone; l1: number; l2: number; a0: THREE.Vector3 };

/* scratch */
const _v = Array.from({ length: 10 }, () => new THREE.Vector3());
const _q = Array.from({ length: 8 }, () => new THREE.Quaternion());
const _m0 = new THREE.Matrix4();
const _m1 = new THREE.Matrix4();

/** Rotation taking the frame (a0, b0) onto (a1, b1); b is orthogonalised against a. */
function basisRot(a0: THREE.Vector3, b0: THREE.Vector3, a1: THREE.Vector3, b1: THREE.Vector3, out: THREE.Quaternion) {
  const B0 = _v[6].copy(b0).addScaledVector(a0, -a0.dot(b0)).normalize();
  const C0 = _v[7].crossVectors(a0, B0);
  const B1 = _v[8].copy(b1).addScaledVector(a1, -a1.dot(b1)).normalize();
  const C1 = _v[9].crossVectors(a1, B1);
  _m0.makeBasis(a0, B0, C0);
  _m1.makeBasis(a1, B1, C1).multiply(_m0.transpose());
  return out.setFromRotationMatrix(_m1);
}

/** Two-bone IK: elbow/knee position for root s and end h, bending towards `pole`. */
function solveJoint(s: THREE.Vector3, h: THREE.Vector3, pole: THREE.Vector3, l1: number, l2: number, out: THREE.Vector3) {
  const d = _v[5].subVectors(h, s);
  const dist = Math.min(d.length(), l1 + l2 - 1e-4);
  d.normalize();
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const hgt = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const perp = _v[4].copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  return out.copy(s).addScaledVector(d, a).addScaledVector(perp, hgt);
}

/** Paints tank top, shorts, socks and shoes onto the skin from rest-pose (bind) positions. */
function dressMaterial(src: THREE.MeshStandardMaterial) {
  const m = src.clone();
  m.side = THREE.FrontSide;
  m.color.setRGB(0.84, 0.76, 0.7); // the texture is lit for a softer rig; under the gym spot it reads pale/pink
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vRest;
        float above(float v, float e) { return smoothstep(e - 0.004, e + 0.004, v); }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec3 rp = vRest;
        if (rp.y < 0.095) discard; // the bare foot lives inside the trainer (see buildShoes)
        float ax = abs(rp.x);
        // tank top: hem at the waist, scooped neck, deep armholes, straps over the shoulders
        float scoop = rp.z > 0.0 ? 1.395 - 0.075 * (1.0 - smoothstep(0.0, 0.095, ax)) : 1.44 - 0.03 * (1.0 - smoothstep(0.0, 0.08, ax));
        float strap = smoothstep(0.058, 0.064, ax) * (1.0 - smoothstep(0.124, 0.13, ax));
        float shirtTop = mix(scoop, 1.53, strap);
        float armhole = mix(0.205, 0.128, smoothstep(1.2, 1.4, rp.y));
        float shirt = above(rp.y, 0.975) * (1.0 - above(rp.y, shirtTop)) * (1.0 - above(ax, armhole));
        // shorts: waist to mid-thigh, with a red hem band
        float shorts = above(rp.y, 0.655) * (1.0 - above(rp.y, 1.0)) * (1.0 - shirt);
        float hem = above(rp.y, 0.655) * (1.0 - above(rp.y, 0.672));
        // shoes (red sole) and white ankle socks
        float shoe = 1.0 - above(rp.y, 0.098);
        float sole = 1.0 - above(rp.y, 0.016);
        float sock = above(rp.y, 0.098) * (1.0 - above(rp.y, 0.15));
        // short buzz cut: hairline over the forehead, above the ears, down to the nape
        float hairY = mix(1.755, 1.645, smoothstep(0.07, -0.06, rp.z));
        float ear = step(0.06, ax) * (1.0 - smoothstep(1.7, 1.73, rp.y)) * step(-0.05, rp.z);
        float hair = smoothstep(hairY - 0.008, hairY + 0.035, rp.y) * (1.0 - ear); // faded edges
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.022, 0.017, 0.014), hair);
        vec3 cloth = vec3(0.0);
        cloth = mix(cloth, vec3(0.012, 0.012, 0.014), shirt);
        cloth = mix(cloth, mix(vec3(0.03, 0.03, 0.036), vec3(0.6, 0.02, 0.03), hem), shorts);
        cloth = mix(cloth, vec3(0.82, 0.8, 0.77), sock);
        cloth = mix(cloth, mix(vec3(0.015, 0.015, 0.017), vec3(0.62, 0.03, 0.04), sole), shoe);
        float clothMask = clamp(shirt + shorts + sock + shoe, 0.0, 1.0);
        float clothRough = mix(0.86, 0.5, shoe);
        diffuseColor.rgb = mix(diffuseColor.rgb, cloth, clothMask);`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, 0.95, hair), clothRough, clothMask);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - clothMask;")
      // fabric smooths the muscle relief from the normal map (but still hugs the shape)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, clothMask * 0.55));")
      // warm light bleeding through skin at grazing angles (cheap subsurface stand-in)
      .replace(
        "#include <opaque_fragment>",
        `{
          float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);
          outgoingLight += (1.0 - clothMask) * (1.0 - hair) * diffuseColor.rgb * vec3(0.45, 0.13, 0.07) * (0.04 + fres * 0.4);
        }
        #include <opaque_fragment>`,
      );
  };
  return m;
}

/**
 * Trainers built from the feet themselves: the foot triangles are re-used (same skin + skeleton),
 * pushed out along their normals so the toes merge into one toe box, with a thicker red sole lip,
 * white laces over the instep and a collar that rises at the heel. They hug and follow the feet exactly.
 */
function buildShoes(body: THREE.SkinnedMesh) {
  const g = body.geometry;
  const pos = g.getAttribute("position");
  const src = g.getIndex()!;
  const keep: number[] = [];
  for (let i = 0; i < src.count; i += 3) {
    const a = src.getX(i), b = src.getX(i + 1), c = src.getX(i + 2);
    if (pos.getY(a) < 0.16 && pos.getY(b) < 0.16 && pos.getY(c) < 0.16) keep.push(a, b, c);
  }
  const geo = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "skinIndex", "skinWeight"]) geo.setAttribute(name, g.getAttribute(name));
  geo.setIndex(keep);
  geo.boundingSphere = g.boundingSphere;

  const mat = new THREE.MeshPhysicalMaterial({ color: "#16161a", roughness: 0.62, clearcoat: 0.3, clearcoatRoughness: 0.5 });
  mat.onBeforeCompile = (sh) => {
    const top = "mix(0.128, 0.104, smoothstep(-0.07, 0.0, rp.z))"; // collar: higher at the heel
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;\nvarying float vShoeY;")
      // forefoot → smooth toe cap: project onto an ellipsoid (position + normal) so no toes show.
      // Done before skinning normals are computed, hence at beginnormal.
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        vec3 rp = position;
        vRest = position;
        float tw = smoothstep(0.0, 0.085, rp.z);
        vec3 capC = vec3(sign(rp.x) * 0.112, 0.032, 0.058);
        vec3 capR = vec3(0.053, 0.04, 0.092);
        vec3 capP = capC + normalize((rp - capC) / capR) * capR;
        vec3 capN = normalize((capP - capC) / (capR * capR));
        objectNormal = normalize(mix(objectNormal, capN, tw));`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        transformed = mix(transformed, capP, tw);
        float collar = 1.0 - smoothstep(${top} - 0.03, ${top}, rp.y);
        float sole = 1.0 - smoothstep(0.012, 0.024, rp.y);
        transformed += objectNormal * mix(0.0028, 0.0075 + 0.004 * sole, collar);
        transformed.y = max(transformed.y - 0.004 * sole, -0.016); // flat outsole
        vShoeY = transformed.y;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;\nvarying float vShoeY;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec3 rp = vRest;
        if (rp.y > ${top}) discard;
        float sole = 1.0 - smoothstep(0.006, 0.009, vShoeY); // red outsole band
        float lane = 1.0 - smoothstep(0.014, 0.018, abs(abs(rp.x) - 0.114));
        float laces = lane * smoothstep(-0.02, -0.01, rp.z) * (1.0 - smoothstep(0.065, 0.075, rp.z)) * step(0.05, rp.y) * step(0.5, fract(rp.z * 60.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.03, 0.04), sole);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.84, 0.8), laces);`,
      );
  };
  const shoes = new THREE.SkinnedMesh(geo, mat);
  shoes.name = "Trainers";
  shoes.position.copy(body.position);
  shoes.quaternion.copy(body.quaternion);
  shoes.scale.copy(body.scale);
  shoes.bind(body.skeleton, body.bindMatrix);
  shoes.castShadow = shoes.receiveShadow = true;
  shoes.frustumCulled = false;
  return shoes;
}

/**
 * The athlete. Reads scroll progress from the scene's interaction state, so it stays in lock-step
 * with the bar that BenchScene animates from the same `benchDown()` curve.
 */
export function Athlete() {
  const ix = useInteraction();
  const gltf = useGLTF(ATHLETE_URL);
  const space = useRef<THREE.Group>(null);
  const handFrame = useRef([V(0, 1, 0), V(0, 1, 0)]); // last forearm direction per arm (IK warm start)

  const rig = useMemo(() => {
    const model = cloneSkinned(gltf.scene);
    model.position.copy(ROOT_POS);
    model.quaternion.copy(ROOT_Q);
    model.scale.setScalar(S);
    model.updateMatrixWorld(true); // no parent yet → world == scene frame

    model.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false; // skinned bounds are the T-pose's
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat.name === "MI_Superhero_Male") mesh.material = dressMaterial(mat);
      else {
        const c = mat.clone();
        c.side = THREE.FrontSide;
        if (mat.name === "MI_Hair_1") {
          // the pack tints hair in its own shader; here: dark brows cut out by the texture's alpha
          c.color.set("#2a1c14");
          c.alphaTest = 0.45;
          c.side = THREE.DoubleSide;
        }
        mesh.material = c;
      }
    });

    const body = model.getObjectByName("SuperHero_Male") as THREE.SkinnedMesh;
    body.parent!.add(buildShoes(body));

    const bone = (n: string) => model.getObjectByName(n) as THREE.Bone;
    const bones: THREE.Bone[] = [];
    model.traverse((o) => (o as THREE.Bone).isBone && bones.push(o as THREE.Bone));
    const restLocal = new Map(bones.map((b) => [b, b.quaternion.clone()]));
    const restQ = new Map(bones.map((b) => [b, b.getWorldQuaternion(new THREE.Quaternion())]));
    const restP = (b: THREE.Bone) => b.getWorldPosition(new THREE.Vector3());

    const arms: Arm[] = (["l", "r"] as const).map((s) => {
      const upper = bone(`upperarm_${s}`), fore = bone(`lowerarm_${s}`), hand = bone(`hand_${s}`);
      return {
        side: s === "l" ? -1 : 1,
        clav: bone(`clavicle_${s}`),
        upper,
        fore,
        hand,
        fingers: FINGERS.map((f) => [1, 2, 3].map((k) => bone(`${f}_0${k}_${s}`))),
        thumb: [1, 2, 3].map((k) => bone(`thumb_0${k}_${s}`)),
        l1: restP(fore).distanceTo(restP(upper)),
        l2: restP(hand).distanceTo(restP(fore)),
        a0: restP(fore).sub(restP(upper)).normalize(),
        h0: restP(bone(`middle_01_${s}`)).sub(restP(hand)).normalize(),
      };
    });
    const legs: Leg[] = (["l", "r"] as const).map((s) => {
      const thigh = bone(`thigh_${s}`), calf = bone(`calf_${s}`), foot = bone(`foot_${s}`);
      return {
        side: s === "l" ? -1 : 1,
        thigh,
        calf,
        foot,
        l1: restP(calf).distanceTo(restP(thigh)),
        l2: restP(foot).distanceTo(restP(calf)),
        a0: restP(calf).sub(restP(thigh)).normalize(),
      };
    });
    return { model, bones, restLocal, restQ, arms, legs, neck: bone("neck_01"), head: bone("Head"), spine: bone("spine_03") };
  }, [gltf.scene]);

  useFrame(() => {
    const g = space.current;
    if (!g) return;
    const { bones, restLocal, restQ, arms, legs } = rig;
    const down = benchDown(ix.current.progress);

    // scene-frame helpers (the group's space); all bone maths below happens in this frame
    const gq = g.getWorldQuaternion(_q[0]);
    const gqi = _q[1].copy(gq).invert();
    const posP = (b: THREE.Object3D, out: THREE.Vector3) => g.worldToLocal(b.getWorldPosition(out));
    const quatP = (b: THREE.Object3D, out: THREE.Quaternion) => b.getWorldQuaternion(out).premultiply(gqi);
    const setQuatP = (b: THREE.Object3D, qP: THREE.Quaternion) => {
      const parentW = b.parent!.getWorldQuaternion(_q[2]).invert();
      b.quaternion.copy(parentW.multiply(_q[3].copy(gq).multiply(qP)));
      b.updateMatrixWorld(true);
    };
    const rotateP = (b: THREE.Object3D, delta: THREE.Quaternion) => setQuatP(b, quatP(b, _q[6]).premultiply(delta));
    const axisAngle = (axis: THREE.Vector3, a: number) => _q[5].setFromAxisAngle(axis, a);

    // 1 — back to the T-pose
    for (const b of bones) b.quaternion.copy(restLocal.get(b)!);
    rig.model.updateMatrixWorld(true);

    // 2 — chest lifted a touch, neck extended so the back of the head rests on the pad
    rotateP(rig.spine, axisAngle(Z, -0.05));
    rotateP(rig.neck, axisAngle(Z, 0.2));
    rotateP(rig.head, axisAngle(Z, 0.08));

    // 3 — legs: knees up and slightly out, feet planted flat on the floor
    for (const L of legs) {
      const hip = posP(L.thigh, _v[0]);
      const ankle = _v[1].set(ANKLE.x, ANKLE.y, L.side * ANKLE.z);
      const knee = solveJoint(hip, ankle, _v[2].set(0.15, 1, L.side * 0.5), L.l1, L.l2, _v[3]);
      const a1 = _v[2].subVectors(knee, hip).normalize();
      const shin = _v[0].subVectors(ankle, knee).normalize();
      const front = shin.clone().addScaledVector(a1, -shin.dot(a1)).negate(); // kneecap faces away from the shin
      setQuatP(L.thigh, basisRot(L.a0, UP, a1, front, _q[4]).multiply(restQ.get(L.thigh)!));
      const cur = posP(L.foot, _v[2]).sub(posP(L.calf, _v[0])).normalize();
      rotateP(L.calf, _q[4].setFromUnitVectors(cur, shin.copy(ankle).sub(knee).normalize()));
      const toe = _v[0].set(1, 0, L.side * TOE_OUT).normalize();
      setQuatP(L.foot, basisRot(UP, HEADWARD, toe, _v[2].set(0, 1, 0), _q[4]).multiply(restQ.get(L.foot)!));
    }

    // 4 — arms
    arms.forEach((A, k) => {
      // shoulders protract (rise off the bench) as the bar locks out
      rotateP(A.clav, axisAngle(X, -A.side * (0.04 + 0.13 * (1 - down))));
      const sh = posP(A.upper, _v[0]).clone();
      const bar = _v[1].set(THREE.MathUtils.lerp(BAR_X_TOP, BAR_X_BOTTOM, down), THREE.MathUtils.lerp(BAR_TOP, BAR_BOTTOM, down), A.side * GRIP);

      // hand frame from the forearm: palm faces the feet, wrist extended ~23°; iterate with the IK
      const f = handFrame.current[k];
      const dh = new THREE.Vector3(), nh = new THREE.Vector3(), wrist = new THREE.Vector3(), elbow = new THREE.Vector3();
      for (let it = 0; it < 3; it++) {
        const n0 = _v[2].copy(X).addScaledVector(f, -f.x).normalize();
        const e = 0.4;
        dh.copy(f).multiplyScalar(Math.cos(e)).addScaledVector(n0, -Math.sin(e));
        nh.copy(n0).multiplyScalar(Math.cos(e)).addScaledVector(f, Math.sin(e));
        wrist.copy(bar).addScaledVector(dh, -0.085).addScaledVector(nh, -0.038);
        solveJoint(sh, wrist, _v[3].set(0.35, -1, A.side * 1.1), A.l1, A.l2, elbow);
        f.subVectors(wrist, elbow).normalize();
      }

      // upper arm: points at the elbow, its bend plane facing the forearm
      const a1 = _v[2].subVectors(elbow, sh).normalize();
      setQuatP(A.upper, basisRot(A.a0, UP, a1, f, _q[4]).multiply(restQ.get(A.upper)!));
      // forearm: points at the wrist
      const cur = posP(A.hand, _v[3]).sub(posP(A.fore, _v[4])).normalize();
      rotateP(A.fore, _q[4].setFromUnitVectors(cur, f));

      // hand: absolute orientation; half of its twist about the forearm goes to the forearm (no candy-wrap)
      const handQ = basisRot(A.h0, PALM_OUT, dh, nh, new THREE.Quaternion()).multiply(restQ.get(A.hand)!);
      const follow = quatP(A.fore, _q[4]).multiply(_q[2].copy(restQ.get(A.fore)!).invert()).multiply(restQ.get(A.hand)!);
      const delta = handQ.clone().multiply(follow.invert());
      const proj = f.dot(_v[3].set(delta.x, delta.y, delta.z));
      const twist = new THREE.Quaternion(f.x * proj, f.y * proj, f.z * proj, delta.w).normalize();
      rotateP(A.fore, new THREE.Quaternion().slerp(twist, 0.5));
      setQuatP(A.hand, handQ);

      // fingers close round the bar; the thumb wraps the other way
      const curlAxis = _v[3].crossVectors(dh, nh).normalize();
      for (const chain of A.fingers) chain.forEach((b, j) => rotateP(b, axisAngle(curlAxis, CURL[j])));
      rotateP(A.thumb[0], axisAngle(nh, A.side * 0.9)); // swing across the front of the bar
      rotateP(A.thumb[0], axisAngle(curlAxis, 0.5));
      rotateP(A.thumb[1], axisAngle(curlAxis, -0.5)); // …and wrap back up to meet the fingers
      rotateP(A.thumb[2], axisAngle(curlAxis, -0.6));
    });
  });

  return (
    <group ref={space}>
      <primitive object={rig.model} />
    </group>
  );
}

useGLTF.preload(ATHLETE_URL);
