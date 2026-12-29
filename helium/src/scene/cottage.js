import * as THREE from 'three';
import {
  createBrickTextures,
  createCottagePlankTextures,
  createGlowSpriteTexture,
  createSmokeTexture,
  createWindowGlowTexture,
} from '../textures.js';
import { createSnowBlob, getSnowHeight, setShadows } from '../utils/geometry.js';

/**
 * Helper to construct a glowing arched mullion cottage window with timber frame & snow sill.
 */
function buildArchedWindow(width, height, windowGlowMat, trimMat, snowMat) {
  const wg = new THREE.Group();

  const rectH = height * 0.60;
  const archR = width * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(-archR, -height * 0.5);
  shape.lineTo(archR, -height * 0.5);
  shape.lineTo(archR, -height * 0.5 + rectH);
  shape.absarc(0, -height * 0.5 + rectH, archR, 0, Math.PI, false);
  shape.closePath();

  // Glowing golden glass pane
  const paneGeo = new THREE.ShapeGeometry(shape, 18);
  const pane = new THREE.Mesh(paneGeo, windowGlowMat);
  pane.position.z = 0.008;
  wg.add(pane);

  // Outer timber frame border (extruded rim)
  const outer = new THREE.Shape();
  const fw = 0.024;
  outer.moveTo(-archR - fw, -height * 0.5 - fw);
  outer.lineTo(archR + fw, -height * 0.5 - fw);
  outer.lineTo(archR + fw, -height * 0.5 + rectH);
  outer.absarc(0, -height * 0.5 + rectH, archR + fw, 0, Math.PI, false);
  outer.closePath();
  outer.holes.push(shape);

  const frameGeo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.032,
    bevelEnabled: true,
    bevelSize: 0.005,
    bevelThickness: 0.005,
    bevelSegments: 1,
  });
  const frame = new THREE.Mesh(frameGeo, trimMat);
  frame.position.z = -0.006;
  wg.add(frame);

  // Wooden cross mullions dividing window into 4 warm panes
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.016, height + 0.01, 0.024), trimMat);
  vBar.position.z = 0.016;
  wg.add(vBar);

  const hBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.01, 0.016, 0.024), trimMat);
  hBar.position.set(0, -height * 0.5 + rectH * 0.65, 0.016);
  wg.add(hBar);

  // Wooden sill + tiny snow pillow
  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.03, 0.075), trimMat);
  sill.position.set(0, -height * 0.5 - 0.022, 0.025);
  wg.add(sill);

  const sillSnow = createSnowBlob((width + 0.07) * 0.52, 0.018, 0.038, snowMat, 12);
  sillSnow.position.set(0, -height * 0.5 + 0.004, 0.032);
  wg.add(sillSnow);

  return wg;
}

/**
 * Builds a small cozy exterior lantern mounted next to the cottage front door.
 */
