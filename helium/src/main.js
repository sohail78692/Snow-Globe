import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { CAMERA_DEFAULT } from './config.js';
import { buildStudioEnvironment, setupLightingAndBackdrop } from './scene/environment.js';
import { createWoodenBase } from './scene/woodenBase.js';
import { createGlassGlobe } from './scene/glassGlobe.js';
import { createSharedSnowMaterial, createTerrain } from './scene/terrain.js';
import { createCottage } from './scene/cottage.js';
import { createBackgroundPines, createHeroTree } from './scene/tree.js';
import { createSnowman } from './scene/snowman.js';
import { createStreetLamp } from './scene/streetLamp.js';
import { createPresents } from './scene/presents.js';
import { createSnowSystem } from './scene/snowSystem.js';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const canvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});

const getPixelRatio = () => Math.min(window.devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(getPixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();

// Build high-contrast studio environment map for realistic glass & polished gold reflections
scene.environment = buildStudioEnvironment(renderer);
scene.environmentIntensity = 0.92;

// Cool winter ambient + directional shadow rig + subtle contact shadow
setupLightingAndBackdrop(scene);

// Perspective camera framed slightly elevated showing entire base & glass sphere cleanly
const getResponsiveCameraZ = () => {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  return aspect < 0.85 ? CAMERA_DEFAULT.position[2] * (0.94 / aspect) : CAMERA_DEFAULT.position[2];
};

const camera = new THREE.PerspectiveCamera(
  CAMERA_DEFAULT.fov,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(CAMERA_DEFAULT.position[0], CAMERA_DEFAULT.position[1], getResponsiveCameraZ());

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = true;
controls.screenSpacePanning = true;
controls.minDistance = 4.2;
controls.maxDistance = 16.0;
controls.maxPolarAngle = Math.PI * 0.56;
controls.minPolarAngle = 0.12;
controls.target.set(...CAMERA_DEFAULT.target);
controls.autoRotate = false;
controls.autoRotateSpeed = 0.65;
controls.update();

// Root group so shaking rocks the entire manufactured snow globe smoothly as one solid object
const globeRoot = new THREE.Group();
globeRoot.name = 'SnowGlobeRoot';
scene.add(globeRoot);

// Shared sparkling snow material
const sharedSnowMat = createSharedSnowMaterial();

// 1. Mahogany & gold wooden base with red satin ribbon bow and gold snowflake
const woodenBase = createWoodenBase();
globeRoot.add(woodenBase);

// 2. Interior winter environment & hero 3D models
const terrain = createTerrain(sharedSnowMat);
globeRoot.add(terrain);

const heroTree = createHeroTree(sharedSnowMat);
globeRoot.add(heroTree.group);

const bgPines = createBackgroundPines(sharedSnowMat);
globeRoot.add(bgPines);

const cottage = createCottage(sharedSnowMat);
globeRoot.add(cottage.group);

const snowman = createSnowman(sharedSnowMat);
globeRoot.add(snowman);

const streetLamp = createStreetLamp(sharedSnowMat);
globeRoot.add(streetLamp.group);

const presents = createPresents();
globeRoot.add(presents);

// 3. Real-time snowfall particle system + 3D tumbling snowflakes
const snowSystem = createSnowSystem();
globeRoot.add(snowSystem.group);

// 4. Multi-layer optical glass sphere assembly
const glassGlobe = createGlassGlobe();
globeRoot.add(glassGlobe.group);

// Shake & camera reset animation state
const shakeState = {
  active: false,
  elapsed: 0,
  duration: 1.55,
};

const camReset = {
  active: false,
  startPos: new THREE.Vector3(),
  endPos: new THREE.Vector3(CAMERA_DEFAULT.position[0], CAMERA_DEFAULT.position[1], getResponsiveCameraZ()),
  startTarget: new THREE.Vector3(),
  endTarget: new THREE.Vector3(...CAMERA_DEFAULT.target),
  t: 0,
};

function startCameraReset() {
  camReset.active = true;
  camReset.t = 0;
  camReset.startPos.copy(camera.position);
  camReset.endPos.set(CAMERA_DEFAULT.position[0], CAMERA_DEFAULT.position[1], getResponsiveCameraZ());
  camReset.startTarget.copy(controls.target);
}

function triggerShake() {
  shakeState.active = true;
  shakeState.elapsed = 0;
  snowSystem.triggerShake(1.15);

  const btn = document.getElementById('btn-shake');
  if (btn) {
    btn.classList.add('is-shaking');
    window.setTimeout(() => btn.classList.remove('is-shaking'), 260);
  }
}

// UI wiring
const btnShake = document.getElementById('btn-shake');
const btnSnow = document.getElementById('btn-snow');
const btnRotate = document.getElementById('btn-rotate');
const btnReset = document.getElementById('btn-reset');
const hudHint = document.getElementById('hud-hint');

let heavySnow = false;

btnShake?.addEventListener('click', () => triggerShake());

btnSnow?.addEventListener('click', () => {
  heavySnow = !heavySnow;
  snowSystem.setHeavyMode(heavySnow);
  btnSnow.setAttribute('aria-pressed', String(heavySnow));
  const label = btnSnow.querySelector('span');
  if (label) label.textContent = heavySnow ? 'Heavy' : 'Snow';
});

btnRotate?.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  btnRotate.setAttribute('aria-pressed', String(controls.autoRotate));
});

btnReset?.addEventListener('click', () => startCameraReset());

// Double-click canvas to return smoothly to default camera view
canvas.addEventListener('dblclick', () => startCameraReset());

// Hide hint gracefully on first pointer interaction and cancel active camera reset lerp
const hideHint = () => hudHint?.classList.add('is-hidden');
controls.addEventListener('start', () => {
  camReset.active = false;
  hideHint();
});

// Keyboard accessibility shortcut: Space shakes globe, R resets view
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLButtonElement) return;
  if (e.code === 'Space') {
    e.preventDefault();
    triggerShake();
  } else if (e.key.toLowerCase() === 'r') {
    startCameraReset();
  }
});

