<div align="center">

# 3D World Generator · 方块世界生成器

**零构建程序化 3D 体素世界沙盒、实时建造工具与明信片引擎 — 纯浏览器即开即玩 + Windows 便携版**

[![在线试玩](https://img.shields.io/badge/在线试玩-浏览器直接打开-2ea043?style=for-the-badge&logo=googlechrome&logoColor=white)](https://linyeanshu.github.io/3d-world-generator/)
[![Windows v1.1.0](https://img.shields.io/badge/Windows_x64-v1.1.0_便携版-0078d4?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/LINYEANSHU/3d-world-generator/releases/tag/windows-v1.1.0)
[![CI](https://img.shields.io/github/actions/workflow/status/LINYEANSHU/3d-world-generator/ci.yml?branch=main&style=for-the-badge&label=CI)](https://github.com/LINYEANSHU/3d-world-generator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b?style=for-the-badge)](LICENSE)

[English](README.md) · **简体中文** · [版本发布](https://github.com/LINYEANSHU/3d-world-generator/releases) · [下载 Windows x64 v1.1.0](https://github.com/LINYEANSHU/3d-world-generator/releases/download/windows-v1.1.0/3d-world-generator-windows-x64.zip)

<br />

<a href="https://linyeanshu.github.io/3d-world-generator/">
  <img src="assets/readme/seed-atlas.jpg" alt="3D 世界生成器实景展示：破晓樱花溪谷、正午碧海群岛与星夜雪巅" width="100%" />
</a>

<br />

**[▶ 01 樱花溪谷（破晓）](https://linyeanshu.github.io/3d-world-generator/#seed=sakura-2026&amp=0.9&water=0&veg=1.8&vill=2&size=128&atmo=dawn)** &nbsp;·&nbsp; **[▶ 02 碧海群岛（正午）](https://linyeanshu.github.io/3d-world-generator/#seed=azure-isles&amp=1.1&water=3&veg=1.2&vill=1&size=128&atmo=day)** &nbsp;·&nbsp; **[▶ 03 星夜雪巅（星夜）](https://linyeanshu.github.io/3d-world-generator/#seed=cosmos-12&amp=1.8&water=0&veg=1&vill=2&size=128&atmo=night)**

</div>

---

> [!TIP]
> **`v1.1.0` 更新亮点：** 全新体素 DDA 射线步进拾取加速、实时方块雕刻建造与本地世界存档、三套精选昼夜地貌预设、星夜光影与 `P` 键明信片导出、地标巡览、轻量渲染模式，以及同步更新的 **Windows x64 `v1.1.0` 便携桌面版**。

## ✨ 核心亮点

| 特性 | 实际体验 |
| --- | --- |
| **确定性种子世界** | 输入任意字符或数字，即可复现山脉、河湖、森林、村庄、了望塔与遗迹；所有地形参数与天空氛围均可一键生成分享链接。 |
| **实时体素建造与雕刻** | 沿鼠标射线逐格遍历体素（跳过世界外部空域），精准命中第一个可见方块面，随手搭木桥、挖方块、点亮萤石。 |
| **昼夜氛围与明信片** | 随时切换清爽白昼、破晓暖光与星河静夜，按 `P` 键一键导出干净的 PNG 风景明信片。 |
| **本地存档与地标巡览** | 本机存档完整保存你的建造改动、地形参数、天空、视角与当前地标；按 `N` 键一键跳转村庄、了望塔与遗迹。 |
| **零构建纯前端架构** | 仓库内置 Three.js r160 与 OrbitControls，Canvas 实时程序化生成全部方块纹理，无需打包、无需额外下载运行时依赖。 |
| **轻量模式 + 桌面便携版** | 低配笔记本可开启「轻量渲染」（限制像素至约 100 万并关闭阴影，不减少方块），也可直接解压运行 Windows x64 `v1.1.0` 桌面版。 |

---

## 🚀 60 秒上手体验

1. 打开 **[碧海群岛](https://linyeanshu.github.io/3d-world-generator/#seed=azure-isles&amp=1.1&water=3&veg=1.2&vill=1&size=128&atmo=day)**，鼠标拖动环绕、滚轮拉近；找不到方向时按 `N` 跳到下一处地标。
2. 按 `4` 切换木板，点击方块侧面向河对岸搭一座木桥；按 `2` 挖掉多余方块，按 `6` 在桥头点亮一块萤石。
3. 在天空氛围菜单切换到「星河静夜」，按 `P` 导出 PNG 明信片；生成新世界前记得点「保存世界」留住你的作品。

---

## 📦 快速开始

### 方式一：下载 Windows x64 便携版（`v1.1.0`）

1. 下载 **[3d-world-generator-windows-x64.zip（`windows-v1.1.0`）](https://github.com/LINYEANSHU/3d-world-generator/releases/download/windows-v1.1.0/3d-world-generator-windows-x64.zip)**。
2. 完整解压文件夹，双击运行 **`3D World Generator.exe`** 即可。

### 方式二：浏览器本地运行

```bash
git clone https://github.com/LINYEANSHU/3d-world-generator.git
cd 3d-world-generator
python -m http.server 8137 --bind 127.0.0.1
```

打开 **http://127.0.0.1:8137**。Windows 也可以直接双击 `start.bat`（自动检测 `python`、`py` 或 Node.js `npx`）。页面使用 ES Modules 与 import map，需通过 HTTP 访问。

---

## 🎮 操作与生成参数

| 操作 | 方式 |
| --- | --- |
| 生成 / 随机种子 | 回车或点「生成世界」 / 骰子按钮 |
| 复制种子 / 分享链接 | 种子输入框旁的剪贴板 / 链接按钮 |
| 建造与雕刻 | 数字键选择方块（`2` 挖掘、`4` 木板、`6` 萤石等）+ 点击方块面 |
| 自由飞行 | `F` 或飞行按钮（`WASD` 移动、`Space` / `Shift` 升降、`Esc` 退出） |
| 地标巡览 | `N` 或「下一处地标」依次聚焦村庄、了望塔与遗迹 |
| 导出明信片 | `P` 键保存 PNG 截图 |
| 保存 / 恢复世界 | 本地存档保留生成参数、建造改动、天空、视角与当前地标 |

| 参数 | 可选范围 | 默认值 |
| --- | --- | --- |
| 地形起伏 | `0` – `2`（步长 `0.1`） | `1.0` |
| 水位偏移 | `-3` – `4`（步长 `1`） | `0` |
| 植被密度 | `0` – `2`（步长 `0.1`） | `1.0` |
| 村庄目标数量 | `0` – `3` | `2` |
| 世界边长 | `96` / `128` / `160` / `192` 方块 | `128` |

---

## 🧱 生成管线与代码结构

```text
种子 ──▶ fBm + 山脊噪声高度场 ──▶ 河湖雕刻与地表分层 ──▶ 村庄 / 了望塔 / 遗迹
                                                                    │
        Three.js WebGL 场景 ◀── 16×16 剔除网格 + 顶点 AO + 实例化植被 ◀──┘
```

- **地形与结构**（[js/generator.js](js/generator.js)、[js/structures.js](js/structures.js)）：融合 fBm 与山脊噪声，先雕刻河湖再按高度和坡度分配地表，自动为村庄寻找平缓选址并布置树木、了望塔与遗迹。
- **体素存储与网格化**（[js/world.js](js/world.js)、[js/mesher.js](js/mesher.js)）：16×16 区块存储，支持内部面剔除、顶点环境光遮蔽（AO）、静态网格合并与植被实例化绘制。
- **渲染、射线拾取与存档**（[js/scene.js](js/scene.js)、[js/main.js](js/main.js)、[js/checkpoint.js](js/checkpoint.js)）：体素 DDA 射线拾取、昼夜光影预设、URL Hash 状态同步与校验型本地存档。
- **程序化纹理与双语**（[js/atlas.js](js/atlas.js)、[js/i18n.js](js/i18n.js)）：纯 Canvas 动态绘制方块图集与完整中英双语界面。

---

## 🧪 测试、基准对比与桌面端构建

使用 Node.js 22.15+ 运行单元测试，以及 512 条射线体素拾取 vs Three.js 三角形拾取性能基准：

```bash
node --test tests/*.test.js
node tests/picking.bench.mjs
```

使用 Node.js 24+ 构建 Windows x64 便携版（产物输出至 `desktop/dist/`）：

```bash
node desktop/build.cjs
```

---

## 🖼️ 界面预览

<details>
<summary>展开查看浏览器桌面端、Windows 桌面版与移动端界面</summary>

<br />

**浏览器桌面端**

![浏览器桌面界面](assets/readme/current-desktop.png)

**Windows x64 便携桌面版**

![Windows 桌面应用](assets/readme/windows-desktop.webp)

**移动端控制面板**

<img src="assets/readme/current-mobile.png" width="360" alt="手机控制面板" />

</details>

---

## 📋 适用范围与说明

- 需要支持 **WebGL**、**ES Modules** 与 **import map** 的现代浏览器。
- 较大尺寸（`160` / `192`）会增加内存与生成耗时，低配设备建议开启「轻量渲染」。
- 自由飞行需键盘与 Pointer Lock 支持，触屏设备更适合环绕浏览。
- 本地存档保存在当前浏览器存储中；分享链接用于还原原始地形与天空，展示自定义建筑推荐使用明信片导出。

---

## 贡献者

- [LINYEANSHU](https://github.com/LINYEANSHU)

## 许可证与第三方说明

[MIT](LICENSE) © 2026 LINYEANSHU。

`lib/three.module.min.js` 与 `lib/OrbitControls.js` 来自 [Three.js r160](https://github.com/mrdoob/three.js/tree/r160)（MIT 许可证，版权归 Three.js 作者）。视觉风格受 Minecraft 启发；项目与 Mojang / Microsoft 无关，所有纹理均由 HTML5 Canvas 程序化生成，不含任何外部游戏素材。
