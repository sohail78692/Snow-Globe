<div align="center">

# Interactive 3D Snow Globe — Helium vs. Neon

**Two 100% procedural Three.js & WebGL Christmas snow globes built at High Effort from the exact same prompt — zero Blender, zero external 3D models, and zero image textures.**

[![Live Showcase](https://img.shields.io/badge/Live_Showcase-GitHub_Pages-e6ba63?style=for-the-badge&logo=githubpages&logoColor=090c14)](https://sohail78692.github.io/Snow-Globe/)
[![Helium Live](https://img.shields.io/badge/Launch-Helium_(High)-184487?style=for-the-badge)](https://sohail78692.github.io/Snow-Globe/helium/)
[![Neon Live](https://img.shields.io/badge/Launch-Neon_(High)-8c2f24?style=for-the-badge)](https://sohail78692.github.io/Snow-Globe/neon/)

<br />

<a href="https://sohail78692.github.io/Snow-Globe/">
  <img src="./assets/comparison-banner.jpg" alt="Helium vs Neon High-Effort Procedural 3D Snow Globe Comparison" width="100%" />
</a>

</div>

---

## Live Demos

| Experience | Direct URL | Description |
| :--- | :--- | :--- |
| **Interactive Comparison Showcase** | [sohail78692.github.io/Snow-Globe](https://sohail78692.github.io/Snow-Globe/) | Embedded live 3D stage (Neon, Helium, and Split Live 3D), drag-curtain comparator, and full technical breakdown |
| **Helium Edition (High Effort)** | [sohail78692.github.io/Snow-Globe/helium](https://sohail78692.github.io/Snow-Globe/helium/) | Dedicated full-viewport Three.js scene — crisp native ACES Filmic rendering, starry sapphire sky dome, 3D prism snowflakes, and Heavy Snow mode |
| **Neon Edition (High Effort)** | [sohail78692.github.io/Snow-Globe/neon](https://sohail78692.github.io/Snow-Globe/neon/) | Dedicated full-viewport Three.js scene — selective warm lantern bloom, sculpted gold-trimmed crimson bow, chimney smoke, and spring-damped shake physics |

---

## Overview

Both `helium/` and `neon/` were crafted at **High reasoning effort** from the exact same specification: recreate a detailed heirloom Christmas snow globe directly in the browser using pure procedural code.

**Strict constraints on both builds:**
- **No Blender** or external 3D modeling software
- **No downloaded 3D assets** (`.glb`, `.gltf`, `.obj`, `.fbx`)
- **No external image textures** — wood grain, cabin logs, brick, snow sparkle, knit scarf stripes, and snowflake sprites are generated procedurally on HTML5 Canvas or in GLSL
- **No backend required** — static Vite production bundles served straight from GitHub Pages

---

## Visual Gallery

### Side-by-Side Studio Renders

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://sohail78692.github.io/Snow-Globe/helium/">
        <img src="./assets/helium-preview.jpg" alt="Helium High-Effort 3D Snow Globe" width="100%" />
      </a>
      <br />
      <strong>Helium Edition (High Effort)</strong><br />
      <sub>Native ACES Filmic · Starry twilight dome · 800 bokeh particles + 20 3D prism flakes</sub>
    </td>
    <td align="center" width="50%">
      <a href="https://sohail78692.github.io/Snow-Globe/neon/">
        <img src="./assets/neon-preview.jpg" alt="Neon High-Effort 3D Snow Globe" width="100%" />
      </a>
      <br />
      <strong>Neon Edition (High Effort)</strong><br />
      <sub>Selective UnrealBloom · Velvety cobalt dome · 620 snow beads + swirling chimney smoke</sub>
    </td>
  </tr>
</table>

### Comparison Website & Interactive Sweep Slider

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://sohail78692.github.io/Snow-Globe/">
        <img src="./assets/showcase-hero.jpg" alt="GitHub Pages Showcase Hero" width="100%" />
      </a>
      <br />
      <strong>Showcase Hero &amp; Edition Switcher</strong>
    </td>
    <td align="center" width="50%">
      <a href="https://sohail78692.github.io/Snow-Globe/#visual-compare">
        <img src="./assets/curtain-compare.jpg" alt="Interactive Curtain Comparison Slider" width="100%" />
      </a>
      <br />
      <strong>Aligned Split-Curtain Detail Comparator</strong>
    </td>
  </tr>
</table>

---

## Helium vs. Neon — Technical Comparison

| Dimension | Helium (`helium/`) — High Effort | Neon (`neon/`) — High Effort |
| :--- | :--- | :--- |
| **Stack** | Three.js `0.188` + Vite `8.4` | Three.js `0.183` + Vite `6.4` |
| **Rendering Pipeline** | Native `WebGLRenderer` with `ACESFilmicToneMapping` | `EffectComposer` + `RenderPass` + `UnrealBloomPass` (threshold `1.12`) + `OutputPass` |
| **Glass & Interior Sky** | Multi-layer clearcoat physical glass + Fresnel rim shader + inner sapphire sky dome speckled with 120 distant upper stars | Two-part crystal glass shell + zero-haze double-wall Fresnel rim highlights + velvety cobalt-to-ice sky dome |
| **Wooden Base** | Turned mahogany `LatheGeometry` tiers, gold rings & studs, crimson satin bow, and 6-pointed golden snowflake | Multi-tiered mahogany base with procedural wood grain/bump/roughness, thick polished gold collar, gold-trimmed crimson bow, and golden snowflake medallion |
| **Interior Diorama** | Snow-covered cottage with glowing arched windows, door wreath & chimney smoke; layered pine tree + background pines; snowman with top hat & striped scarf; vintage street lamp; wrapped gifts; picket fence & terrain | Interlocking horizontal-log cottage with porch, arched door wreath, flanking lanterns & curling smoke; 8-tier drooping pine boughs with fairy lights & star topper; plush snowman with holly top hat & fringed scarf; fluted cast-iron street lamp; wrapped gifts; frozen pond, slate rocks, picket fence & distant snowy hills |
| **Snowfall Physics** | 800 GPU bokeh snow particles + 20 3D prism-built tumbling crystalline snowflakes (`InstancedMesh`) | 620 pearlescent snow beads + 22 tumbling crystalline snowflakes with shake swirl coupled to chimney smoke |
| **Controls** | Orbit, Zoom, Pan, **Shake** (`Space`), **Heavy Snow** toggle, **Auto-Orbit**, **Reset** (`R` / double-click) | Orbit, Zoom, Pan, **Spring-Damped Shake** (`Space`), **Turntable** toggle, **Reset** (double-click) |

---

## Interactive Controls

| Action | Control |
| :--- | :--- |
| **Orbit 360°** | Left-click + drag (or single-finger drag on touch) |
| **Zoom In / Out** | Mouse scroll wheel (or pinch on touch) |
| **Pan** | Right-click + drag |
| **Shake Globe & Swirl Snow** | Click **Shake** button or press `Space` |
| **Reset Camera View** | Double-click canvas, click **Reset**, or press `R` (Helium) |

---

## Repository Structure

```text
Snow-Globe/
├── .github/
│   └── workflows/
│       └── deploy-pages.yml      # Auto-builds helium/ & neon/ and deploys to gh-pages
├── assets/
│   ├── comparison-banner.jpg     # 1600×900 side-by-side README banner
│   ├── curtain-compare.jpg       # Split-curtain comparator screenshot
│   ├── helium-preview.jpg        # Helium studio render
│   ├── neon-preview.jpg          # Neon studio render
│   └── showcase-hero.jpg         # Showcase hero screenshot
├── helium/                       # Helium (High Effort) Three.js + Vite project
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.js
│       ├── config.js
│       ├── textures.js
│       ├── style.css
│       ├── utils/geometry.js
│       └── scene/                # cottage, environment, glassGlobe, presents,
│                                 # snowSystem, snowman, streetLamp, terrain, tree, woodenBase
├── neon/                         # Neon (High Effort) Three.js + Vite project
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.js
│       ├── constants.js
│       ├── environment.js
│       ├── textures.js
│       ├── style.css
│       └── parts/                # christmasTree, cottage, glassGlobe, presents,
│                                 # snowSystem, snowman, streetLamp, terrain, woodenBase
├── index.html                    # GitHub Pages showcase & live comparator site
└── README.md
```

---

## Run Locally

Requires **Node.js 18+** (Node 22 recommended).

### Run Helium Edition
```bash
cd helium
npm install
npm run dev
```

### Run Neon Edition
```bash
cd neon
npm install
npm run dev
```

### Production Builds
```bash
# Build Helium -> helium/dist
cd helium && npm ci && npm run build

# Build Neon -> neon/dist
cd neon && npm ci && npm run build
```

---

## Deployment

Pushing to `main` automatically triggers [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml), which:
1. Installs dependencies and runs `npm run build` in both `helium/` and `neon/`.
2. Assembles the root `index.html`, `assets/`, `helium/dist/`, and `neon/dist/` into a single static site with `.nojekyll`.
3. Publishes the combined output to the `gh-pages` branch, keeping all three live routes in sync:
   - `/` — Showcase & Live Comparator
   - `/helium/` — Helium Edition
   - `/neon/` — Neon Edition
