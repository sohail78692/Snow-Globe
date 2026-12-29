import * as THREE from 'three';
import { COLORS } from '../config.js';
import { createGlowSpriteTexture } from '../textures.js';
import { createRng, createSnowBlob, getSnowHeight, setShadows } from '../utils/geometry.js';

/**
 * Generates one lush drooping 3D pine bough frond with a sculpted snow cushion resting on top.
 */
function buildPineBough(length, width, pineMat, snowMat, withSnow = true) {
  const bGroup = new THREE.Group();

  // Slightly arched tapered diamond/triangle frond extruded with thickness
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.48, 0);
  shape.lineTo(-width * 0.24, length * 0.55);
  shape.lineTo(0, length);
  shape.lineTo(width * 0.24, length * 0.55);
  shape.lineTo(width * 0.48, 0);
  shape.quadraticCurveTo(0, -length * 0.08, -width * 0.48, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.020,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI * 0.5);
  // Subtle natural downward droop along frond tip
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vz = pos.getZ(i);
    const vy = pos.getY(i);
    const t = Math.max(0, vz / Math.max(0.01, length));
    pos.setY(i, vy - t * t * length * 0.26);
  }
  geo.computeVertexNormals();

  const frond = new THREE.Mesh(geo, pineMat);
  frond.castShadow = true;
  frond.receiveShadow = true;
  bGroup.add(frond);

  if (withSnow) {
    const snowCap = createSnowBlob(width * 0.34, 0.048, length * 0.44, snowMat, 10);
    snowCap.position.set(0, 0.025 - length * 0.055, length * 0.46);
    snowCap.rotation.x = 0.24;
    bGroup.add(snowCap);
  }

  return bGroup;
}

/**
 * Builds a crisp 3D faceted five-pointed golden star topper.
 */
