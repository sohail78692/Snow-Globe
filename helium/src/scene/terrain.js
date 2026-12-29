import * as THREE from 'three';
import { GLOBE, COLORS } from '../config.js';
import { createRockTextures, createSnowSurfaceTextures } from '../textures.js';
import {
  createRng,
  createSnowBlob,
  fbm2D,
  getSnowHeight,
  getSphereRadiusAtY,
  setShadows,
} from '../utils/geometry.js';

/**
 * Shared snow material used across terrain, mounds, roof blankets, and tree snow pillows.
 */
export function createSharedSnowMaterial() {
  const snowTex = createSnowSurfaceTextures();
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    bumpMap: snowTex.bumpMap,
    bumpScale: 0.011,
    roughnessMap: snowTex.roughnessMap,
    roughness: 0.72,
    metalness: 0.0,
    envMapIntensity: 0.9,
  });
}

/**
 * Builds the winter snow terrain clipped snugly to the inside of the glass sphere,
 * including the small frozen ice pond, snow-covered rocks, split-rail wooden fence,
 * distant snow-capped winter mountain ridge, and tiny frosted winter plants.
 */
export function createTerrain(sharedSnowMat) {
  const group = new THREE.Group();
  group.name = 'WinterTerrain';

  const rng = createRng(8842);

  // 1. Sculpted snow ground disc (high-res polar grid for smooth glass-edge clipping)
  const radSegs = 64;
  const ringSegs = 32;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  const colorWhite = new THREE.Color(0xf5f9ff);
  const colorBlueShade = new THREE.Color(0xb8d4f5);
  const colorPondBank = new THREE.Color(0xa6caee);

  for (let ir = 0; ir <= ringSegs; ir++) {
    const t = ir / ringSegs;
    for (let ia = 0; ia <= radSegs; ia++) {
      const angle = (ia / radSegs) * Math.PI * 2;
      // Compute initial height at approximate radius to snap perimeter tightly to glass wall
      const approxR = t * 1.46;
      let x = Math.cos(angle) * approxR;
      let z = Math.sin(angle) * approxR;
      let y = getSnowHeight(x, z);

      // Exact inner sphere radius at this y (small inset so terrain never z-fights glass)
      const wallR = Math.max(0.4, getSphereRadiusAtY(y, 0.01));
      const finalR = t * wallR;
      x = Math.cos(angle) * finalR;
      z = Math.sin(angle) * finalR;
      y = getSnowHeight(x, z);

      positions.push(x, y, z);
      uvs.push(x * 0.45 + 0.5, z * 0.45 + 0.5);

      // Vertex color shading: cool frosty blue in dips & pond bank, bright snow on crests
      const crest = THREE.MathUtils.clamp((y - 0.68) / 0.22, 0, 1);
      const col = colorBlueShade.clone().lerp(colorWhite, crest);
      const pondDist = ((x + 0.10) / 0.52) ** 2 + ((z - 0.78) / 0.36) ** 2;
      if (pondDist < 1.25) {
        col.lerp(colorPondBank, (1 - pondDist / 1.25) * 0.7);
      }
      colors.push(col.r, col.g, col.b);
    }
  }

  const stride = radSegs + 1;
  for (let ir = 0; ir < ringSegs; ir++) {
    for (let ia = 0; ia < radSegs; ia++) {
      const a = ir * stride + ia;
      const b = a + 1;
      const c = (ir + 1) * stride + ia;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  terrainGeo.setIndex(indices);
  terrainGeo.computeVertexNormals();

  const terrainMat = sharedSnowMat.clone();
  terrainMat.vertexColors = true;
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Solid underside snow-skirt hidden completely beneath the brass collar seat
  const skirtGeo = new THREE.CylinderGeometry(1.36, 1.24, 0.34, 64);
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0xcde2f7, roughness: 0.85 });
  const skirt = new THREE.Mesh(skirtGeo, skirtMat);
  skirt.position.y = 0.49;
  group.add(skirt);

  // 2. Small glossy frozen ice pond at front center
  const pondGeo = new THREE.CircleGeometry(0.46, 40);
  pondGeo.rotateX(-Math.PI * 0.5);
  pondGeo.scale(1.18, 1, 0.72);
  const pondMat = new THREE.MeshPhysicalMaterial({
    color: 0x7cb9e8,
    roughness: 0.10,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.86,
    envMapIntensity: 1.5,
  });
  const pond = new THREE.Mesh(pondGeo, pondMat);
  pond.position.set(-0.10, 0.676, 0.78);
  pond.receiveShadow = true;
  group.add(pond);

  // 3. Plush sculpted foreground snowdrifts nestled around snowman & rocks
  const drifts = [
    { x: -0.28, z: 0.64, rx: 0.25, ry: 0.11, rz: 0.19 },
    { x: -0.82, z: 0.60, rx: 0.22, ry: 0.10, rz: 0.17 },
    { x: 0.24, z: 0.74, rx: 0.24, ry: 0.09, rz: 0.16 },
    { x: 1.02, z: 0.44, rx: 0.22, ry: 0.10, rz: 0.17 },
    { x: -1.16, z: 0.30, rx: 0.20, ry: 0.09, rz: 0.16 },
  ];
  drifts.forEach((d) => {
    const mound = createSnowBlob(d.rx, d.ry, d.rz, sharedSnowMat, 20);
    mound.position.set(d.x, getSnowHeight(d.x, d.z) - 0.025, d.z);
    group.add(mound);
  });

  // 4. Snow-covered granite rocks (matching foreground left, center & right stones)
  const rockTex = createRockTextures();
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 0.025,
    color: 0x8d99ae,
    roughness: 0.88,
    metalness: 0.02,
  });

  const rockSpecs = [
    { x: -1.04, z: 0.42, s: 0.145, sy: 0.72 },
    { x: -0.89, z: 0.50, s: 0.095, sy: 0.68 },
    { x: -0.18, z: 0.62, s: 0.135, sy: 0.66 },
    { x: -0.35, z: 0.77, s: 0.088, sy: 0.60 },
    { x: 0.28, z: 0.68, s: 0.075, sy: 0.65 },
    { x: 1.12, z: 0.18, s: 0.105, sy: 0.70 },
    { x: -0.86, z: -0.45, s: 0.115, sy: 0.72 },
  ];

  rockSpecs.forEach((rSpec, idx) => {
    const rg = new THREE.Group();
    const rGeo = new THREE.DodecahedronGeometry(rSpec.s, 1);
    const pos = rGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 0.84 + fbm2D(vx * 12 + idx * 3.1, vz * 12 + vy * 8, 2) * 0.30;
      pos.setXYZ(i, vx * n, vy * rSpec.sy * n, vz * n);
    }
    rGeo.computeVertexNormals();
    const rock = new THREE.Mesh(rGeo, rockMat);
    rock.castShadow = true;
    rock.receiveShadow = true;
    rg.add(rock);

    // Sculpted white snow cap resting on top of rock
    const cap = createSnowBlob(rSpec.s * 0.94, rSpec.s * 0.44, rSpec.s * 0.88, sharedSnowMat, 16);
    cap.position.set(0, rSpec.s * rSpec.sy * 0.56, 0.01);
    rg.add(cap);

    rg.position.set(rSpec.x, getSnowHeight(rSpec.x, rSpec.z) + rSpec.s * 0.14, rSpec.z);
    rg.rotation.y = rng() * Math.PI * 2;
    group.add(rg);
  });

  // 5. Rustic split-rail wooden fence behind foreground objects (left & right of cottage)
  const fenceWoodMat = new THREE.MeshStandardMaterial({
    color: 0x7a4c2a,
    roughness: 0.86,
    metalness: 0.02,
  });

  const buildFenceSegment = (points) => {
    const fGroup = new THREE.Group();
    for (let i = 0; i < points.length; i++) {
      const [px, pz] = points[i];
      const py = getSnowHeight(px, pz);
      const postH = 0.30 + (rng() - 0.5) * 0.03;

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.058, postH, 0.052), fenceWoodMat);
      post.position.set(px, py + postH * 0.5 - 0.03, pz);
      post.rotation.y = Math.atan2(pz, px) * 0.15;
      post.rotation.z = (rng() - 0.5) * 0.06;
      post.castShadow = true;
      post.receiveShadow = true;
      fGroup.add(post);

      // Cute tiny snow cap atop each post
      const cap = createSnowBlob(0.038, 0.022, 0.034, sharedSnowMat, 10);
      cap.position.set(px, py + postH - 0.022, pz);
      fGroup.add(cap);

      if (i < points.length - 1) {
        const [nx, nz] = points[i + 1];
        const ny = getSnowHeight(nx, nz);
        const dx = nx - px;
        const dz = nz - pz;
        const len = Math.hypot(dx, dz) + 0.02;
        const angle = -Math.atan2(dz, dx);

        [0.10, 0.21].forEach((rh) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.034, 0.024), fenceWoodMat);
          const my = (py + ny) * 0.5 + rh - 0.03;
          rail.position.set((px + nx) * 0.5, my, (pz + nz) * 0.5);
          rail.rotation.y = angle;
          rail.rotation.z = Math.atan2(ny - py, len);
          rail.castShadow = true;
          rail.receiveShadow = true;
          fGroup.add(rail);

          // Thin ribbon of snow along top rail
          if (rh > 0.18) {
            const railSnow = new THREE.Mesh(new THREE.BoxGeometry(len * 0.88, 0.018, 0.026), sharedSnowMat);
            railSnow.position.set((px + nx) * 0.5, my + 0.022, (pz + nz) * 0.5);
            railSnow.rotation.y = angle;
            railSnow.rotation.z = Math.atan2(ny - py, len);
            fGroup.add(railSnow);
          }
        });
      }
    }
    return fGroup;
  };

  // Fence curving behind snowman to cottage left side
  group.add(
    buildFenceSegment([
      [-0.36, 0.14],
      [-0.18, 0.06],
      [0.01, -0.02],
      [0.18, -0.06],
    ])
  );
  // Fence extending right behind the presents
  group.add(
    buildFenceSegment([
      [0.98, 0.06],
      [1.14, 0.14],
      [1.28, 0.22],
    ])
  );
  // Rear fence section completing the 360° miniature village
  group.add(
    buildFenceSegment([
      [-0.95, -0.92],
      [-0.72, -1.04],
      [-0.48, -1.08],
    ])
  );

  // 6. Subtle distant snow-covered winter mountain ridges hugging the back horizon
  const mtnMat = new THREE.MeshStandardMaterial({
    color: 0xd9ecff,
    roughness: 0.85,
    metalness: 0.0,
  });
  const mountainSpecs = [
    { a: -2.18, r: 1.16, h: 0.28, rad: 0.44 },
    { a: -1.78, r: 1.22, h: 0.36, rad: 0.52 },
    { a: -1.30, r: 1.18, h: 0.30, rad: 0.46 },
    { a: -0.92, r: 1.14, h: 0.24, rad: 0.40 },
    { a: -2.52, r: 1.12, h: 0.22, rad: 0.38 },
  ];
  mountainSpecs.forEach((m) => {
    // Broad gently-sloped rolling snow hills / foothills so back 360° view feels organic
    const geo = new THREE.SphereGeometry(m.rad, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
    geo.scale(1.18, m.h / m.rad, 0.72);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 0.86 + fbm2D(vx * 4.5 + m.a, vz * 4.5, 2) * 0.28;
      pos.setXYZ(i, vx * n, vy * (0.92 + n * 0.12), vz * n);
    }
    geo.computeVertexNormals();
    const peak = new THREE.Mesh(geo, mtnMat);
    const mx = Math.cos(m.a) * m.r;
    const mz = Math.sin(m.a) * m.r;
    peak.position.set(mx, getSnowHeight(mx, mz) - 0.14, mz);
    peak.rotation.y = m.a + Math.PI * 0.5;
    peak.receiveShadow = true;
    group.add(peak);
  });

  // 7. Tiny frosted winter evergreen plants poking out of the snow near rocks
  const plantMat = new THREE.MeshStandardMaterial({ color: 0x2d5e42, roughness: 0.82 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xd12630, roughness: 0.45 });
  const plantSpots = [
    [-0.95, 0.56],
    [-0.25, 0.72],
    [0.26, 0.62],
    [1.06, 0.30],
    [-1.12, 0.24],
    [0.90, -0.78],
  ];
  plantSpots.forEach(([px, pz]) => {
    const pg = new THREE.Group();
    const count = 4 + Math.floor(rng() * 3);
    for (let i = 0; i < count; i++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.085, 5), plantMat);
      const a = (i / count) * Math.PI * 2 + rng() * 0.4;
      blade.position.set(Math.cos(a) * 0.02, 0.032, Math.sin(a) * 0.02);
      blade.rotation.z = Math.cos(a) * 0.45;
      blade.rotation.x = Math.sin(a) * 0.45;
      pg.add(blade);
    }
    if (rng() > 0.45) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), berryMat);
      berry.position.set(0.01, 0.04, 0.01);
      pg.add(berry);
    }
    pg.position.set(px, getSnowHeight(px, pz) - 0.01, pz);
    group.add(pg);
  });

  return setShadows(group, false, true);
}