function buildWallLantern(ironMat, glowMat, glowSpriteTex) {
  const lg = new THREE.Group();

  // Curved iron wall bracket arm
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.095), ironMat);
  arm.position.set(0, 0.075, 0.045);
  lg.add(arm);

  // Lantern tapered glowing glass body
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.030, 0.092, 6), glowMat);
  glass.position.set(0, 0.01, 0.085);
  lg.add(glass);

  // Metal cap & finial base
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.048, 6), ironMat);
  cap.position.set(0, 0.072, 0.085);
  lg.add(cap);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.012, 0.036, 6), ironMat);
  base.position.set(0, -0.05, 0.085);
  lg.add(base);

  // Subtle warm additive glow sprite
  const spriteMat = new THREE.SpriteMaterial({
    map: glowSpriteTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Sprite(spriteMat);
  glow.scale.set(0.28, 0.28, 1);
  glow.position.set(0, 0.01, 0.095);
  lg.add(glow);

  return { group: lg, spriteMat };
}

/**
 * Builds the detailed 3D Christmas cottage slightly right of center, angled warmly
 * toward the front-left so both gable facade and glowing right side wall read clearly.
 * Returns { group, chimneyTopWorld, updateSmoke, updateLights }.
 */
export function createCottage(sharedSnowMat) {
  const group = new THREE.Group();
  group.name = 'ChristmasCottage';

  const plankTex = createCottagePlankTextures();
  const wallMat = new THREE.MeshStandardMaterial({
    map: plankTex.map,
    bumpMap: plankTex.bumpMap,
    bumpScale: 0.024,
    color: 0xffffff,
    roughness: 0.76,
    metalness: 0.02,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x5c3016,
    roughness: 0.72,
    metalness: 0.02,
  });

  const beamLightMat = new THREE.MeshStandardMaterial({
    color: 0x8d5227,
    roughness: 0.74,
    metalness: 0.02,
  });

  const doorMat = new THREE.MeshStandardMaterial({
    map: plankTex.map,
    bumpMap: plankTex.bumpMap,
    bumpScale: 0.018,
    color: 0xb9713b,
    roughness: 0.66,
    metalness: 0.04,
  });

  const brickTex = createBrickTextures();
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickTex.map,
    bumpMap: brickTex.bumpMap,
    bumpScale: 0.022,
    roughness: 0.88,
    metalness: 0.02,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x20252d,
    roughness: 0.42,
    metalness: 0.78,
  });

  const windowGlowTex = createWindowGlowTexture();
  const windowGlowMat = new THREE.MeshStandardMaterial({
    map: windowGlowTex,
    color: 0xfff4cc,
    emissive: new THREE.Color(0xffb840),
    emissiveMap: windowGlowTex,
    emissiveIntensity: 1.85,
    roughness: 0.25,
  });

  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe89e });
  const glowSpriteTex = createGlowSpriteTexture('#fff8d4', 'rgba(255, 198, 72, 0.72)', 'rgba(255, 150, 30, 0)');

  const w = 0.82;
  const h = 0.56;
  const d = 0.78;
  const gableH = 0.54;

  // Stone foundation slab
  const foundGeo = new THREE.BoxGeometry(w + 0.09, 0.11, d + 0.09);
  const foundMat = new THREE.MeshStandardMaterial({ color: 0x7b7570, roughness: 0.9 });
  const foundation = new THREE.Mesh(foundGeo, foundMat);
  foundation.position.y = 0.055;
  group.add(foundation);

  // Main wooden cabin body box
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = 0.11 + h * 0.5;
  group.add(body);

  // Front & back triangular gable end walls
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w * 0.5, 0);
  gableShape.lineTo(w * 0.5, 0);
  gableShape.lineTo(0, gableH);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: d, bevelEnabled: false });
  gableGeo.translate(0, 0.11 + h, -d * 0.5);
  const gableWalls = new THREE.Mesh(gableGeo, wallMat);
  group.add(gableWalls);

  // Corner vertical timber posts
  const cornerCoords = [
    [-w * 0.5, -d * 0.5],
    [w * 0.5, -d * 0.5],
    [-w * 0.5, d * 0.5],
    [w * 0.5, d * 0.5],
  ];
  cornerCoords.forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.068, h + 0.03, 0.068), trimMat);
    post.position.set(cx, 0.11 + h * 0.5, cz);
    group.add(post);
  });

  // Exposed horizontal timber eave beam & gable fascia trim
  const roofPeakY = 0.11 + h + gableH;
  const roofOverhangX = 0.14;
  const roofOverhangZ = 0.12;
  const slopeDx = w * 0.5 + roofOverhangX;
  const slopeDy = gableH * (slopeDx / (w * 0.5));
  const slopeLen = Math.hypot(slopeDx, slopeDy);
  const slopeAngle = Math.atan2(slopeDy, slopeDx);

  // Left & right solid wooden roof boards
  [-1, 1].forEach((side) => {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen, 0.055, d + roofOverhangZ * 2),
      beamLightMat
    );
    board.position.set(
      side * slopeDx * 0.5,
      roofPeakY - slopeDy * 0.5 + 0.025,
      0
    );
    board.rotation.z = -side * slopeAngle;
    group.add(board);

    // Ornate thicker bargeboard fascia on front & back edges
    [-1, 1].forEach((fz) => {
      const fascia = new THREE.Mesh(
        new THREE.BoxGeometry(slopeLen + 0.03, 0.072, 0.042),
        trimMat
      );
      fascia.position.set(
        side * slopeDx * 0.5,
        roofPeakY - slopeDy * 0.5 + 0.015,
        fz * (d * 0.5 + roofOverhangZ - 0.01)
      );
      fascia.rotation.z = -side * slopeAngle;
      group.add(fascia);
    });
  });

  // Exposed ridge beam tip projecting out the front and back gable peaks
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, d + roofOverhangZ * 2 + 0.04), trimMat);
  ridgeBeam.position.set(0, roofPeakY + 0.015, 0);
  group.add(ridgeBeam);

  // Thick plush overhanging white snow blanket sculpted over the triangular roof
  const snowRoofShape = new THREE.Shape();
  const sThick = 0.115;
  const rOut = slopeDx + 0.045;
  const rDrop = slopeDy + 0.05;

  snowRoofShape.moveTo(0, roofPeakY + 0.05 + sThick);
  snowRoofShape.quadraticCurveTo(rOut * 0.48, roofPeakY - rDrop * 0.35 + sThick, rOut, roofPeakY - rDrop + 0.08);
  snowRoofShape.quadraticCurveTo(rOut + 0.05, roofPeakY - rDrop - 0.015, rOut - 0.03, roofPeakY - rDrop - 0.025);
  snowRoofShape.lineTo(0, roofPeakY + 0.035);
  snowRoofShape.lineTo(-rOut + 0.03, roofPeakY - rDrop - 0.025);
  snowRoofShape.quadraticCurveTo(-rOut - 0.05, roofPeakY - rDrop - 0.015, -rOut, roofPeakY - rDrop + 0.08);
  snowRoofShape.quadraticCurveTo(-rOut * 0.48, roofPeakY - rDrop * 0.35 + sThick, 0, roofPeakY + 0.05 + sThick);
  snowRoofShape.closePath();

  const snowRoofGeo = new THREE.ExtrudeGeometry(snowRoofShape, {
    depth: d + roofOverhangZ * 2 + 0.04,
    bevelEnabled: true,
    bevelThickness: 0.038,
    bevelSize: 0.028,
    bevelSegments: 4,
  });
  snowRoofGeo.translate(0, 0, -(d + roofOverhangZ * 2 + 0.04) * 0.5);
  const snowRoof = new THREE.Mesh(snowRoofGeo, sharedSnowMat);
  group.add(snowRoof);

  // Extra fluffy rounded snow edge puffs along front eaves for cozy storybook feel
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 4; i++) {
      const f = i / 3;
      const puff = createSnowBlob(0.068, 0.045, 0.065, sharedSnowMat, 12);
      puff.position.set(
        side * THREE.MathUtils.lerp(0.08, rOut - 0.04, f),
        THREE.MathUtils.lerp(roofPeakY + 0.12, roofPeakY - rDrop + 0.04, f),
        d * 0.5 + roofOverhangZ + 0.015
      );
      group.add(puff);
    }
  });

  // Brick Chimney rising through right roof slope
  const chimney = new THREE.Group();
  const chimShaft = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.48, 0.19), brickMat);
  chimShaft.position.y = 0.24;
  chimney.add(chimShaft);

  // Stone crown rim
  const chimRim = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.055, 0.235), foundMat);
  chimRim.position.y = 0.475;
  chimney.add(chimRim);

  // Snow cap hugging chimney top with small central soot opening
  const chimSnow = createSnowBlob(0.135, 0.052, 0.135, sharedSnowMat, 16);
  chimSnow.position.y = 0.515;
  chimney.add(chimSnow);

  const flue = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0x222020, roughness: 0.95 })
  );
  flue.position.y = 0.54;
  chimney.add(flue);

  chimney.position.set(0.23, roofPeakY - 0.30, 0.06);
  group.add(chimney);

  // Cozy front wooden porch step dusted with snow
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.065, 0.16), trimMat);
  step1.position.set(0, 0.032, d * 0.5 + 0.08);
  group.add(step1);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.22), trimMat);
  step2.position.set(0, 0.022, d * 0.5 + 0.11);
  group.add(step2);

  // Arched wooden front door
  const doorW = 0.25;
  const doorH = 0.39;
  const doorR = doorW * 0.5;
  const doorRectH = doorH - doorR;
  const dShape = new THREE.Shape();
  dShape.moveTo(-doorR, 0);
  dShape.lineTo(doorR, 0);
  dShape.lineTo(doorR, doorRectH);
  dShape.absarc(0, doorRectH, doorR, 0, Math.PI, false);
  dShape.closePath();

  const doorGeo = new THREE.ExtrudeGeometry(dShape, { depth: 0.03, bevelEnabled: false });
  const door = new THREE.Mesh(doorGeo, doorMat);
  door.position.set(0, 0.095, d * 0.5 - 0.004);
  group.add(door);

  // Door arch timber casing
  const dOuter = new THREE.Shape();
  dOuter.moveTo(-doorR - 0.032, 0);
  dOuter.lineTo(doorR + 0.032, 0);
  dOuter.lineTo(doorR + 0.032, doorRectH);
  dOuter.absarc(0, doorRectH, doorR + 0.032, 0, Math.PI, false);
  dOuter.closePath();
  dOuter.holes.push(dShape);
  const dFrameGeo = new THREE.ExtrudeGeometry(dOuter, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  const dFrame = new THREE.Mesh(dFrameGeo, trimMat);
  dFrame.position.set(0, 0.095, d * 0.5 - 0.006);
  group.add(dFrame);

  // Tiny polished brass doorknob
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.017, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf4c454, metalness: 0.92, roughness: 0.22 })
  );
  knob.position.set(0.075, 0.26, d * 0.5 + 0.035);
  group.add(knob);

  // Small 3D evergreen Christmas wreath mounted on the front door
  const wreath = new THREE.Group();
  const wreathMat = new THREE.MeshStandardMaterial({ color: 0x1e6036, roughness: 0.78 });
  const wreathTorus = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.022, 10, 22), wreathMat);
  wreath.add(wreathTorus);

  // Tiny red holly berries + miniature red ribbon bow on wreath
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xd91826, roughness: 0.35 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), berryMat);
    b.position.set(Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0.018);
    wreath.add(b);
  }
  const wBowL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), berryMat);
  wBowL.scale.set(1.2, 0.7, 0.6);
  wBowL.position.set(-0.016, 0.058, 0.02);
  wBowL.rotation.z = 0.35;
  wreath.add(wBowL);
  const wBowR = wBowL.clone();
  wBowR.position.x = 0.016;
  wBowR.rotation.z = -0.35;
  wreath.add(wBowR);

  wreath.position.set(0, 0.32, d * 0.5 + 0.038);
  group.add(wreath);

  // Glowing golden mullion windows
  // 1. Upper gable front arched window
  const frontGableWin = buildArchedWindow(0.20, 0.24, windowGlowMat, trimMat, sharedSnowMat);
  frontGableWin.position.set(0, 0.11 + h + 0.19, d * 0.5 + 0.004);
  group.add(frontGableWin);

  // 2. Right side wall arched window (prominent in front-3/4 view!)
  const rightWin = buildArchedWindow(0.28, 0.30, windowGlowMat, trimMat, sharedSnowMat);
  rightWin.position.set(w * 0.5 + 0.004, 0.11 + h * 0.50, 0.05);
  rightWin.rotation.y = Math.PI * 0.5;
  group.add(rightWin);

  // 3. Left side & rear windows so 360° orbit looks equally cozy and crafted
  const leftWin = buildArchedWindow(0.24, 0.26, windowGlowMat, trimMat, sharedSnowMat);
  leftWin.position.set(-w * 0.5 - 0.004, 0.11 + h * 0.52, 0.0);
  leftWin.rotation.y = -Math.PI * 0.5;
  group.add(leftWin);

  const backWin = buildArchedWindow(0.22, 0.24, windowGlowMat, trimMat, sharedSnowMat);
  backWin.position.set(0, 0.11 + h * 0.55, -d * 0.5 - 0.004);
  backWin.rotation.y = Math.PI;
  group.add(backWin);

  // Small wooden porch awning beam overhang & snow lip framing door
  const trimBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.045, 0.04), trimMat);
  trimBar.position.set(0, 0.11 + h + 0.01, d * 0.5 + 0.016);
  group.add(trimBar);

  // Two cozy exterior wall lanterns flanking the arched front door
  const lanternLeft = buildWallLantern(ironMat, lanternGlowMat, glowSpriteTex);
  lanternLeft.group.position.set(-0.24, 0.42, d * 0.5);
  group.add(lanternLeft.group);

  const lanternRight = buildWallLantern(ironMat, lanternGlowMat, glowSpriteTex);
  lanternRight.group.position.set(0.24, 0.42, d * 0.5);
  group.add(lanternRight.group);

  // Subtle real warm PointLight casting inviting amber glow onto door, snow & presents
  const porchLight = new THREE.PointLight(0xffb84d, 1.85, 2.4, 2.0);
  porchLight.position.set(0, 0.42, d * 0.5 + 0.28);
  group.add(porchLight);

  const sideWinLight = new THREE.PointLight(0xffb84d, 1.45, 2.0, 2.0);
  sideWinLight.position.set(w * 0.5 + 0.28, 0.42, 0.08);
  group.add(sideWinLight);

  // Place cottage solidly on terrain slightly right of center, angled gently toward viewer
  const posX = 0.56;
  const posZ = -0.20;
  group.position.set(posX, getSnowHeight(posX, posZ) - 0.025, posZ);
  group.rotation.y = -0.26;
  group.scale.setScalar(1.0);

  setShadows(group, true, true);

  // Animated curling chimney smoke puffs (inside globe space!)
  const smokeTex = createSmokeTexture();
  const smokePuffs = [];
  const puffCount = 14;
  const smokeGroup = new THREE.Group();
  smokeGroup.name = 'ChimneySmoke';

  for (let i = 0; i < puffCount; i++) {
    const sMat = new THREE.SpriteMaterial({
      map: smokeTex,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      color: 0xdff0ff,
    });
    const sprite = new THREE.Sprite(sMat);
    smokeGroup.add(sprite);
    smokePuffs.push({
      sprite,
      mat: sMat,
      phase: i / puffCount,
      speed: 0.16 + (i % 3) * 0.025,
    });
  }

  // Attach smoke relative to chimney top inside cottage group
  smokeGroup.position.set(0.23, roofPeakY + 0.25, 0.06);
  group.add(smokeGroup);

  const updateSmoke = (time, shakeEnergy = 0) => {
    smokePuffs.forEach((p, idx) => {
      const life = (time * p.speed + p.phase) % 1.0;
      const height = life * 1.12;
      const swayX = Math.sin(life * Math.PI * 2.4 + time * 0.75 + idx * 0.15) * (0.055 + life * 0.11);
      const swayZ = Math.cos(life * Math.PI * 1.7 + time * 0.55) * (0.03 + life * 0.06);
      p.sprite.position.set(swayX - life * 0.08, height, swayZ);
      const scale = 0.16 + life * 0.42;
      p.sprite.scale.set(scale, scale, 1);
      // Smooth fade in & fade out before hitting globe ceiling
      const env = Math.sin(life * Math.PI) * (1 - life * 0.32);
      p.mat.opacity = env * (0.58 - Math.min(0.26, shakeEnergy * 0.22));
    });
  };

  const updateLights = (time) => {
    const flicker = 0.94 + Math.sin(time * 3.1) * 0.04 + Math.sin(time * 7.3) * 0.02;
    porchLight.intensity = 1.85 * flicker;
    sideWinLight.intensity = 1.45 * (0.96 + Math.sin(time * 2.3 + 1.1) * 0.04);
    windowGlowMat.emissiveIntensity = 1.82 * (0.96 + Math.sin(time * 1.9) * 0.04);
    lanternLeft.spriteMat.opacity = 0.58 * flicker;
    lanternRight.spriteMat.opacity = 0.58 * (0.96 + Math.sin(time * 4.2 + 0.6) * 0.05);
  };

  return { group, updateSmoke, updateLights };
}