function buildStarTopper(starMat, glowSpriteTex) {
  const starGroup = new THREE.Group();
  const outerR = 0.21;
  const innerR = 0.088;

  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 + Math.PI * 0.5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.018);

  const star = new THREE.Mesh(geo, starMat);
  starGroup.add(star);

  // Subtle glowing warm halo behind the star
  const haloMat = new THREE.SpriteMaterial({
    map: glowSpriteTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(0.68, 0.68, 1);
  starGroup.add(halo);

  return { starGroup, haloMat };
}

/**
 * Builds the Hero Christmas Tree with real layered pine boughs, snow cushions,
 * spiral light garland, twinkling warm lights, red/gold ornaments, and glowing star.
 */
export function createHeroTree(sharedSnowMat) {
  const group = new THREE.Group();
  group.name = 'HeroChristmasTree';

  const rng = createRng(3301);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f2c17, roughness: 0.92 });
  const pineDarkMat = new THREE.MeshStandardMaterial({ color: COLORS.pineDark, roughness: 0.80, metalness: 0.02 });
  const pineMidMat = new THREE.MeshStandardMaterial({ color: COLORS.pineMid, roughness: 0.76, metalness: 0.02 });

  const redOrnMat = new THREE.MeshStandardMaterial({
    color: 0xd21f2e,
    roughness: 0.22,
    metalness: 0.72,
    envMapIntensity: 1.35,
  });
  const goldOrnMat = new THREE.MeshStandardMaterial({
    color: 0xf4c652,
    roughness: 0.20,
    metalness: 0.92,
    envMapIntensity: 1.45,
  });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x1d4029, roughness: 0.88 });
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffc83b,
    emissive: new THREE.Color(0xff9c14),
    emissiveIntensity: 1.55,
    roughness: 0.16,
    metalness: 0.88,
  });

  const glowSpriteTex = createGlowSpriteTexture('#fff3b0', 'rgba(255, 182, 46, 0.85)', 'rgba(255, 140, 18, 0)');

  // Tapered woody trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.125, 1.95, 12), trunkMat);
  trunk.position.y = 0.95;
  group.add(trunk);

  // 8 lush tiered whorls of individual drooping pine boughs + snow cushions
  const tiers = [
    { y: 0.44, count: 10, len: 0.68, w: 0.40, pitch: 0.12 },
    { y: 0.68, count: 9, len: 0.62, w: 0.37, pitch: 0.14 },
    { y: 0.91, count: 9, len: 0.54, w: 0.33, pitch: 0.16 },
    { y: 1.13, count: 8, len: 0.47, w: 0.30, pitch: 0.18 },
    { y: 1.34, count: 7, len: 0.39, w: 0.26, pitch: 0.20 },
    { y: 1.54, count: 6, len: 0.32, w: 0.23, pitch: 0.24 },
    { y: 1.72, count: 5, len: 0.25, w: 0.19, pitch: 0.28 },
    { y: 1.88, count: 4, len: 0.17, w: 0.14, pitch: 0.36 },
  ];

  tiers.forEach((tier, ti) => {
    const angleOffset = ti * 0.42;
    const mat = ti % 2 === 0 ? pineDarkMat : pineMidMat;

    for (let i = 0; i < tier.count; i++) {
      const a = angleOffset + (i / tier.count) * Math.PI * 2 + (rng() - 0.5) * 0.16;
      const bough = buildPineBough(
        tier.len * (0.94 + rng() * 0.12),
        tier.w * (0.94 + rng() * 0.12),
        mat,
        sharedSnowMat,
        true
      );
      bough.position.set(0, tier.y + (rng() - 0.5) * 0.04, 0);
      bough.rotation.y = a;
      bough.rotation.x = tier.pitch;
      group.add(bough);
    }

    // Add lush red & gold spherical ornaments nestled around outer bough tips
    if (ti < 6) {
      const ornCount = Math.max(3, Math.floor(tier.count * 0.65));
      for (let k = 0; k < ornCount; k++) {
        const oa = angleOffset + (k / ornCount) * Math.PI * 2 + 0.28 + (rng() - 0.5) * 0.2;
        const r = tier.len * (0.78 + rng() * 0.12);
        const orn = new THREE.Mesh(
          new THREE.SphereGeometry(0.040 + rng() * 0.010, 14, 12),
          (k + ti) % 2 === 0 ? redOrnMat : goldOrnMat
        );
        orn.position.set(Math.sin(oa) * r, tier.y - 0.045 - rng() * 0.04, Math.cos(oa) * r);
        group.add(orn);
      }
    }
  });

  // Spiral fairy-light garland cord wrapping gracefully from bottom to crown
  const garlandPts = [];
  const turns = 4.6;
  const steps = 88;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = THREE.MathUtils.lerp(0.42, 1.82, t);
    const radius = THREE.MathUtils.lerp(0.68, 0.14, Math.pow(t, 0.92)) + Math.sin(t * Math.PI * 9.2) * 0.018;
    const a = t * Math.PI * 2 * turns - 0.3;
    garlandPts.push(new THREE.Vector3(Math.sin(a) * radius, y, Math.cos(a) * radius));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(garlandPts);
  const garlandMesh = new THREE.Mesh(new THREE.TubeGeometry(garlandCurve, 96, 0.0045, 6, false), wireMat);
  group.add(garlandMesh);

  // Warm twinkling Christmas bulbs along the garland
  const fairyBulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.032, 10, 8);
  const bulbCount = 34;
  for (let i = 0; i < bulbCount; i++) {
    const t = (i + 0.35) / bulbCount;
    const pt = garlandCurve.getPointAt(t);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xffdf6b });
    const bulb = new THREE.Mesh(bulbGeo, bMat);
    bulb.position.copy(pt);
    group.add(bulb);

    const sMat = new THREE.SpriteMaterial({
      map: glowSpriteTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(sMat);
    sprite.scale.set(0.28, 0.28, 1);
    sprite.position.copy(pt);
    group.add(sprite);

    fairyBulbs.push({
      bMat,
      sMat,
      phase: rng() * Math.PI * 2,
      speed: 2.0 + rng() * 2.4,
    });
  }

  // Glowing golden star topper
  const { starGroup, haloMat } = buildStarTopper(starMat, glowSpriteTex);
  starGroup.position.set(0, 2.08, 0);
  group.add(starGroup);

  // Soft warm illumination radiating softly around the Christmas tree
  const treeLight = new THREE.PointLight(0xffcb66, 1.35, 2.2, 2.0);
  treeLight.position.set(0.05, 1.25, 0.45);
  group.add(treeLight);

  // Seat solidly behind snowman and slightly left of cottage
  const posX = -0.22;
  const posZ = -0.62;
  group.position.set(posX, getSnowHeight(posX, posZ) - 0.12, posZ);
  group.scale.setScalar(1.06);

  setShadows(group, true, true);

  const updateLights = (time) => {
    fairyBulbs.forEach((b) => {
      const pulse = 0.62 + 0.38 * (Math.sin(time * b.speed + b.phase) * 0.5 + 0.5);
      b.sMat.opacity = 0.45 + pulse * 0.48;
      const tone = 0.8 + pulse * 0.25;
      b.bMat.color.setRGB(Math.min(1, 1.0 * tone), Math.min(1, 0.88 * tone), Math.min(1, 0.52 * tone));
    });
    const starPulse = 0.88 + 0.12 * Math.sin(time * 2.6);
    starMat.emissiveIntensity = 1.55 * starPulse;
    haloMat.opacity = 0.65 * starPulse;
    treeLight.intensity = 1.25 * (0.94 + Math.sin(time * 1.8) * 0.06);
  };

  return { group, updateLights };
}

