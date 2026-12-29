<div align="center">

# 3D World Generator

**Procedural Voxel World Sandbox, Real-Time Sculptor & Postcard Engine — Zero Build, Pure Browser & Windows Desktop**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Play_in_Browser-2ea043?style=for-the-badge&logo=googlechrome&logoColor=white)](https://linyeanshu.github.io/3d-world-generator/)
[![Windows v1.1.0](https://img.shields.io/badge/Windows_x64-v1.1.0_Portable-0078d4?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/LINYEANSHU/3d-world-generator/releases/tag/windows-v1.1.0)
[![CI](https://img.shields.io/github/actions/workflow/status/LINYEANSHU/3d-world-generator/ci.yml?branch=main&style=for-the-badge&label=CI)](https://github.com/LINYEANSHU/3d-world-generator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b?style=for-the-badge)](LICENSE)

**English** · [简体中文](README.zh-CN.md) · [Releases](https://github.com/LINYEANSHU/3d-world-generator/releases) · [Windows Desktop v1.1.0](https://github.com/LINYEANSHU/3d-world-generator/releases/download/windows-v1.1.0/3d-world-generator-windows-x64.zip)

<br />

<a href="https://linyeanshu.github.io/3d-world-generator/">
  <img src="assets/readme/seed-atlas.jpg" alt="3D World Generator — Cherry Valley at dawn, Archipelago at noon, and Starlight Summit at night" width="100%" />
</a>

<br />

**[▶ 01 Cherry Valley (Dawn)](https://linyeanshu.github.io/3d-world-generator/#seed=sakura-2026&amp=0.9&water=0&veg=1.8&vill=2&size=128&atmo=dawn)** &nbsp;·&nbsp; **[▶ 02 Archipelago (Noon)](https://linyeanshu.github.io/3d-world-generator/#seed=azure-isles&amp=1.1&water=3&veg=1.2&vill=1&size=128&atmo=day)** &nbsp;·&nbsp; **[▶ 03 Starlight Summit (Night)](https://linyeanshu.github.io/3d-world-generator/#seed=cosmos-12&amp=1.8&water=0&veg=1&vill=2&size=128&atmo=night)**

</div>

---

> [!TIP]
> **What's New in `v1.1.0`:** Real-time DDA voxel ray-marching block picking, interactive block sculpting & persistent local world checkpoints, curated dawn/day/night landscapes, starry-night atmosphere & PNG postcard capture, landmark tour, and an updated portable Windows x64 desktop build.

## ✨ Highlights

| Capability | What You Get |
| --- | --- |
| **Deterministic Seed Worlds** | Enter any text or number to generate reproducible mountains, carved rivers, lakes, forests, villages, watchtowers, and ruins — every parameter round-trips through a shareable URL. |
| **Interactive Voxel Sculpting** | Place stone, planks, cherry leaves, or glowstone and carve terrain directly on any visible block face using fast voxel DDA ray traversal (skipping empty space outside the world). |
| **Atmosphere & Postcards** | Switch live between crisp daylight, warm dawn shadows, and starry night skies, then press `P` to export a clean PNG postcard. |
| **Save & Landmark Tour** | Store your exact block edits, generation parameters, sky mood, camera viewpoint, and landmark index in a local checkpoint, or press `N` to hop between villages, watchtowers, and ruins. |
| **Zero-Build Architecture** | Bundled Three.js r160 + OrbitControls with native ES Modules and Canvas-generated procedural textures — zero bundler, zero npm install required to run in the browser. |
| **Lightweight & Portable** | Toggle **Lightweight mode** on integrated GPUs (caps draw buffer to ~1M pixels, disables shadows without removing blocks), or launch the standalone **Windows x64 `v1.1.0`** desktop app. |

---

## 🚀 Try It in 60 Seconds

1. Open **[Archipelago](https://linyeanshu.github.io/3d-world-generator/#seed=azure-isles&amp=1.1&water=3&veg=1.2&vill=1&size=128&atmo=day)** in your browser. Drag to orbit, scroll to zoom, or press `N` to jump straight to a landmark.
2. Press `4` to pick planks and click any block face to extend a footbridge across the river. Press `2` to remove a block, and `6` to place glowstone on the far bank.
3. Switch the atmosphere menu to **Starry Night**, press `P` to save a PNG postcard, and click **Save World** to preserve your build locally before exploring another seed.

---

## 📦 Quick Start

### Option 1 — Portable Windows x64 Desktop (`v1.1.0`)

1. Download **[3d-world-generator-windows-x64.zip (`windows-v1.1.0`)](https://github.com/LINYEANSHU/3d-world-generator/releases/download/windows-v1.1.0/3d-world-generator-windows-x64.zip)**.
2. Extract the entire archive and launch **`3D World Generator.exe`**.

### Option 2 — Run Locally in Any Modern Browser

```bash
git clone https://github.com/LINYEANSHU/3d-world-generator.git
cd 3d-world-generator
python -m http.server 8137 --bind 127.0.0.1
```

Open **http://127.0.0.1:8137**. On Windows, you can also double-click `start.bat` (auto-detects `python`, `py`, or Node.js `npx`). Because the app uses ES Modules and an import map, serve it over HTTP rather than `file://`.

---

## 🎮 Controls & Generation Parameters

| Action | Control |
| --- | --- |
| Generate / random seed | `Enter` or **Generate World** / dice button |
| Copy seed / share link | Clipboard / link button beside the seed input |
| Sculpt blocks | Number keys (`2` remove, `4` planks, `6` glowstone, etc.) + click block face |
| Free flight | `F` or flight button (`WASD` move, `Space` / `Shift` up/down, `Esc` exit) |
| Landmark tour | `N` or **Next Landmark** (cycles villages, watchtowers, and ruins) |
| Postcard capture | `P` exports a PNG screenshot |
| Save / restore world | Local checkpoint stores parameters, block edits, sky, camera, and landmark |

| Parameter | Range | Default |
| --- | --- | --- |
| Terrain relief | `0` – `2` (step `0.1`) | `1.0` |
| Water-level offset | `-3` – `4` (step `1`) | `0` |
| Vegetation density | `0` – `2` (step `0.1`) | `1.0` |
| Target village count | `0` – `3` | `2` |
| World edge length | `96` / `128` / `160` / `192` blocks | `128` |

---

## 🧱 Architecture & Pipeline

```text
Seed ──▶ fBm + Ridged Heightfield ──▶ Rivers & Biomes ──▶ Villages / Watchtowers / Ruins
                                                                       │
          Three.js WebGL Scene ◀── 16×16 Culled AO Chunks + Instanced Flora ◀──┘
```

- **Terrain & Structures** ([js/generator.js](js/generator.js), [js/structures.js](js/structures.js)): Combines fBm and ridged noise, carves rivers and lakes before elevation/slope surface assignment, and locates flat plateaus for villages alongside trees, watchtowers, and ruins.
- **Voxel Storage & Meshing** ([js/world.js](js/world.js), [js/mesher.js](js/mesher.js)): 16×16 chunk grid with interior-face culling, vertex ambient occlusion, merged static geometry, and instanced foliage.
- **Rendering, Ray Picking & Checkpoints** ([js/scene.js](js/scene.js), [js/main.js](js/main.js), [js/checkpoint.js](js/checkpoint.js)): Voxel DDA ray-marching builder, sky/shadow presets, shareable URL hash state, and validated local checkpoints.
- **Procedural Textures & i18n** ([js/atlas.js](js/atlas.js), [js/i18n.js](js/i18n.js)): 100% Canvas-synthesized block atlas and full English / Simplified Chinese UI.

---

## 🧪 Tests, Benchmarks & Desktop Build

Run unit tests and the 512-ray DDA picking vs. Three.js triangle picking benchmark (Node.js 22.15+):

```bash
node --test tests/*.test.js
node tests/picking.bench.mjs
```

Build the portable Windows x64 Electron package (Node.js 24+):

```bash
node desktop/build.cjs
```

Output is written to `desktop/dist/`.

---

## 🖼️ Interface Gallery

<details>
<summary>Expand desktop, Windows app, and mobile views</summary>

<br />

**Browser Workspace**

![Desktop interface](assets/readme/current-desktop.png)

**Portable Windows x64 Desktop App**

![Windows desktop application](assets/readme/windows-desktop.webp)

**Mobile Controls**

<img src="assets/readme/current-mobile.png" width="360" alt="Mobile interface" />

</details>

---

## 📋 Scope & Compatibility

- Requires a modern browser with **WebGL**, **ES Modules**, and **import map** support.
- Larger world sizes (`160` / `192`) use more memory and generation time; enable **Lightweight mode** on slower laptops.
- Free-flight mode uses keyboard + Pointer Lock; touch devices are optimized for orbit navigation.
- Local checkpoints are stored in your browser's local storage; share links recreate the seeded terrain and sky, while PNG postcards capture custom builds.

---

## Contributors

- [LINYEANSHU](https://github.com/LINYEANSHU)

## License & Third-Party Notices

[MIT](LICENSE) © 2026 LINYEANSHU.

`lib/three.module.min.js` and `lib/OrbitControls.js` are bundled from [Three.js r160](https://github.com/mrdoob/three.js/tree/r160) (MIT License, copyright the Three.js authors). Visual style is inspired by Minecraft; this project is unaffiliated with Mojang / Microsoft, and all textures are procedurally generated with HTML5 Canvas with no external game assets.
