import * as THREE from 'three';
import { GLOBE_CENTER_Y, GLOBE_RADIUS } from '../constants.js';

const INNER_R = GLOBE_RADIUS - 0.16;
const FLOOR_Y = -0.22;

function randomPointInSphere(maxR, minY = FLOOR_Y + 0.08) {
  for (let tries = 0; tries < 24; tries++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2 * Math.PI;
    const phi = Math.acos(2 * v - 1);
    const r = maxR * Math.cbrt(Math.random());
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = GLOBE_CENTER_Y + r * Math.cos(phi);
    const z = r * Math.sin(phi) * Math.sin(theta);
    if (y >= minY) return { x, y, z };
  }
  return { x: 0, y: GLOBE_CENTER_Y + 1.2, z: 0 };
}

function respawnAtTop(maxR) {
  // Spawn across upper hemisphere dome for natural continuous snowfall
  const theta = Math.random() * Math.PI * 2;
  const rHoriz = Math.sqrt(Math.random()) * (maxR * 0.86);
  const x = Math.cos(theta) * rHoriz;
  const z = Math.sin(theta) * rHoriz;
  const maxDy = Math.sqrt(Math.max(0.05, maxR * maxR - rHoriz * rHoriz));
  const y = GLOBE_CENTER_Y + maxDy * (0.45 + Math.random() * 0.52);
  return { x, y, z };
}

/**
 * Real-time GPU snowfall particle system + slowly tumbling crystalline decorative snowflakes,
 * strictly bounded inside the glass sphere with vortex swirl response when shaken.
 */
