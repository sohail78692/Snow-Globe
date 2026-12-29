import * as THREE from 'three';
import { createSatinTexture } from '../textures.js';
import { getSnowHeight, setShadows } from '../utils/geometry.js';

/**
 * Builds one detailed gift box with slightly wider overlapping lid,
 * crossed satin ribbons wrapping smoothly over lid & box, and a sculpted 3D multi-loop bow.
 */
function buildGiftBox({ w, h, d, boxMat, ribbonMat, bowMat }) {
  const g = new THREE.Group();

  const lidH = Math.min(0.075, h * 0.25);
  const baseH = h - lidH * 0.6;

  // Box base body
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, baseH, d), boxMat);
  base.position.y = baseH * 0.5;
  g.add(base);

  // Slightly overhanging lid box
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.024, lidH, d + 0.024), boxMat);
  lid.position.y = h - lidH * 0.5;
  g.add(lid);

  // Crossed satin ribbon wrapping bands
  const rW = Math.min(w, d) * 0.21;
  const bandX = new THREE.Mesh(new THREE.BoxGeometry(w + 0.036, h + 0.012, rW), ribbonMat);
  bandX.position.y = h * 0.5 + 0.002;
  g.add(bandX);

  const bandZ = new THREE.Mesh(new THREE.BoxGeometry(rW, h + 0.012, d + 0.036), ribbonMat);
  bandZ.position.y = h * 0.5 + 0.002;
  g.add(bandZ);

  // Cute sculpted 3D 4-loop gift bow perched on top of the lid
  const bow = new THREE.Group();
  bow.position.y = h + 0.012;

  const loopGeo = new THREE.TorusGeometry(rW * 1.15, rW * 0.28, 10, 20);
  loopGeo.scale(1.0, 0.72, 0.55);

  const angles = [0.25, Math.PI - 0.25, Math.PI + 0.25, -0.25];
  angles.forEach((a, i) => {
    const loop = new THREE.Mesh(loopGeo, bowMat);
    loop.rotation.y = a;
    loop.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.38;
    loop.position.set(Math.cos(a) * rW * 0.75, rW * 0.52, Math.sin(a) * rW * 0.75);
    bow.add(loop);
  });

  const knot = new THREE.Mesh(new THREE.SphereGeometry(rW * 0.42, 12, 10), bowMat);
  knot.scale.set(1, 0.78, 1);
  knot.position.y = rW * 0.42;
  bow.add(knot);

  g.add(bow);
  return g;
}

/**
 * Places the three festive Christmas presents near the front-right of the cottage,
 * closely matching the reference image arrangement (two crimson red + one smaller golden box).
 */
export function createPresents() {
  const group = new THREE.Group();
  group.name = 'ChristmasPresents';

  const redPaperMat = new THREE.MeshPhysicalMaterial({
    map: createSatinTexture('#c41222', '#dc2234'),
    color: 0xd91828,
    roughness: 0.38,
    metalness: 0.04,
    sheen: 0.45,
  });

  const goldPaperMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2c664,
    roughness: 0.32,
    metalness: 0.48,
    clearcoat: 0.25,
  });

  const goldRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xf5c852,
    roughness: 0.24,
    metalness: 0.88,
    envMapIntensity: 1.35,
  });

  const redBowMat = new THREE.MeshPhysicalMaterial({
    color: 0xde1a2a,
    roughness: 0.34,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xff7d8a),
  });

  // 1. Tall crimson-red gift box (back-right) with gleaming gold ribbon & gold bow
  const tallRed = buildGiftBox({
    w: 0.30,
    h: 0.31,
    d: 0.28,
    boxMat: redPaperMat,
    ribbonMat: goldRibbonMat,
    bowMat: goldRibbonMat,
  });
  const tx = 0.74;
  const tz = 0.28;
  tallRed.position.set(tx, getSnowHeight(tx, tz) - 0.015, tz);
  tallRed.rotation.y = -0.32;
  group.add(tallRed);

  // 2. Medium crimson-red gift box (front-left) with gold ribbon & red bow
  const medRed = buildGiftBox({
    w: 0.24,
    h: 0.24,
    d: 0.24,
    boxMat: redPaperMat,
    ribbonMat: goldRibbonMat,
    bowMat: redBowMat,
  });
  const mx = 0.42;
  const mz = 0.46;
  medRed.position.set(mx, getSnowHeight(mx, mz) - 0.015, mz);
  medRed.rotation.y = 0.22;
  group.add(medRed);

  // 3. Small golden gift box (front-center/low) with gleaming gold ribbon & gold bow
  const smallGold = buildGiftBox({
    w: 0.20,
    h: 0.175,
    d: 0.20,
    boxMat: goldPaperMat,
    ribbonMat: goldRibbonMat,
    bowMat: goldRibbonMat,
  });
  const gx = 0.62;
  const gz = 0.61;
  smallGold.position.set(gx, getSnowHeight(gx, gz) - 0.015, gz);
  smallGold.rotation.y = -0.14;
  group.add(smallGold);

  return setShadows(group, true, true);
}
