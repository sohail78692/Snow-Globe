import * as THREE from 'three';
import { getSnowHeight } from './terrain.js';

/**
 * Helper to create a sculpted 3D pine bough frond with snow draped across its top.
 */
function createPineBough(length, width, pineMat, snowMat) {
  const bough = new THREE.Group();

  // Tapered sculpted evergreen bough cluster (3 overlapping sub-cones for lush needle silhouette)
  const mainGeo = new THREE.ConeGeometry(width * 0.52, length, 7);
  mainGeo.rotateX(Math.PI / 2);
  mainGeo.translate(0, 0, length * 0.48);
  mainGeo.scale(1.15, 0.58, 1.0);
  const mainMesh = new THREE.Mesh(mainGeo, pineMat);
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  bough.add(mainMesh);

  for (const side of [-1, 1]) {
    const subGeo = new THREE.ConeGeometry(width * 0.36, length * 0.76, 6);
    subGeo.rotateX(Math.PI / 2);
    subGeo.translate(0, 0, length * 0.38);
    subGeo.scale(1.05, 0.55, 1.0);
    const sub = new THREE.Mesh(subGeo, pineMat);
    sub.rotation.y = side * 0.38;
    sub.position.set(side * width * 0.12, -0.012, length * 0.14);
    sub.castShadow = true;
    sub.receiveShadow = true;
    bough.add(sub);
  }

  // Fitted pillowed white snow blanket draped across top of the branch (leaving green needles clearly visible below!)
  const snowGeo = new THREE.SphereGeometry(1, 12, 9);
  const snowBlanket = new THREE.Mesh(snowGeo, snowMat);
  snowBlanket.scale.set(width * 0.38, width * 0.16, length * 0.38);
  snowBlanket.position.set(0, width * 0.15, length * 0.48);
  snowBlanket.castShadow = true;
  snowBlanket.receiveShadow = true;
  bough.add(snowBlanket);

  // Secondary puffy snow tuft near tip
  const tipSnow = new THREE.Mesh(snowGeo, snowMat);
  tipSnow.scale.set(width * 0.28, width * 0.13, length * 0.2);
  tipSnow.position.set(0, width * 0.11, length * 0.78);
  tipSnow.receiveShadow = true;
  bough.add(tipSnow);

  return bough;
}

/**
 * Helper to create a sculpted 3D faceted 5-pointed golden Christmas star topper.
 */
function createStarTopper(glowTex) {
  const group = new THREE.Group();

  const outerR = 0.24;
  const innerR = 0.098;
  const depth = 0.065;

  // Build true 3D beveled faceted star (front & back apexes meeting 10 perimeter points)
  const positions = [];
  const indices = [];

  // 0: front center peak, 1: back center peak
  positions.push(0, 0, depth);
  positions.push(0, 0, -depth);

  // 2..11: alternating outer and inner star vertices around Z=0
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    positions.push(Math.cos(a) * r, Math.sin(a) * r, 0);
  }

  for (let i = 0; i < 10; i++) {
    const curr = 2 + i;
    const next = 2 + ((i + 1) % 10);
    // Front facet
    indices.push(0, curr, next);
    // Back facet
    indices.push(1, next, curr);
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  starGeo.setIndex(indices);
  starGeo.computeVertexNormals();

  const starMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe066'),
    emissive: new THREE.Color('#ffbe2e'),
    emissiveIntensity: 1.55,
    metalness: 0.78,
    roughness: 0.2,
  });

  const starMesh = new THREE.Mesh(starGeo, starMat);
  starMesh.castShadow = false;
  group.add(starMesh);

  // Warm golden halo sprite behind star
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color('#ffd86b'),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.scale.set(0.88, 0.88, 1);
  group.add(halo);

  return { group, starMat, halo };
}

/**
 * Builds the grand hero 3D Christmas Tree positioned behind the snowman and left of the cottage,
 * with layered snow-covered pine branches, twinkling fairy light garland, red & gold ornaments,
 * and a glowing golden 3D star topper.
 */
