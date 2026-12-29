import * as THREE from 'three';
import { createGlowSpriteTexture } from '../textures.js';
import { createSnowBlob, getSnowHeight, setShadows } from '../utils/geometry.js';

/**
 * Builds the vintage dark cast-iron street lamp standing on the left side of the globe.
 */
export function createStreetLamp(sharedSnowMat) {
  const group = new THREE.Group();
  group.name = 'VintageStreetLamp';

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262a33,
    roughness: 0.36,
    metalness: 0.80,
    envMapIntensity: 1.25,
  });

  const warmPaneMat = new THREE.MeshStandardMaterial({
    color: 0xffd268,
    emissive: new THREE.Color(0xff9218),
    emissiveIntensity: 1.55,
    roughness: 0.24,
    transparent: true,
    opacity: 0.95,
  });

  const glowSpriteTex = createGlowSpriteTexture('#ffe68a', 'rgba(255, 168, 38, 0.85)', 'rgba(255, 120, 12, 0)');

  // 1. Fluted stepped cast-iron pedestal base + tapered pole via LatheGeometry
  const polePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.112, 0.045),
    new THREE.Vector2(0.088, 0.075),
    new THREE.Vector2(0.076, 0.22),
    new THREE.Vector2(0.082, 0.25),
    new THREE.Vector2(0.062, 0.28),
    new THREE.Vector2(0.052, 0.38),
    new THREE.Vector2(0.040, 0.88),
    new THREE.Vector2(0.058, 0.91), // ornamental collar ring
    new THREE.Vector2(0.042, 0.94),
    new THREE.Vector2(0.036, 1.00),
    new THREE.Vector2(0.062, 1.03),
    new THREE.Vector2(0.048, 1.055),
    new THREE.Vector2(0.0, 1.055),
  ];
  const pole = new THREE.Mesh(new THREE.LatheGeometry(polePts, 24), ironMat);
  group.add(pole);

  // Ornamental mid-pole ring
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 10, 20), ironMat);
  midRing.rotation.x = Math.PI * 0.5;
  midRing.position.y = 0.58;
  group.add(midRing);

  // 2. Classic tapered four-sided glowing lantern enclosure
  const lanternY = 1.055;
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.052, 0.06, 4), ironMat);
  lanternBase.rotation.y = Math.PI * 0.25;
  lanternBase.position.y = lanternY + 0.03;
  group.add(lanternBase);

  // Warm glowing tapered glass core
  const glassGeo = new THREE.CylinderGeometry(0.132, 0.088, 0.235, 4);
  glassGeo.rotateY(Math.PI * 0.25);
  const glassPane = new THREE.Mesh(glassGeo, warmPaneMat);
  glassPane.position.y = lanternY + 0.175;
  group.add(glassPane);

  // 4 dark metallic corner cage struts framing the glass panes
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bx = Math.sin(a) * 0.092;
    const bz = Math.cos(a) * 0.092;
    const tx = Math.sin(a) * 0.136;
    const tz = Math.cos(a) * 0.136;
    const strutCurve = new THREE.LineCurve3(
      new THREE.Vector3(bx, lanternY + 0.055, bz),
      new THREE.Vector3(tx, lanternY + 0.295, tz)
    );
    const strut = new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 1, 0.011, 6, false), ironMat);
    group.add(strut);
  }

  // Ornate stepped domed pagoda cap roof + spire finial
  const hoodRim = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.188, 0.034, 4), ironMat);
  hoodRim.rotation.y = Math.PI * 0.25;
  hoodRim.position.y = lanternY + 0.305;
  group.add(hoodRim);

  const hoodDome = new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.14, 4), ironMat);
  hoodDome.rotation.y = Math.PI * 0.25;
  hoodDome.position.y = lanternY + 0.39;
  group.add(hoodDome);

  const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), ironMat);
  finialBall.position.y = lanternY + 0.465;
  group.add(finialBall);

  const finialTip = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.055, 8), ironMat);
  finialTip.position.y = lanternY + 0.495;
  group.add(finialTip);

  // Delicate snow dusting along lamp pedestal & top hood rim
  const baseSnow = createSnowBlob(0.105, 0.032, 0.105, sharedSnowMat, 14);
  baseSnow.position.set(0.01, 0.025, 0.015);
  group.add(baseSnow);

  const hoodSnow = createSnowBlob(0.125, 0.035, 0.125, sharedSnowMat, 14);
  hoodSnow.position.y = lanternY + 0.345;
  group.add(hoodSnow);

  // Soft warm glow halo sprite inside lantern
  const haloMat = new THREE.SpriteMaterial({
    map: glowSpriteTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(0.68, 0.68, 1);
  halo.position.y = lanternY + 0.175;
  group.add(halo);

  // Real warm flickering PointLight illuminating the left side of the snowman & snowdrifts!
  const lampLight = new THREE.PointLight(0xffbd4f, 2.2, 2.6, 2.0);
  lampLight.position.set(0.05, lanternY + 0.16, 0.12);
  group.add(lampLight);

  // Position on the left side matching the reference image
  const posX = -1.04;
  const posZ = 0.02;
  group.position.set(posX, getSnowHeight(posX, posZ) - 0.02, posZ);
  group.rotation.y = 0.16;
  group.scale.setScalar(1.0);

  setShadows(group, true, true);

  const updateLight = (time) => {
    const flicker = 0.94 + Math.sin(time * 2.7 + 0.4) * 0.045 + Math.sin(time * 6.5) * 0.015;
    lampLight.intensity = 2.35 * flicker;
    warmPaneMat.emissiveIntensity = 1.52 * flicker;
    haloMat.opacity = 0.78 * flicker;
  };

  return { group, updateLight };
}
