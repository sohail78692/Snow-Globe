import * as THREE from 'three';
import { GLOBE_CENTER_Y, GLOBE_RADIUS } from '../constants.js';

/**
 * Deterministic snow ground surface height inside the globe.
 * Shared across all interior props so every object sits firmly on the snow.
 */
export function getSnowHeight(x, z) {
  const r = Math.hypot(x, z);
  let y = -0.23;

  // Soft undulating foreground snowdrifts
  y += Math.sin(x * 1.65 + 0.5) * Math.cos(z * 1.45 - 0.3) * 0.055;
  y += Math.cos(x * 3.1 - z * 2.4) * 0.022;

  // Gentle depression in front-center for the glossy frozen pond/stream
  const pondDx = (x + 0.12) / 0.58;
  const pondDz = (z - 1.18) / 0.42;
  const pondDist2 = pondDx * pondDx + pondDz * pondDz;
  if (pondDist2 < 1.6) {
    y -= Math.exp(-pondDist2 * 1.8) * 0.15;
  }

  // Slight cozy snow mound under the snowman (front-left)
  const smDist2 = (x + 0.66) ** 2 + (z - 0.66) ** 2;
  y += Math.exp(-smDist2 * 2.6) * 0.055;

  // Gently level pad beneath the cottage (mid-right)
  const cotDist2 = ((x - 0.78) / 0.75) ** 2 + ((z + 0.05) / 0.72) ** 2;
  if (cotDist2 < 1.4) {
    const blend = Math.exp(-cotDist2 * 2.0);
    y = THREE.MathUtils.lerp(y, -0.19, blend * 0.7);
  }

  // Subtle upward snow hill rise toward the back of the globe for depth
  if (z < -0.3) {
    const backT = Math.min(1, (-z - 0.3) / 1.55);
    y += backT * backT * 0.24;
  }

  // Smoothly curve outer rim down slightly so it tucks cleanly inside the glass sphere
  if (r > 1.72) {
    const edgeT = Math.min(1, (r - 1.72) / 0.36);
    y -= edgeT * edgeT * 0.22;
  }

  return y;
}

/**
 * Helper to build a sculpted dark winter rock draped with a thick white snow cap.
 */
function createSnowRock(radius, rockMat, snowMat, seed = 1) {
  const group = new THREE.Group();

  const geo = new THREE.IcosahedronGeometry(radius, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n =
      1 +
      0.16 * Math.sin(vx * 7.2 + seed * 3.1) * Math.cos(vz * 6.4 - seed) +
      0.1 * Math.cos(vy * 8.0 + seed * 5.0);
    pos.setXYZ(i, vx * n * 1.18, vy * n * 0.74, vz * n * 1.04);
  }
  geo.computeVertexNormals();

  const rockMesh = new THREE.Mesh(geo, rockMat);
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  group.add(rockMesh);

  // Fitted snow cap draping over the top half of the rock
  const capGeo = new THREE.SphereGeometry(radius * 1.03, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54);
  const cPos = capGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i);
    const vy = cPos.getY(i);
    const vz = cPos.getZ(i);
    const n =
      1 +
      0.14 * Math.sin(vx * 7.2 + seed * 3.1) * Math.cos(vz * 6.4 - seed) +
      0.08 * Math.cos(vy * 8.0 + seed * 5.0);
    // Slightly scalloped lower snow lip
    const rimWave = vy < radius * 0.2 ? Math.sin(Math.atan2(vz, vx) * 5 + seed) * 0.025 : 0;
    cPos.setXYZ(i, vx * n * 1.19, vy * n * 0.78 + radius * 0.08 + rimWave, vz * n * 1.05);
  }
  capGeo.computeVertexNormals();

  const capMesh = new THREE.Mesh(capGeo, snowMat);
  capMesh.castShadow = true;
  capMesh.receiveShadow = true;
  group.add(capMesh);

  return group;
}

/**
 * Helper to create a tiny winter frosted evergreen tuft peeking out of the snow.
 */
