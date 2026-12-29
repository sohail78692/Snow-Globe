import * as THREE from 'three';
import { GLOBE, COLORS } from '../config.js';
import { createContactShadowTexture, createStudioBackdropTexture } from '../textures.js';

/**
 * Generates a high-contrast studio HDR-like environment map via PMREMGenerator.
 * Crisp cool-white softbox strips + sapphire ambient panels give the glass sphere
 * and polished brass/gold elements rich, realistic museum photography reflections.
 */
export function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x060c18);

  // Soft cool sky dome fill
  const domeGeo = new THREE.SphereGeometry(20, 32, 16);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(0x1f5bb8) },
      midColor: { value: new THREE.Color(0x0c1b36) },
      bottomColor: { value: new THREE.Color(0x28170f) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      varying vec3 vPos;
      void main() {
        float h = normalize(vPos).y;
        vec3 col = h >= 0.0
          ? mix(midColor, topColor, pow(h, 0.7))
          : mix(midColor, bottomColor, pow(-h, 0.8));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const addPanel = (w, h, color, intensity, pos, target = [0, 0, 0]) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.lookAt(...target);
    envScene.add(mesh);
  };

  // Large curved-feel studio softbox upper-left (crisper optical arc highlight)
  addPanel(2.6, 8.5, 0xeef6ff, 2.7, [-11.5, 7.2, 6.5]);
  // Crisp narrow ice-blue edge strip left
  addPanel(1.6, 13.0, 0x8cc8ff, 2.1, [-13.2, 1.0, 2.0]);
  // Right curved vertical rim softbox
  addPanel(2.2, 11.0, 0xd8eeff, 2.6, [12.0, 4.0, 5.0]);
  // Secondary sapphire rim right-back
  addPanel(4.0, 10.0, 0x5aa4ff, 1.8, [10, 0, -9]);
  // Cool overhead ring strip
  addPanel(14.0, 3.2, 0xc8e4ff, 2.0, [0, 13, 3], [0, 0, 0]);
  // Warm subtle bounce low-front so the mahogany wood & gold bow gleam richly
  addPanel(10.0, 4.0, 0xffd2a0, 1.35, [0, -5, 11], [0, 0, 0]);
  // Cool soft fill behind globe
  addPanel(12.0, 8.0, 0x3b80e8, 1.4, [0, 3, -13], [0, 0, 0]);

  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();

  return envRT.texture;
}

/**
 * Configures the cinematic cool-winter + warm-golden lighting rig,
 * subtle studio backdrop, and grounded contact shadow under the wooden base.
 */
export function setupLightingAndBackdrop(scene) {
  // Subtle luxury midnight radial studio backdrop
  scene.background = createStudioBackdropTexture();

  // Balanced cool winter hemisphere ambient light (sky blue vs warm wood bounce)
  const hemi = new THREE.HemisphereLight(0xaad2ff, 0x4b2f22, 0.92);
  scene.add(hemi);

  // Soft cool-white main directional key light casting clean shadows
  const keyLight = new THREE.DirectionalLight(0xeef6ff, 2.25);
  keyLight.position.set(-4.2, 7.8, 5.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 20.0;
  keyLight.shadow.camera.left = -2.8;
  keyLight.shadow.camera.right = 2.8;
  keyLight.shadow.camera.top = 4.6;
  keyLight.shadow.camera.bottom = -1.6;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  // Crisp sapphire-blue right-back rim light separating the globe & pine needles
  const rimLight = new THREE.DirectionalLight(0x6bb0ff, 1.35);
  rimLight.position.set(5.5, 4.2, -5.0);
  scene.add(rimLight);

  // Dedicated warm gentle front-low fill to celebrate the mahogany wood grain & gleaming brass collar
  const baseFill = new THREE.SpotLight(0xffe0ad, 8.2, 14, Math.PI * 0.30, 0.85, 1.4);
  baseFill.position.set(1.2, 0.78, 5.2);
  baseFill.target.position.set(0, 0.08, 0);
  scene.add(baseFill);
  scene.add(baseFill.target);

  // Soft ambient contact shadow directly under the wooden base plinth
  const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI * 0.5;
  shadowPlane.position.y = GLOBE.baseBottomY - 0.006;
  scene.add(shadowPlane);

  return { keyLight, rimLight, hemi, baseFill };
}
