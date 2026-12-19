[English](README.md) · **简体中文** · [MIT](LICENSE) · [CI](https://github.com/LINYEANSHU/3d-world-generator/actions/workflows/ci.yml)

[![3D 世界生成器，三张游戏实景分别取自破晓、白天和星夜](assets/readme/seed-atlas.jpg)](https://linyeanshu.github.io/3d-world-generator/)

**你想在哪个世界住下？** 点开下面一处风景，沿河飞一段，再给两岸搭一座木桥。整个世界都在浏览器本地生成。

[**01 樱花溪谷**](https://linyeanshu.github.io/3d-world-generator/#seed=sakura-2026&amp=0.9&water=0&veg=1.8&vill=2&size=128&atmo=dawn) · [**02 碧海群岛**](https://linyeanshu.github.io/3d-world-generator/#seed=azure-isles&amp=1.1&water=3&veg=1.2&vill=1&size=128&atmo=day) · [**03 星夜雪巅**](https://linyeanshu.github.io/3d-world-generator/#seed=cosmos-12&amp=1.8&water=0&veg=1&vill=2&size=128&atmo=night)

## 在河边留一盏灯

1. 选「碧海群岛」，拖动旋转视角，滚轮拉近。找不到方向时按 `N` 跳到下一处地标。
2. 按 `4` 选择木板，点击方块的侧面向河对岸延伸。按 `2` 挖掉多余的方块，再按 `6` 在桥头放一块萤石。
3. 在天空氛围里切换到「星河静夜」，按 `P` 导出 PNG 明信片。生成下一个世界之前记得点「保存世界」。

**保存和分享各有什么用？** 本机只有一个存档位，会记住你的建造改动、视角和天空。分享链接能还原原始地形和天空，想展示自己搭的桥可以发明信片。

**电脑较慢时**，先选 96 格的世界，再勾选「轻量渲染」。它关闭阴影，将绘制像素限制在约 100 万以内，保留所有方块。浏览器仍需支持 WebGL。

## 本地启动

克隆仓库，在项目目录启动静态服务器（需要 Python 3）：

```bash
git clone https://github.com/LINYEANSHU/3d-world-generator.git
cd 3d-world-generator
python -m http.server 8137 --bind 127.0.0.1
```

打开 **http://127.0.0.1:8137**。Windows 也可以双击 `start.bat`，脚本会依次寻找 Python、`py` 或 Node.js 的 `npx`。

页面使用 ES Modules 与 import map，需要通过 HTTP 访问。Three.js 和控制器已随仓库附带，使用 Python 启动时无需下载运行时资源。

**Windows x64** · [下载 v1.0.0](https://github.com/LINYEANSHU/3d-world-generator/releases/download/windows-v1.0.0/3d-world-generator-windows-x64.zip)。完整解压后运行 `3D World Generator.exe`。体验最新的建造和存档功能请使用源码版。

<details>
<summary>查看桌面和手机操作界面</summary>

![Desktop](assets/readme/current-desktop.png)

<img src="assets/readme/current-mobile.png" width="360" alt="手机控制面板">

</details>

## 操作与参数

| 操作 | 方式 |
| --- | --- |
| 生成 / 随机种子 | 输入后按回车或点「生成世界」 / 骰子按钮 |
| 复制种子 / 参数链接 | 种子旁的剪贴板 / 链接按钮 |
| 飞行 | `F` 或飞行按钮；`WASD` 移动，`Space` / `Shift` 升降，`Esc` 退出 |
| 自动环绕 / 天空 / 语言 | 面板复选框 / 下拉框 / 语言按钮 |
| 巡览 | 点击「下一处地标」依次聚焦村庄、了望塔和遗迹 |
| 保存 / 恢复世界 | 本地单个存档保留生成参数、建造改动、天空、视角和当前地标 |

| 参数 | 可选范围 | 默认值 |
| --- | --- | --- |
| 地形起伏 | 0–2，步长 0.1 | 1.0 |
| 水位偏移 | −3–4，步长 1 | 0 |
| 植被密度 | 0–2，步长 0.1 | 1.0 |
| 村庄目标数量 | 0–3 | 2 |
| 世界边长 | 96 / 128 / 160 / 192 方块 | 128 |

## 生成方式

`种子 → 噪声高度场 → 河湖与地表 → 植被和建筑 → 分块网格 → Three.js`

高度场结合 fBm 与山脊噪声，河湖雕刻后按高度和坡度分配地表。结构生成器为村庄寻找平坦位置，再放置树木、了望塔与遗迹。16×16 区块进行内部面剔除、顶点 AO 和网格合并，花草等重复物体使用实例化绘制。

| 源码 | 职责 |
| --- | --- |
| [generator.js](js/generator.js) / [structures.js](js/structures.js) | 地形与结构生成 |
| [world.js](js/world.js) / [mesher.js](js/mesher.js) | 体素存储与网格化 |
| [scene.js](js/scene.js) / [main.js](js/main.js) | 渲染、相机、界面与分享 |
| [atlas.js](js/atlas.js) / [i18n.js](js/i18n.js) | 程序化纹理与双语文案 |

## 鼠标指向了哪一块？

建造工具沿鼠标射线逐格查找第一个可见面，跳过世界边界以外的空间。用 Node.js 22.15 及以上版本运行下面的测试，可以在同一片地形上对比 512 条射线和旧版三角形拾取的结果与耗时。

```bash
node --test tests/*.test.js
node tests/picking.bench.mjs
```

在 Windows x64 上用 Node.js 24 运行 `node desktop/build.cjs`，可在 `desktop/dist/` 找到便携版。

## 适用范围

现代浏览器需要支持 WebGL、ES Modules 与 import map。世界大小会影响内存、生成时间和帧率；村庄数量取决于可用选址。飞行使用键盘与 Pointer Lock，触屏设备更适合环绕观察。世界有固定边界，存档保存在当前浏览器中。

## 贡献者

- [LINYEANSHU](https://github.com/LINYEANSHU)

## 许可证与第三方说明

[MIT](LICENSE) © 2026 LINYEANSHU。

`lib/three.module.min.js` 与 `lib/OrbitControls.js` 来自 [Three.js r160](https://github.com/mrdoob/three.js/tree/r160)，采用 MIT 许可证，版权归 Three.js 作者。视觉风格受 Minecraft 启发；项目与 Mojang / Microsoft 无关，纹理由 Canvas 生成，不含其游戏素材。
