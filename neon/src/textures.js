import * as THREE from 'three';

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTexture(canvas, { srgb = true, repeatX = 1, repeatY = 1, wrap = THREE.RepeatWrapping } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich polished dark reddish-brown mahogany wood for the circular base.
 */
export function createMahoganyWoodTextures() {
  const w = 1024;
  const h = 512;
  const { canvas: colorC, ctx: cCtx } = makeCanvas(w, h);
  const { canvas: bumpC, ctx: bCtx } = makeCanvas(w, h);
  const { canvas: roughC, ctx: rCtx } = makeCanvas(w, h);

  const imgColor = cCtx.createImageData(w, h);
  const imgBump = bCtx.createImageData(w, h);
  const imgRough = rCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      // Seamless horizontal wrapping with periodic trig waves
      const theta = nx * Math.PI * 2;
      const warp =
        Math.sin(theta * 2 + ny * 5.0) * 0.14 +
        Math.sin(theta * 5 - ny * 8.0) * 0.06 +
        Math.cos(theta * 9 + ny * 3.0) * 0.025;

      const rings = Math.sin((ny * 26.0 + warp * 12.0) * Math.PI);
      const fine = Math.sin((ny * 140.0 + warp * 24.0 + Math.sin(theta * 14) * 0.6) * Math.PI) * 0.18;
      const streak = Math.sin(theta * 3 + ny * 18.0) * 0.1;
      const v = THREE.MathUtils.clamp(0.5 + rings * 0.34 + fine + streak, 0, 1);

      // Rich reddish-chestnut mahogany palette matching reference base
      const r = Math.round(74 + v * 72);
      const g = Math.round(28 + v * 36);
      const b = Math.round(13 + v * 17);

      const idx = (y * w + x) * 4;
      imgColor.data[idx] = r;
      imgColor.data[idx + 1] = g;
      imgColor.data[idx + 2] = b;
      imgColor.data[idx + 3] = 255;

      const bumpVal = Math.round(105 + v * 110 + fine * 60);
      imgBump.data[idx] = bumpVal;
      imgBump.data[idx + 1] = bumpVal;
      imgBump.data[idx + 2] = bumpVal;
      imgBump.data[idx + 3] = 255;

      // Satin-polished lacquer wood: roughness ~0.26 to 0.42
      const roughVal = Math.round(68 + (1 - v) * 42);
      imgRough.data[idx] = roughVal;
      imgRough.data[idx + 1] = roughVal;
      imgRough.data[idx + 2] = roughVal;
      imgRough.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(imgColor, 0, 0);
  bCtx.putImageData(imgBump, 0, 0);
  rCtx.putImageData(imgRough, 0, 0);

  return {
    map: configureTexture(colorC, { srgb: true, repeatX: 2, repeatY: 1 }),
    bumpMap: configureTexture(bumpC, { srgb: false, repeatX: 2, repeatY: 1 }),
    roughnessMap: configureTexture(roughC, { srgb: false, repeatX: 2, repeatY: 1 }),
  };
}

/**
 * Warm honey-chestnut rustic timber wood for cottage logs, beams, door, and fence.
 */
export function createCabinWoodTextures() {
  const w = 512;
  const h = 512;
  const { canvas: colorC, ctx: cCtx } = makeCanvas(w, h);
  const { canvas: bumpC, ctx: bCtx } = makeCanvas(w, h);

  const imgColor = cCtx.createImageData(w, h);
  const imgBump = bCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const theta = nx * Math.PI * 2;
      const warp = Math.sin(theta * 2 + ny * 6) * 0.1 + Math.cos(theta * 4 - ny * 4) * 0.05;
      const grain = Math.sin((ny * 34 + warp * 14) * Math.PI) * 0.35 + Math.sin(ny * 160 + theta * 2) * 0.12;
      const v = THREE.MathUtils.clamp(0.54 + grain, 0, 1);

      const idx = (y * w + x) * 4;
      imgColor.data[idx] = Math.round(126 + v * 68);
      imgColor.data[idx + 1] = Math.round(70 + v * 46);
      imgColor.data[idx + 2] = Math.round(33 + v * 24);
      imgColor.data[idx + 3] = 255;

      const bVal = Math.round(90 + v * 140);
      imgBump.data[idx] = bVal;
      imgBump.data[idx + 1] = bVal;
      imgBump.data[idx + 2] = bVal;
      imgBump.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(imgColor, 0, 0);
  bCtx.putImageData(imgBump, 0, 0);

  return {
    map: configureTexture(colorC, { srgb: true, repeatX: 1, repeatY: 1 }),
    bumpMap: configureTexture(bumpC, { srgb: false, repeatX: 1, repeatY: 1 }),
  };
}

/**
 * Weathered warm stone/brick texture for the cottage chimney.
 */
export function createBrickTextures() {
  const w = 512;
  const h = 512;
  const { canvas: colorC, ctx: cCtx } = makeCanvas(w, h);
  const { canvas: bumpC, ctx: bCtx } = makeCanvas(w, h);
  const rand = seededRandom(42);

  // Mortar base
  cCtx.fillStyle = '#a89684';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, w, h);

  const rows = 10;
  const cols = 4;
  const rowH = h / rows;
  const colW = w / cols;
  const mortar = 5;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset + mortar * 0.5;
      const by = r * rowH + mortar * 0.5;
      const bw = colW - mortar;
      const bh = rowH - mortar;

      const shade = 0.84 + rand() * 0.32;
      const red = Math.min(255, Math.round(138 * shade));
      const grn = Math.min(255, Math.round(90 * shade));
      const blu = Math.min(255, Math.round(68 * shade));

      cCtx.fillStyle = `rgb(${red},${grn},${blu})`;
      cCtx.beginPath();
      cCtx.roundRect(bx, by, bw, bh, 5);
      cCtx.fill();

      // Subtle weathered specks
      cCtx.fillStyle = 'rgba(255, 240, 225, 0.08)';
      cCtx.fillRect(bx + 2, by + 2, bw - 4, bh * 0.25);

      const bumpShade = Math.round(185 + rand() * 55);
      bCtx.fillStyle = `rgb(${bumpShade},${bumpShade},${bumpShade})`;
      bCtx.beginPath();
      bCtx.roundRect(bx, by, bw, bh, 5);
      bCtx.fill();
    }
  }

  return {
    map: configureTexture(colorC, { srgb: true, repeatX: 1, repeatY: 1 }),
    bumpMap: configureTexture(bumpC, { srgb: false, repeatX: 1, repeatY: 1 }),
  };
}