export function createHeroChristmasTree(textures) {
  const tree = new THREE.Group();
  tree.name = 'HeroChristmasTree';

  const posX = -0.32;
  const posZ = -0.62;
  const baseY = getSnowHeight(posX, posZ) - 0.04;
  tree.position.set(posX, baseY, posZ);

  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.cabinWood.map,
    roughness: 0.88,
    color: new THREE.Color('#5a341c'),
  });

  const pineDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0f3d1f'),
    roughness: 0.8,
    metalness: 0.02,
  });

  const pineRichMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#19582e'),
    roughness: 0.76,
    metalness: 0.02,
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eaf3ff'),
    bumpMap: textures.snow.bumpMap,
    bumpScale: 0.018,
    roughnessMap: textures.snow.roughnessMap,
    roughness: 0.78,
    metalness: 0.01,
  });

  const redOrnMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d82224'),
    metalness: 0.45,
    roughness: 0.18,
  });

  const goldOrnMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f4c44e'),
    metalness: 0.88,
    roughness: 0.16,
  });

  const wireMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1a3820'),
    roughness: 0.8,
  });

  // 1. Central sturdy trunk + core inner foliage cone (eliminates any see-through gaps)
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 2.75, 12), trunkMat);
  trunk.position.y = 1.38;
  trunk.castShadow = true;
  tree.add(trunk);

  const innerCore = new THREE.Mesh(new THREE.ConeGeometry(0.76, 2.68, 12), pineDarkMat);
  innerCore.position.y = 1.65;
  innerCore.castShadow = true;
  innerCore.receiveShadow = true;
  tree.add(innerCore);

  // 2. 8 lush overlapping tiers of sculpted 3D snow-covered pine boughs
  const tierSpecs = [
    { y: 0.42, count: 11, len: 0.94, width: 0.48, droop: 0.34, startR: 0.14 },
    { y: 0.76, count: 10, len: 0.85, width: 0.45, droop: 0.32, startR: 0.12 },
    { y: 1.1,  count: 10, len: 0.76, width: 0.42, droop: 0.30, startR: 0.1 },
    { y: 1.44, count: 9,  len: 0.66, width: 0.38, droop: 0.28, startR: 0.09 },
    { y: 1.76, count: 8,  len: 0.56, width: 0.34, droop: 0.26, startR: 0.07 },
    { y: 2.06, count: 7,  len: 0.46, width: 0.3,  droop: 0.23, startR: 0.05 },
    { y: 2.34, count: 6,  len: 0.36, width: 0.25, droop: 0.2,  startR: 0.04 },
    { y: 2.6,  count: 5,  len: 0.26, width: 0.2,  droop: 0.16, startR: 0.02 },
  ];

  const ornGeo = new THREE.SphereGeometry(0.052, 14, 12);

  tierSpecs.forEach((tier, tIdx) => {
    const angleOffset = tIdx * 0.47;
    for (let i = 0; i < tier.count; i++) {
      const a = angleOffset + (i / tier.count) * Math.PI * 2;
      const mat = (i + tIdx) % 2 === 0 ? pineRichMat : pineDarkMat;
      const bough = createPineBough(tier.len, tier.width, mat, snowMat);
      bough.position.set(Math.sin(a) * tier.startR, tier.y, Math.cos(a) * tier.startR);
      bough.rotation.y = a;
      bough.rotation.x = tier.droop;
      tree.add(bough);

      // Hang glossy red & gold ornaments on alternating branches
      if (tIdx < 7 && (i + tIdx) % 2 === 0) {
        const reach = tier.startR + tier.len * 0.72;
        const ornY = tier.y - Math.sin(tier.droop) * tier.len * 0.72 - 0.035;
        const orn = new THREE.Mesh(ornGeo, (i + tIdx * 3) % 3 === 0 ? goldOrnMat : redOrnMat);
        orn.position.set(Math.sin(a + 0.14) * reach, ornY, Math.cos(a + 0.14) * reach);
        const s = 0.85 + (1 - tIdx / 8) * 0.3;
        orn.scale.setScalar(s);
        orn.castShadow = true;
        tree.add(orn);
      }
    }
  });

  // Top snowy pine crown spire beneath the star
  const apexCone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 8), pineRichMat);
  apexCone.position.y = 2.86;
  tree.add(apexCone);

  const apexSnow = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), snowMat);
  apexSnow.scale.set(1.1, 0.75, 1.1);
  apexSnow.position.y = 2.88;
  tree.add(apexSnow);

  // 3. Spiraling golden fairy-light garland + 42 twinkling warm-yellow bulbs!
  const spiralPoints = [];
  const turns = 4.5;
  const totalSteps = 120;
  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const y = 0.44 + t * 2.26;
    const radius = THREE.MathUtils.lerp(0.98, 0.24, Math.pow(t, 0.92));
    const angle = t * turns * Math.PI * 2 + 0.4;
    // Slight natural garland droop between branch tips
    const sag = Math.sin(t * 28) * 0.035;
    spiralPoints.push(new THREE.Vector3(Math.sin(angle) * radius, y + sag, Math.cos(angle) * radius));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(spiralPoints);
  const garlandWire = new THREE.Mesh(new THREE.TubeGeometry(garlandCurve, 120, 0.009, 6, false), wireMat);
  tree.add(garlandWire);

  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.034, 10, 8);
  const bulbCount = 42;
  for (let i = 0; i < bulbCount; i++) {
    const t = (i + 0.4) / bulbCount;
    const pt = garlandCurve.getPoint(t);
    // Push bulb slightly outward so it sparkles clearly on the branch tips
    const horiz = new THREE.Vector2(pt.x, pt.z).normalize();
    pt.x += horiz.x * 0.035;
    pt.z += horiz.y * 0.035;

    const bulbMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fff5c0'),
      emissive: new THREE.Color('#ffbe38'),
      emissiveIntensity: 2.2,
      roughness: 0.15,
    });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.copy(pt);
    tree.add(bulb);

    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glow,
        color: new THREE.Color('#ffd364'),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glowSprite.position.copy(pt);
    glowSprite.scale.set(0.24, 0.24, 1);
    tree.add(glowSprite);

    bulbs.push({
      mat: bulbMat,
      halo: glowSprite,
      phase: i * 1.13 + (i % 5) * 0.7,
      speed: 2.2 + (i % 4) * 0.65,
    });
  }

  // 4. Glowing 3D Golden Star Topper
  const star = createStarTopper(textures.glow);
  star.group.position.set(0, 3.12, 0);
  tree.add(star.group);

  // Soft warm ambient glow around the Christmas tree
  const treeGlowLight = new THREE.PointLight('#ffca62', 1.65, 3.4, 1.7);
  treeGlowLight.position.set(0.05, 1.85, 0.72);
  tree.add(treeGlowLight);

  return {
    group: tree,
    update(elapsed) {
      for (const b of bulbs) {
        const wave = 0.68 + 0.32 * Math.sin(elapsed * b.speed + b.phase);
        b.mat.emissiveIntensity = 1.6 + wave * 1.4;
        b.halo.material.opacity = 0.42 + wave * 0.4;
        const sc = 0.21 + wave * 0.07;
        b.halo.scale.set(sc, sc, 1);
      }

      const starPulse = 0.9 + 0.14 * Math.sin(elapsed * 2.1);
      star.starMat.emissiveIntensity = 1.55 * starPulse;
      star.halo.material.opacity = 0.76 * starPulse;
      star.group.rotation.y = Math.sin(elapsed * 0.5) * 0.1;
      treeGlowLight.intensity = 1.55 + 0.18 * Math.sin(elapsed * 1.8);
    },
  };
}

