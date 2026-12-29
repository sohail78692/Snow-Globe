import * as THREE from 'three';
import { createRng, fbm2D } from './utils/geometry.js';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function finalizeColorTex(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function finalizeDataTex(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

/**
 * Rich polished mahogany/cherry wood grain for the circular snow globe base.
 */
export function createMahoganyWoodTextures() {
  const w = 1024;
  const h = 512;
  const { canvas: cColor, ctx: ctxC } = makeCanvas(w, h);
  const { canvas: cBump, ctx: ctxB } = makeCanvas(w, h);
  const imgC = ctxC.createImageData(w, h);
  const imgB = ctxB.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Seamless horizontal wood wrap via sin/cos projection
      const u = (x / w) * Math.PI * 2;
      const nx = Math.cos(u) * 1.4;
      const nz = Math.sin(u) * 1.4;
      const ny = (y / h) * 7.5;

      const warp = fbm2D(nx * 1.5 + 3.0, ny * 0.55 + nz * 0.9, 3) * 1.8;
      const rings = Math.sin((ny * 10.5 + warp * 5.2) * 0.85) * 0.5 + 0.5;
      const fine = fbm2D(nx * 14.0 + nz * 8.0, ny * 38.0, 2);
      const streak = Math.sin(ny * 46.0 + warp * 8.0) * 0.5 + 0.5;

      const grain = rings * 0.62 + fine * 0.25 + streak * 0.13;
      const darkBase = [64, 24, 12];
      const richMid = [132, 54, 26];
      const warmHi = [168, 78, 38];

      const mix1 = THREE.MathUtils.clamp(grain * 1.15, 0, 1);
      const mix2 = THREE.MathUtils.clamp((grain - 0.62) * 2.2, 0, 1);

      const r = darkBase[0] + (richMid[0] - darkBase[0]) * mix1 + (warmHi[0] - richMid[0]) * mix2;
      const g = darkBase[1] + (richMid[1] - darkBase[1]) * mix1 + (warmHi[1] - richMid[1]) * mix2;
      const b = darkBase[2] + (richMid[2] - darkBase[2]) * mix1 + (warmHi[2] - richMid[2]) * mix2;

      const idx = (y * w + x) * 4;
      imgC.data[idx] = r;
      imgC.data[idx + 1] = g;
      imgC.data[idx + 2] = b;
      imgC.data[idx + 3] = 255;

      const bumpVal = Math.floor(110 + grain * 105);
      imgB.data[idx] = bumpVal;
      imgB.data[idx + 1] = bumpVal;
      imgB.data[idx + 2] = bumpVal;
      imgB.data[idx + 3] = 255;
    }
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  return {
    map: finalizeColorTex(cColor, 1, 1),
    bumpMap: finalizeDataTex(cBump, 1, 1),
  };
}

/**
 * Cozy horizontal clapboard / timber siding planks for the Christmas cottage.
 */
export function createCottagePlankTextures() {
  const w = 512;
  const h = 512;
  const { canvas: cColor, ctx: ctxC } = makeCanvas(w, h);
  const { canvas: cBump, ctx: ctxB } = makeCanvas(w, h);
  const rng = createRng(99123);

  const planks = 8;
  const plankH = h / planks;

  for (let i = 0; i < planks; i++) {
    const y0 = i * plankH;
    const toneShift = (rng() - 0.5) * 26;
    const baseR = 148 + toneShift;
    const baseG = 86 + toneShift * 0.65;
    const baseB = 42 + toneShift * 0.38;

    const grad = ctxC.createLinearGradient(0, y0, 0, y0 + plankH);
    grad.addColorStop(0, `rgb(${Math.min(255, baseR + 18)}, ${Math.min(255, baseG + 12)}, ${Math.min(255, baseB + 6)})`);
    grad.addColorStop(0.75, `rgb(${baseR}, ${baseG}, ${baseB})`);
    grad.addColorStop(0.95, `rgb(${Math.max(0, baseR - 42)}, ${Math.max(0, baseG - 28)}, ${Math.max(0, baseB - 14)})`);
    grad.addColorStop(1, `rgb(${Math.max(0, baseR - 65)}, ${Math.max(0, baseG - 40)}, ${Math.max(0, baseB - 20)})`);
    ctxC.fillStyle = grad;
    ctxC.fillRect(0, y0, w, plankH);

    // Subtle horizontal grain lines
    for (let s = 0; s < 22; s++) {
      const sy = y0 + rng() * (plankH - 6);
      ctxC.strokeStyle = rng() > 0.5 ? 'rgba(62,30,12,0.16)' : 'rgba(218,150,88,0.12)';
      ctxC.lineWidth = 1 + rng() * 1.8;
      ctxC.beginPath();
      ctxC.moveTo(0, sy);
      ctxC.bezierCurveTo(w * 0.33, sy + (rng() - 0.5) * 4, w * 0.66, sy + (rng() - 0.5) * 4, w, sy);
      ctxC.stroke();
    }

    // Bump groove between planks
    const bGrad = ctxB.createLinearGradient(0, y0, 0, y0 + plankH);
    bGrad.addColorStop(0, 'rgb(210,210,210)');
    bGrad.addColorStop(0.84, 'rgb(165,165,165)');
    bGrad.addColorStop(0.94, 'rgb(60,60,60)');
    bGrad.addColorStop(1, 'rgb(30,30,30)');
    ctxB.fillStyle = bGrad;
    ctxB.fillRect(0, y0, w, plankH);
  }

  return {
    map: finalizeColorTex(cColor, 1, 1),
    bumpMap: finalizeDataTex(cBump, 1, 1),
  };
}

/**
 * Weathered warm grey-brown stone/brick texture for the cottage chimney.
 */
export function createBrickTextures() {
  const w = 256;
  const h = 256;
  const { canvas: cColor, ctx: ctxC } = makeCanvas(w, h);
  const { canvas: cBump, ctx: ctxB } = makeCanvas(w, h);
  const rng = createRng(4411);

  ctxC.fillStyle = '#5e5550';
  ctxC.fillRect(0, 0, w, h);
  ctxB.fillStyle = 'rgb(70,70,70)';
  ctxB.fillRect(0, 0, w, h);

  const rows = 8;
  const cols = 4;
  const bh = h / rows;
  const bw = w / cols;
  const mortar = 3.5;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : bw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const bx = c * bw + offset + mortar * 0.5;
      const by = r * bh + mortar * 0.5;
      const warm = rng();
      const cr = Math.floor(136 + warm * 38);
      const cg = Math.floor(104 + warm * 24);
      const cb = Math.floor(84 + warm * 20);
      ctxC.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctxC.fillRect(bx, by, bw - mortar, bh - mortar);

      // Subtle brick variation
      ctxC.fillStyle = `rgba(255,245,232,${(rng() * 0.1).toFixed(2)})`;
      ctxC.fillRect(bx + 2, by + 2, bw - mortar - 4, (bh - mortar) * 0.35);

      const bv = Math.floor(185 + rng() * 45);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(bx, by, bw - mortar, bh - mortar);
    }
  }

  return {
    map: finalizeColorTex(cColor, 1.5, 1.5),
    bumpMap: finalizeDataTex(cBump, 1.5, 1.5),
  };
}