/**
 * Fine granular snow normal/bump + sparkling roughness texture.
 */
export function createSnowTextures() {
  const size = 512;
  const { canvas: bumpC, ctx: bCtx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: rCtx } = makeCanvas(size, size);
  const rand = seededRandom(108);

  const imgB = bCtx.createImageData(size, size);
  const imgR = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * Math.PI * 2;
      const ny = (y / size) * Math.PI * 2;
      const softWave =
        Math.sin(nx * 3 + ny * 2) * 0.25 +
        Math.cos(nx * 5 - ny * 4) * 0.15 +
        Math.sin(nx * 11 + ny * 9) * 0.08;
      const grain = (rand() - 0.5) * 0.14;
      const bVal = THREE.MathUtils.clamp(Math.round((0.5 + softWave * 0.35 + grain) * 255), 0, 255);

      // Tiny crystalline sparkles in roughness map
      const isSparkle = rand() > 0.992;
      const rVal = isSparkle ? 30 : Math.round(175 + rand() * 45);

      const idx = (y * size + x) * 4;
      imgB.data[idx] = bVal;
      imgB.data[idx + 1] = bVal;
      imgB.data[idx + 2] = bVal;
      imgB.data[idx + 3] = 255;

      imgR.data[idx] = rVal;
      imgR.data[idx + 1] = rVal;
      imgR.data[idx + 2] = rVal;
      imgR.data[idx + 3] = 255;
    }
  }

  bCtx.putImageData(imgB, 0, 0);
  rCtx.putImageData(imgR, 0, 0);

  return {
    bumpMap: configureTexture(bumpC, { srgb: false, repeatX: 4, repeatY: 4 }),
    roughnessMap: configureTexture(roughC, { srgb: false, repeatX: 4, repeatY: 4 }),
  };
}

/**
 * Red-and-cream knitted stripe pattern for the snowman's scarf.
 */
export function createScarfTexture() {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);
  const stripes = 12;
  const stripeW = w / stripes;

  for (let i = 0; i < stripes; i++) {
    const isRed = i % 2 === 0;
    ctx.fillStyle = isRed ? '#c82422' : '#f3e8d2';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, h);

    // Subtle knit border stitch line
    ctx.fillStyle = isRed ? 'rgba(90, 12, 12, 0.25)' : 'rgba(185, 165, 138, 0.25)';
    ctx.fillRect(i * stripeW, 0, 3, h);
  }

  // Ribbed wool weave pattern
  for (let y = 0; y < h; y += 8) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, y, w, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fillRect(0, y + 3, w, 2);
  }

  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.fillRect(x, 0, 1.5, h);
  }

  return configureTexture(canvas, { srgb: true, repeatX: 2, repeatY: 1 });
}