function createWinterShrub(scale, leafMat, snowMat) {
  const group = new THREE.Group();
  const bladeGeo = new THREE.ConeGeometry(0.045, 0.17, 6);
  const count = 7;

  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const tilt = 0.28 + (i % 2) * 0.22;
    const blade = new THREE.Mesh(bladeGeo, leafMat);
    blade.position.set(Math.cos(ang) * 0.03, 0.07, Math.sin(ang) * 0.03);
    blade.rotation.z = -Math.cos(ang) * tilt;
    blade.rotation.x = Math.sin(ang) * tilt;
    blade.castShadow = true;
    group.add(blade);
  }

  const frostTip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), snowMat);
  frostTip.scale.set(1.2, 0.55, 1.2);
  frostTip.position.y = 0.1;
  group.add(frostTip);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds a rustic wooden picket fence segment between two XZ points with individual
 * beveled vertical slats, cross-rails, thicker end posts, and snow caps.
 */
function createFenceSection(p0, p1, postCount, woodMat, snowMat) {
  const group = new THREE.Group();
  const dx = p1[0] - p0[0];
  const dz = p1[1] - p0[1];
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);

  const picketGeo = new THREE.BoxGeometry(0.048, 0.34, 0.022);
  const railGeo = new THREE.BoxGeometry(0.024, 0.036, length);
  const capGeo = new THREE.SphereGeometry(0.032, 10, 8);

  // Horizontal upper & lower rails positioned along the midpoint
  const midX = (p0[0] + p1[0]) * 0.5;
  const midZ = (p0[1] + p1[1]) * 0.5;
  const midY = getSnowHeight(midX, midZ);

  for (const ry of [0.1, 0.24]) {
    const rail = new THREE.Mesh(railGeo, woodMat);
    rail.position.set(midX, midY + ry, midZ);
    rail.rotation.y = angle;
    rail.castShadow = true;
    rail.receiveShadow = true;
    group.add(rail);
  }

  for (let i = 0; i < postCount; i++) {
    const t = postCount === 1 ? 0.5 : i / (postCount - 1);
    const px = THREE.MathUtils.lerp(p0[0], p1[0], t);
    const pz = THREE.MathUtils.lerp(p0[1], p1[1], t);
    const py = getSnowHeight(px, pz);

    const isEnd = i === 0 || i === postCount - 1;
    const post = new THREE.Mesh(picketGeo, woodMat);
    post.position.set(px, py + (isEnd ? 0.175 : 0.16), pz);
    post.rotation.y = angle + Math.PI / 2;
    if (isEnd) post.scale.set(1.22, 1.08, 1.6);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    // Puffy little snow cap resting on each picket top
    const snowCap = new THREE.Mesh(capGeo, snowMat);
    snowCap.scale.set(isEnd ? 1.25 : 0.95, 0.55, 0.85);
    snowCap.position.set(px, py + (isEnd ? 0.36 : 0.335), pz);
    snowCap.rotation.y = angle + Math.PI / 2;
    group.add(snowCap);
  }

  return group;
}

/**
 * Creates the sculpted interior snow ground, frozen front pond, distant snowy winter mountains,
 * snow-covered foreground rocks, rustic wooden picket fence, and tiny winter shrubs.
 */