/**
 * Creates a snow-covered background evergreen pine tree for framing depth around the diorama.
 */
export function createBackgroundPineTree(scale, textures) {
  const tree = new THREE.Group();

  const pineMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#285c48'),
    roughness: 0.82,
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eaf3ff'),
    bumpMap: textures.snow.bumpMap,
    bumpScale: 0.015,
    roughness: 0.78,
  });

  const trunkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4b2e1c'),
    roughness: 0.9,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.5, 8), trunkMat);
  trunk.position.y = 0.25;
  tree.add(trunk);

  const tiers = [
    { y: 0.45, count: 7, len: 0.68, width: 0.36, droop: 0.35 },
    { y: 0.85, count: 7, len: 0.58, width: 0.32, droop: 0.32 },
    { y: 1.22, count: 6, len: 0.48, width: 0.28, droop: 0.28 },
    { y: 1.56, count: 5, len: 0.36, width: 0.24, droop: 0.24 },
    { y: 1.86, count: 4, len: 0.25, width: 0.18, droop: 0.18 },
  ];

  // Inner core
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.85, 8), pineMat);
  core.position.y = 1.25;
  core.castShadow = true;
  core.receiveShadow = true;
  tree.add(core);

  tiers.forEach((tier, idx) => {
    for (let i = 0; i < tier.count; i++) {
      const a = idx * 0.55 + (i / tier.count) * Math.PI * 2;
      const bough = createPineBough(tier.len, tier.width, pineMat, snowMat);
      bough.position.set(0, tier.y, 0);
      bough.rotation.y = a;
      bough.rotation.x = tier.droop;
      tree.add(bough);
    }
  });

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), snowMat);
  cap.position.y = 2.15;
  tree.add(cap);

  tree.scale.setScalar(scale);
  return tree;
}
