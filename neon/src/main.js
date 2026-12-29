import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  createMahoganyWoodTextures,
  createCabinWoodTextures,
  createBrickTextures,
  createSnowTextures,
  createScarfTexture,
  createRockTextures,
  createSnowflakeTexture,
  createGlowTexture,
  createSmokeTexture,
} from './textures.js';
import { createStudioEnvironment, createLightRig } from './environment.js';
import { createWoodenBase } from './parts/woodenBase.js';
import { createGlassGlobe } from './parts/glassGlobe.js';
import { createWinterTerrain, getSnowHeight } from './parts/terrain.js';
import { createChristmasCottage } from './parts/cottage.js';
import { createHeroChristmasTree, createBackgroundPineTree } from './parts/christmasTree.js';
import { createSnowman } from './parts/snowman.js';
import { createStreetLamp } from './parts/streetLamp.js';
import { createChristmasPresents } from './parts/presents.js';
import { createSnowSystem } from './parts/snowSystem.js';

// 1. Renderer & Scene Setup
const canvas = document.getElementById('globe-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#020308');

// Studio procedural PMREM reflections & light rig
const envTexture = createStudioEnvironment(renderer);
scene.environment = envTexture;
scene.environmentIntensity = 0.62;
createLightRig(scene);

// 2. Camera & Smooth Damped OrbitControls
// Framed cleanly from front at a slightly elevated angle so entire base + bow + entire glass sphere
// sit completely unobstructed above the minimal bottom HUD bar!
const DEFAULT_CAM_POS = new THREE.Vector3(0, 1.38, 11.2);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.56, 0);

const camera = new THREE.PerspectiveCamera(39, window.innerWidth / window.innerHeight, 0.1, 80);
camera.position.copy(DEFAULT_CAM_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(DEFAULT_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = true;
controls.screenSpacePanning = true;
controls.minDistance = 4.4;
controls.maxDistance = 14.5;
controls.maxPolarAngle = Math.PI * 0.72;
controls.minPolarAngle = Math.PI * 0.12;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.65;
controls.update();

// 3. Selective Post-Processing (subtle warm bloom ONLY on glowing windows, lanterns, star & fairy lights)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.16, // subtle warm cinematic glow ONLY on light sources — keeps snow crisp!
  0.38,
  1.12  // high luminance threshold so white snow & red satin never bloom or wash out
);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

// 4. Generate Procedural Textures
const textures = {
  mahogany: createMahoganyWoodTextures(),
  cabinWood: createCabinWoodTextures(),
  brick: createBrickTextures(),
  snow: createSnowTextures(),
  scarf: createScarfTexture(),
  rock: createRockTextures(),
  snowflakes: [createSnowflakeTexture(0), createSnowflakeTexture(1), createSnowflakeTexture(2)],
  glow: createGlowTexture(),
  smoke: createSmokeTexture(),
};

// 5. Assemble the Complete 3D Snow Globe Hierarchy
const globeRoot = new THREE.Group();
globeRoot.name = 'SnowGlobeRoot';
scene.add(globeRoot);

// Subtle dark reflective tabletop contact shadow beneath wooden base
const contactShadowMat = new THREE.MeshBasicMaterial({
  color: '#000000',
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
});
const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(2.65, 48), contactShadowMat);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = -1.97;
scene.add(contactShadow);

// Wooden base with gold rings, studs, red satin bow & golden snowflake
const woodenBase = createWoodenBase(textures);
globeRoot.add(woodenBase);

// Winter ground terrain, frozen pond, rocks, shrubs, fence & distant mountains
const terrain = createWinterTerrain(textures);
globeRoot.add(terrain);

// Hero interior 3D objects
const cottage = createChristmasCottage(textures);
globeRoot.add(cottage.group);

const heroTree = createHeroChristmasTree(textures);
globeRoot.add(heroTree.group);

const snowman = createSnowman(textures);
globeRoot.add(snowman);

const streetLamp = createStreetLamp(textures);
globeRoot.add(streetLamp.group);

const presents = createChristmasPresents();
globeRoot.add(presents);

// Background snow-covered evergreen pines framing the scene in 360°
const bgPineSpecs = [
  { pos: [1.56, -0.68], scale: 0.62, rotY: 0.4 },   // prominent right background pine
  { pos: [-1.62, -0.45], scale: 0.48, rotY: 1.2 },  // left background pine behind street lamp
  { pos: [-1.22, -1.2], scale: 0.5, rotY: 2.1 },    // rear-left pine
  { pos: [0.58, -1.38], scale: 0.46, rotY: 0.9 },   // rear-right pine
  { pos: [-0.25, -1.52], scale: 0.42, rotY: 2.8 },  // deep center-back pine
];
for (const spec of bgPineSpecs) {
  const pine = createBackgroundPineTree(spec.scale, textures);
  const gy = getSnowHeight(spec.pos[0], spec.pos[1]) - 0.04;
  pine.position.set(spec.pos[0], gy, spec.pos[1]);
  pine.rotation.y = spec.rotY;
  globeRoot.add(pine);
}

