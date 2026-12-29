import * as THREE from 'three';
import { GLOBE } from '../config.js';
import { createRng, getSnowHeight } from '../utils/geometry.js';

/**
 * Generates a delicate 3D crystalline 6-pointed snowflake geometry (merged thin prisms)
 * so the larger floating snowflakes genuinely tumble in 3D space!
 */
function buildCrystalSnowflakeGeo(radius = 0.072) {
  const positions = [];
  const normals = [];
  const addQuad = (a, b, c, d) => {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    for (let i = 0; i < 6; i++) normals.push(nx / l, ny / l, nz / l);
  };

  const addBar = (len, w, t, ox, oy, rotZ) => {
    const cs = Math.cos(rotZ);
    const sn = Math.sin(rotZ);
    const pt = (x, y, z) => {
      const lx = x;
      const ly = y;
      return [ox + lx * cs - ly * sn, oy + lx * sn + ly * cs, z];
    };
    const hw = w * 0.5;
    const ht = t * 0.5;
    const p0 = pt(-hw, 0, ht), p1 = pt(hw, 0, ht), p2 = pt(hw, len, ht), p3 = pt(-hw, len, ht);
    const q0 = pt(-hw, 0, -ht), q1 = pt(hw, 0, -ht), q2 = pt(hw, len, -ht), q3 = pt(-hw, len, -ht);
    addQuad(p0, p1, p2, p3);
    addQuad(q1, q0, q3, q2);
    addQuad(p1, q1, q2, p2);
    addQuad(q0, p0, p3, q3);
  };

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cs = Math.cos(a);
    const sn = Math.sin(a);
    // Main crystal spine
    addBar(radius, radius * 0.14, radius * 0.08, 0, 0, a);
    // Outer chevron arms
    const bx = -sn * radius * 0.58;
    const by = cs * radius * 0.58;
    addBar(radius * 0.38, radius * 0.11, radius * 0.07, bx, by, a + 0.92);
    addBar(radius * 0.38, radius * 0.11, radius * 0.07, bx, by, a - 0.92);
    // Inner chevron arms
    const ix = -sn * radius * 0.32;
    const iy = cs * radius * 0.32;
    addBar(radius * 0.24, radius * 0.10, radius * 0.07, ix, iy, a + 0.92);
    addBar(radius * 0.24, radius * 0.10, radius * 0.07, ix, iy, a - 0.92);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geo;
}

/**
 * Helper to generate a random point uniformly distributed inside the upper globe hemisphere.
 */
function sampleInsideGlobe(rng, minY = 0.85, maxR = GLOBE.snowBoundRadius) {
  for (let tries = 0; tries < 40; tries++) {
    const x = (rng() * 2 - 1) * maxR;
    const y = minY + rng() * (GLOBE.centerY + maxR - minY);
    const z = (rng() * 2 - 1) * maxR;
    if (Math.hypot(x, y - GLOBE.centerY, z) < maxR) {
      return [x, y, z];
    }
  }
  return [0, GLOBE.centerY + 0.8, 0];
}

/**
 * Builds the real-time animated snowfall system:
 *  - ~760 soft glowing white snow particles (custom GLSL bokeh Points shader)
 *  - 20 tumbling 3D crystalline decorative snowflakes (InstancedMesh)
 *  - Swirling vortex physics triggered when shaking the snow globe!
 */
