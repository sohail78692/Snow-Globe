import * as THREE from 'three';
import { getSnowHeight } from './terrain.js';

/**
 * Helper to create a glowing mullioned wooden window (rect or arched top).
 */
function createGlowingWindow({ width, height, arched = false, frameMat, glassMat }) {
  const win = new THREE.Group();

  if (arched) {
    const shape = new THREE.Shape();
    const hw = width * 0.5;
    const rectH = height - hw;
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, rectH);
    shape.absarc(0, rectH, hw, 0, Math.PI, false);
    shape.closePath();

    // Glowing pane
    const paneGeo = new THREE.ShapeGeometry(shape, 20);
    const pane = new THREE.Mesh(paneGeo, glassMat);
    pane.position.z = 0.014;
    win.add(pane);

    // Outer frame border
    const outerShape = new THREE.Shape();
    const ow = hw + 0.028;
    outerShape.moveTo(-ow, -0.026);
    outerShape.lineTo(ow, -0.026);
    outerShape.lineTo(ow, rectH);
    outerShape.absarc(0, rectH, ow, 0, Math.PI, false);
    outerShape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-hw, 0);
    hole.lineTo(hw, 0);
    hole.lineTo(hw, rectH);
    hole.absarc(0, rectH, hw, 0, Math.PI, false);
    hole.closePath();
    outerShape.holes.push(hole);

    const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments: 2,
    });
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.castShadow = true;
    win.add(frame);

    // Cross muntins
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, height, 0.028), frameMat);
    vBar.position.set(0, height * 0.5, 0.024);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.018, 0.028), frameMat);
    hBar.position.set(0, rectH * 0.72, 0.024);
    win.add(vBar, hBar);
  } else {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glassMat);
    pane.position.z = 0.016;
    win.add(pane);

    const t = 0.026;
    const d = 0.044;
    const topB = new THREE.Mesh(new THREE.BoxGeometry(width + t * 2, t, d), frameMat);
    topB.position.set(0, height * 0.5 + t * 0.5, d * 0.35);
    const botB = new THREE.Mesh(new THREE.BoxGeometry(width + t * 2.5, t * 1.25, d * 1.35), frameMat);
    botB.position.set(0, -height * 0.5 - t * 0.5, d * 0.45);
    const leftB = new THREE.Mesh(new THREE.BoxGeometry(t, height, d), frameMat);
    leftB.position.set(-width * 0.5 - t * 0.5, 0, d * 0.35);
    const rightB = new THREE.Mesh(new THREE.BoxGeometry(t, height, d), frameMat);
    rightB.position.set(width * 0.5 + t * 0.5, 0, d * 0.35);

    // 2x2 or 3x2 muntins
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.016, height, 0.024), frameMat);
    vBar.position.set(0, 0, 0.024);
    const hBar1 = new THREE.Mesh(new THREE.BoxGeometry(width, 0.016, 0.024), frameMat);
    hBar1.position.set(0, height * 0.16, 0.024);
    const hBar2 = new THREE.Mesh(new THREE.BoxGeometry(width, 0.016, 0.024), frameMat);
    hBar2.position.set(0, -height * 0.18, 0.024);

    win.add(topB, botB, leftB, rightB, vBar, hBar1, hBar2);
  }

  return win;
}

/**
 * Helper to create a miniature wrought-iron glowing porch lantern flanking the front door.
 */
function createPorchLantern(ironMat, glassMat, glowTex) {
  const lantern = new THREE.Group();

  // Wall bracket arm
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.095), ironMat);
  arm.position.set(0, 0.085, 0.045);
  lantern.add(arm);

  const wallPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 12), ironMat);
  wallPlate.rotation.x = Math.PI / 2;
  wallPlate.position.set(0, 0.085, 0);
  lantern.add(wallPlate);

  // Hanging lantern body
  const body = new THREE.Group();
  body.position.set(0, 0.02, 0.082);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.055, 4), ironMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.052;
  body.add(roof);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), ironMat);
  finial.position.y = 0.082;
  body.add(finial);

  const glassCore = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 0.078, 4), glassMat);
  glassCore.rotation.y = Math.PI / 4;
  body.add(glassCore);

  const baseCup = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.02, 0.024, 4), ironMat);
  baseCup.rotation.y = Math.PI / 4;
  baseCup.position.y = -0.046;
  body.add(baseCup);

  // Corner iron ribs
  const ribGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.082, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const rib = new THREE.Mesh(ribGeo, ironMat);
    rib.position.set(Math.cos(a) * 0.036, 0, Math.sin(a) * 0.036);
    body.add(rib);
  }

  // Soft warm glow halo sprite
  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: new THREE.Color('#ffca62'),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(0.32, 0.32, 1);
  body.add(halo);

  lantern.add(body);
  return { lantern, halo };
}

