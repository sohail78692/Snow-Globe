import * as THREE from 'three';
import { GLOBE, COLORS } from '../config.js';
import { createMahoganyWoodTextures, createSatinTexture, createSnowSurfaceTextures } from '../textures.js';
import { createRibbonStripGeometry, createSnowBlob, setShadows } from '../utils/geometry.js';

/**
 * Generates a crisp 3D bevelled 6-pointed crystalline snowflake ExtrudeGeometry.
 */
export function createSnowflakeShape(outerRadius = 0.24) {
  const shape = new THREE.Shape();
  const innerR = outerRadius * 0.21;
  const pts = [];

  // Build crisp 6-branch symmetrical snowflake outline by sampling 12 wedges?
  // Better: build separate bevelled crystal arms and union visually for ultra-sharp geometry!
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    pts.push(new THREE.Vector2(x, y));
  }
  shape.setFromPoints(pts);
  shape.closePath();
  return shape;
}

/**
 * Builds the detailed multi-arm 3D metallic golden snowflake ornament mounted on the bow.
 */
function buildGoldenSnowflake(goldMat) {
  const group = new THREE.Group();
  group.name = 'GoldSnowflakeOrnament';

  const armShape = (len, halfW) => {
    const s = new THREE.Shape();
    s.moveTo(-halfW, 0);
    s.lineTo(-halfW * 0.72, len * 0.84);
    s.lineTo(0, len);
    s.lineTo(halfW * 0.72, len * 0.84);
    s.lineTo(halfW, 0);
    s.closePath();
    return s;
  };

  const extrudeMain = {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.008,
    bevelSegments: 2,
  };
  const extrudeSub = {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.006,
    bevelSegments: 2,
  };

  const mainArmGeo = new THREE.ExtrudeGeometry(armShape(0.24, 0.018), extrudeMain);
  mainArmGeo.translate(0, 0, -0.016);
  const subLongGeo = new THREE.ExtrudeGeometry(armShape(0.11, 0.014), extrudeSub);
  subLongGeo.translate(0, 0, -0.013);
  const subShortGeo = new THREE.ExtrudeGeometry(armShape(0.072, 0.012), extrudeSub);
  subShortGeo.translate(0, 0, -0.013);

  for (let i = 0; i < 6; i++) {
    const branch = new THREE.Group();
    branch.rotation.z = (i / 6) * Math.PI * 2;

    const spine = new THREE.Mesh(mainArmGeo, goldMat);
    branch.add(spine);

    // Inner diagonal chevron pair
    const left1 = new THREE.Mesh(subLongGeo, goldMat);
    left1.position.set(0, 0.088, 0);
    left1.rotation.z = Math.PI * 0.30;
    branch.add(left1);

    const right1 = new THREE.Mesh(subLongGeo, goldMat);
    right1.position.set(0, 0.088, 0);
    right1.rotation.z = -Math.PI * 0.30;
    branch.add(right1);

    // Outer diagonal chevron pair
    const left2 = new THREE.Mesh(subShortGeo, goldMat);
    left2.position.set(0, 0.155, 0);
    left2.rotation.z = Math.PI * 0.30;
    branch.add(left2);

    const right2 = new THREE.Mesh(subShortGeo, goldMat);
    right2.position.set(0, 0.155, 0);
    right2.rotation.z = -Math.PI * 0.30;
    branch.add(right2);

    // Tiny faceted diamond crystal between branches
    const midSpike = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), goldMat);
    midSpike.position.set(0, 0.074, 0.0);
    midSpike.scale.set(0.65, 1.35, 0.65);
    midSpike.rotation.z = Math.PI / 6;
    branch.add(midSpike);

    group.add(branch);
  }

  // Central hexagonal faceted medallion
  const coreGeo = new THREE.CylinderGeometry(0.056, 0.062, 0.044, 6);
  coreGeo.rotateX(Math.PI * 0.5);
  const core = new THREE.Mesh(coreGeo, goldMat);
  group.add(core);

  // Subtle recessed ring + gleaming center bead
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 12, 24), goldMat);
  ring.position.z = 0.021;
  group.add(ring);

  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), goldMat);
  bead.scale.set(1, 1, 0.65);
  bead.position.z = 0.024;
  group.add(bead);

  return setShadows(group, true, true);
}

/**
 * Builds the lush sculpted red satin bow with subtle metallic gold edge piping
 * and flowing swallowtail ribbon tails curving naturally down the mahogany base.
 */