// Animated snowfall & decorative crystalline snowflakes inside the globe
const snowSystem = createSnowSystem(textures);
globeRoot.add(snowSystem.group);

// Crystal glass globe + inner winter sky dome
const glassGlobe = createGlassGlobe();
globeRoot.add(glassGlobe.group);

// 6. Camera Smooth Reset Animation & Globe Shake Spring Physics
let cameraResetAnim = null;

function resetCameraView() {
  cameraResetAnim = {
    t: 0,
    duration: 0.85,
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
  };
}

// Damped spring state for organic physical globe shaking
const shakeState = {
  active: false,
  time: 0,
  duration: 1.55,
  amplitude: 0,
};

const btnShake = document.getElementById('btn-shake');
const btnRotate = document.getElementById('btn-rotate');
const btnReset = document.getElementById('btn-reset');

function triggerShake() {
  shakeState.active = true;
  shakeState.time = 0;
  shakeState.amplitude = 1.0;

  snowSystem.triggerShake();

  if (btnShake) {
    btnShake.classList.remove('is-shaking');
    void btnShake.offsetWidth;
    btnShake.classList.add('is-shaking');
  }
}

// Wire UI & mouse interactions
btnShake?.addEventListener('click', triggerShake);

btnReset?.addEventListener('click', resetCameraView);

btnRotate?.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  btnRotate.setAttribute('aria-pressed', String(controls.autoRotate));
});

// Double-click on canvas resets camera smoothly to default presentation angle
renderer.domElement.addEventListener('dblclick', resetCameraView);

// Cancel reset animation immediately if user starts dragging
controls.addEventListener('start', () => {
  cameraResetAnim = null;
});

// Spacebar shortcut for Shake Globe
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') {
    e.preventDefault();
    triggerShake();
  }
});

// Responsive resize handling (adjusts FOV gracefully on narrow portrait viewports so full sphere fits with clean margins)
function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / h;
  camera.aspect = aspect;
  camera.fov = aspect < 0.85 ? THREE.MathUtils.clamp(39 / Math.max(0.55, aspect * 1.05), 39, 64) : 39;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
}
window.addEventListener('resize', handleResize);
handleResize();

// Expose globals for debugging & verification
Object.assign(window, { renderer, scene, camera, controls, triggerShake, resetCameraView });

// 7. Main Frame-Rate Independent Animation Loop (THREE.Timer per r183+)
const timer = new THREE.Timer();
timer.connect(document);

renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
  const elapsed = timer.getElapsed();

  // Smooth camera reset interpolation
  if (cameraResetAnim) {
    cameraResetAnim.t += dt;
    const raw = Math.min(1, cameraResetAnim.t / cameraResetAnim.duration);
    // Cubic ease-out
    const ease = 1 - Math.pow(1 - raw, 3);
    camera.position.lerpVectors(cameraResetAnim.startPos, DEFAULT_CAM_POS, ease);
    controls.target.lerpVectors(cameraResetAnim.startTarget, DEFAULT_TARGET, ease);
    if (raw >= 1) {
      cameraResetAnim = null;
    }
  }

  // Physical damped globe shake motion
  if (shakeState.active) {
    shakeState.time += dt;
    const t = shakeState.time;
    const decay = Math.exp(-t * 2.65);

    const sway = Math.sin(t * 21.0) * decay;
    const lift = Math.abs(Math.sin(t * 10.5)) * decay;

    globeRoot.position.x = sway * 0.26;
    globeRoot.position.y = lift * 0.12;
    globeRoot.rotation.z = -sway * 0.11;
    globeRoot.rotation.x = Math.sin(t * 15.0) * decay * 0.045;

    if (t >= shakeState.duration || decay < 0.004) {
      shakeState.active = false;
      globeRoot.position.set(0, 0, 0);
      globeRoot.rotation.set(0, 0, 0);
    }
  }

  controls.update();

  // Update animated interior & atmospheric systems
  const swirlBoost = snowSystem.getSwirlEnergy();
  cottage.update(elapsed, swirlBoost);
  heroTree.update(elapsed);
  streetLamp.update(elapsed);
  glassGlobe.update(elapsed);
  snowSystem.update(dt, elapsed, camera);

  composer.render();
});