/**
 * Helper to create a 3D evergreen Christmas wreath with glossy red berries and a tiny red bow.
 */
function createDoorWreath() {
  const wreath = new THREE.Group();

  const foliageMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d632f'),
    roughness: 0.75,
  });
  const berryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d82222'),
    roughness: 0.25,
    metalness: 0.1,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f0c24b'),
    roughness: 0.28,
    metalness: 0.85,
  });

  // Ring of overlapping pine foliage puffs
  const puffGeo = new THREE.DodecahedronGeometry(0.024, 1);
  const r = 0.072;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const puff = new THREE.Mesh(puffGeo, foliageMat);
    puff.position.set(Math.cos(a) * r, Math.sin(a) * r, (i % 2) * 0.006);
    puff.rotation.set(i * 0.7, i * 1.1, a);
    puff.scale.set(1.15, 0.95, 0.85);
    wreath.add(puff);
  }

  // Red berries & tiny gold beads around wreath
  const berryGeo = new THREE.SphereGeometry(0.011, 8, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const b = new THREE.Mesh(berryGeo, i % 3 === 0 ? goldAccentMat : berryMat);
    b.position.set(Math.cos(a) * (r + 0.004), Math.sin(a) * (r + 0.004), 0.022);
    wreath.add(b);
  }

  // Tiny crimson bow at top of wreath
  const bowLoopGeo = new THREE.TorusGeometry(0.016, 0.006, 8, 14);
  const leftBow = new THREE.Mesh(bowLoopGeo, berryMat);
  leftBow.position.set(-0.014, r + 0.012, 0.024);
  leftBow.rotation.z = 0.3;
  const rightBow = new THREE.Mesh(bowLoopGeo, berryMat);
  rightBow.position.set(0.014, r + 0.012, 0.024);
  rightBow.rotation.z = -0.3;
  wreath.add(leftBow, rightBow);

  return wreath;
}

/**
 * Builds the detailed wooden Christmas cottage with notched log walls, arched front door,
 * wreath, flanking lanterns, glowing mullioned windows, thick snow-covered steep roof,
 * brick chimney with snow cap, animated curling smoke plume, and cozy warm lighting.
 */