export function createSnowSystem(textures) {
  const group = new THREE.Group();
  group.name = 'SnowParticleSystem';

  // 1. Fine & medium falling snow particles (620 crisp snow beads — never washes out interior!)
  const count = 620;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);

  const velX = new Float32Array(count);
  const velY = new Float32Array(count);
  const velZ = new Float32Array(count);
  const fallSpeed = new Float32Array(count);
  const driftPhase = new Float32Array(count);
  const driftFreq = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const p = randomPointInSphere(INNER_R);
    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;

    // Mix of crisp snowy beads and delicate snow flurries matching reference
    const tier = Math.random();
    if (tier > 0.88) {
      sizes[i] = 13 + Math.random() * 8; // prominent round snow dots
      fallSpeed[i] = 0.22 + Math.random() * 0.14;
      alphas[i] = 0.86 + Math.random() * 0.14;
    } else if (tier > 0.45) {
      sizes[i] = 7.5 + Math.random() * 5.5;
      fallSpeed[i] = 0.16 + Math.random() * 0.12;
      alphas[i] = 0.7 + Math.random() * 0.25;
    } else {
      sizes[i] = 4.2 + Math.random() * 3.5;
      fallSpeed[i] = 0.11 + Math.random() * 0.1;
      alphas[i] = 0.52 + Math.random() * 0.3;
    }

    driftPhase[i] = Math.random() * Math.PI * 2;
    driftFreq[i] = 0.6 + Math.random() * 1.1;
  }

  const snowGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  snowGeo.setAttribute('position', posAttr);
  snowGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  snowGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

  const snowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
      uViewportScale: { value: THREE.MathUtils.clamp(window.innerWidth / 1100, 0.52, 1.1) },
      uBoost: { value: 0 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      uniform float uPixelRatio;
      uniform float uViewportScale;
      uniform float uBoost;
      varying float vAlpha;

      void main() {
        vAlpha = aAlpha * (1.0 + uBoost * 0.25);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * uViewportScale * (6.2 / max(1.2, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying float vAlpha;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        // Crisp pearlescent snow bead (sharp white disc, soft anti-aliased edge)
        float core = smoothstep(0.5, 0.26, d);
        vec3 col = mix(vec3(0.86, 0.94, 1.0), vec3(1.0), core);
        gl_FragColor = vec4(col, core * vAlpha);
      }
    `,
  });

  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.renderOrder = 10;
  group.add(snowPoints);

  // 2. Larger floating decorative crystalline 6-pointed snowflakes (22 delicate crystals)
  const decorativeFlakes = [];
  const flakeGeo = new THREE.PlaneGeometry(1, 1);

  // Hand-curated hero upper-sky coordinates echoing the reference image + 360° surround flakes
  const curatedPositions = [
    [-1.12, 2.74, 0.35, 0.3],
    [0.72, 2.98, 0.28, 0.34],
    [-1.08, 2.16, 0.52, 0.24],
    [0.62, 2.26, 0.45, 0.22],
    [-0.1, 3.45, 0.2, 0.21],
    [0.58, 3.42, -0.1, 0.2],
  ];

  const totalFlakes = 22;
  for (let i = 0; i < totalFlakes; i++) {
    const tex = textures.snowflakes[i % textures.snowflakes.length];
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: i < curatedPositions.length ? 0.88 : 0.62 + Math.random() * 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
      color: new THREE.Color('#eef7ff'),
    });

    const mesh = new THREE.Mesh(flakeGeo, mat);
    mesh.renderOrder = 12;

    let x, y, z, scale;
    if (i < curatedPositions.length) {
      [x, y, z, scale] = curatedPositions[i];
    } else {
      const p = randomPointInSphere(INNER_R * 0.88, GLOBE_CENTER_Y - 0.5);
      x = p.x;
      y = p.y;
      z = p.z;
      scale = 0.14 + Math.random() * 0.14;
    }

    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale);
    mesh.rotation.z = Math.random() * Math.PI * 2;
    group.add(mesh);

    decorativeFlakes.push({
      mesh,
      vx: 0,
      vy: 0,
      vz: 0,
      fallSpeed: 0.055 + Math.random() * 0.05,
      spinSpeed: (Math.random() - 0.5) * 0.55,
      phase: Math.random() * Math.PI * 2,
      baseScale: scale,
    });
  }

  let swirlEnergy = 0;

  function triggerShake() {
    swirlEnergy = 1.0;

    // Kick fine snow particles into an energetic upward spherical vortex!
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const px = positions[ix];
      const py = positions[ix + 1] - GLOBE_CENTER_Y;
      const pz = positions[ix + 2];
      const horizR = Math.max(0.15, Math.hypot(px, pz));

      // Tangential swirl + upward lift + turbulent burst
      const swirlSpeed = 1.6 + Math.random() * 2.2;
      velX[i] += (-pz / horizR) * swirlSpeed + (Math.random() - 0.5) * 1.4;
      velZ[i] += (px / horizR) * swirlSpeed + (Math.random() - 0.5) * 1.4;
      velY[i] += 0.9 + Math.random() * 1.9 - py * 0.25;
    }

    // Kick decorative crystalline snowflakes into gentle swirling dance
    for (const f of decorativeFlakes) {
      const px = f.mesh.position.x;
      const pz = f.mesh.position.z;
      const horizR = Math.max(0.2, Math.hypot(px, pz));
      f.vx += (-pz / horizR) * 1.1 + (Math.random() - 0.5) * 0.6;
      f.vz += (px / horizR) * 1.1 + (Math.random() - 0.5) * 0.6;
      f.vy += 0.45 + Math.random() * 0.8;
    }
  }

  function update(dt, elapsed, camera) {
    // Keep snow particle pixel scale balanced across desktop and narrow mobile screens
    snowMat.uniforms.uViewportScale.value = THREE.MathUtils.clamp(window.innerWidth / 1100, 0.52, 1.1);
    // Decay shake swirl energy gracefully over ~6 seconds
    swirlEnergy = Math.max(0, swirlEnergy - dt * 0.16);
    snowMat.uniforms.uBoost.value = swirlEnergy;

    const damping = Math.exp(-dt * 1.15);

    // 1. Update 840 snow particles
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      let px = positions[ix];
      let py = positions[ix + 1];
      let pz = positions[ix + 2];

      // Maintain gentle continuous swirl while swirlEnergy > 0
      if (swirlEnergy > 0.02) {
        const horizR = Math.max(0.15, Math.hypot(px, pz));
        velX[i] += (-pz / horizR) * swirlEnergy * 1.15 * dt;
        velZ[i] += (px / horizR) * swirlEnergy * 1.15 * dt;
      }

      velX[i] *= damping;
      velY[i] *= damping;
      velZ[i] *= damping;

      // Gentle ambient horizontal flutter
      const swayX = Math.sin(elapsed * driftFreq[i] + driftPhase[i]) * 0.11;
      const swayZ = Math.cos(elapsed * driftFreq[i] * 0.85 + driftPhase[i]) * 0.11;

      const effectiveFall = fallSpeed[i] * (1.0 + swirlEnergy * 0.65);

      px += (velX[i] + swayX) * dt;
      py += (velY[i] - effectiveFall) * dt;
      pz += (velZ[i] + swayZ) * dt;

      // Keep strictly inside spherical glass boundary
      const dy = py - GLOBE_CENTER_Y;
      const dist2 = px * px + dy * dy + pz * pz;
      if (dist2 > INNER_R * INNER_R) {
        const dist = Math.sqrt(dist2);
        const nx = px / dist;
        const ny = dy / dist;
        const nz = pz / dist;
        px = nx * (INNER_R - 0.02);
        py = GLOBE_CENTER_Y + ny * (INNER_R - 0.02);
        pz = nz * (INNER_R - 0.02);

        // Reflect velocity gently inward
        const dot = velX[i] * nx + velY[i] * ny + velZ[i] * nz;
        if (dot > 0) {
          velX[i] -= 1.4 * dot * nx;
          velY[i] -= 1.4 * dot * ny;
          velZ[i] -= 1.4 * dot * nz;
        }
      }

      // Respawn smoothly at upper dome when reaching snowy ground
      if (py < FLOOR_Y) {
        const fresh = respawnAtTop(INNER_R);
        px = fresh.x;
        py = fresh.y;
        pz = fresh.z;
        velX[i] *= 0.2;
        velY[i] = 0;
        velZ[i] *= 0.2;
      }

      positions[ix] = px;
      positions[ix + 1] = py;
      positions[ix + 2] = pz;
    }

    posAttr.needsUpdate = true;

    // 2. Update floating crystalline decorative snowflakes (billboard toward camera + gentle roll)
    for (const f of decorativeFlakes) {
      f.vx *= damping;
      f.vy *= damping;
      f.vz *= damping;

      const swayX = Math.sin(elapsed * 0.55 + f.phase) * 0.06;
      const swayZ = Math.cos(elapsed * 0.48 + f.phase) * 0.06;

      f.mesh.position.x += (f.vx + swayX) * dt;
      f.mesh.position.y += (f.vy - f.fallSpeed) * dt;
      f.mesh.position.z += (f.vz + swayZ) * dt;

      // Keep cleanly inside sphere
      const p = f.mesh.position;
      const dy = p.y - GLOBE_CENTER_Y;
      const dist = Math.hypot(p.x, dy, p.z);
      const maxFlakeR = INNER_R - 0.16;
      if (dist > maxFlakeR) {
        const s = maxFlakeR / dist;
        p.x *= s;
        p.y = GLOBE_CENTER_Y + dy * s;
        p.z *= s;
        f.vx *= -0.5;
        f.vz *= -0.5;
      }

      if (p.y < FLOOR_Y + 0.55) {
        const fresh = respawnAtTop(maxFlakeR);
        p.set(fresh.x, fresh.y, fresh.z);
        f.vy = 0;
      }

      // Face camera softly while spinning gently around view axis
      f.mesh.quaternion.copy(camera.quaternion);
      f.mesh.rotateZ(elapsed * f.spinSpeed + f.phase);
    }
  }

  return {
    group,
    triggerShake,
    update,
    getSwirlEnergy: () => swirlEnergy,
  };
}