/**
 * Red and cream/white knitted wool scarf texture with ribbed stitches.
 */
export function createScarfKnitTextures() {
  const w = 512;
  const h = 128;
  const { canvas: cColor, ctx: ctxC } = makeCanvas(w, h);
  const { canvas: cBump, ctx: ctxB } = makeCanvas(w, h);

  const stripes = [
    '#bf1624', '#f2e8da', '#bf1624', '#f2e8da',
    '#bf1624', '#f2e8da', '#bf1624', '#f2e8da',
  ];
  const sw = w / stripes.length;

  stripes.forEach((col, i) => {
    ctxC.fillStyle = col;
    ctxC.fillRect(i * sw, 0, sw + 1, h);
  });

  // Ribbed knit V-stitch overlay
  ctxB.fillStyle = 'rgb(120,120,120)';
  ctxB.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 8) {
    ctxC.fillStyle = 'rgba(0,0,0,0.09)';
    ctxC.fillRect(x, 0, 2, h);
    ctxB.fillStyle = 'rgb(220,220,220)';
    ctxB.fillRect(x + 2, 0, 4, h);
    ctxB.fillStyle = 'rgb(65,65,65)';
    ctxB.fillRect(x, 0, 2, h);
    for (let y = 0; y < h; y += 12) {
      ctxC.strokeStyle = 'rgba(255,255,255,0.12)';
      ctxC.lineWidth = 1.4;
      ctxC.beginPath();
      ctxC.moveTo(x + 1, y);
      ctxC.lineTo(x + 4, y + 6);
      ctxC.lineTo(x + 7, y);
      ctxC.stroke();
    }
  }

  return {
    map: finalizeColorTex(cColor, 2.2, 1),
    bumpMap: finalizeDataTex(cBump, 2.2, 1),
  };
}

