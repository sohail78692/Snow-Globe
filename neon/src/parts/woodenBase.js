import * as THREE from 'three';

/**
 * Helper to create a swept ribbon strip with thin gold trim borders along both edges.
 */
function buildRibbonLoop(sideSign, redMat, goldMat) {
  const group = new THREE.Group();

  // Parametric closed teardrop bow loop shape in local XY, then sculpted in Z for realistic plumpness
  const segsU = 44;
  const segsV = 12;
  const widthHalf = 0.24;

  const makeStripGeo = (vStart, vEnd, zBias = 0) => {
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let iu = 0; iu <= segsU; iu++) {
      const t = iu / segsU; // 0 -> 1 around loop
      const angle = t * Math.PI * 2;

      // Heart/teardrop loop center path extending outward in X (sideSign)
      const reach = Math.sin(t * Math.PI); // 0 at knot, 1 at outer bend, 0 back at knot
      const xBase = sideSign * (0.04 + Math.pow(reach, 0.72) * 0.72);
      const yBase = Math.sin(angle) * 0.27 * Math.pow(reach, 0.5) + 0.04 * reach;
      // Plump forward bulge on front pass (t < 0.5) vs recessed back fold (t > 0.5)
      const isFront = Math.cos(t * Math.PI); // +1 at start, 0 at tip, -1 at return
      const zCurve = 0.04 + Math.sin(t * Math.PI) * 0.16 + (t < 0.5 ? 0.065 * Math.sin(t * Math.PI * 2) : -0.045 * Math.sin((t - 0.5) * Math.PI * 2));

      // Ribbon pinches narrower near the center knot and widens gracefully at the loop belly
      const localHalfW = widthHalf * (0.34 + 0.66 * Math.pow(reach, 0.55));
      // Slight tilt of ribbon surface as it turns the outer bend
      const tiltY = Math.cos(angle) * 0.25;

      for (let iv = 0; iv <= segsV; iv++) {
        const vFrac = vStart + (vEnd - vStart) * (iv / segsV); // -1 to +1
        const px = xBase;
        const py = yBase + vFrac * localHalfW * (1 - 0.18 * Math.abs(tiltY));
        // Subtle pillowed cross-section + pinch creases near knot
        const crease = Math.cos(vFrac * Math.PI * 0.5) * 0.032 * reach;
        const pz = zCurve + crease + zBias + vFrac * 0.02 * isFront;

        positions.push(px, py, pz);
        uvs.push(t * 2, (vFrac + 1) * 0.5);
      }
    }

    const row = segsV + 1;
    for (let iu = 0; iu < segsU; iu++) {
      for (let iv = 0; iv < segsV; iv++) {
        const a = iu * row + iv;
        const b = (iu + 1) * row + iv;
        const c = (iu + 1) * row + (iv + 1);
        const d = iu * row + (iv + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  // Main red satin loop
  const bodyMesh = new THREE.Mesh(makeStripGeo(-1.0, 1.0, 0), redMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Thin metallic gold piping along top & bottom borders
  const topTrim = new THREE.Mesh(makeStripGeo(0.84, 1.03, 0.005), goldMat);
  const botTrim = new THREE.Mesh(makeStripGeo(-1.03, -0.84, 0.005), goldMat);
  group.add(topTrim, botTrim);

  return group;
}

/**
 * Flowing diagonal ribbon tail hanging below the bow with swallowtail point and gold border trim.
 */
function buildRibbonTail(sideSign, redMat, goldMat) {
  const group = new THREE.Group();
  const segsU = 28;
  const segsV = 10;

  const makeTailGeo = (vStart, vEnd, zBias = 0) => {
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let iu = 0; iu <= segsU; iu++) {
      const t = iu / segsU; // 0 at knot -> 1 at tip

      // Graceful curved sweep outward and down, wrapping over the wooden base flare
      const cx = sideSign * (0.06 + t * 0.68 + Math.sin(t * Math.PI) * 0.06);
      const cy = -0.05 - t * 0.72;
      // Follows outward flare of the wooden base + gentle ribbon wave
      const cz = 0.07 + t * 0.16 + Math.sin(t * Math.PI * 1.4) * 0.045;

      // Tangent direction in XY for perpendicular ribbon width
      const dx = sideSign * 0.68;
      const dy = -0.72;
      const len = Math.hypot(dx, dy);
      const nx = -dy / len;
      const ny = dx / len;

      // Ribbon starts pinched at knot, flares slightly toward end, tapers sharply at pointed tip
      const widthScale = t < 0.82 ? 0.55 + t * 0.52 : (0.55 + 0.82 * 0.52) * Math.max(0.02, 1 - (t - 0.82) / 0.18);
      const halfW = 0.165 * widthScale;

      for (let iv = 0; iv <= segsV; iv++) {
        const vFrac = vStart + (vEnd - vStart) * (iv / segsV); // -1 to +1
        // Angled point cut near the tip
        const px = cx + nx * vFrac * halfW;
        const py = cy + ny * vFrac * halfW;
        const arch = Math.cos(vFrac * Math.PI * 0.5) * 0.022;
        const pz = cz + arch + zBias;

        positions.push(px, py, pz);
        uvs.push(t, (vFrac + 1) * 0.5);
      }
    }

    const row = segsV + 1;
    for (let iu = 0; iu < segsU; iu++) {
      for (let iv = 0; iv < segsV; iv++) {
        const a = iu * row + iv;
        const b = (iu + 1) * row + iv;
        const c = (iu + 1) * row + (iv + 1);
        const d = iu * row + (iv + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const body = new THREE.Mesh(makeTailGeo(-1.0, 1.0, 0), redMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const trimA = new THREE.Mesh(makeTailGeo(0.84, 1.03, 0.005), goldMat);
  const trimB = new THREE.Mesh(makeTailGeo(-1.03, -0.84, 0.005), goldMat);
  group.add(trimA, trimB);

  return group;
}

/**
 * Prominent sculpted 3D golden 6-pointed snowflake medallion centered on the ribbon bow.
 */
function buildGoldenSnowflake(goldMat) {
  const flake = new THREE.Group();
  flake.name = 'GoldenSnowflakeOrnament';

  const armLength = 0.29;
  const barThickness = 0.026;
  const barDepth = 0.042;

  // Rounded capsule-like bar helper
  const makeArmBar = (len, w, d) => {
    const shape = new THREE.Shape();
    const hw = w * 0.5;
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw * 0.85, len);
    shape.lineTo(0, len + hw * 1.1);
    shape.lineTo(-hw * 0.85, len);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.009,
    });
    geo.translate(0, 0, -d * 0.5);
    return geo;
  };

  const mainArmGeo = makeArmBar(armLength, barThickness, barDepth);
  const innerBranchGeo = makeArmBar(0.095, barThickness * 0.78, barDepth * 0.82);
  const outerBranchGeo = makeArmBar(0.075, barThickness * 0.72, barDepth * 0.78);
  const beadGeo = new THREE.SphereGeometry(0.02, 12, 10);

  for (let i = 0; i < 6; i++) {
    const armGroup = new THREE.Group();
    armGroup.rotation.z = (i * Math.PI) / 3;

    const spoke = new THREE.Mesh(mainArmGeo, goldMat);
    spoke.castShadow = true;
    armGroup.add(spoke);

    // Pair of inner chevron branches
    for (const dir of [-1, 1]) {
      const b1 = new THREE.Mesh(innerBranchGeo, goldMat);
      b1.position.set(0, armLength * 0.42, 0);
      b1.rotation.z = dir * 0.92;
      armGroup.add(b1);

      const b2 = new THREE.Mesh(outerBranchGeo, goldMat);
      b2.position.set(0, armLength * 0.7, 0);
      b2.rotation.z = dir * 0.92;
      armGroup.add(b2);
    }

    // Small decorative gold bead at tip
    const tipBead = new THREE.Mesh(beadGeo, goldMat);
    tipBead.position.set(0, armLength + 0.014, 0.004);
    armGroup.add(tipBead);

    flake.add(armGroup);
  }

  // Center sculpted hexagonal hub + gemstone bead
  const hubGeo = new THREE.CylinderGeometry(0.068, 0.076, barDepth * 1.15, 6);
  hubGeo.rotateX(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, goldMat);
  flake.add(hub);

  const centerGem = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), goldMat);
  centerGem.scale.set(1, 1, 0.65);
  centerGem.position.z = 0.024;
  flake.add(centerGem);

  return flake;
}

/**
 * Creates the multi-tiered turned dark mahogany wooden base, polished golden rings,
 * gold decorative studs, ledge snow patches, red satin bow, and golden snowflake ornament.
 */
export function createWoodenBase(textures) {
  const baseGroup = new THREE.Group();
  baseGroup.name = 'WoodenBase';

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.mahogany.map,
    bumpMap: textures.mahogany.bumpMap,
    bumpScale: 0.014,
    roughnessMap: textures.mahogany.roughnessMap,
    roughness: 0.44,
    metalness: 0.05,
    color: new THREE.Color('#a45a34'),
    envMapIntensity: 0.75,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: textures.mahogany.map,
    bumpMap: textures.mahogany.bumpMap,
    bumpScale: 0.012,
    roughness: 0.38,
    metalness: 0.06,
    color: new THREE.Color('#7a3e20'),
    envMapIntensity: 0.7,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f0c05a'),
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.35,
  });

  const satinRedMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#9e1116'),
    roughness: 0.36,
    metalness: 0.04,
    sheen: 0.55,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#d93836'),
    clearcoat: 0.12,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.72,
    side: THREE.DoubleSide,
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dce8f8'),
    bumpMap: textures.snow.bumpMap,
    bumpScale: 0.018,
    roughnessMap: textures.snow.roughnessMap,
    roughness: 0.82,
    metalness: 0.01,
    envMapIntensity: 0.55,
  });

  // 1. Turned wooden body profile (LatheGeometry with smooth rounded tiers & flared skirt)
  const woodProfile = [
    new THREE.Vector2(0.0, -1.96),
    new THREE.Vector2(2.22, -1.96), // flat bottom resting surface
    new THREE.Vector2(2.31, -1.92), // bottom bevel
    new THREE.Vector2(2.35, -1.84), // widest lower rounded tier
    new THREE.Vector2(2.34, -1.75),
    new THREE.Vector2(2.26, -1.68), // step into gold trim channel
    new THREE.Vector2(2.20, -1.64),
    new THREE.Vector2(2.23, -1.58), // flared skirt bottom rim
    new THREE.Vector2(2.14, -1.30), // graceful flared mahogany body
    new THREE.Vector2(2.04, -1.00),
    new THREE.Vector2(1.98, -0.84), // recessed neck groove
    new THREE.Vector2(2.05, -0.76), // upper rounded wood collar
    new THREE.Vector2(2.07, -0.68),
    new THREE.Vector2(2.02, -0.60), // meets top gold collar
    new THREE.Vector2(1.88, -0.58),
    new THREE.Vector2(1.80, -0.64), // inner bowl recess under snow
    new THREE.Vector2(0.0, -0.64),
  ];

  const woodGeo = new THREE.LatheGeometry(woodProfile, 96);
  const woodMesh = new THREE.Mesh(woodGeo, woodMat);
  woodMesh.castShadow = true;
  woodMesh.receiveShadow = true;
  baseGroup.add(woodMesh);

  // 2. Top thick polished golden collar hugging the glass sphere
  const topCollarProfile = [
    new THREE.Vector2(1.87, -0.56),
    new THREE.Vector2(1.99, -0.58),
    new THREE.Vector2(2.05, -0.52),
    new THREE.Vector2(2.06, -0.44),
    new THREE.Vector2(2.01, -0.38), // top rounded lip
    new THREE.Vector2(1.94, -0.38),
    new THREE.Vector2(1.89, -0.44),
    new THREE.Vector2(1.86, -0.54),
  ];
  const topCollarGeo = new THREE.LatheGeometry(topCollarProfile, 96);
  const topCollar = new THREE.Mesh(topCollarGeo, goldMat);
  topCollar.castShadow = true;
  topCollar.receiveShadow = true;
  baseGroup.add(topCollar);

  // 3. Thin polished gold accent rings at neck groove and bottom tier transition
  const addGoldRing = (radius, tube, y) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 20, 96), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    ring.castShadow = true;
    ring.receiveShadow = true;
    baseGroup.add(ring);
    return ring;
  };

  addGoldRing(2.015, 0.028, -0.825); // upper thin gold ring
  addGoldRing(2.245, 0.032, -1.65);  // lower prominent gold ring
  addGoldRing(2.33, 0.018, -1.915);  // subtle bottom-edge gold rim highlight

  // Dark felt underside pad
  const feltPad = new THREE.Mesh(
    new THREE.CylinderGeometry(2.14, 2.14, 0.02, 64),
    new THREE.MeshStandardMaterial({ color: '#1b110d', roughness: 0.95 })
  );
  feltPad.position.y = -1.965;
  baseGroup.add(feltPad);

  // 4. Polished circular gold decorative studs around the flared mahogany body
  // Reference shows symmetric front-left & front-right studs flanking the bow; repeat around circumference
  const studAngles = [-0.52, 0.52, -1.35, 1.35, -2.25, 2.25, Math.PI];
  const studGeo = new THREE.SphereGeometry(0.068, 24, 18);
  const studBezelGeo = new THREE.TorusGeometry(0.068, 0.016, 12, 24);
  const studY = -1.26;
  const studRadius = 2.12;

  for (const ang of studAngles) {
    const studHolder = new THREE.Group();
    const sx = Math.sin(ang) * studRadius;
    const sz = Math.cos(ang) * studRadius;
    studHolder.position.set(sx, studY, sz);
    studHolder.rotation.y = ang;
    studHolder.rotation.x = -0.24; // align flush with flared skirt slope

    const bezel = new THREE.Mesh(studBezelGeo, darkWoodMat);
    bezel.position.z = -0.005;
    studHolder.add(bezel);

    const stud = new THREE.Mesh(studGeo, goldMat);
    stud.scale.set(1, 1, 0.65);
    stud.castShadow = true;
    studHolder.add(stud);

    baseGroup.add(studHolder);
  }

  // 5. Small decorative snowdrifts resting on the lower wooden ledge (matching reference image!)
  const ledgeSnowSpecs = [
    { angle: -0.92, scale: [0.34, 0.11, 0.14], y: -1.60 },
    { angle: -0.68, scale: [0.22, 0.085, 0.12], y: -1.61 },
    { angle: 0.72, scale: [0.24, 0.09, 0.12], y: -1.61 },
    { angle: 0.94, scale: [0.30, 0.10, 0.13], y: -1.60 },
    { angle: 2.35, scale: [0.28, 0.09, 0.12], y: -1.61 },
    { angle: -2.4, scale: [0.25, 0.085, 0.12], y: -1.61 },
  ];
  const puffGeo = new THREE.SphereGeometry(1, 18, 14);
  for (const sp of ledgeSnowSpecs) {
    const puff = new THREE.Mesh(puffGeo, snowMat);
    const r = 2.215;
    puff.position.set(Math.sin(sp.angle) * r, sp.y, Math.cos(sp.angle) * r);
    puff.rotation.y = sp.angle;
    puff.scale.set(...sp.scale);
    puff.receiveShadow = true;
    baseGroup.add(puff);
  }

  // 6. Front Red Satin Ribbon Bow + Prominent Golden Snowflake Ornament
  const ornamentGroup = new THREE.Group();
  ornamentGroup.name = 'FrontBowAndSnowflake';
  // Positioned flush on the front face of the flared mahogany base
  ornamentGroup.position.set(0, -1.04, 2.04);
  ornamentGroup.rotation.x = -0.22; // tilts gently to hug the wooden flare

  // Soft curved ribbon knot cushion behind the snowflake
  const knotMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 18), satinRedMat);
  knotMesh.scale.set(1.15, 0.95, 0.72);
  knotMesh.position.set(0, 0, 0.07);
  ornamentGroup.add(knotMesh);

  // Left & right plump red satin loops with gold trim
  const leftLoop = buildRibbonLoop(-1, satinRedMat, goldMat);
  const rightLoop = buildRibbonLoop(1, satinRedMat, goldMat);
  ornamentGroup.add(leftLoop, rightLoop);

  // Left & right flowing ribbon tails with gold trim
  const leftTail = buildRibbonTail(-1, satinRedMat, goldMat);
  const rightTail = buildRibbonTail(1, satinRedMat, goldMat);
  ornamentGroup.add(leftTail, rightTail);

  // Prominent golden snowflake mounted proudly over the bow knot
  const snowflake = buildGoldenSnowflake(goldMat);
  snowflake.position.set(0, 0.01, 0.175);
  ornamentGroup.add(snowflake);

  baseGroup.add(ornamentGroup);

  return baseGroup;
}