export function createSnowSystem() {
  const group = new THREE.Group();
  group.name = 'SnowParticleSystem';

  const rng = createRng(20251225);

  // 1. Fine Falling Snow Particles (Points with custom soft circular GLSL shader)
  const COUNT = 800;
  const positions = new Float32Array(COUNT * 3);
  const sizes = new Float32Array(COUNT);
  const speeds = new Float32Array(COUNT);
  const phases = new Float32Array(COUNT);
  const vx = new Float32Array(COUNT);
  const vy = new Float32Array(COUNT);
  const vz = new Float32Array(COUNT);
  const activeRatio = new Float32Array(COUNT); // lets normal vs heavy mode show/hide subsets gracefully

  for (let i = 0; i < COUNT; i++) {
    const [x, y, z] = sampleInsideGlobe(rng, 0.80, GLOBE.snowBoundRadius);
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const sizeRand = rng();
    sizes[i] = sizeRand > 0.90 ? 18 + rng() * 14 : 6.5 + rng() * 10.5;
    speeds[i] = 0.14 + rng() * 0.24;
    phases[i] = rng() * Math.PI * 2;
    activeRatio[i] = i / COUNT;
    vx[i] = 0;
    vy[i] = 0;
    vz[i] = 0;
  }

  const pGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  pGeo.setAttribute('position', posAttr);
  pGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  pGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  pGeo.setAttribute('aActive', new THREE.BufferAttribute(activeRatio, 1));

  const pMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.5) },
      uTime: { value: 0 },
      uDensity: { value: 0.65 }, // rises to 1.0 during heavy snow or shake!
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute float aActive;
      uniform float uPixelRatio;
      uniform float uTime;
      uniform float uDensity;
      varying float vAlpha;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float dist = max(1.0, -mvPosition.z);
        gl_PointSize = aSize * uPixelRatio * (5.2 / dist);
        float twinkle = 0.78 + 0.22 * sin(uTime * 2.4 + aPhase);
        float visible = step(aActive, uDensity);
        vAlpha = twinkle * visible * 0.92;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.01) discard;
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.14, d);
        gl_FragColor = vec4(0.95, 0.98, 1.0, soft * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(pGeo, pMat);
  points.renderOrder = 14;
  group.add(points);

  // 2. Decorative Larger Floating 3D Crystalline Snowflakes (InstancedMesh!)
  const flakeCount = 20;
  const flakeGeo = buildCrystalSnowflakeGeo(0.088);
  const flakeMat = new THREE.MeshStandardMaterial({
    color: 0xeef7ff,
    emissive: new THREE.Color(0x8cc2ff),
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const flakeMesh = new THREE.InstancedMesh(flakeGeo, flakeMat, flakeCount);
  flakeMesh.renderOrder = 15;
  group.add(flakeMesh);

  const flakes = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < flakeCount; i++) {
    const [x, y, z] = sampleInsideGlobe(rng, 1.65, GLOBE.snowBoundRadius - 0.18);
    flakes.push({
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(0, 0, 0),
      rot: new THREE.Euler(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI),
      rotSpeed: new THREE.Vector3((rng() - 0.5) * 0.6, (rng() - 0.5) * 0.7, (rng() - 0.5) * 0.5),
      scale: 0.55 + rng() * 0.78,
      fallSpeed: 0.055 + rng() * 0.075,
      phase: rng() * Math.PI * 2,
    });
  }

  let swirlEnergy = 0;
  let heavyMode = false;

  const triggerShake = (strength = 1.0) => {
    swirlEnergy = Math.min(1.6, swirlEnergy + strength * 1.15);

    // Kick particles off the floor and into a lively upward swirling vortex inside the sphere!
    for (let i = 0; i < COUNT; i++) {
      const px = positions[i * 3];
      const py = positions[i * 3 + 1];
      const pz = positions[i * 3 + 2];

      const radialLen = Math.hypot(px, pz) || 0.001;
      const tangX = -pz / radialLen;
      const tangZ = px / radialLen;

      const boost = (0.75 + rng() * 1.25) * strength;
      vx[i] += tangX * (1.25 * boost) + (rng() - 0.5) * 1.1 * boost;
      vz[i] += tangZ * (1.25 * boost) + (rng() - 0.5) * 1.1 * boost;
      // Lift low snow particles upward strongly
      const liftBias = py < 1.8 ? 1.5 : 0.7;
      vy[i] += (0.55 + rng() * 1.1) * boost * liftBias;
    }

    flakes.forEach((f) => {
      const radialLen = Math.hypot(f.pos.x, f.pos.z) || 0.001;
      const tx = -f.pos.z / radialLen;
      const tz = f.pos.x / radialLen;
      f.vel.x += tx * (0.9 * strength) + (rng() - 0.5) * 0.6;
      f.vel.z += tz * (0.9 * strength) + (rng() - 0.5) * 0.6;
      f.vel.y += (0.45 + rng() * 0.65) * strength;
      f.rotSpeed.set((rng() - 0.5) * 3.0, (rng() - 0.5) * 3.0, (rng() - 0.5) * 2.6);
    });
  };

  const setHeavyMode = (enabled) => {
    heavyMode = enabled;
  };

  const update = (dt, time) => {
    swirlEnergy = Math.max(0, swirlEnergy - dt * 0.24);
    const targetDensity = heavyMode || swirlEnergy > 0.08 ? 1.0 : 0.62;
    pMat.uniforms.uDensity.value += (targetDensity - pMat.uniforms.uDensity.value) * Math.min(1, dt * 3.0);
    pMat.uniforms.uTime.value = time;

    const boundR = GLOBE.snowBoundRadius;
    const speedScale = heavyMode ? 1.38 : 1.0;

    for (let i = 0; i < COUNT; i++) {
      let px = positions[i * 3];
      let py = positions[i * 3 + 1];
      let pz = positions[i * 3 + 2];

      // Subtle continuous swirl drag while globe settles after shaking
      if (swirlEnergy > 0.02) {
        const rLen = Math.hypot(px, pz) || 0.001;
        vx[i] += (-pz / rLen) * swirlEnergy * dt * 1.1;
        vz[i] += (px / rLen) * swirlEnergy * dt * 1.1;
      }

      // Exponential damping on impulse velocities
      const damp = Math.exp(-dt * 1.35);
      vx[i] *= damp;
      vy[i] *= damp;
      vz[i] *= damp;

      // Natural gentle sinusoidal drift + gravity fall
      const driftX = Math.sin(time * 0.72 + phases[i]) * 0.11;
      const driftZ = Math.cos(time * 0.58 + phases[i] * 1.3) * 0.10;

      px += (driftX + vx[i]) * dt;
      py += (-speeds[i] * speedScale + vy[i]) * dt;
      pz += (driftZ + vz[i]) * dt;

      // Spherical containment bounce inside the curved glass wall
      const dy = py - GLOBE.centerY;
      const dist = Math.hypot(px, dy, pz);
      if (dist > boundR) {
        const inv = 1 / dist;
        const nx = px * inv;
        const ny = dy * inv;
        const nz = pz * inv;
        px = nx * (boundR - 0.015);
        py = GLOBE.centerY + ny * (boundR - 0.015);
        pz = nz * (boundR - 0.015);
        // Reflect slightly inward
        const vn = vx[i] * nx + vy[i] * ny + vz[i] * nz;
        if (vn > 0) {
          vx[i] -= 1.45 * vn * nx;
          vy[i] -= 1.45 * vn * ny;
          vz[i] -= 1.45 * vn * nz;
        }
      }

      // Respawn gently inside upper dome once reaching the snow floor
      const floorY = getSnowHeight(px, pz) + 0.02;
      if (py < floorY) {
        const [rx, ry, rz] = sampleInsideGlobe(rng, GLOBE.centerY + 0.35, boundR - 0.06);
        px = rx;
        py = ry;
        pz = rz;
        vx[i] = 0;
        vy[i] = 0;
        vz[i] = 0;
      }

      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;
    }
    posAttr.needsUpdate = true;

    // Update tumbling 3D crystalline snowflakes
    for (let i = 0; i < flakeCount; i++) {
      const f = flakes[i];
      const damp = Math.exp(-dt * 1.25);
      f.vel.multiplyScalar(damp);

      f.pos.x += (Math.sin(time * 0.48 + f.phase) * 0.075 + f.vel.x) * dt;
      f.pos.y += (-f.fallSpeed * speedScale + f.vel.y) * dt;
      f.pos.z += (Math.cos(time * 0.42 + f.phase * 1.2) * 0.07 + f.vel.z) * dt;

      f.rot.x += f.rotSpeed.x * dt;
      f.rot.y += f.rotSpeed.y * dt;
      f.rot.z += f.rotSpeed.z * dt;
      // Gently calm rotational speed back toward serene tumbling
      f.rotSpeed.lerp(new THREE.Vector3(0.18, 0.25, 0.14), dt * 0.5);

      // Keep inside glass sphere
      const dy = f.pos.y - GLOBE.centerY;
      const dist = Math.hypot(f.pos.x, dy, f.pos.z);
      const fBound = boundR - 0.14;
      if (dist > fBound) {
        const s = (fBound - 0.01) / dist;
        f.pos.x *= s;
        f.pos.y = GLOBE.centerY + dy * s;
        f.pos.z *= s;
        f.vel.multiplyScalar(-0.4);
      }

      if (f.pos.y < getSnowHeight(f.pos.x, f.pos.z) + 0.12) {
        const [rx, ry, rz] = sampleInsideGlobe(rng, GLOBE.centerY + 0.65, fBound);
        f.pos.set(rx, ry, rz);
      }

      dummy.position.copy(f.pos);
      dummy.rotation.copy(f.rot);
      dummy.scale.setScalar(f.scale);
      dummy.updateMatrix();
      flakeMesh.setMatrixAt(i, dummy.matrix);
    }
    flakeMesh.instanceMatrix.needsUpdate = true;
  };

  const setPixelRatio = (pr) => {
    pMat.uniforms.uPixelRatio.value = pr;
  };

  return {
    group,
    update,
    triggerShake,
    setHeavyMode,
    setPixelRatio,
    getSwirlEnergy: () => swirlEnergy,
  };
}