function buildRedRibbonBow(goldMat) {
  const group = new THREE.Group();
  group.name = 'RedRibbonBow';

  const redTex = createSatinTexture('#c41222', '#e02434');
  const redMat = new THREE.MeshPhysicalMaterial({
    map: redTex,
    color: 0xd91a2a,
    roughness: 0.36,
    metalness: 0.06,
    sheen: 0.85,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color(0xff727e),
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
    side: THREE.DoubleSide,
  });

  const goldTrimMat = goldMat.clone();
  goldTrimMat.roughness = 0.22;

  const makeEdgeTrim = (curve, width, offsetZ = 0, radius = 0.0075, twistFn = null) => {
    const segs = 36;
    const frames = curve.computeFrenetFrames(segs, false);
    const ptsA = [];
    const ptsB = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const p = curve.getPointAt(u);
      const t = frames.tangents[i];
      let n = frames.normals[i].clone();
      let b = frames.binormals[i].clone();
      if (twistFn) {
        const q = new THREE.Quaternion().setFromAxisAngle(t, twistFn(u));
        n.applyQuaternion(q);
        b.applyQuaternion(q);
      }
      ptsA.push(p.clone().addScaledVector(b, width * 0.49).addScaledVector(n, offsetZ));
      ptsB.push(p.clone().addScaledVector(b, -width * 0.49).addScaledVector(n, offsetZ));
    }
    const g = new THREE.Group();
    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curveA, segs, radius, 8, false), goldTrimMat));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curveB, segs, radius, 8, false), goldTrimMat));
    return g;
  };

  // Sculpted double-folded satin bow loops (left & right mirrored)
  const buildLoop = (side) => {
    const loopGroup = new THREE.Group();

    // Primary upper plush loop
    const curveMain = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.04, 0.02, 0.03),
      new THREE.Vector3(side * 0.22, 0.16, 0.07),
      new THREE.Vector3(side * 0.42, 0.19, 0.00),
      new THREE.Vector3(side * 0.46, 0.04, -0.09),
      new THREE.Vector3(side * 0.31, -0.08, -0.10),
      new THREE.Vector3(side * 0.05, -0.03, 0.00),
    ]);
    const loopGeo = createRibbonStripGeometry(curveMain, 0.205, 36, 0.032, (u) => {
      return side * Math.sin(u * Math.PI) * 0.24;
    });
    const loopMesh = new THREE.Mesh(loopGeo, redMat);
    loopGroup.add(loopMesh);
    loopGroup.add(makeEdgeTrim(curveMain, 0.205, 0, 0.0085, (u) => side * Math.sin(u * Math.PI) * 0.24));

    // Inner recessed fold creating realistic plush shadow pocket
    const curveFold = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.06, 0.00, 0.02),
      new THREE.Vector3(side * 0.22, 0.09, -0.01),
      new THREE.Vector3(side * 0.36, 0.07, -0.06),
      new THREE.Vector3(side * 0.24, -0.04, -0.06),
      new THREE.Vector3(side * 0.06, -0.02, 0.01),
    ]);
    const foldMesh = new THREE.Mesh(
      createRibbonStripGeometry(curveFold, 0.135, 24, 0.022),
      redMat
    );
    loopGroup.add(foldMesh);

    return loopGroup;
  };

  group.add(buildLoop(-1));
  group.add(buildLoop(1));

  // Flowing draped swallowtail ribbon tails hugging the curved base profile
  const buildTail = (side) => {
    const tailGroup = new THREE.Group();
    const curveTail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.055, -0.02, 0.025),
      new THREE.Vector3(side * 0.21, -0.17, 0.11),
      new THREE.Vector3(side * 0.36, -0.32, 0.155),
      new THREE.Vector3(side * 0.50, -0.44, 0.145),
    ]);

    const segs = 28;
    const widthStart = 0.16;
    const widthEnd = 0.21;
    const thickness = 0.022;

    // Build custom swallowtail geometry (V-notch at the ribbon end)
    const frames = curveTail.computeFrenetFrames(segs, false);
    const positions = [];
    const uvs = [];
    const indices = [];

    const slices = 5; // across width to allow crisp V-notch indent
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const w = THREE.MathUtils.lerp(widthStart, widthEnd, u);
      const p = curveTail.getPointAt(u);
      const b = frames.binormals[i];
      const n = frames.normals[i];
      const t = frames.tangents[i];

      // Subtle ripple wave in ribbon cloth
      const wave = Math.sin(u * Math.PI * 1.8) * 0.012;

      for (let sideFace = 0; sideFace < 2; sideFace++) {
        const zOff = (sideFace === 0 ? 1 : -1) * (thickness * 0.5);
        for (let s = 0; s <= slices; s++) {
          const v = s / slices;
          const across = (v - 0.5) * w;
          // Crisp V-notch cutout at the bottom tip (u near 1)
          const centerDist = 1 - Math.abs(v - 0.5) * 2;
          const notchPull = u > 0.78 ? ((u - 0.78) / 0.22) * centerDist * 0.12 : 0;
          const pt = p
            .clone()
            .addScaledVector(b, across)
            .addScaledVector(n, zOff + wave * (1 - centerDist * 0.5))
            .addScaledVector(t, -notchPull);
          positions.push(pt.x, pt.y, pt.z);
          uvs.push(u, v);
        }
      }
    }

    const row = slices + 1;
    for (let i = 0; i < segs; i++) {
      for (let s = 0; s < slices; s++) {
        // Front face
        const a = i * row * 2 + s;
        const b = a + 1;
        const c = (i + 1) * row * 2 + s;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
        // Back face
        const a2 = a + row;
        const b2 = b + row;
        const c2 = c + row;
        const d2 = d + row;
        indices.push(a2, b2, c2, b2, d2, c2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    tailGroup.add(new THREE.Mesh(geo, redMat));
    tailGroup.add(makeEdgeTrim(curveTail, widthEnd * 0.88, 0, 0.0075));

    return tailGroup;
  };

  group.add(buildTail(-1));
  group.add(buildTail(1));

  // Plush central ribbon knot behind the snowflake
  const knotGeo = new THREE.BoxGeometry(0.18, 0.22, 0.10, 8, 8, 4);
  const posAttr = knotGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const r = Math.hypot(x / 0.11, y / 0.13);
    const bulge = Math.max(0.65, 1.0 - r * 0.18);
    posAttr.setXYZ(i, x * bulge, y * bulge, z * (1.12 - r * 0.15));
  }
  knotGeo.computeVertexNormals();
  const knot = new THREE.Mesh(knotGeo, redMat);
  knot.position.set(0, 0.0, 0.02);
  group.add(knot);

  return setShadows(group, true, true);
}

