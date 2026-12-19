**English** · [简体中文](README.zh-CN.md) · [MIT](LICENSE) · [CI](https://github.com/LINYEANSHU/3d-world-generator/actions/workflows/ci.yml)

[![3D World Generator. Three real worlds at dawn, noon and night](assets/readme/seed-atlas.jpg)](https://linyeanshu.github.io/3d-world-generator/)

**Which world would you stay in?** Open a scene below, fly down to a river and build a footbridge. The terrain runs locally in your browser.

[**01 Cherry Valley**](https://linyeanshu.github.io/3d-world-generator/#seed=sakura-2026&amp=0.9&water=0&veg=1.8&vill=2&size=128&atmo=dawn) · [**02 Archipelago**](https://linyeanshu.github.io/3d-world-generator/#seed=azure-isles&amp=1.1&water=3&veg=1.2&vill=1&size=128&atmo=day) · [**03 Starlight Summit**](https://linyeanshu.github.io/3d-world-generator/#seed=cosmos-12&amp=1.8&water=0&veg=1&vill=2&size=128&atmo=night)

## Leave a light by the river

1. Choose **Archipelago**. Drag to orbit and scroll to move closer. Press `N` to find a landmark if you get lost.
2. Press `4` and click a block face to extend a plank. Use `2` to remove one and `6` to mark the far bank with glowstone.
3. Switch to **Starry Night** in the atmosphere menu, then press `P` for a PNG postcard. Choose **Save World** before generating a new landscape.

**Keep your build.** One local save holds your edits, view and sky. A share link recreates the original terrain and atmosphere. Send a postcard to show your changes.

**On a slower laptop**, pick a 96-block world and enable **Lightweight mode**. It limits the draw buffer to about one million pixels and turns off shadows. No blocks are removed. WebGL is required.

## Start locally

Clone the repository and start a static server from the project directory (Python 3 required):

```bash
git clone https://github.com/LINYEANSHU/3d-world-generator.git
cd 3d-world-generator
python -m http.server 8137 --bind 127.0.0.1
```

Open **http://127.0.0.1:8137**. On Windows, `start.bat` searches for Python, the `py` launcher, then Node.js through `npx`, and opens the page.

The app uses ES Modules and an import map, so serve it over HTTP. Three.js and OrbitControls are bundled; the Python launch path needs no runtime downloads.

**Windows x64** · [Download v1.0.0](https://github.com/LINYEANSHU/3d-world-generator/releases/download/windows-v1.0.0/3d-world-generator-windows-x64.zip). Extract the whole folder and launch `3D World Generator.exe`. For the latest editing and save features, use the source build.

<details>
<summary>Desktop and mobile controls at a glance</summary>

![Desktop](assets/readme/current-desktop.png)

<img src="assets/readme/current-mobile.png" width="360" alt="Mobile controls">

</details>

## Controls and parameters

| Action | Control |
| --- | --- |
| Generate / random seed | Enter or **Generate World** / dice button |
| Copy seed / parameter link | Clipboard / link button beside the seed |
| Flight | `F` or flight button; `WASD` to move, `Space` / `Shift` to ascend / descend, `Esc` to exit |
| Auto-orbit / atmosphere / language | Checkbox / dropdown / language button |
| Landmark tour | **Next Landmark** visits villages, watchtowers and ruins in order |
| Save / restore world | One local checkpoint stores generation settings, block edits, sky, camera and current landmark |

| Parameter | Range | Default |
| --- | --- | --- |
| Terrain relief | 0–2, step 0.1 | 1.0 |
| Water-level offset | −3–4, step 1 | 0 |
| Vegetation density | 0–2, step 0.1 | 1.0 |
| Target village count | 0–3 | 2 |
| World edge length | 96 / 128 / 160 / 192 blocks | 128 |

## How generation works

`Seed → noise height field → rivers and surfaces → plants and structures → chunk meshes → Three.js`

The height field combines fBm and ridged noise. Rivers and lakes are carved before surfaces are assigned by elevation and slope. Structures use flat-site selection for villages, followed by trees, watchtowers and ruins. Meshing uses 16×16 chunks, interior-face culling, vertex ambient occlusion and merged geometry; repeated plants use instancing.

| Source | Responsibility |
| --- | --- |
| [generator.js](js/generator.js) / [structures.js](js/structures.js) | Terrain and structures |
| [world.js](js/world.js) / [mesher.js](js/mesher.js) | Voxel storage and meshing |
| [scene.js](js/scene.js) / [main.js](js/main.js) | Rendering, camera, UI and sharing |
| [atlas.js](js/atlas.js) / [i18n.js](js/i18n.js) | Procedural textures and bilingual text |

## Under the cursor

The builder now walks the voxels along the pointer ray. It skips empty space outside the world and stops at the first visible face. Run the 512-ray comparison against Three.js triangle picking on the same seeded world with Node.js 22.15+.

```bash
node --test tests/*.test.js
node tests/picking.bench.mjs
```

To build the Windows x64 app, use Node.js 24 and run `node desktop/build.cjs`. Look in `desktop/dist/` for the portable folder.

## Scope and limits

Use a modern browser with WebGL, ES Modules and import-map support. Larger worlds need more memory and generation time, and frame rate depends on the device. Village counts depend on suitable sites. Flight uses a keyboard and Pointer Lock; orbiting is more suitable for touch devices. Worlds have finite boundaries. The local checkpoint stays in this browser.

## Contributors

- [LINYEANSHU](https://github.com/LINYEANSHU)

## License and third-party notices

[MIT](LICENSE) © 2026 LINYEANSHU.

`lib/three.module.min.js` and `lib/OrbitControls.js` come from [Three.js r160](https://github.com/mrdoob/three.js/tree/r160), under the MIT license, copyright the Three.js authors. The visual style is inspired by Minecraft. This project is unaffiliated with Mojang / Microsoft; textures are generated with Canvas and contain no game assets from them.
