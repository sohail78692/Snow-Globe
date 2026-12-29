import * as THREE from 'three';
import { getSnowHeight } from './terrain.js';

/**
 * Helper to create a forked 3D brown wooden twig arm with 3 small finger twigs.
 */
function createTwigArm(sideSign, woodMat) {
  const arm = new THREE.Group();

  // Main curving branch arm
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(sideSign * 0.14, 0.05, 0.02),
    new THREE.Vector3(sideSign * 0.28, 0.14, 0.05),
    new THREE.Vector3(sideSign * 0.38, 0.22, 0.06),
  ]);
  const mainMesh = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 14, 0.017, 7, false), woodMat);
  mainMesh.castShadow = true;
  arm.add(mainMesh);

  // Three delicate twig fingers radiating from the wrist
  const wrist = new THREE.Vector3(sideSign * 0.34, 0.19, 0.055);
  const fingerTips = [
    new THREE.Vector3(sideSign * 0.44, 0.31, 0.06),
    new THREE.Vector3(sideSign * 0.47, 0.23, 0.08),
    new THREE.Vector3(sideSign * 0.41, 0.14, 0.04),
  ];

  for (const tip of fingerTips) {
    const mid = wrist.clone().lerp(tip, 0.5);
    mid.y += 0.01;
    const fCurve = new THREE.CatmullRomCurve3([wrist, mid, tip]);
    const fMesh = new THREE.Mesh(new THREE.TubeGeometry(fCurve, 6, 0.01, 6, false), woodMat);
    fMesh.castShadow = true;
    arm.add(fMesh);
  }

  return arm;
}

/**
 * Helper to create the 3D holly sprig (2 scalloped dark-green leaves + 3 glossy red berries)
 * tucked into the snowman's red hatband.
 */
function createHollySprig() {
  const holly = new THREE.Group();

  const leafMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1f7a38'),
    roughness: 0.42,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const berryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e01e24'),
    roughness: 0.18,
    metalness: 0.12,
  });

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.035, 0.02, 0.055, 0.01);
  leafShape.quadraticCurveTo(0.045, 0.045, 0.075, 0.065);
  leafShape.quadraticCurveTo(0.035, 0.072, 0.025, 0.115);
  leafShape.quadraticCurveTo(0.0, 0.08, -0.025, 0.115);
  leafShape.quadraticCurveTo(-0.035, 0.072, -0.075, 0.065);
  leafShape.quadraticCurveTo(-0.045, 0.045, -0.055, 0.01);
  leafShape.quadraticCurveTo(-0.035, 0.02, 0, 0);

  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 2,
  });

  const leaf1 = new THREE.Mesh(leafGeo, leafMat);
  leaf1.rotation.z = 0.65;
  leaf1.rotation.y = -0.25;
  const leaf2 = new THREE.Mesh(leafGeo, leafMat);
  leaf2.rotation.z = -0.45;
  leaf2.rotation.y = 0.25;
  leaf2.scale.setScalar(0.88);
  holly.add(leaf1, leaf2);

  const berryGeo = new THREE.SphereGeometry(0.024, 12, 10);
  const berryOffsets = [
    [0, 0.018, 0.02],
    [-0.026, -0.006, 0.016],
    [0.024, -0.004, 0.016],
  ];
  for (const pos of berryOffsets) {
    const b = new THREE.Mesh(berryGeo, berryMat);
    b.position.set(...pos);
    holly.add(b);
  }

  return holly;
}

/**
 * Creates the charming front-left 3D snowman with plush snow body & head, coal eyes with
 * specular catchlights, rosy cheeks, carrot nose, friendly smile, tilted black top hat with
 * red band & holly sprig, knitted red-and-white striped scarf with fringe, coal buttons,
 * and forked wooden twig arms.
 */
