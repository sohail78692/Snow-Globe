import * as THREE from 'three';
import { getSnowHeight } from './terrain.js';

/**
 * Helper to create a sculpted 3D gift box with slightly overhanging lid,
 * crossed satin/metallic wrapping ribbons, and a plump multi-loop 3D bow on top.
 */
function createGiftBox({ w, h, d, boxColor, ribbonColor, bowColor, boxRoughness = 0.38, ribbonMetalness = 0.55 }) {
  const gift = new THREE.Group();

  const boxMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(boxColor),
    roughness: boxRoughness,
    metalness: boxRoughness < 0.3 ? 0.35 : 0.08,
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(ribbonColor),
    roughness: 0.26,
    metalness: ribbonMetalness,
  });

  const bowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bowColor || ribbonColor),
    roughness: 0.24,
    metalness: ribbonMetalness,
  });

  // Main gift body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  gift.add(body);

  // Slightly overhanging snug gift lid
  const lidH = Math.min(0.065, h * 0.24);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.022, lidH, d + 0.022), boxMat);
  lid.position.y = h - lidH * 0.35;
  lid.castShadow = true;
  lid.receiveShadow = true;
  gift.add(lid);

  // Crossed wrapping ribbons
  const ribW = Math.min(w, d) * 0.2;
  const ribX = new THREE.Mesh(new THREE.BoxGeometry(w + 0.032, h + 0.024, ribW), ribbonMat);
  ribX.position.y = h * 0.5 + 0.008;
  ribX.castShadow = true;
  gift.add(ribX);

  const ribZ = new THREE.Mesh(new THREE.BoxGeometry(ribW, h + 0.024, d + 0.032), ribbonMat);
  ribZ.position.y = h * 0.5 + 0.008;
  ribZ.castShadow = true;
  gift.add(ribZ);

  // Sculpted 3D 4-loop gift bow on top of the lid
  const bowGroup = new THREE.Group();
  bowGroup.position.y = h + lidH * 0.2;

  const loopRadius = Math.min(w, d) * 0.22;
  const loopTube = loopRadius * 0.34;
  const loopGeo = new THREE.TorusGeometry(loopRadius, loopTube, 10, 20);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const loop = new THREE.Mesh(loopGeo, bowMat);
    loop.scale.set(1.2, 0.72, 0.55);
    loop.position.set(Math.cos(a) * loopRadius * 0.85, loopRadius * 0.52, Math.sin(a) * loopRadius * 0.85);
    loop.rotation.y = -a;
    loop.rotation.z = 0.45;
    loop.castShadow = true;
    bowGroup.add(loop);
  }

  // Center bow knot bead
  const knot = new THREE.Mesh(new THREE.SphereGeometry(loopTube * 1.45, 12, 10), bowMat);
  knot.position.y = loopTube * 1.1;
  bowGroup.add(knot);

  gift.add(bowGroup);
  return gift;
}

/**
 * Places the trio of festive Christmas presents near the front-right of the cottage,
 * faithfully matching the reference composition (tall crimson/gold box, medium red box,
 * and front golden-champagne gift box).
 */
export function createChristmasPresents() {
  const group = new THREE.Group();
  group.name = 'ChristmasPresents';

  // 1. Tall crimson-red box with wide gold ribbon & big gold bow (back-right)
  const bigRed = createGiftBox({
    w: 0.36,
    h: 0.34,
    d: 0.34,
    boxColor: '#c41d24',
    ribbonColor: '#f2c14e',
    bowColor: '#f7ca59',
    boxRoughness: 0.36,
    ribbonMetalness: 0.72,
  });
  const p1X = 1.04;
  const p1Z = 0.62;
  bigRed.position.set(p1X, getSnowHeight(p1X, p1Z) - 0.02, p1Z);
  bigRed.rotation.y = -0.18;
  group.add(bigRed);

  // 2. Medium bright red gift box with gold ribbon & crimson bow (left of cluster)
  const medRed = createGiftBox({
    w: 0.31,
    h: 0.27,
    d: 0.3,
    boxColor: '#d92626',
    ribbonColor: '#efc052',
    bowColor: '#df2626',
    boxRoughness: 0.34,
    ribbonMetalness: 0.65,
  });
  const p2X = 0.58;
  const p2Z = 0.74;
  medRed.position.set(p2X, getSnowHeight(p2X, p2Z) - 0.02, p2Z);
  medRed.rotation.y = 0.14;
  group.add(medRed);

  // 3. Smaller golden-champagne gift box in front with rich gold ribbon & bow
  const smallGold = createGiftBox({
    w: 0.25,
    h: 0.21,
    d: 0.24,
    boxColor: '#e8c474',
    ribbonColor: '#cf9334',
    bowColor: '#f4c756',
    boxRoughness: 0.28,
    ribbonMetalness: 0.76,
  });
  const p3X = 0.82;
  const p3Z = 0.96;
  smallGold.position.set(p3X, getSnowHeight(p3X, p3Z) - 0.025, p3Z);
  smallGold.rotation.y = -0.08;
  group.add(smallGold);

  return group;
}