/**
 * Dark slate winter rock texture for foreground rocks.
 */
export function createRockTextures() {
  const size = 256;
  const { canvas: colorC, ctx: cCtx } = makeCanvas(size, size);
  const { canvas: bumpC, ctx: bCtx } = makeCanvas(size, size);
  const rand = seededRandom(77);

  const imgC = cCtx.createImageData(size, size);
  const imgB = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * Math.PI * 2;
      const ny = (y / size) * Math.PI * 2;
      const n =
        Math.sin(nx * 4 + ny * 3) * 0.25 +
        Math.cos(nx * 7 - ny * 6) * 0.2 +
        (rand() - 0.5) * 0.3;
      const v = THREE.MathUtils.clamp(0.42 + n * 0.4, 0.15, 0.85);
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.round(74 * v + 32);
      imgC.data[idx + 1] = Math.round(84 * v + 38);
      imgC.data[idx + 2] = Math.round(102 * v + 46);
      imgC.data[idx + 3] = 255;

      const bv = Math.round(v * 255);
      imgB.data[idx] = bv;
      imgB.data[idx + 1] = bv;
      imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(imgC, 0, 0);
  bCtx.putImageData(imgB, 0, 0);

  return {
    map: configureTexture(colorC, { srgb: true, repeatX: 2, repeatY: 2 }),
    bumpMap: configureTexture(bumpC, { srgb: false, repeatX: 2, repeatY: 2 }),
  };
}

/**
 * Intricate 6-pointed crystalline snowflake sprite texture for floating decorative flakes.
 */
export function createSnowflakeTexture(variant = 0) {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Soft icy halo behind crystal
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.46);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
  halo.addColorStop(0.55, 'rgba(210, 236, 255, 0.14)');
  halo.addColorStop(1, 'rgba(210, 236, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(180, 224, 255, 0.85)';
  ctx.shadowBlur = 6;

  const armLen = size * 0.38;

  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);

    // Main spoke
    ctx.lineWidth = variant === 2 ? 7 : 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -armLen);
    ctx.stroke();

    // Inner chevron branches
    const branches =
      variant === 0
        ? [
            { y: -armLen * 0.38, len: armLen * 0.25, w: 5 },
            { y: -armLen * 0.68, len: armLen * 0.28, w: 4.5 },
            { y: -armLen * 0.88, len: armLen * 0.14, w: 3.5 },
          ]
        : variant === 1
          ? [
              { y: -armLen * 0.45, len: armLen * 0.3, w: 5 },
              { y: -armLen * 0.78, len: armLen * 0.2, w: 4 },
            ]
          : [
              { y: -armLen * 0.34, len: armLen * 0.22, w: 5.5 },
              { y: -armLen * 0.64, len: armLen * 0.24, w: 4.5 },
            ];

    for (const br of branches) {
      ctx.lineWidth = br.w;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, br.y);
        ctx.lineTo(side * br.len * 0.82, br.y - br.len * 0.56);
        ctx.stroke();
      }
    }

    // Small diamond tip
    ctx.beginPath();
    ctx.arc(0, -armLen, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Center hexagon ring
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const px = Math.cos(a) * 18;
    const py = Math.sin(a) * 18;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.restore();

  return configureTexture(canvas, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Soft radial glow sprite for warm lantern/window/star highlights.
 */
export function createGlowTexture(innerColor = '#fff7d6', midColor = 'rgba(255, 196, 78, 0.42)') {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.28, midColor);
  grad.addColorStop(0.65, 'rgba(255, 165, 48, 0.08)');
  grad.addColorStop(1, 'rgba(255, 150, 30, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return configureTexture(canvas, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Soft puffy smoke cloud sprite for chimney smoke plume.
 */
export function createSmokeTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, 6, cx, cx, cx * 0.9);
  grad.addColorStop(0, 'rgba(235, 244, 255, 0.62)');
  grad.addColorStop(0.4, 'rgba(205, 224, 248, 0.32)');
  grad.addColorStop(0.75, 'rgba(170, 200, 238, 0.09)');
  grad.addColorStop(1, 'rgba(160, 195, 235, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return configureTexture(canvas, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}
