import * as THREE from 'three';

/**
 * Generates a procedural winter studio PMREM environment map (zero external HDR assets)
 * with curved upper-left and right softbox highlights for authentic glass reflections
 * and warm lower bounce for polished mahogany wood and gold metallic trim.
 */
export function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  // Ambient wintry blue dome background
  const domeGeo = new THREE.SphereGeometry(30, 32, 24);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color('#0c2248') },
      midColor: { value: new THREE.Color('#1f4b8c') },
      botColor: { value: new THREE.Color('#1a1210') },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 botColor;
      varying vec3 vPos;
      void main() {
        float h = vPos.y;
        vec3 col = h > 0.0
          ? mix(midColor, topColor, smoothstep(0.0, 0.85, h))
          : mix(midColor, botColor, smoothstep(0.0, 0.75, -h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  // Softbox panel helper
  const addSoftbox = (w, h, color, intensity, pos, lookAt = [0, 0, 0]) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // Prominent curved upper-left window softbox (signature glass reflection)
  addSoftbox(11, 16, '#eef7ff', 3.4, [-12, 10, 12]);
  addSoftbox(5, 13, '#ffffff', 5.2, [-14, 7, 9]);

  // Crisp right-side cool-ice rim reflection strip
  addSoftbox(7, 15, '#bfe2ff', 2.8, [14, 7, 8]);
  addSoftbox(4, 10, '#ffffff', 3.5, [15, 5, 11]);

  // Overhead soft sky highlight
  addSoftbox(14, 14, '#c7e3ff', 1.9, [0, 18, 4]);

  // Warm gold-catching studio reflector panels low in front-left & front-right
  addSoftbox(12, 5, '#ffe6be', 1.7, [8, -4, 14]);
  addSoftbox(10, 5, '#ffdca8', 1.4, [-9, -3, 13]);

  // Rear cool rim bounce
  addSoftbox(16, 10, '#6da8ff', 1.5, [0, 6, -16]);

  const envRT = pmrem.fromScene(envScene, 0.04);

  // Dispose temporary geometry/materials
  domeGeo.dispose();
  domeMat.dispose();
  envScene.traverse((obj) => {
    if (obj.isMesh) {
      obj.geometry?.dispose();
      obj.material?.dispose();
    }
  });
  pmrem.dispose();

  return envRT.texture;
}

/**
 * Sets up the cinematic winter light rig: cool moonlit key light with crisp shadows,
 * cool hemisphere fill, back-rim highlight, and warm studio front fill for the wooden base.
 */
export function createLightRig(scene) {
  const lights = new THREE.Group();
  lights.name = 'LightRig';

  // Cool sky-to-snow hemisphere ambient light (deep winter contrast)
  const hemi = new THREE.HemisphereLight('#8cbdff', '#1e3050', 0.68);
  lights.add(hemi);

  // Primary moonlit winter key light casting shadows across the interior diorama
  const keyLight = new THREE.DirectionalLight('#dcebff', 1.72);
  keyLight.position.set(-4.2, 7.6, 5.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.bias = -0.00045;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 2.5;
  const sc = keyLight.shadow.camera;
  sc.near = 1.5;
  sc.far = 18;
  sc.left = -3.4;
  sc.right = 3.4;
  sc.top = 4.6;
  sc.bottom = -2.6;
  lights.add(keyLight);

  // Cool crystalline rim light from upper-right-back to sculpt snow & evergreen silhouettes
  const rimLight = new THREE.DirectionalLight('#68abff', 0.92);
  rimLight.position.set(5.2, 5.0, -4.6);
  lights.add(rimLight);

  // Warm gentle front-low fill to bring out the mahogany wood grain, red bow, and gold snowflake
  const baseWarmFill = new THREE.DirectionalLight('#ffd8a8', 0.58);
  baseWarmFill.position.set(2.4, -0.4, 6.2);
  lights.add(baseWarmFill);

  scene.add(lights);

  return { lights, keyLight, rimLight, hemi, baseWarmFill };
}
