import * as THREE from 'three';
import { GLOBE } from '../config.js';

/**
 * Deterministic PRNG (Mulberry32) so procedural placement stays consistent.
 */
export function createRng(seed = 123456) {
  let state = seed >>> 0;
  return function rng() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Smooth 2D value noise for terrain mounds and subtle organic variations.
 */
function hash2(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function noise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x, z, octaves = 3) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise2D(x * freq, z * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

/**
 * Maximum horizontal radius inside the snow globe at a given world Y height.
 */
export function getSphereRadiusAtY(y, pad = 0.0) {
  const dy = y - GLOBE.centerY;
  const maxR = GLOBE.innerRadius - pad;
  const sq = maxR * maxR - dy * dy;
  return sq > 0 ? Math.sqrt(sq) : 0;
}

/**
 * Height of the interior winter snow terrain at world (x, z).
 * Shared by terrain geometry and every interior object so nothing floats or sinks.
 */
export function getSnowHeight(x, z) {
  const r = Math.hypot(x, z);

  // Base undulating snow deck sitting just above the golden collar
  let h = 0.725;

  // Gently rise toward the back hemisphere for dramatic cinematic depth
  const backSlope = THREE.MathUtils.clamp((-z + 0.2) * 0.12, -0.02, 0.24);
  h += backSlope;

  // Gentle organic snow drifts
  h += (fbm2D(x * 1.15 + 4.1, z * 1.15 - 2.3, 3) - 0.5) * 0.11;

  // Carved icy pond in the front center between snowman and cottage
  const pondDx = (x + 0.10) / 0.52;
  const pondDz = (z - 0.78) / 0.36;
  const pondDist = pondDx * pondDx + pondDz * pondDz;
  if (pondDist < 1.35) {
    const dip = Math.pow(Math.max(0, 1 - pondDist / 1.35), 1.6);
    h -= dip * 0.095;
  }

  // Slight raised cozy platform pad where the cottage sits
  const cotDx = x - 0.56;
  const cotDz = z + 0.18;
  const cotDist = Math.hypot(cotDx, cotDz);
  if (cotDist < 0.72) {
    const blend = THREE.MathUtils.smoothstep(cotDist, 0.28, 0.72);
    h = THREE.MathUtils.lerp(0.79, h, blend);
  }

  // Slight mound under the hero Christmas tree
  const treeDist = Math.hypot(x + 0.20, z + 0.62);
  if (treeDist < 0.72) {
    const mound = Math.pow(1 - treeDist / 0.72, 1.5);
    h += mound * 0.085;
  }

  // Soft snow pillow mounds framing the foreground left and right edges
  const leftMound = Math.exp(-((x + 0.42) ** 2 + (z - 0.68) ** 2) / 0.11);
  h += leftMound * 0.09;

  const frontMound = Math.exp(-((x + 0.85) ** 2 + (z - 0.55) ** 2) / 0.16);
  h += frontMound * 0.07;

  const rightMound = Math.exp(-((x - 1.18) ** 2 + (z - 0.38) ** 2) / 0.16);
  h += rightMound * 0.08;

  // Lift terrain gently at the perimeter to hug the curved glass bowl
  if (r > 1.10) {
    const edge = THREE.MathUtils.clamp((r - 1.10) / 0.45, 0, 1);
    h += edge * edge * 0.11;
  }

  return h;
}

/**
 * Enable castShadow / receiveShadow recursively on a mesh or group.
 */
export function setShadows(object, cast = true, receive = true) {
  object.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return object;
}

/**
 * Create a smooth plush snow-puff cluster resting on surfaces or roofs.
 */
export function createSnowBlob(rx, ry, rz, material, detail = 18) {
  const geo = new THREE.SphereGeometry(1, detail, Math.max(12, Math.floor(detail * 0.7)));
  geo.scale(rx, ry, rz);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Build a flat-ish satin ribbon strip following a 3D CatmullRomCurve3,
 * orienting the ribbon width cleanly across a reference normal.
 */
export function createRibbonStripGeometry(curve, width, segments = 32, thickness = 0.018, twistFn = null) {
  const frames = curve.computeFrenetFrames(segments, false);
  const halfW = width * 0.5;
  const halfT = thickness * 0.5;

  const positions = [];
  const uvs = [];
  const indices = [];

  // Cross-section profile (rounded flat ribbon): 4 edges * 2 sides
  const profile = [
    [-halfW, -halfT * 0.6],
    [-halfW * 0.75, -halfT],
    [halfW * 0.75, -halfT],
    [halfW, -halfT * 0.6],
    [halfW, halfT * 0.6],
    [halfW * 0.75, halfT],
    [-halfW * 0.75, halfT],
    [-halfW, halfT * 0.6],
  ];
  const pLen = profile.length;

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const pt = curve.getPointAt(u);
    const tangent = frames.tangents[i];
    let normal = frames.normals[i].clone();
    let binormal = frames.binormals[i].clone();

    if (twistFn) {
      const angle = twistFn(u);
      const q = new THREE.Quaternion().setFromAxisAngle(tangent, angle);
      normal.applyQuaternion(q);
      binormal.applyQuaternion(q);
    }

    for (let j = 0; j < pLen; j++) {
      const [px, py] = profile[j];
      const v = pt
        .clone()
        .addScaledVector(binormal, px)
        .addScaledVector(normal, py);
      positions.push(v.x, v.y, v.z);
      uvs.push(u, j / pLen);
    }
  }

  for (let i = 0; i < segments; i++) {
    const a0 = i * pLen;
    const b0 = (i + 1) * pLen;
    for (let j = 0; j < pLen; j++) {
      const jn = (j + 1) % pLen;
      const a = a0 + j;
      const b = b0 + j;
      const c = b0 + jn;
      const d = a0 + jn;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