/**
 * Sparkly fine snow micro-grain bump + roughness map so snow gleams naturally.
 */
export function createSnowSurfaceTextures() {
  const s = 512;
  const { canvas: cBump, ctx: ctxB } = makeCanvas(s, s);
  const { canvas: cRough, ctx: ctxR } = makeCanvas(s, s);
  const rng = createRng(2026);

  ctxB.fillStyle = 'rgb(128,128,128)';
  ctxB.fillRect(0, 0, s, s);
  ctxR.fillStyle = 'rgb(208,208,208)';
  ctxR.fillRect(0, 0, s, s);

  for (let i = 0; i < 6500; i++) {
    const x = rng() * s;
    const y = rng() * s;
    const r = 1 + rng() * 3.5;
    const bVal = Math.floor(105 + rng() * 75);
    ctxB.fillStyle = `rgba(${bVal},${bVal},${bVal},0.35)`;
    ctxB.beginPath();
    ctxB.arc(x, y, r, 0, Math.PI * 2);
    ctxB.fill();
  }

  // Tiny icy crystalline glints in roughness map
  for (let i = 0; i < 1200; i++) {
    const x = rng() * s;
    const y = rng() * s;
    const r = 0.8 + rng() * 1.4;
    ctxR.fillStyle = 'rgba(40,40,40,0.85)';
    ctxR.beginPath();
    ctxR.arc(x, y, r, 0, Math.PI * 2);
    ctxR.fill();
  }

  return {
    bumpMap: finalizeDataTex(cBump, 3, 3),
    roughnessMap: finalizeDataTex(cRough, 3, 3),
  };
}

/**
 * Warm glowing window pane canvas texture with soft interior hearth light gradient.
 */
export function createWindowGlowTexture() {
  const s = 256;
  const { canvas, ctx } = makeCanvas(s, s);
  const grad = ctx.createRadialGradient(s * 0.5, s * 0.55, s * 0.06, s * 0.5, s * 0.5, s * 0.62);
  grad.addColorStop(0.0, '#fff9d6');
  grad.addColorStop(0.38, '#ffd463');
  grad.addColorStop(0.75, '#f29e2e');
  grad.addColorStop(1.0, '#c86a17');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  return finalizeColorTex(canvas, 1, 1);
}

/**
 * Soft radial glow sprite texture for lanterns, fairy lights, and star aura.
 */
