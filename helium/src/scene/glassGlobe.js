import * as THREE from 'three';
import { GLOBE, COLORS } from '../config.js';
import { createRng } from '../utils/geometry.js';

/**
 * Builds the multi-layer optical glass globe assembly:
 *  1. Inner luminous winter-blue sky atmosphere dome (BackSide) so from EVERY angle 360°
 *     the interior reads like sparkling blue liquid/twilight sky just like the reference image.
 *  2. Subtle inner twinkling backdrop stars embedded near the upper sapphire dome.
 *  3. High-clarity optical glass shell (MeshPhysicalMaterial clearcoat + reflections).
 *  4. Custom GLSL Fresnel thick-glass rim & curved studio softbox highlight shader.
 */
export function createGlassGlobe() {
  const group = new THREE.Group();
  group.name = 'GlassGlobeAssembly';

  // Clamp bottom of sphere cleanly inside the golden collar so no glass protrudes beneath base
  const thetaLength = Math.acos((GLOBE.collarTopY - 0.08 - GLOBE.centerY) / GLOBE.radius);

  // 1. Inner winter twilight blue atmosphere shell (BackSide)
  const innerSkyGeo = new THREE.SphereGeometry(GLOBE.innerRadius + 0.015, 64, 48, 0, Math.PI * 2, 0, thetaLength);
  const innerSkyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x0c2e7a) },
      uMidColor: { value: new THREE.Color(0x2a76d9) },
      uHorizonColor: { value: new THREE.Color(0x88c8ff) },
      uBottomColor: { value: new THREE.Color(0xd2e9ff) },
      uRimBlue: { value: new THREE.Color(0xa6d8ff) },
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
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uRimBlue;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        float y = vLocalPos.y;
        // Rich sapphire sky zenith fading into glowing frosty-blue horizon
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.35, 0.35, y));
        col = mix(col, uTopColor, smoothstep(0.28, 0.96, y));
        // Subtle luminous ice bounce low near snow level
        col = mix(uBottomColor, col, smoothstep(-0.75, -0.25, y));

        // Subtle inner liquid edge brightening
        float fres = pow(1.0 - abs(dot(normalize(-vWorldNormal), normalize(vViewDir))), 2.1);
        col = mix(col, uRimBlue, fres * 0.42);

        float alpha = mix(0.84, 0.96, fres);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const innerSky = new THREE.Mesh(innerSkyGeo, innerSkyMat);
  innerSky.position.y = GLOBE.centerY;
  innerSky.renderOrder = 1;
  group.add(innerSky);

  // Subtle soft distant winter stars speckled near the upper inner sky dome
  const rng = createRng(5512);
  const starCount = 120;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const phi = rng() * Math.PI * 2;
    const cosTheta = 0.20 + rng() * 0.78;
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    const r = GLOBE.innerRadius - 0.02;
    starPos[i * 3] = r * sinTheta * Math.cos(phi);
    starPos[i * 3 + 1] = r * cosTheta;
    starPos[i * 3 + 2] = r * sinTheta * Math.sin(phi);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe6f4ff,
    size: 0.032,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.position.y = GLOBE.centerY;
  stars.renderOrder = 2;
  group.add(stars);

  // 2. Physical outer glass reflection shell (clear interior, crisp envMap highlights)
  const glassGeo = new THREE.SphereGeometry(GLOBE.radius, 80, 64, 0, Math.PI * 2, 0, thetaLength);
  const glassPhysicalMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe6ff,
    transparent: true,
    opacity: 0.09,
    roughness: 0.03,
    metalness: 0.08,
    ior: 1.52,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    envMapIntensity: 1.75,
    depthWrite: false,
  });
  const glassPhysical = new THREE.Mesh(glassGeo, glassPhysicalMat);
  glassPhysical.position.y = GLOBE.centerY;
  glassPhysical.renderOrder = 20;
  group.add(glassPhysical);

  // 3. Custom GLSL Optical Glass Rim, Thick-Edge Refraction Band & Studio Highlights
  const rimGeo = new THREE.SphereGeometry(GLOBE.radius + 0.004, 80, 64, 0, Math.PI * 2, 0, thetaLength);
  const rimMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uEdgeTint: { value: new THREE.Color(0x6db6ff) },
      uThickTint: { value: new THREE.Color(0x1f66d1) },
      uHighlight: { value: new THREE.Color(0xf4fbff) },
      uCaustic: { value: new THREE.Color(0x9be0ff) },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vLocalN;
      void main() {
        vLocalN = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uEdgeTint;
      uniform vec3 uThickTint;
      uniform vec3 uHighlight;
      uniform vec3 uCaustic;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vLocalN;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // Schlick Fresnel + double glass thickness band
        float fresnel = pow(1.0 - ndotv, 2.75);
        float innerBand = smoothstep(0.55, 0.22, ndotv) * smoothstep(0.03, 0.20, ndotv);
        float outerCrisp = pow(1.0 - ndotv, 7.2);

        // Curved studio reflection streaks relative to view normal
        vec3 R = reflect(-V, N);
        // View-space approximate normal so studio highlights glide gracefully when orbiting
        vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), V));
        vec3 up = normalize(cross(V, right));
        float nx = dot(N, right);
        float ny = dot(N, up);

        // Iconic upper-left curved glass softbox window highlight (crisp optical arc)
        float arcLeft = exp(-pow((nx + 0.72) * 9.5, 2.0)) * smoothstep(-0.08, 0.32, ny) * smoothstep(0.90, 0.56, ny);
        float arcLeftInner = exp(-pow((nx + 0.58) * 12.5, 2.0)) * smoothstep(0.10, 0.40, ny) * smoothstep(0.84, 0.54, ny);
        float topCurve = exp(-pow((ny - 0.81 + nx * 0.24) * 11.5, 2.0)) * smoothstep(-0.78, -0.35, nx) * smoothstep(0.58, 0.15, nx);

        // Iconic right-side thin sleek reflection crescent
        float arcRight = exp(-pow((nx - 0.82) * 11.0, 2.0)) * smoothstep(-0.42, 0.05, ny) * smoothstep(0.68, 0.22, ny);
        float arcRightSoft = exp(-pow((nx - 0.68) * 7.8, 2.0)) * smoothstep(-0.35, 0.12, ny) * smoothstep(0.65, 0.28, ny);

        // Small crisp specular glint dot upper-left
        float dotSpec = pow(max(dot(R, normalize(vec3(-0.55, 0.65, 0.52))), 0.0), 56.0);
        // Soft bottom snow-caustic bounce inside curved glass rim
        float bottomBounce = smoothstep(-0.15, -0.68, ny) * fresnel * 0.55;

        // Combine optical rim colors
        vec3 col = mix(uThickTint, uEdgeTint, smoothstep(0.15, 0.78, fresnel));
        col = mix(col, uCaustic, bottomBounce * 0.65);

        float specSum =
          arcLeft * 0.90 +
          arcLeftInner * 0.46 +
          topCurve * 0.62 +
          arcRight * 0.86 +
          arcRightSoft * 0.28 +
          dotSpec * 0.95 +
          outerCrisp * 0.70;

        col = mix(col, uHighlight, clamp(specSum, 0.0, 1.0));

        float alpha = clamp(
          innerBand * 0.18 +
          fresnel * 0.44 +
          outerCrisp * 0.48 +
          arcLeft * 0.58 +
          arcLeftInner * 0.26 +
          topCurve * 0.34 +
          arcRight * 0.54 +
          arcRightSoft * 0.18 +
          dotSpec * 0.62,
          0.0,
          0.90
        );

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = GLOBE.centerY;
  rimMesh.renderOrder = 21;
  group.add(rimMesh);

  // Subtle internal glowing mist ring at bottom edge where glass meets the golden collar
  const mistGeo = new THREE.TorusGeometry(GLOBE.collarInnerR + 0.01, 0.06, 16, 72);
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xbce0ff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const mistRing = new THREE.Mesh(mistGeo, mistMat);
  mistRing.rotation.x = Math.PI * 0.5;
  mistRing.position.y = GLOBE.collarTopY + 0.03;
  mistRing.renderOrder = 19;
  group.add(mistRing);

  return { group, rimMesh, innerSky };
}