export function createSnowman(textures) {
  const snowman = new THREE.Group();
  snowman.name = 'Snowman';

  const posX = -0.66;
  const posZ = 0.66;
  const baseY = getSnowHeight(posX, posZ) - 0.06;
  snowman.position.set(posX, baseY, posZ);
  snowman.rotation.y = 0.24;

  const snowBodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f7faff'),
    bumpMap: textures.snow.bumpMap,
    bumpScale: 0.014,
    roughnessMap: textures.snow.roughnessMap,
    roughness: 0.72,
    metalness: 0.02,
  });

  const coalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#14171f'),
    roughness: 0.2,
    metalness: 0.15,
  });

  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

  const cheekMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f6a6b8'),
    roughness: 0.85,
    transparent: true,
    opacity: 0.65,
  });

  const carrotMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f06418'),
    roughness: 0.56,
    metalness: 0.02,
  });

  const hatFeltMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d212b'),
    roughness: 0.55,
    metalness: 0.08,
  });

  const hatBandMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cc1e22'),
    roughness: 0.38,
    metalness: 0.06,
  });

  const scarfMat = new THREE.MeshStandardMaterial({
    map: textures.scarf,
    roughness: 0.86,
    metalness: 0.0,
  });

  const twigMat = new THREE.MeshStandardMaterial({
    map: textures.cabinWood.map,
    roughness: 0.84,
    color: new THREE.Color('#7a4420'),
  });

  // 1. Lower plump snow belly (r = 0.44)
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.44, 36, 28), snowBodyMat);
  belly.scale.set(1.02, 0.94, 0.98);
  belly.position.y = 0.39;
  belly.castShadow = true;
  belly.receiveShadow = true;
  snowman.add(belly);

  // Subtle mid-chest transition puff (keeps two-section silhouette cute and plush)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.305, 36, 28), snowBodyMat);
  head.scale.set(1.04, 0.96, 1.0);
  head.position.y = 0.96;
  head.castShadow = true;
  head.receiveShadow = true;
  snowman.add(head);

  // 2. Coal buttons on lower belly
  const buttonGeo = new THREE.SphereGeometry(0.044, 16, 12);
  const btnPositions = [
    [0.03, 0.52, 0.41],
    [0.035, 0.34, 0.425],
  ];
  for (const bp of btnPositions) {
    const btn = new THREE.Mesh(buttonGeo, coalMat);
    btn.scale.set(1, 1, 0.55);
    btn.position.set(...bp);
    btn.castShadow = true;
    snowman.add(btn);
  }

  // 3. Charming face details mounted relative to head center (0, 0.96, 0)
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, 0.96, 0);
  snowman.add(faceGroup);

  // Glossy black eyes with tiny white specular catchlight dots
  const eyeGeo = new THREE.SphereGeometry(0.036, 16, 14);
  const dotGeo = new THREE.SphereGeometry(0.011, 8, 8);
  for (const ex of [-0.092, 0.092]) {
    const eye = new THREE.Mesh(eyeGeo, coalMat);
    eye.position.set(ex, 0.065, 0.278);
    faceGroup.add(eye);

    const dot = new THREE.Mesh(dotGeo, catchlightMat);
    dot.position.set(ex + 0.012, 0.08, 0.31);
    faceGroup.add(dot);
  }

  // Soft rosy pink cheek blushes
  const cheekGeo = new THREE.SphereGeometry(0.048, 14, 10);
  for (const cx of [-0.155, 0.155]) {
    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.scale.set(1.15, 0.72, 0.35);
    cheek.position.set(cx, -0.015, 0.258);
    cheek.rotation.y = cx > 0 ? 0.48 : -0.48;
    faceGroup.add(cheek);
  }

  // Sculpted 3D ridged orange carrot nose pointing slightly up-right
  const carrotGeo = new THREE.ConeGeometry(0.042, 0.22, 16, 5);
  carrotGeo.rotateX(Math.PI / 2);
  carrotGeo.translate(0, 0, 0.1);
  // Add subtle natural carrot ridges
  const cPos = carrotGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const cz = cPos.getZ(i);
    const groove = 1 - 0.07 * Math.sin(cz * 75);
    cPos.setX(i, cPos.getX(i) * groove);
    cPos.setY(i, cPos.getY(i) * groove);
  }
  carrotGeo.computeVertexNormals();
  const carrot = new THREE.Mesh(carrotGeo, carrotMat);
  carrot.position.set(0.005, 0.02, 0.285);
  carrot.rotation.y = 0.22;
  carrot.rotation.x = -0.1;
  carrot.castShadow = true;
  faceGroup.add(carrot);

  // Friendly sculpted curved smiling mouth + tiny smile dimple ends
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.088, -0.042, 0.274),
    new THREE.Vector3(-0.045, -0.084, 0.292),
    new THREE.Vector3(0.0, -0.095, 0.298),
    new THREE.Vector3(0.045, -0.084, 0.292),
    new THREE.Vector3(0.088, -0.042, 0.274),
  ]);
  const smileMesh = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 20, 0.014, 8, false), coalMat);
  faceGroup.add(smileMesh);

  for (const sx of [-0.092, 0.092]) {
    const dimple = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), coalMat);
    dimple.position.set(sx, -0.036, 0.273);
    faceGroup.add(dimple);
  }

  // 4. Playfully tilted Black Top Hat with Red Satin Hatband & Holly Sprig
  const hatGroup = new THREE.Group();
  hatGroup.position.set(-0.04, 1.2, 0);
  hatGroup.rotation.z = 0.2;
  hatGroup.rotation.x = -0.06;

  // Gently curved wide brim using LatheGeometry
  const brimProfile = [
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.28, -0.01),
    new THREE.Vector2(0.36, 0.012),
    new THREE.Vector2(0.38, 0.034),
    new THREE.Vector2(0.35, 0.048),
    new THREE.Vector2(0.25, 0.036),
    new THREE.Vector2(0.19, 0.045),
  ];
  const brim = new THREE.Mesh(new THREE.LatheGeometry(brimProfile, 40), hatFeltMat);
  brim.castShadow = true;
  brim.receiveShadow = true;
  hatGroup.add(brim);

  // Slightly flared classical top-hat crown
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.205, 0.32, 36), hatFeltMat);
  crown.position.y = 0.2;
  crown.castShadow = true;
  crown.receiveShadow = true;
  hatGroup.add(crown);

  // Smooth rounded top edge on crown
  const crownRim = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.016, 10, 36), hatFeltMat);
  crownRim.rotation.x = Math.PI / 2;
  crownRim.position.y = 0.355;
  hatGroup.add(crownRim);

  // Bright crimson hatband wrapping above the brim
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.214, 0.21, 0.072, 36), hatBandMat);
  hatBand.position.y = 0.078;
  hatGroup.add(hatBand);

  // 3D holly sprig tucked into left front of hatband (just like reference!)
  const holly = createHollySprig();
  holly.position.set(-0.18, 0.095, 0.155);
  holly.rotation.y = -0.68;
  holly.rotation.x = 0.15;
  holly.scale.setScalar(0.95);
  hatGroup.add(holly);

  snowman.add(hatGroup);

  // 5. Red-and-Cream Knitted Striped Scarf around neck + draped hanging tail + fringe tassels!
  const scarfGroup = new THREE.Group();
  scarfGroup.position.y = 0.72;

  // Snug ribbed torus neck wrap
  const neckWrap = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.075, 18, 40), scarfMat);
  neckWrap.rotation.x = Math.PI / 2;
  neckWrap.scale.set(1.06, 1.0, 1.15);
  neckWrap.castShadow = true;
  neckWrap.receiveShadow = true;
  scarfGroup.add(neckWrap);

  // Draped hanging scarf tail over the snowman's left chest (viewer's left side)
  const tailSegsU = 18;
  const tailSegsV = 6;
  const tPositions = [];
  const tUvs = [];
  const tIndices = [];
  const tailW = 0.155;

  for (let iu = 0; iu <= tailSegsU; iu++) {
    const t = iu / tailSegsU;
    // Curve hanging down and curving softly over the round belly
    const cx = -0.15 - t * 0.13 + Math.sin(t * Math.PI) * 0.03;
    const cy = -0.02 - t * 0.42;
    const cz = 0.26 + Math.sin(t * Math.PI * 0.85) * 0.15 + t * 0.05;

    for (let iv = 0; iv <= tailSegsV; iv++) {
      const v = (iv / tailSegsV) - 0.5;
      const px = cx + v * tailW * 0.94;
      const py = cy - v * 0.03;
      const pz = cz + Math.cos(v * Math.PI) * 0.022;
      tPositions.push(px, py, pz);
      tUvs.push(t * 0.75, iv / tailSegsV);
    }
  }

  const row = tailSegsV + 1;
  for (let iu = 0; iu < tailSegsU; iu++) {
    for (let iv = 0; iv < tailSegsV; iv++) {
      const a = iu * row + iv;
      const b = (iu + 1) * row + iv;
      const c = (iu + 1) * row + (iv + 1);
      const d = iu * row + (iv + 1);
      tIndices.push(a, b, d, b, c, d);
    }
  }

  const tailGeo = new THREE.BufferGeometry();
  tailGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPositions, 3));
  tailGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUvs, 2));
  tailGeo.setIndex(tIndices);
  tailGeo.computeVertexNormals();

  const tailMat = scarfMat.clone();
  tailMat.side = THREE.DoubleSide;
  const tailMesh = new THREE.Mesh(tailGeo, tailMat);
  tailMesh.castShadow = true;
  tailMesh.receiveShadow = true;
  scarfGroup.add(tailMesh);

  // Individual red knitted fringe tassels along the bottom edge of the scarf tail
  const tasselMat = new THREE.MeshStandardMaterial({ color: '#c42220', roughness: 0.85 });
  const tasselGeo = new THREE.CylinderGeometry(0.008, 0.006, 0.085, 6);
  for (let i = 0; i < 7; i++) {
    const frac = (i / 6) - 0.5;
    const tassel = new THREE.Mesh(tasselGeo, tasselMat);
    tassel.position.set(-0.28 + frac * tailW * 0.88, -0.475 - frac * 0.025, 0.355);
    tassel.rotation.z = -0.18 + (i - 3) * 0.03;
    tassel.rotation.x = 0.14;
    scarfGroup.add(tassel);
  }

  snowman.add(scarfGroup);

  // 6. Forked Wooden Twig Arms emerging happily from both sides
  const leftArm = createTwigArm(-1, twigMat);
  leftArm.position.set(-0.37, 0.56, 0.02);
  leftArm.rotation.y = 0.2;

  const rightArm = createTwigArm(1, twigMat);
  rightArm.position.set(0.37, 0.56, 0.02);
  rightArm.rotation.y = -0.22;

  snowman.add(leftArm, rightArm);

  return snowman;
}