/**
 * Builds smaller heavily snow-covered evergreen pine trees framing the left, right,
 * and rear background inside the snow globe.
 */
export function createBackgroundPines(sharedSnowMat) {
  const group = new THREE.Group();
  group.name = 'BackgroundPines';

  const rng = createRng(6120);
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x3b6e68, roughness: 0.84, metalness: 0.0 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x523422, roughness: 0.92 });

  const makeMiniPine = (scale) => {
    const pg = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, 0.24, 8), trunkMat);
    trunk.position.y = 0.10;
    pg.add(trunk);

    const layers = [
      { y: 0.20, r: 0.34, h: 0.32, count: 6 },
      { y: 0.38, r: 0.27, h: 0.28, count: 6 },
      { y: 0.54, r: 0.20, h: 0.25, count: 5 },
      { y: 0.68, r: 0.13, h: 0.22, count: 4 },
    ];
    layers.forEach((l, li) => {
      for (let i = 0; i < l.count; i++) {
        const a = li * 0.5 + (i / l.count) * Math.PI * 2 + rng() * 0.2;
        const bough = buildPineBough(l.r, l.r * 0.72, pineMat, sharedSnowMat, true);
        bough.position.y = l.y;
        bough.rotation.y = a;
        bough.rotation.x = 0.22;
        pg.add(bough);
      }
    });

    // Snowy crown cap tip
    const tip = createSnowBlob(0.065, 0.095, 0.065, sharedSnowMat, 10);
    tip.position.y = 0.84;
    pg.add(tip);

    pg.scale.setScalar(scale);
    return pg;
  };

  const specs = [
    { x: -1.16, z: -0.58, s: 0.92 }, // Left background pine behind street lamp
    { x: 1.08, z: -0.66, s: 1.06 },  // Right background pine behind cottage
    { x: -0.78, z: -1.04, s: 0.78 }, // Rear-left
    { x: 0.42, z: -1.18, s: 0.72 },  // Rear-center-right
  ];

  specs.forEach((sp) => {
    const pine = makeMiniPine(sp.s);
    pine.position.set(sp.x, getSnowHeight(sp.x, sp.z) - 0.04, sp.z);
    pine.rotation.y = rng() * Math.PI * 2;
    group.add(pine);
  });

  return setShadows(group, true, true);
}