// Responsive resize handling
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const pr = getPixelRatio();
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h);
  snowSystem.setPixelRatio(pr);
});

// Main animation loop using THREE.Timer (r187 best practice)
const timer = new THREE.Timer();
timer.connect(document);

let simTime = 0;

renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
  simTime += dt;

  // Smooth damped physical shake animation of the whole snow globe
  if (shakeState.active && !prefersReducedMotion) {
    shakeState.elapsed += dt;
    const u = shakeState.elapsed / shakeState.duration;
    if (u >= 1.0) {
      shakeState.active = false;
      globeRoot.position.set(0, 0, 0);
      globeRoot.rotation.set(0, 0, 0);
    } else {
      const decay = Math.pow(1 - u, 2.2);
      const tiltZ = Math.sin(u * Math.PI * 8.5) * 0.105 * decay;
      const tiltX = Math.cos(u * Math.PI * 6.5) * 0.045 * decay;
      const shiftX = Math.sin(u * Math.PI * 8.5) * 0.14 * decay;
      const liftY = Math.abs(Math.sin(u * Math.PI * 4.5)) * 0.045 * decay;
      globeRoot.position.set(shiftX, liftY, 0);
      globeRoot.rotation.set(tiltX, 0, tiltZ);
    }
  } else if (prefersReducedMotion && shakeState.active) {
    shakeState.active = false;
  }

  // Smooth camera double-click reset ease-out cubic
  if (camReset.active) {
    camReset.t = Math.min(1, camReset.t + dt * 2.1);
    const ease = 1 - Math.pow(1 - camReset.t, 3);
    camera.position.lerpVectors(camReset.startPos, camReset.endPos, ease);
    controls.target.lerpVectors(camReset.startTarget, camReset.endTarget, ease);
    if (camReset.t >= 1) camReset.active = false;
  }

  // Update snowfall, lights, and rising chimney smoke
  snowSystem.update(dt, simTime);
  cottage.updateSmoke(simTime, snowSystem.getSwirlEnergy());
  cottage.updateLights(simTime);
  heroTree.updateLights(simTime);
  streetLamp.updateLight(simTime);

  controls.update();
  renderer.render(scene, camera);
});

// Expose debug/inspection handle for verification scripts
window.snowGlobeApp = {
  renderer,
  scene,
  camera,
  controls,
  globeRoot,
  triggerShake,
  setView(pos, target) {
    camReset.active = false;
    camera.position.set(...pos);
    controls.target.set(...target);
    controls.update();
    renderer.render(scene, camera);
  },
};
