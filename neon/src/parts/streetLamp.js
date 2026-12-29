import * as THREE from 'three';
import { getSnowHeight } from './terrain.js';

/**
 * Builds the vintage wrought-iron street lamp positioned on the left side of the snow globe,
 * featuring an ornate stepped pedestal, fluted tapered cast-iron pole, ornamental collar rings,
 * tapered 4-sided lantern cage with translucent warm-glowing glass, domed cupola finial,
 * and warm golden illumination.
 */
export function createStreetLamp(textures) {
  const lamp = new THREE.Group();
  lamp.name = 'VintageStreetLamp';

  const posX = -1.44;
  const posZ = 0.36;
  const baseY = getSnowHeight(posX, posZ) - 0.03;
  lamp.position.set(posX, baseY, posZ);

  const ironMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#232834'),
    metalness: 0.78,
    roughness: 0.32,
    envMapIntensity: 1.25,
  });

  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff1b4'),
    emissive: new THREE.Color('#ffae2c'),
    emissiveIntensity: 2.45,
    roughness: 0.25,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  });

  const bulbMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fffbe0'),
  });

  // 1. Stepped classical cast-iron post & pedestal using LatheGeometry
  const postProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.155, 0.06),
    new THREE.Vector2(0.125, 0.11),
    new THREE.Vector2(0.115, 0.22),
    new THREE.Vector2(0.095, 0.29),
    new THREE.Vector2(0.112, 0.33), // ornamental lower ring
    new THREE.Vector2(0.072, 0.37),
    new THREE.Vector2(0.058, 0.78),
    new THREE.Vector2(0.074, 0.81), // mid ornamental bead ring
    new THREE.Vector2(0.054, 0.84),
    new THREE.Vector2(0.044, 1.24),
    new THREE.Vector2(0.088, 1.28), // flared lantern capital collar
    new THREE.Vector2(0.105, 1.33),
    new THREE.Vector2(0.068, 1.35),
  ];

  const postMesh = new THREE.Mesh(new THREE.LatheGeometry(postProfile, 24), ironMat);
  postMesh.castShadow = true;
  postMesh.receiveShadow = true;
  lamp.add(postMesh);

  // Subtle decorative vertical flutes around lower pedestal
  const fluteGeo = new THREE.CylinderGeometry(0.011, 0.014, 0.36, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const flute = new THREE.Mesh(fluteGeo, ironMat);
    flute.position.set(Math.cos(a) * 0.082, 0.18, Math.sin(a) * 0.082);
    lamp.add(flute);
  }

  // 2. Vintage Tapered 4-Sided Lantern Housing (y = 1.34 -> 1.72)
  const lanternGroup = new THREE.Group();
  lanternGroup.position.y = 1.34;
  lanternGroup.rotation.y = Math.PI / 4; // square faces aligned nicely to front view
  lamp.add(lanternGroup);

  // Bottom lantern tray frame
  const bottomTray = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.105, 0.045, 4), ironMat);
  bottomTray.position.y = 0.02;
  bottomTray.castShadow = true;
  lanternGroup.add(bottomTray);

  // Translucent warm glowing glass lantern core
  const glassPane = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.125, 0.27, 4), lanternGlassMat);
  glassPane.position.y = 0.175;
  lanternGroup.add(glassPane);

  // Bright inner glowing filament core
  const innerBulb = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), bulbMat);
  innerBulb.position.y = 0.175;
  lanternGroup.add(innerBulb);

  // Four dark metallic tapered corner ribs framing the glass
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const pBottom = new THREE.Vector3(Math.cos(a) * 0.132, 0.03, Math.sin(a) * 0.132);
    const pTop = new THREE.Vector3(Math.cos(a) * 0.19, 0.315, Math.sin(a) * 0.19);
    const dir = pTop.clone().sub(pBottom);
    const len = dir.length();
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, len, 8), ironMat);
    rib.position.copy(pBottom).add(pTop).multiplyScalar(0.5);
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    rib.castShadow = true;
    lanternGroup.add(rib);
  }

  // Top overhanging eaves & sculpted domed cupola roof
  const topEave = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.04, 4), ironMat);
  topEave.position.y = 0.325;
  topEave.castShadow = true;
  lanternGroup.add(topEave);

  const cupolaProfile = [
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.17, 0.06),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.055, 0.16),
    new THREE.Vector2(0.032, 0.19),
    new THREE.Vector2(0.044, 0.22), // ornamental finial bead
    new THREE.Vector2(0.022, 0.25),
    new THREE.Vector2(0.005, 0.32), // pointed spire tip
  ];
  const cupola = new THREE.Mesh(new THREE.LatheGeometry(cupolaProfile, 24), ironMat);
  cupola.position.y = 0.34;
  cupola.castShadow = true;
  lanternGroup.add(cupola);

  // Small ornamental cross-bar below the lantern capital
  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), ironMat);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.y = 1.24;
  lamp.add(crossBar);
  for (const sx of [-0.115, 0.115]) {
    const endBall = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), ironMat);
    endBall.position.set(sx, 1.24, 0);
    lamp.add(endBall);
  }

  // 3. Soft warm atmospheric glow halo + real PointLight
  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glow,
      color: new THREE.Color('#ffcb63'),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  haloSprite.position.set(0, 1.52, 0);
  haloSprite.scale.set(0.86, 0.86, 1);
  lamp.add(haloSprite);

  const lampLight = new THREE.PointLight('#ffb13d', 2.6, 3.6, 1.65);
  lampLight.position.set(0.08, 1.52, 0.12);
  lamp.add(lampLight);

  return {
    group: lamp,
    update(elapsed) {
      const pulse =
        1.0 +
        Math.sin(elapsed * 2.4 + 0.5) * 0.045 +
        Math.sin(elapsed * 6.8) * 0.02;
      lampLight.intensity = 2.55 * pulse;
      lanternGlassMat.emissiveIntensity = 2.4 * pulse;
      haloSprite.material.opacity = 0.7 * pulse;
      const hs = 0.84 + (pulse - 1) * 0.6;
      haloSprite.scale.set(hs, hs, 1);
    },
  };
}