/**
 * Builds the complete luxury circular mahogany wooden base with bevelled tiers,
 * gleaming gold metallic rings, brass studs, sculpted red bow, golden snowflake,
 * and delicate snow tufts sitting on the lower wooden ledge.
 */
export function createWoodenBase() {
  const group = new THREE.Group();
  group.name = 'WoodenBaseAssembly';

  const woodTex = createMahoganyWoodTextures();
  const woodMat = new THREE.MeshPhysicalMaterial({
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.012,
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.42,
    clearcoatRoughness: 0.24,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: COLORS.goldBright,
    roughness: 0.20,
    metalness: 0.94,
    envMapIntensity: 1.45,
  });

  const snowTex = createSnowSurfaceTextures();
  const snowMat = new THREE.MeshStandardMaterial({
    color: COLORS.snowWhite,
    bumpMap: snowTex.bumpMap,
    bumpScale: 0.008,
    roughnessMap: snowTex.roughnessMap,
    roughness: 0.72,
    metalness: 0.0,
  });

  // Main wooden LatheGeometry profile with smooth bevels matching the reference silhouette
  const woodPoints = [
    new THREE.Vector2(0.0, GLOBE.baseBottomY),
    new THREE.Vector2(1.74, GLOBE.baseBottomY),
    new THREE.Vector2(1.81, GLOBE.baseBottomY + 0.03),
    new THREE.Vector2(1.84, GLOBE.baseBottomY + 0.10), // wide rounded bottom plinth
    new THREE.Vector2(1.82, GLOBE.baseBottomY + 0.18),
    new THREE.Vector2(1.74, -0.22),                     // stepped ledge shelf (snow tufts sit here!)
    new THREE.Vector2(1.66, -0.19),
    new THREE.Vector2(1.61, 0.02),                      // rich sloped main wooden drum
    new THREE.Vector2(1.54, 0.24),
    new THREE.Vector2(1.55, 0.29),
    new THREE.Vector2(1.57, 0.35),                      // upper ogee wood cornice
    new THREE.Vector2(1.54, 0.42),
    new THREE.Vector2(1.48, 0.49),
    new THREE.Vector2(1.38, 0.50),
    new THREE.Vector2(1.25, 0.42),                      // inner seat under the terrain
    new THREE.Vector2(0.0, 0.42),
  ];
  const woodGeo = new THREE.LatheGeometry(woodPoints, 96);
  const woodBase = new THREE.Mesh(woodGeo, woodMat);
  woodBase.castShadow = true;
  woodBase.receiveShadow = true;
  group.add(woodBase);

  // Dark felt underside pad (for realism when tilted from underneath)
  const feltGeo = new THREE.CircleGeometry(1.72, 64);
  const feltMat = new THREE.MeshStandardMaterial({ color: 0x1c1412, roughness: 0.96, metalness: 0.0 });
  const felt = new THREE.Mesh(feltGeo, feltMat);
  felt.rotation.x = Math.PI * 0.5;
  felt.position.y = GLOBE.baseBottomY - 0.002;
  group.add(felt);

  // 1. Thick polished golden top collar ring cradling the glass sphere
  const collarPoints = [
    new THREE.Vector2(1.34, 0.52),
    new THREE.Vector2(1.38, 0.64),
    new THREE.Vector2(1.43, 0.685),
    new THREE.Vector2(1.495, 0.665),
    new THREE.Vector2(1.525, 0.595),
    new THREE.Vector2(1.515, 0.50),
    new THREE.Vector2(1.45, 0.48),
    new THREE.Vector2(1.34, 0.49),
  ];
  const collarGeo = new THREE.LatheGeometry(collarPoints, 96);
  const collar = new THREE.Mesh(collarGeo, goldMat);
  collar.castShadow = true;
  collar.receiveShadow = true;
  group.add(collar);

  // Subtle recessed inner dark metallic seal shadow line where glass enters collar
  const gasketGeo = new THREE.TorusGeometry(1.40, 0.018, 12, 72);
  const gasketMat = new THREE.MeshStandardMaterial({ color: 0x2b241c, roughness: 0.7, metalness: 0.25 });
  const gasket = new THREE.Mesh(gasketGeo, gasketMat);
  gasket.rotation.x = Math.PI * 0.5;
  gasket.position.y = 0.635;
  group.add(gasket);

  // 2. Thin polished golden divider ring between upper wood cornice & main drum
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(1.555, 0.024, 18, 96), goldMat);
  midRing.rotation.x = Math.PI * 0.5;
  midRing.position.y = 0.27;
  midRing.castShadow = true;
  midRing.receiveShadow = true;
  group.add(midRing);

  // 3. Thin polished golden lower accent ring along bottom plinth transition
  const botRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.026, 18, 96), goldMat);
  botRing.rotation.x = Math.PI * 0.5;
  botRing.position.y = -0.255;
  botRing.castShadow = true;
  botRing.receiveShadow = true;
  group.add(botRing);

  // 4. Small circular gold decorative cabochon studs evenly encircling the main drum
  const studAngles = [-0.56, 0.56, -1.62, 1.62, -2.62, 2.62]; // ±32° flanking the bow + balanced 360° wrap
  const studGeo = new THREE.SphereGeometry(0.056, 20, 14);
  studGeo.scale(1, 1, 0.62);
  studAngles.forEach((angle) => {
    const r = 1.608;
    const stud = new THREE.Mesh(studGeo, goldMat);
    stud.position.set(Math.sin(angle) * r, 0.02, Math.cos(angle) * r);
    stud.rotation.y = angle;
    stud.castShadow = true;
    stud.receiveShadow = true;
    group.add(stud);
  });

  // 5. Large red decorative ribbon bow mounted prominently on the front of the base
  const bow = buildRedRibbonBow(goldMat);
  bow.position.set(0, 0.145, 1.635);
  bow.scale.setScalar(1.03);
  group.add(bow);

  // 6. Prominent golden snowflake ornament centered proudly on the bow knot
  const snowflake = buildGoldenSnowflake(goldMat);
  snowflake.position.set(0, 0.145, 1.728);
  snowflake.scale.setScalar(1.02);
  group.add(snowflake);

  // 7. Delicate sculpted snow tufts resting on the flared lower wooden ledge (matching reference!)
  const tufts = [
    { a: -0.78, rx: 0.17, ry: 0.045, rz: 0.085 },
    { a: -0.94, rx: 0.10, ry: 0.032, rz: 0.065 },
    { a: 0.72, rx: 0.16, ry: 0.042, rz: 0.080 },
    { a: 0.89, rx: 0.11, ry: 0.035, rz: 0.065 },
    { a: -2.25, rx: 0.14, ry: 0.036, rz: 0.075 },
    { a: 2.35, rx: 0.13, ry: 0.036, rz: 0.072 },
  ];
  tufts.forEach(({ a, rx, ry, rz }) => {
    const r = 1.685;
    const blob = createSnowBlob(rx, ry, rz, snowMat, 16);
    blob.position.set(Math.sin(a) * r, -0.205, Math.cos(a) * r);
    blob.rotation.y = a;
    group.add(blob);
  });

  return group;
}