export function createChristmasCottage(textures) {
  const cottage = new THREE.Group();
  cottage.name = 'ChristmasCottage';

  const posX = 0.74;
  const posZ = -0.06;
  const baseY = getSnowHeight(posX, posZ) - 0.02;
  cottage.position.set(posX, baseY, posZ);
  cottage.rotation.y = -0.22;

  const logMat = new THREE.MeshStandardMaterial({
    map: textures.cabinWood.map,
    bumpMap: textures.cabinWood.bumpMap,
    bumpScale: 0.024,
    roughness: 0.7,
    metalness: 0.03,
    color: new THREE.Color('#ad622e'),
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    map: textures.cabinWood.map,
    bumpMap: textures.cabinWood.bumpMap,
    bumpScale: 0.018,
    roughness: 0.65,
    metalness: 0.04,
    color: new THREE.Color('#643114'),
  });

  const doorMat = new THREE.MeshStandardMaterial({
    map: textures.cabinWood.map,
    bumpMap: textures.cabinWood.bumpMap,
    bumpScale: 0.022,
    roughness: 0.58,
    color: new THREE.Color('#984c20'),
  });

  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.brick.map,
    bumpMap: textures.brick.bumpMap,
    bumpScale: 0.026,
    roughness: 0.84,
    metalness: 0.02,
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f4f8ff'),
    bumpMap: textures.snow.bumpMap,
    bumpScale: 0.02,
    roughnessMap: textures.snow.roughnessMap,
    roughness: 0.72,
    metalness: 0.02,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#232730'),
    metalness: 0.82,
    roughness: 0.34,
  });

  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff1b2'),
    emissive: new THREE.Color('#ffae34'),
    emissiveIntensity: 2.35,
    roughness: 0.2,
  });

  const W = 1.02; // cabin width
  const D = 0.96; // cabin depth
  const H = 0.74; // wall height

  // 1. Stone/wood foundation plinth & front wooden porch steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.14, D + 0.08), darkTrimMat);
  plinth.position.y = 0.06;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  cottage.add(plinth);

  // Two cozy wooden front steps
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.055, 0.18), logMat);
  step1.position.set(0, 0.08, D * 0.5 + 0.09);
  step1.castShadow = true;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.14), logMat);
  step2.position.set(0, 0.03, D * 0.5 + 0.18);
  step2.castShadow = true;
  step2.receiveShadow = true;
  cottage.add(step1, step2);

  // 2. Solid interior wall core (prevents light leaks) + stacked individual 3D horizontal timber logs
  const wallCore = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, H, D - 0.02), darkTrimMat);
  wallCore.position.y = 0.12 + H * 0.5;
  wallCore.castShadow = true;
  wallCore.receiveShadow = true;
  cottage.add(wallCore);

  const logRows = 7;
  const logRadius = (H / logRows) * 0.56;
  const frontLogGeo = new THREE.CylinderGeometry(logRadius, logRadius, W + 0.14, 12);
  frontLogGeo.rotateZ(Math.PI / 2);
  const sideLogGeo = new THREE.CylinderGeometry(logRadius, logRadius, D + 0.14, 12);
  sideLogGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < logRows; i++) {
    const ly = 0.12 + logRadius + i * (H / logRows);
    // Front & back horizontal logs
    for (const sz of [-D * 0.5, D * 0.5]) {
      const fLog = new THREE.Mesh(frontLogGeo, logMat);
      fLog.position.set(0, ly, sz);
      fLog.castShadow = true;
      fLog.receiveShadow = true;
      cottage.add(fLog);
    }
    // Left & right interlocking logs (offset half-row vertically like authentic log cabin!)
    for (const sx of [-W * 0.5, W * 0.5]) {
      const sLog = new THREE.Mesh(sideLogGeo, logMat);
      sLog.position.set(sx, ly + (H / logRows) * 0.45, 0);
      sLog.castShadow = true;
      sLog.receiveShadow = true;
      cottage.add(sLog);
    }
  }

  // Vertical corner accent beams
  const cornerBeamGeo = new THREE.BoxGeometry(0.075, H + 0.06, 0.075);
  for (const sx of [-W * 0.5, W * 0.5]) {
    for (const sz of [-D * 0.5, D * 0.5]) {
      const beam = new THREE.Mesh(cornerBeamGeo, darkTrimMat);
      beam.position.set(sx, 0.12 + H * 0.5, sz);
      beam.castShadow = true;
      cottage.add(beam);
    }
  }

  // 3. Arched wooden front door + dark wood arch frame + brass knob + Christmas wreath
  const doorGroup = new THREE.Group();
  doorGroup.position.set(0, 0.12, D * 0.5 + 0.036);

  const dW = 0.34;
  const dH = 0.52;
  const dShape = new THREE.Shape();
  dShape.moveTo(-dW * 0.5, 0);
  dShape.lineTo(dW * 0.5, 0);
  dShape.lineTo(dW * 0.5, dH - dW * 0.5);
  dShape.absarc(0, dH - dW * 0.5, dW * 0.5, 0, Math.PI, false);
  dShape.closePath();

  const doorGeo = new THREE.ExtrudeGeometry(dShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 2,
  });
  const doorMesh = new THREE.Mesh(doorGeo, doorMat);
  doorMesh.castShadow = true;
  doorMesh.receiveShadow = true;
  doorGroup.add(doorMesh);

  // Outer arched door casing trim
  const trimShape = new THREE.Shape();
  const tw = dW * 0.5 + 0.045;
  trimShape.moveTo(-tw, 0);
  trimShape.lineTo(tw, 0);
  trimShape.lineTo(tw, dH - dW * 0.5);
  trimShape.absarc(0, dH - dW * 0.5, tw, 0, Math.PI, false);
  trimShape.closePath();
  const trimHole = new THREE.Path();
  trimHole.moveTo(-dW * 0.5, 0);
  trimHole.lineTo(dW * 0.5, 0);
  trimHole.lineTo(dW * 0.5, dH - dW * 0.5);
  trimHole.absarc(0, dH - dW * 0.5, dW * 0.5, 0, Math.PI, false);
  trimHole.closePath();
  trimShape.holes.push(trimHole);

  const doorTrim = new THREE.Mesh(
    new THREE.ExtrudeGeometry(trimShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005 }),
    darkTrimMat
  );
  doorTrim.position.z = -0.006;
  doorTrim.castShadow = true;
  doorGroup.add(doorTrim);

  // Vertical plank grooves on door
  for (const gx of [-0.085, 0, 0.085]) {
    const grooveH = gx === 0 ? dH - 0.03 : dH - 0.06;
    const groove = new THREE.Mesh(new THREE.BoxGeometry(0.007, grooveH, 0.01), darkTrimMat);
    groove.position.set(gx, grooveH * 0.5 + 0.01, 0.044);
    doorGroup.add(groove);
  }

  // Brass doorknob
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#f2c45a', metalness: 0.9, roughness: 0.2 })
  );
  knob.position.set(-0.11, 0.24, 0.056);
  doorGroup.add(knob);

  // 3D Christmas wreath centered on upper door
  const wreath = createDoorWreath();
  wreath.position.set(0, 0.34, 0.052);
  doorGroup.add(wreath);

  cottage.add(doorGroup);

  // 4. Flanking exterior hanging wrought-iron porch lanterns
  const leftLanternObj = createPorchLantern(ironMat, windowGlowMat, textures.glow);
  leftLanternObj.lantern.position.set(-0.33, 0.53, D * 0.5 + 0.03);
  const rightLanternObj = createPorchLantern(ironMat, windowGlowMat, textures.glow);
  rightLanternObj.lantern.position.set(0.33, 0.53, D * 0.5 + 0.03);
  cottage.add(leftLanternObj.lantern, rightLanternObj.lantern);

  // 5. Triangular front & back wooden gables + steep A-frame roof + thick snow blanket
  const roofBaseY = 0.12 + H; // 0.86
  const gableH = 0.72;
  const roofOverhangX = 0.18;
  const roofOverhangZ = 0.2;

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-W * 0.52, 0);
  gableShape.lineTo(W * 0.52, 0);
  gableShape.lineTo(0, gableH);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: D + 0.02, bevelEnabled: false });
  gableGeo.translate(0, 0, -(D + 0.02) * 0.5);
  const gableMesh = new THREE.Mesh(gableGeo, logMat);
  gableMesh.position.y = roofBaseY;
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  cottage.add(gableMesh);

  // Small horizontal snow-covered wooden porch overhang shelf between door & gable window
  const porchShelf = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.05, 0.18), darkTrimMat);
  porchShelf.position.set(0, roofBaseY + 0.01, D * 0.5 + 0.07);
  porchShelf.castShadow = true;
  cottage.add(porchShelf);

  const porchSnow = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, W + 0.06, 8, 16), snowMat);
  porchSnow.rotation.z = Math.PI / 2;
  porchSnow.scale.set(0.85, 1, 1.35);
  porchSnow.position.set(0, roofBaseY + 0.055, D * 0.5 + 0.09);
  porchSnow.castShadow = true;
  porchSnow.receiveShadow = true;
  cottage.add(porchSnow);

  // Glowing arched attic window tucked inside the front gable!
  const atticWin = createGlowingWindow({
    width: 0.24,
    height: 0.25,
    arched: true,
    frameMat: darkTrimMat,
    glassMat: windowGlowMat,
  });
  atticWin.position.set(0, roofBaseY + 0.13, D * 0.5 + 0.016);
  cottage.add(atticWin);

  // Rear attic window so back view is equally charming
  const rearAtticWin = createGlowingWindow({
    width: 0.22,
    height: 0.22,
    arched: true,
    frameMat: darkTrimMat,
    glassMat: windowGlowMat,
  });
  rearAtticWin.position.set(0, roofBaseY + 0.14, -D * 0.5 - 0.016);
  rearAtticWin.rotation.y = Math.PI;
  cottage.add(rearAtticWin);

  // Side glowing 6-pane windows (right & left walls) + rear lower window
  const rightWin = createGlowingWindow({
    width: 0.28,
    height: 0.34,
    arched: false,
    frameMat: darkTrimMat,
    glassMat: windowGlowMat,
  });
  rightWin.position.set(W * 0.5 + 0.032, 0.48, 0.04);
  rightWin.rotation.y = Math.PI / 2;
  cottage.add(rightWin);

  // Snow on right window sill
  const sillSnowR = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.27, 6, 10), snowMat);
  sillSnowR.rotation.x = Math.PI / 2;
  sillSnowR.position.set(W * 0.5 + 0.072, 0.305, 0.04);
  cottage.add(sillSnowR);

  const leftWin = createGlowingWindow({
    width: 0.28,
    height: 0.34,
    arched: false,
    frameMat: darkTrimMat,
    glassMat: windowGlowMat,
  });
  leftWin.position.set(-W * 0.5 - 0.032, 0.48, 0.04);
  leftWin.rotation.y = -Math.PI / 2;
  cottage.add(leftWin);

  const sillSnowL = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.27, 6, 10), snowMat);
  sillSnowL.rotation.x = Math.PI / 2;
  sillSnowL.position.set(-W * 0.5 - 0.072, 0.305, 0.04);
  cottage.add(sillSnowL);

  // 6. Roof wooden slopes, exposed eaves rafters, and lush thick sculpted snow blanket
  const slopeRun = W * 0.5 + roofOverhangX; // 0.69
  const slopeRise = gableH + 0.08;          // 0.80
  const slopeLen = Math.hypot(slopeRun, slopeRise);
  const slopeAngle = Math.atan2(slopeRise, slopeRun);
  const roofDepth = D + roofOverhangZ * 2;

  for (const side of [-1, 1]) {
    // Timber roof underside deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.065, roofDepth), darkTrimMat);
    deck.position.set(
      side * (slopeRun * 0.5),
      roofBaseY + gableH - slopeRise * 0.5 + 0.03,
      0
    );
    deck.rotation.z = -side * slopeAngle;
    deck.castShadow = true;
    deck.receiveShadow = true;
    cottage.add(deck);

    // Thick pillowed snow slab resting atop each roof slope
    const snowSlabGeo = new THREE.BoxGeometry(slopeLen + 0.05, 0.145, roofDepth + 0.06, 8, 2, 10);
    const sPos = snowSlabGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const vx = sPos.getX(i);
      const vy = sPos.getY(i);
      const vz = sPos.getZ(i);
      // Soft pillow rounding on edges + gentle organic snow undulation
      const edgeX = Math.abs(vx) / ((slopeLen + 0.05) * 0.5);
      const edgeZ = Math.abs(vz) / ((roofDepth + 0.06) * 0.5);
      const pillow = (1 - edgeX * edgeX * 0.25) * (1 - edgeZ * edgeZ * 0.18);
      const wave = Math.sin(vx * 6 + vz * 5) * 0.012;
      sPos.setY(i, vy * pillow + (vy > 0 ? wave : 0));
    }
    snowSlabGeo.computeVertexNormals();

    const snowSlab = new THREE.Mesh(snowSlabGeo, snowMat);
    const normalX = side * Math.sin(slopeAngle);
    const normalY = Math.cos(slopeAngle);
    snowSlab.position.set(
      side * (slopeRun * 0.5) + normalX * 0.085,
      roofBaseY + gableH - slopeRise * 0.5 + 0.03 + normalY * 0.085,
      0
    );
    snowSlab.rotation.z = -side * slopeAngle;
    snowSlab.castShadow = true;
    snowSlab.receiveShadow = true;
    cottage.add(snowSlab);

    // Puffy snow eaves lip draping gently over the lower edge of each roof slope
    const eaveSnow = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, roofDepth, 8, 16), snowMat);
    eaveSnow.rotation.x = Math.PI / 2;
    eaveSnow.position.set(side * (slopeRun + 0.03), roofBaseY - 0.01, 0);
    eaveSnow.castShadow = true;
    eaveSnow.receiveShadow = true;
    cottage.add(eaveSnow);
  }

  // Smooth rounded snow ridge cap along the roof peak
  const ridgeSnow = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, roofDepth + 0.04, 10, 18), snowMat);
  ridgeSnow.rotation.x = Math.PI / 2;
  ridgeSnow.position.set(0, roofBaseY + gableH + 0.11, 0);
  ridgeSnow.castShadow = true;
  ridgeSnow.receiveShadow = true;
  cottage.add(ridgeSnow);

  // Exposed wooden gable fascia trim beams under front eaves
  for (const side of [-1, 1]) {
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.02, 0.045, 0.045), darkTrimMat);
    fascia.position.set(
      side * (slopeRun * 0.5),
      roofBaseY + gableH - slopeRise * 0.5 + 0.005,
      roofDepth * 0.5 - 0.02
    );
    fascia.rotation.z = -side * slopeAngle;
    cottage.add(fascia);
  }

  // 7. Brick Chimney on right roof slope with puffy snow cap + animated curling smoke!
  const chimneyGroup = new THREE.Group();
  chimneyGroup.position.set(0.32, roofBaseY + 0.45, -0.06);

  const chimShaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.24), brickMat);
  chimShaft.position.y = 0.2;
  chimShaft.castShadow = true;
  chimShaft.receiveShadow = true;
  chimneyGroup.add(chimShaft);

  const chimCrown = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.065, 0.28), brickMat);
  chimCrown.position.y = 0.46;
  chimCrown.castShadow = true;
  chimneyGroup.add(chimCrown);

  // Dark flue interior hole
  const flueHole = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.03, 0.15),
    new THREE.MeshStandardMaterial({ color: '#1b1412', roughness: 0.95 })
  );
  flueHole.position.y = 0.495;
  chimneyGroup.add(flueHole);

  // Thick pillowed snow collar sitting around the chimney rim
  const chimSnow = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.056, 12, 24), snowMat);
  chimSnow.rotation.x = Math.PI / 2;
  chimSnow.scale.set(1.06, 1.06, 0.85);
  chimSnow.position.y = 0.51;
  chimSnow.castShadow = true;
  chimSnow.receiveShadow = true;
  chimneyGroup.add(chimSnow);

  cottage.add(chimneyGroup);

  // Animated curling smoke puffs rising gracefully out of the chimney
  const smokePuffs = [];
  const smokeCount = 14;
  for (let i = 0; i < smokeCount; i++) {
    const sMat = new THREE.SpriteMaterial({
      map: textures.smoke,
      color: new THREE.Color('#dcebff'),
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const puff = new THREE.Sprite(sMat);
    puff.renderOrder = 6;
    chimneyGroup.add(puff);
    smokePuffs.push({
      sprite: puff,
      phase: i / smokeCount,
      driftSeed: i * 1.37,
    });
  }

  // 8. Warm cozy interior/porch PointLight spilling onto snow, steps, and presents
  const porchLight = new THREE.PointLight('#ffaa38', 2.4, 3.6, 1.7);
  porchLight.position.set(0.05, 0.55, D * 0.5 + 0.36);
  cottage.add(porchLight);

  const sideWinLight = new THREE.PointLight('#ffa735', 1.15, 2.2, 1.8);
  sideWinLight.position.set(W * 0.5 + 0.22, 0.48, 0.05);
  cottage.add(sideWinLight);

  // Soft warm glow sprites over attic & side windows
  const addWindowGlow = (x, y, z, size) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glow,
        color: new THREE.Color('#ffbe4f'),
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.position.set(x, y, z);
    sp.scale.set(size, size, 1);
    cottage.add(sp);
    return sp;
  };
  const atticGlow = addWindowGlow(0, roofBaseY + 0.25, D * 0.5 + 0.08, 0.48);
  const rightGlow = addWindowGlow(W * 0.5 + 0.08, 0.48, 0.04, 0.52);

  return {
    group: cottage,
    update(elapsed, shakeBoost = 0) {
      // Gentle cozy firelight flicker on porch lanterns & windows
      const flicker =
        1.0 +
        Math.sin(elapsed * 3.7) * 0.05 +
        Math.sin(elapsed * 8.3 + 1.4) * 0.025;
      porchLight.intensity = 2.35 * flicker;
      sideWinLight.intensity = 1.15 * flicker;
      windowGlowMat.emissiveIntensity = 2.25 * flicker;
      leftLanternObj.halo.material.opacity = 0.68 * flicker;
      rightLanternObj.halo.material.opacity = 0.68 * (2 - flicker);
      atticGlow.material.opacity = 0.38 * flicker;
      rightGlow.material.opacity = 0.42 * flicker;

      // Curling smoke rising gently from chimney top into upper-right sky
      const speed = 0.16 + shakeBoost * 0.18;
      for (const p of smokePuffs) {
        const life = (p.phase + elapsed * speed) % 1.0; // 0 -> 1
        const height = 0.55 + life * 1.18;
        // Classic gentle S-curl drift matching reference image
        const curlX = Math.sin(life * Math.PI * 2.1 + elapsed * 0.7) * 0.14 * life - life * 0.08;
        const curlZ = Math.cos(life * Math.PI * 1.7 + p.driftSeed) * 0.07 * life;

        p.sprite.position.set(curlX, height, curlZ);
        const s = 0.13 + life * 0.42;
        p.sprite.scale.set(s, s * 1.08, 1);
        const fadeIn = Math.min(1, life * 4.5);
        const fadeOut = Math.pow(1 - life, 1.35);
        p.sprite.material.opacity = 0.42 * fadeIn * fadeOut;
      }
    },
  };
}
