import * as THREE from 'three';
import { createBlushTexture, createScarfKnitTextures } from '../textures.js';
import { getSnowHeight, setShadows } from '../utils/geometry.js';

/**
 * Builds the charming 3D snowman hero character for the front-left of the snow globe.
 */
export function createSnowman(sharedSnowMat) {
  const group = new THREE.Group();
  group.name = 'Snowman';

  const snowMat = sharedSnowMat.clone();
  snowMat.color.setHex(0xf9fbff);
  snowMat.roughness = 0.65;

  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x16181f,
    roughness: 0.24,
    metalness: 0.12,
  });

  const carrotMat = new THREE.MeshStandardMaterial({
    color: 0xf46d1f,
    roughness: 0.56,
    metalness: 0.0,
  });

  const hatMat = new THREE.MeshStandardMaterial({
    color: 0x20232b,
    roughness: 0.46,
    metalness: 0.08,
  });

  const redBandMat = new THREE.MeshPhysicalMaterial({
    color: 0xc91625,
    roughness: 0.34,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xff7d8a),
  });

  const twigMat = new THREE.MeshStandardMaterial({
    color: 0x5c361c,
    roughness: 0.88,
    metalness: 0.0,
  });

  const scarfTex = createScarfKnitTextures();
  const scarfMat = new THREE.MeshStandardMaterial({
    map: scarfTex.map,
    bumpMap: scarfTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.84,
    metalness: 0.0,
  });

  // 1. Plump lower snow body section
  const lowerGeo = new THREE.SphereGeometry(0.285, 32, 24);
  lowerGeo.scale(1.06, 0.92, 1.02);
  const lowerBody = new THREE.Mesh(lowerGeo, snowMat);
  lowerBody.position.y = 0.23;
  group.add(lowerBody);

  // 2. Slightly smaller plump upper-torso / belly bulge blended naturally
  const midGeo = new THREE.SphereGeometry(0.215, 28, 22);
  midGeo.scale(1.02, 0.92, 0.98);
  const midBody = new THREE.Mesh(midGeo, snowMat);
  midBody.position.y = 0.46;
  group.add(midBody);

  // Two glossy dark coal buttons down the front chest
  const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), coalMat);
  btn1.scale.set(1, 1, 0.55);
  btn1.position.set(0.015, 0.36, 0.25);
  group.add(btn1);

  const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.029, 16, 12), coalMat);
  btn2.scale.set(1, 1, 0.55);
  btn2.position.set(0.02, 0.23, 0.292);
  group.add(btn2);

  // 3. Cute rounded head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.695, 0.01);
  headGroup.rotation.z = -0.06; // subtle charming head tilt
  headGroup.rotation.y = 0.08;

  const headGeo = new THREE.SphereGeometry(0.185, 32, 24);
  headGeo.scale(1.04, 0.96, 0.98);
  const head = new THREE.Mesh(headGeo, snowMat);
  headGroup.add(head);

  // Glossy black coal eyes + crisp white sparkle catch-light dots
  const eyeSpecMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), coalMat);
    eye.position.set(side * 0.062, 0.036, 0.165);
    headGroup.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), eyeSpecMat);
    glint.position.set(side * 0.062 - 0.007, 0.044, 0.184);
    headGroup.add(glint);
  });

  // Soft rosy pink blush cheek decals
  const blushTex = createBlushTexture();
  const blushMat = new THREE.MeshBasicMaterial({
    map: blushTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.065), blushMat);
    cheek.position.set(side * 0.105, -0.016, 0.155);
    cheek.rotation.y = side * 0.56;
    cheek.rotation.x = 0.06;
    headGroup.add(cheek);
  });

  // Sculpted bright orange carrot nose (tapered LatheGeometry pointing cheerfully forward-right)
  const carrotPts = [
    new THREE.Vector2(0.002, 0.14),
    new THREE.Vector2(0.011, 0.11),
    new THREE.Vector2(0.021, 0.065),
    new THREE.Vector2(0.031, 0.02),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.0, 0.0),
  ];
  const carrotGeo = new THREE.LatheGeometry(carrotPts, 16);
  carrotGeo.rotateX(Math.PI * 0.5);
  const carrot = new THREE.Mesh(carrotGeo, carrotMat);
  carrot.position.set(0.0, 0.002, 0.165);
  carrot.rotation.x = -0.14;
  carrot.rotation.y = 0.12;
  headGroup.add(carrot);

  // Friendly smiling mouth built from curved arc of dark coal beads + thin curved stroke
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.068, -0.042, 0.155),
    new THREE.Vector3(-0.036, -0.072, 0.172),
    new THREE.Vector3(0.0, -0.080, 0.176),
    new THREE.Vector3(0.036, -0.070, 0.172),
    new THREE.Vector3(0.068, -0.040, 0.155),
  ]);
  const smileMesh = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 20, 0.009, 8, false), coalMat);
  headGroup.add(smileMesh);

  // 4. Black Top Hat with curved brim, crimson ribbon band, and 3D holly sprig!
  const hatGroup = new THREE.Group();
  hatGroup.position.set(-0.015, 0.155, -0.008);
  hatGroup.rotation.z = 0.16;
  hatGroup.rotation.x = -0.08;

  // Gently upturned wide brim
  const brimPts = [
    new THREE.Vector2(0.0, -0.005),
    new THREE.Vector2(0.16, -0.008),
    new THREE.Vector2(0.225, 0.018),
    new THREE.Vector2(0.232, 0.028),
    new THREE.Vector2(0.215, 0.035),
    new THREE.Vector2(0.152, 0.014),
    new THREE.Vector2(0.0, 0.014),
  ];
  const brim = new THREE.Mesh(new THREE.LatheGeometry(brimPts, 36), hatMat);
  hatGroup.add(brim);

  // Tapered classic crown
  const crownGeo = new THREE.CylinderGeometry(0.148, 0.126, 0.215, 32);
  const crown = new THREE.Mesh(crownGeo, hatMat);
  crown.position.y = 0.118;
  hatGroup.add(crown);

  // Rounded top lid lip
  const hatTop = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.010, 10, 32), hatMat);
  hatTop.rotation.x = Math.PI * 0.5;
  hatTop.position.y = 0.222;
  hatGroup.add(hatTop);

  // Vivid crimson red satin ribbon band wrapped around hat base
  const bandGeo = new THREE.CylinderGeometry(0.133, 0.129, 0.044, 32);
  const band = new THREE.Mesh(bandGeo, redBandMat);
  band.position.y = 0.042;
  hatGroup.add(band);

  // Cute 3D holly sprig (two glossy green notched leaves + three red berries) on left side
  const hollyGroup = new THREE.Group();
  const hollyLeafMat = new THREE.MeshStandardMaterial({ color: 0x1b6d34, roughness: 0.42 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xe31b2c, roughness: 0.24 });

  const makeHollyLeaf = () => {
    const ls = new THREE.Shape();
    ls.moveTo(0, 0);
    ls.quadraticCurveTo(-0.028, 0.025, -0.022, 0.055);
    ls.quadraticCurveTo(-0.010, 0.072, 0, 0.095);
    ls.quadraticCurveTo(0.010, 0.072, 0.022, 0.055);
    ls.quadraticCurveTo(0.028, 0.025, 0, 0);
    const lGeo = new THREE.ExtrudeGeometry(ls, { depth: 0.008, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 });
    return new THREE.Mesh(lGeo, hollyLeafMat);
  };

  const leafA = makeHollyLeaf();
  leafA.rotation.z = 0.65;
  leafA.rotation.x = -0.15;
  hollyGroup.add(leafA);

  const leafB = makeHollyLeaf();
  leafB.rotation.z = 2.05;
  leafB.rotation.x = -0.22;
  hollyGroup.add(leafB);

  [[0, 0, 0.015], [0.018, -0.012, 0.012], [-0.016, -0.014, 0.012]].forEach(([bx, by, bz]) => {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), berryMat);
    berry.position.set(bx, by, bz);
    hollyGroup.add(berry);
  });

  hollyGroup.position.set(-0.125, 0.045, 0.068);
  hollyGroup.rotation.y = -0.82;
  hatGroup.add(hollyGroup);

  headGroup.add(hatGroup);
  group.add(headGroup);

  // 5. Red and white striped knitted scarf wrapped snugly around neck + draped tail with fringe!
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.046, 14, 36), scarfMat);
  scarfCollar.rotation.x = Math.PI * 0.5;
  scarfCollar.position.set(0, 0.545, 0.008);
  scarfCollar.scale.set(1.06, 0.98, 1.15);
  group.add(scarfCollar);

  // Draped knit scarf tail hanging down front-left side
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.085, 0.535, 0.165),
    new THREE.Vector3(-0.115, 0.415, 0.245),
    new THREE.Vector3(-0.155, 0.265, 0.275),
    new THREE.Vector3(-0.175, 0.175, 0.282),
  ]);
  const tailGeo = new THREE.TubeGeometry(tailCurve, 22, 0.048, 10, false);
  // Flatten tube softly into a thick cozy knitted scarf ribbon
  tailGeo.scale(1.25, 1.0, 0.55);
  // Adjust offset after scale
  const tailMesh = new THREE.Mesh(tailGeo, scarfMat);
  tailMesh.position.set(0.025, 0, 0.11);
  group.add(tailMesh);

  // Little red yarn fringe tassels along the scarf tail bottom edge
  const tasselMat = new THREE.MeshStandardMaterial({ color: 0xb91321, roughness: 0.88 });
  for (let i = 0; i < 6; i++) {
    const u = (i / 5 - 0.5) * 0.095;
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.048, 6), tasselMat);
    tassel.position.set(-0.192 + u, 0.150, 0.268);
    tassel.rotation.z = (i - 2.5) * 0.06;
    group.add(tassel);
  }

  // 6. Branching brown wooden twig arms cheerfully outstretched
  const buildTwigArm = (side) => {
    const ag = new THREE.Group();
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.18, 0.46, 0.02),
      new THREE.Vector3(side * 0.31, 0.51, 0.05),
      new THREE.Vector3(side * 0.42, 0.60, 0.08),
    ]);
    ag.add(new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 14, 0.015, 8, false), twigMat));

    // Three cheerful forked little twig fingers
    const forks = [
      [new THREE.Vector3(side * 0.34, 0.535, 0.06), new THREE.Vector3(side * 0.40, 0.64, 0.07)],
      [new THREE.Vector3(side * 0.38, 0.57, 0.07), new THREE.Vector3(side * 0.47, 0.635, 0.09)],
      [new THREE.Vector3(side * 0.36, 0.545, 0.06), new THREE.Vector3(side * 0.45, 0.555, 0.10)],
    ];
    forks.forEach(([p0, p1]) => {
      const fCurve = new THREE.CatmullRomCurve3([p0, p1]);
      ag.add(new THREE.Mesh(new THREE.TubeGeometry(fCurve, 6, 0.008, 6, false), twigMat));
    });

    return ag;
  };

  group.add(buildTwigArm(-1));
  group.add(buildTwigArm(1));

  // Position snowman charmingly in the front-left area facing slightly toward cottage/viewer
  const posX = -0.54;
  const posZ = 0.34;
  group.position.set(posX, getSnowHeight(posX, posZ) - 0.03, posZ);
  group.rotation.y = 0.24;
  group.scale.setScalar(1.04);

  return setShadows(group, true, true);
}