export function createWinterTerrain(textures) {
  const terrainGroup = new THREE.Group();
  terrainGroup.name = 'WinterTerrain';

  const snowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eef5ff'),
    bumpMap: textures.snow.bumpMap,
    bumpScale: 0.022,
    roughnessMap: textures.snow.roughnessMap,
    roughness: 0.74,
    metalness: 0.03,
  });

  const mountainSnowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d2e4fa'),
    bumpMap: textures.snow.bumpMap,
    bumpScale: 0.02,
    roughness: 0.82,
    metalness: 0.02,
  });

  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.rock.map,
    bumpMap: textures.rock.bumpMap,
    bumpScale: 0.03,
    roughness: 0.86,
    metalness: 0.05,
    color: new THREE.Color('#8e9cb2'),
  });

  const fenceWoodMat = new THREE.MeshStandardMaterial({
    map: textures.cabinWood.map,
    bumpMap: textures.cabinWood.bumpMap,
    bumpScale: 0.015,
    roughness: 0.74,
    metalness: 0.03,
    color: new THREE.Color('#b67848'),
  });

  const shrubMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#255c37'),
    roughness: 0.82,
  });

  // 1. Sculpted circular snow terrain cap + solid underside bowl filling lower glass
  const radialSegs = 72;
  const ringSegs = 32;
  const maxTerrainR = 2.04;

  const positions = [];
  const uvs = [];
  const indices = [];

  // Center vertex
  positions.push(0, getSnowHeight(0, 0), 0);
  uvs.push(0.5, 0.5);

  for (let ir = 1; ir <= ringSegs; ir++) {
    const frac = ir / ringSegs;
    const r = frac * maxTerrainR;
    for (let ia = 0; ia <= radialSegs; ia++) {
      const ang = (ia / radialSegs) * Math.PI * 2;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      let y = getSnowHeight(x, z);

      // Ensure outer ring always sits cleanly inside sphere shell
      const maxSphereR = Math.sqrt(Math.max(0.01, (GLOBE_RADIUS - 0.05) ** 2 - (y - GLOBE_CENTER_Y) ** 2));
      const clampScale = r > maxSphereR ? maxSphereR / r : 1.0;
      const cx = x * clampScale;
      const cz = z * clampScale;
      if (ir === ringSegs) {
        y = Math.min(y, -0.45);
      }

      positions.push(cx, y, cz);
      uvs.push(0.5 + cx / (maxTerrainR * 2), 0.5 + cz / (maxTerrainR * 2));
    }
  }

  const stride = radialSegs + 1;
  // Center fan
  for (let ia = 0; ia < radialSegs; ia++) {
    indices.push(0, 1 + ia + 1, 1 + ia);
  }
  // Concentric rings
  for (let ir = 1; ir < ringSegs; ir++) {
    const rowStart = 1 + (ir - 1) * stride;
    const nextRow = 1 + ir * stride;
    for (let ia = 0; ia < radialSegs; ia++) {
      const a = rowStart + ia;
      const b = rowStart + ia + 1;
      const c = nextRow + ia + 1;
      const d = nextRow + ia;
      indices.push(a, b, c, a, c, d);
    }
  }

  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  terrainGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  terrainGeo.setIndex(indices);
  terrainGeo.computeVertexNormals();

  const snowGround = new THREE.Mesh(terrainGeo, snowMat);
  snowGround.receiveShadow = true;
  snowGround.castShadow = true;
  snowGround.name = 'SnowGround';
  terrainGroup.add(snowGround);

  // Lower solid snowy bowl skirt so no underside gap ever appears when looking from below
  const skirtGeo = new THREE.CylinderGeometry(1.94, 1.82, 0.32, 64, 1, false);
  const skirtMesh = new THREE.Mesh(skirtGeo, snowMat);
  skirtMesh.position.y = -0.58;
  terrainGroup.add(skirtMesh);

  // Extra fluffy foreground snowdrift mounds framing the frozen pond cleanly
  const driftSpecs = [
    { pos: [-0.55, -0.22, 1.06], scale: [0.42, 0.18, 0.34] },
    { pos: [0.48, -0.23, 1.18], scale: [0.46, 0.17, 0.34] },
    { pos: [-1.18, -0.21, 0.98], scale: [0.44, 0.2, 0.34] },
    { pos: [1.18, -0.23, 0.96], scale: [0.44, 0.18, 0.36] },
    { pos: [-1.5, -0.2, 0.02], scale: [0.4, 0.2, 0.42] },
  ];
  const driftGeo = new THREE.SphereGeometry(1, 24, 16);
  for (const d of driftSpecs) {
    const mound = new THREE.Mesh(driftGeo, snowMat);
    mound.position.set(...d.pos);
    mound.scale.set(...d.scale);
    mound.receiveShadow = true;
    mound.castShadow = true;
    terrainGroup.add(mound);
  }

  // 2. Glossy frozen winter brook/pond in front-center hollow
  const pondMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#5a9ee0'),
    roughness: 0.07,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.95,
    envMapIntensity: 1.5,
  });
  const pondGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.024, 40);
  const pond = new THREE.Mesh(pondGeo, pondMat);
  pond.scale.set(1.12, 1, 0.72);
  pond.position.set(-0.08, -0.32, 1.24);
  pond.receiveShadow = true;
  pond.name = 'FrozenPond';
  terrainGroup.add(pond);

  // 3. Snow-covered foreground & mid-ground rocks
  const rockSpecs = [
    { pos: [-1.32, 0.86], r: 0.2, rotY: 0.4, seed: 1 },
    { pos: [-0.36, 1.16], r: 0.19, rotY: 1.5, seed: 2 },
    { pos: [0.16, 1.32], r: 0.13, rotY: 2.2, seed: 3 },
    { pos: [1.34, 0.86], r: 0.16, rotY: 0.9, seed: 4 },
    { pos: [-1.55, -0.08], r: 0.17, rotY: 3.1, seed: 5 },
  ];
  for (const rs of rockSpecs) {
    const rock = createSnowRock(rs.r, rockMat, snowMat, rs.seed);
    const gy = getSnowHeight(rs.pos[0], rs.pos[1]);
    rock.position.set(rs.pos[0], gy + rs.r * 0.22, rs.pos[1]);
    rock.rotation.y = rs.rotY;
    terrainGroup.add(rock);
  }

  // 4. Tiny winter decorative plants/shrubs peeking through snow
  const shrubSpecs = [
    { pos: [-1.18, 0.96], scale: 0.95 },
    { pos: [-1.52, 0.65], scale: 0.85 },
    { pos: [0.14, 1.18], scale: 0.8 },
    { pos: [1.45, 0.65], scale: 0.88 },
    { pos: [-0.14, 0.82], scale: 0.72 },
  ];
  for (const sh of shrubSpecs) {
    const shrub = createWinterShrub(sh.scale, shrubMat, snowMat);
    const gy = getSnowHeight(sh.pos[0], sh.pos[1]);
    shrub.position.set(sh.pos[0], gy - 0.01, sh.pos[1]);
    terrainGroup.add(shrub);
  }

  // 5. Rustic wooden picket fence behind snowman & flanking the cottage
  terrainGroup.add(createFenceSection([-0.24, 0.36], [0.26, 0.3], 5, fenceWoodMat, snowMat));
  terrainGroup.add(createFenceSection([1.22, 0.3], [1.66, 0.12], 5, fenceWoodMat, snowMat));
  terrainGroup.add(createFenceSection([-1.28, 0.05], [-0.95, 0.12], 4, fenceWoodMat, snowMat));

  // 6. Distant sculpted smooth snow-covered winter hills/mountains tucked cleanly inside rear sphere
  const mountainSpecs = [
    { pos: [-0.92, -1.26], r: 0.62, h: 0.42, seed: 11 },
    { pos: [-0.3, -1.36], r: 0.68, h: 0.48, seed: 12 },
    { pos: [0.36, -1.34], r: 0.65, h: 0.44, seed: 13 },
    { pos: [0.94, -1.24], r: 0.58, h: 0.38, seed: 14 },
  ];

  for (const m of mountainSpecs) {
    // Smooth organic alpine dome-peak (no harsh low-poly pyramid facets!)
    const mGeo = new THREE.SphereGeometry(m.r, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const mPos = mGeo.attributes.position;
    for (let i = 0; i < mPos.count; i++) {
      const vx = mPos.getX(i);
      const vy = mPos.getY(i);
      const vz = mPos.getZ(i);
      const topness = Math.max(0, vy / m.r);
      // Taper gently toward a soft rounded alpine crest with subtle ridges
      const pinch = 1 - topness * 0.32;
      const ridge = 1 + 0.12 * Math.sin(Math.atan2(vz, vx) * 4 + m.seed) * (1 - topness * 0.5);
      const yLift = Math.pow(topness, 0.85) * m.h;
      mPos.setXYZ(i, vx * pinch * ridge, yLift, vz * pinch * ridge * 0.76);
    }
    mGeo.computeVertexNormals();

    const peak = new THREE.Mesh(mGeo, mountainSnowMat);
    const gy = getSnowHeight(m.pos[0], m.pos[1]) - 0.14;
    peak.position.set(m.pos[0], gy, m.pos[1]);
    peak.rotation.y = m.seed * 0.6;
    peak.receiveShadow = true;
    terrainGroup.add(peak);
  }

  return terrainGroup;
}