export function createGlowSpriteTexture(innerColor = '#fff7d4', midColor = '#ffc857', outerRgba = 'rgba(255,160,40,0)') {
  const s = 128;
  const { canvas, ctx } = makeCanvas(s, s);
  const grad = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0.0, innerColor);
  grad.addColorStop(0.28, midColor);
  grad.addColorStop(0.65, 'rgba(255, 190, 80, 0.22)');
  grad.addColorStop(1.0, outerRgba);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft rosy cheek blush radial gradient for the snowman.
 */
export function createBlushTexture() {
  const s = 128;
  const { canvas, ctx } = makeCanvas(s, s);
  const grad = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0.0, 'rgba(246, 152, 168, 0.72)');
  grad.addColorStop(0.55, 'rgba(246, 168, 180, 0.30)');
  grad.addColorStop(1.0, 'rgba(246, 175, 188, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Granite winter rock texture with speckled mineral grain.
 */
export function createRockTextures() {
  const s = 256;
  const { canvas: cColor, ctx: ctxC } = makeCanvas(s, s);
  const { canvas: cBump, ctx: ctxB } = makeCanvas(s, s);
  const rng = createRng(7731);

  ctxC.fillStyle = '#5c6678';
  ctxC.fillRect(0, 0, s, s);
  ctxB.fillStyle = 'rgb(128,128,128)';
  ctxB.fillRect(0, 0, s, s);

  for (let i = 0; i < 3200; i++) {
    const x = rng() * s;
    const y = rng() * s;
    const r = 1 + rng() * 6;
    const v = 65 + Math.floor(rng() * 78);
    ctxC.fillStyle = `rgba(${v - 4},${v},${v + 12},0.28)`;
    ctxC.beginPath();
    ctxC.arc(x, y, r, 0, Math.PI * 2);
    ctxC.fill();

    const bv = 80 + Math.floor(rng() * 115);
    ctxB.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    ctxB.beginPath();
    ctxB.arc(x, y, r, 0, Math.PI * 2);
    ctxB.fill();
  }

  return {
    map: finalizeColorTex(cColor, 1, 1),
    bumpMap: finalizeDataTex(cBump, 1, 1),
  };
}

/**
 * Satin sheen subtle woven texture for red ribbon bow and gift wraps.
 */
export function createSatinTexture(baseHex = '#bf1120', stripeHex = '#d11f2e') {
  const s = 256;
  const { canvas, ctx } = makeCanvas(s, s);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < s; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? stripeHex : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, i, s, 1.5);
  }
  return finalizeColorTex(canvas, 2, 2);
}

/**
 * Soft puffy smoke cloud texture for chimney curls.
 */
export function createSmokeTexture() {
  const s = 128;
  const { canvas, ctx } = makeCanvas(s, s);
  const grad = ctx.createRadialGradient(s / 2, s / 2, s * 0.08, s / 2, s / 2, s / 2);
  grad.addColorStop(0.0, 'rgba(232, 242, 255, 0.82)');
  grad.addColorStop(0.45, 'rgba(202, 224, 248, 0.45)');
  grad.addColorStop(0.78, 'rgba(170, 204, 242, 0.14)');
  grad.addColorStop(1.0, 'rgba(160, 200, 240, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Subtle studio vignette radial backdrop texture for the background.
 */
export function createStudioBackdropTexture() {
  const w = 512;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.46, w * 0.05, w * 0.5, h * 0.5, w * 0.62);
  grad.addColorStop(0.0, '#0d192e');
  grad.addColorStop(0.42, '#050a14');
  grad.addColorStop(1.0, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crisp soft-edged dark contact shadow texture placed beneath the wooden base.
 */
export function createContactShadowTexture() {
  const s = 256;
  const { canvas, ctx } = makeCanvas(s, s);
  const grad = ctx.createRadialGradient(s / 2, s / 2, s * 0.18, s / 2, s / 2, s * 0.5);
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0.88)');
  grad.addColorStop(0.55, 'rgba(2, 6, 14, 0.50)');
  grad.addColorStop(0.82, 'rgba(3, 8, 18, 0.15)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
