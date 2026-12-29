import * as THREE from 'three';
import { GLOBE_CENTER_Y, GLOBE_RADIUS } from '../constants.js';

/**
 * Creates the two-part crystal glass globe assembly:
 * 1) Inner velvety winter-blue sky dome (BackSide) providing deep sapphire-to-frost depth
 *    from every 360-degree camera angle while preserving a pure dark studio exterior.
 * 2) Crystal-clear outer thick-glass shell with zero center haze, realistic double-wall
 *    cyan/blue Fresnel edge refraction, and sleek curved upper-left & right studio highlights.
 */
export function createGlassGlobe() {
  const group = new THREE.Group();
  group.name = 'GlassGlobeAssembly';
  group.position.set(0, GLOBE_CENTER_Y, 0);

  // 1. Inner Winter Sky Atmosphere Dome (smooth photographic cobalt-to-ice gradient)
  const skyGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 0.99, 72, 56);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    transparent: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#09235c') },
      uMidColor: { value: new THREE.Color('#1d58b0') },
      uLowColor: { value: new THREE.Color('#6eaee8') },
      uRimColor: { value: new THREE.Color('#9cd0ff') },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vLocalPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uLowColor;
      uniform vec3 uRimColor;

      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        // Rich deep winter-blue vertical sky gradient
        float h = clamp((vLocalPos.y + 0.48) / 1.46, 0.0, 1.0);
        vec3 sky = mix(uLowColor, uMidColor, smoothstep(0.0, 0.45, h));
        sky = mix(sky, uTopColor, smoothstep(0.42, 0.96, h));

        // Luminous icy inner-rim scattering near glass boundary
        float ndotv = abs(dot(normalize(vWorldNormal), normalize(vViewDir)));
        float innerRim = pow(1.0 - ndotv, 2.8);
        sky = mix(sky, uRimColor, innerRim * 0.48);

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = -10;
  skyDome.name = 'InteriorWinterSky';
  group.add(skyDome);

  // 2. Ultra-Clear Physical Crystal Glass Shell (nearly invisible at center, crisp reflections on edges)
  const outerGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 96, 72);
  const physicalGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c8e6ff'),
    transparent: true,
    opacity: 0.045,
    roughness: 0.025,
    metalness: 0.02,
    ior: 1.52,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.35,
    depthWrite: false,
  });

  const physicalShell = new THREE.Mesh(outerGeo, physicalGlassMat);
  physicalShell.renderOrder = 18;
  physicalShell.name = 'PhysicalGlassShell';
  group.add(physicalShell);

  // 3. Thick-Glass Optical Rim & Sleek Curved Window Highlights (zero center haze!)
  const fresnelGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.0016, 96, 72);
  const fresnelMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uBlueRim: { value: new THREE.Color('#4ca4ff') },
      uIceRim: { value: new THREE.Color('#d2ecff') },
      uSpecColor: { value: new THREE.Color('#ffffff') },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalNormal;

      void main() {
        vLocalNormal = normalize(normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uBlueRim;
      uniform vec3 uIceRim;
      uniform vec3 uSpecColor;

      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalNormal;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float edge = 1.0 - ndotv;

        // Strictly zero haze in the center; crisp multi-ring thick glass walls at grazing angles
        float outerBlueGlow = pow(edge, 4.0) * 0.62;
        float thickOuterWall = smoothstep(0.76, 0.93, edge) * (1.0 - smoothstep(0.96, 1.0, edge)) * 0.52;
        float thickInnerWall = smoothstep(0.56, 0.72, edge) * (1.0 - smoothstep(0.75, 0.85, edge)) * 0.22;

        // Sleek curved upper-left studio window reflection hugging the outer rim (like reference!)
        float leftWindowArc =
          smoothstep(-0.96, -0.58, N.x) * (1.0 - smoothstep(-0.34, -0.14, N.x)) *
          smoothstep(-0.08, 0.36, N.y) * (1.0 - smoothstep(0.76, 0.96, N.y)) *
          smoothstep(0.42, 0.78, edge);

        // Crisp narrow secondary glass reflection streak inside the upper-left curve
        float leftInnerStreak =
          smoothstep(-0.88, -0.68, N.x) * (1.0 - smoothstep(-0.56, -0.42, N.x)) *
          smoothstep(0.18, 0.45, N.y) * (1.0 - smoothstep(0.72, 0.88, N.y)) *
          smoothstep(0.50, 0.82, edge);

        // Sleek right-side curved cool reflection hugging the right glass rim
        float rightWindowArc =
          smoothstep(0.52, 0.84, N.x) *
          smoothstep(-0.34, 0.16, N.y) * (1.0 - smoothstep(0.68, 0.94, N.y)) *
          smoothstep(0.46, 0.84, edge);

        // Fine top crest rim glint
        float topRimGlint =
          smoothstep(0.76, 0.96, N.y) *
          smoothstep(0.45, 0.85, edge) * 0.32;

        // Fade smoothly where sphere enters the golden collar
        float baseFade = smoothstep(-0.75, -0.58, vLocalNormal.y);

        vec3 color = vec3(0.0);
        color += uBlueRim * (outerBlueGlow + thickInnerWall * 0.75);
        color += uIceRim * (thickOuterWall * 0.95 + leftWindowArc * 0.42 + rightWindowArc * 0.34 + topRimGlint);
        color += uSpecColor * (leftInnerStreak * 0.46 + leftWindowArc * 0.18);

        color *= baseFade;

        float alpha = clamp(length(color) * 0.72, 0.0, 0.88);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });

  const fresnelShell = new THREE.Mesh(fresnelGeo, fresnelMat);
  fresnelShell.renderOrder = 20;
  fresnelShell.name = 'OpticalFresnelShell';
  group.add(fresnelShell);

  return {
    group,
    update() {},
  };
}
