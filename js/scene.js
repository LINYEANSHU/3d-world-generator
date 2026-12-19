// ============================================================
// scene.js — 渲染器 / 场景 / 光照阴影 / 天空云朵 / 相机控制 / 飞行模式
// ============================================================
import * as THREE from 'three';
import { OrbitControls } from '../lib/OrbitControls.js';
import { buildCrossGeometry } from './mesher.js';
import { PLANTS } from './blocks.js';
import { seededRandom } from './noise.js';

const SUN_DIR = new THREE.Vector3(0.52, 0.72, 0.34).normalize();
const ORBIT_MAX_POLAR = Math.PI * 0.495;

// 天空氛围预设：day 与初始状态逐字段相同（默认零变化）
// · dawn：金辉破晓——东升低角度暖阳 + 柔粉晨霞 + 长阴影
// · dusk：暖阳黄昏——西落低角度金阳 + 暖橙地平线 + 暮蓝天顶
// · overcast：烟雨迷蒙——青灰天空 + 弱漫射 + 浓近雾
// · night：星河静夜——深邃星穹 + 程序化闪烁星点 + 清冷月光与夜雾
const ATMOSPHERES = {
  day: {
    sunDir: [0.52, 0.72, 0.34],
    zenith: 0x3f86d2, horizon: 0xd8eaf8, below: 0x647486, sunGlow: 0xfff0c4,
    sun: 0xfff1d8, sunIntensity: 2.6,
    hemiSky: 0xcfe4ff, hemiGround: 0x9c8a6c, hemiIntensity: 1.05,
    fog: 0xd8eaf8, exposure: 1.18,
    stars: 0.0, cloudColor: 0xffffff, cloudOpacity: 0.85,
  },
  dawn: {
    sunDir: [0.88, 0.25, -0.40],
    zenith: 0x3b588c, horizon: 0xf7c38d, below: 0x5c4952, sunGlow: 0xffe09e,
    sun: 0xffc67d, sunIntensity: 2.35,
    hemiSky: 0xf2c9a8, hemiGround: 0x705e56, hemiIntensity: 0.92,
    fog: 0xf0c194, exposure: 1.12,
    stars: 0.14, cloudColor: 0xffdfbe, cloudOpacity: 0.82,
  },
  dusk: {
    sunDir: [-0.84, 0.26, 0.48],
    zenith: 0x2f4a78, horizon: 0xf0b080, below: 0x50424e, sunGlow: 0xffd9a8,
    sun: 0xffb877, sunIntensity: 2.2,
    hemiSky: 0xd9b494, hemiGround: 0x6e5c50, hemiIntensity: 0.95,
    fog: 0xf0b080, exposure: 1.08,
    stars: 0.22, cloudColor: 0xf6c5a0, cloudOpacity: 0.80,
  },
  overcast: {
    sunDir: [0.32, 0.88, 0.28],
    zenith: 0x8296a8, horizon: 0xd4dde2, below: 0x707a84, sunGlow: 0xf0f4f8,
    sun: 0xe8edf2, sunIntensity: 1.15,
    hemiSky: 0xc8d4de, hemiGround: 0x807a72, hemiIntensity: 1.2,
    fog: 0xd4dde2, exposure: 1.0,
    stars: 0.0, cloudColor: 0xdce4ea, cloudOpacity: 0.90,
  },
  night: {
    sunDir: [-0.46, 0.54, -0.68],
    zenith: 0x060b1b, horizon: 0x162642, below: 0x0a101d, sunGlow: 0xc8deff,
    sun: 0x9ec0f2, sunIntensity: 1.25,
    hemiSky: 0x3b5888, hemiGround: 0x1b2434, hemiIntensity: 0.72,
    fog: 0x162642, exposure: 1.04,
    stars: 1.0, cloudColor: 0x2e4160, cloudOpacity: 0.52,
  },
};

export class Viewer {
  constructor(canvas, atlasTex, waterTex, lightweight = false) {
    this.canvas = canvas;
    this.atlasTex = atlasTex;
    this.waterTex = waterTex;

    // ---------- 渲染器 ----------
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.lightweight = lightweight;
    this._resizeRenderer();
    this.renderer.shadowMap.enabled = !lightweight;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // 静态世界：阴影只在世界生成后渲染一次
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    // ---------- 场景与相机 ----------
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xd8eaf8, 150, 460);
    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.5, 1500);
    this.camera.position.set(180, 120, 180);

    // ---------- 天空（渐变 + 太阳/月光晕 + 程序化星空，跟随相机） ----------
    this._sunDir = SUN_DIR.clone();
    this._atmoName = 'day';
    this._worldSize = 128;
    this._worldCenter = new THREE.Vector3(64, 10, 64);

    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(0x3f86d2) },
        uHorizon: { value: new THREE.Color(0xd8eaf8) },
        uBelow: { value: new THREE.Color(0x647486) },
        uSunDir: { value: SUN_DIR.clone() },
        uSunColor: { value: new THREE.Color(0xfff0c4) },
        uStars: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      vertexShader: /* glsl */`
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position.z = gl_Position.w; // 推到远平面
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vDir;
        uniform vec3 uZenith, uHorizon, uBelow, uSunColor, uSunDir;
        uniform float uStars, uTime;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float starLayer(vec3 d, float scale, float threshold, float time) {
          vec3 p = d * scale;
          vec3 id = floor(p);
          vec3 f = fract(p) - 0.5;
          float h1 = hash31(id);
          if (h1 < threshold) return 0.0;
          float h2 = hash31(id + 17.13);
          float h3 = hash31(id + 41.79);
          vec3 off = (vec3(h1, h2, h3) - 0.5) * 0.5;
          float dist = length(f - off);
          float twinkle = 0.68 + 0.32 * sin(time * (1.6 + h2 * 3.4) + h3 * 42.0);
          return smoothstep(0.18, 0.02, dist) * twinkle * (0.65 + 0.65 * h2);
        }

        void main() {
          vec3 d = normalize(vDir);
          vec3 col = mix(uHorizon, uZenith, pow(clamp(d.y, 0.0, 1.0), 0.62));
          col = mix(col, uBelow, clamp(-d.y * 2.6, 0.0, 1.0));
          float s = clamp(dot(d, normalize(uSunDir)), 0.0, 1.0);
          float discPow = mix(240.0, 380.0, uStars);
          float haloPow = mix(7.0, 14.0, uStars);
          col += uSunColor * (pow(s, discPow) * 1.25 + pow(s, haloPow) * 0.15);

          if (uStars > 0.01 && d.y > 0.02) {
            float elev = smoothstep(0.03, 0.36, d.y);
            float nearMoon = 1.0 - smoothstep(0.95, 0.996, s);
            float st1 = starLayer(d, 120.0, 0.86, uTime);
            float st2 = starLayer(d, 210.0, 0.90, uTime * 0.85) * 0.65;
            float tintH = hash31(floor(d * 120.0) + 73.1);
            vec3 starCol = mix(vec3(0.76, 0.86, 1.0), vec3(1.0, 0.93, 0.78), tintH);
            col += starCol * (st1 + st2) * elev * nearMoon * uStars * 1.35;
          }
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), this.skyMat);
    this.sky.renderOrder = -1;
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);

    // ---------- 光照 ----------
    this.hemi = new THREE.HemisphereLight(0xcfe4ff, 0x9c8a6c, 1.05);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff1d8, 2.6);
    this.sun.castShadow = true;
    const shadowSize = Math.min(2048, this.renderer.capabilities.maxTextureSize);
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.camera.near = 20;
    this.sun.shadow.camera.far = 700;
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // ---------- 材质 ----------
    this.solidMat = new THREE.MeshLambertMaterial({
      map: atlasTex, vertexColors: true, alphaTest: 0.5,
    });
    this.plantMat = new THREE.MeshLambertMaterial({
      map: atlasTex, alphaTest: 0.5, side: THREE.DoubleSide,
      vertexColors: true, // 配合十字几何的 color(全1) 属性，使 instanceColor 生效
    });
    this.waterMat = new THREE.MeshPhongMaterial({
      map: waterTex, transparent: true, opacity: 0.72, depthWrite: false,
      shininess: 130, specular: new THREE.Color(0x9dbede),
    });
    this._waterShader = null;
    const self = this;
    this.waterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float aWave;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.y += aWave * ( sin( uTime * 1.7 + position.x * 0.9 + position.z * 0.7 ) * 0.05 - 0.028 );`);
      self._waterShader = shader;
    };

    // ---------- 世界容器与区块索引 ----------
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this._chunks = new Map();
    this._world = null;
    this._autoChunkSeq = 0;
    this.clouds = null;

    // ---------- 体素编辑射线与悬停线框 ----------
    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    const hoverGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.015, 1.015, 1.015));
    this._hoverMat = new THREE.LineBasicMaterial({
      color: 0x416b40, transparent: true, opacity: 0.92, depthTest: true,
    });
    this._hoverBox = new THREE.LineSegments(hoverGeo, this._hoverMat);
    this._hoverBox.visible = false;
    this._hoverBox.renderOrder = 5;
    this.scene.add(this._hoverBox);

    // ---------- 控制器 ----------
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 420;
    this.controls.maxPolarAngle = ORBIT_MAX_POLAR;
    this.controls.autoRotateSpeed = 0.55;

    // ---------- 相机平滑插值 ----------
    this._camTween = null;
    this._cancelTween = () => { this._camTween = null; };
    this.controls.addEventListener('start', this._cancelTween);
    this.canvas.addEventListener('pointerdown', this._cancelTween);
    this.canvas.addEventListener('wheel', this._cancelTween, { passive: true });

    // ---------- 飞行模式 ----------
    this.fly = { on: false, yaw: 0, pitch: 0, vel: new THREE.Vector3(), keys: {} };
    this.onFlyChange = null;
    this._bindFly();

    // ---------- 事件 ----------
    this._onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this._resizeRenderer();
    };
    window.addEventListener('resize', this._onResize);

    // ---------- 主循环 ----------
    this._clock = new THREE.Clock();
    this.onStats = null;
    this._frames = 0;
    this._statTime = 0;
    this._running = true;
    this._lastRafAt = performance.now();
    this._lastFrameAt = performance.now();
    this._rafId = 0;
    this._timerId = 0;
    this._loop = this._loop.bind(this);
    this._scheduleNext();
    // 看门狗：rAF 失联（窗口被遮挡）时接管帧调度，先取消旧定时器避免并发循环叠加
    this._watchdog = setInterval(() => {
      if (!this._running || document.hidden) return;
      if (performance.now() - this._lastFrameAt > 500) {
        this._lastRafAt = 0; // 强制走定时器分支
        if (this._rafId) { cancelAnimationFrame(this._rafId); this._rafId = 0; }
        if (this._timerId) { clearTimeout(this._timerId); this._timerId = 0; }
        this._loop();
      }
    }, 400);
  }

  _resizeRenderer() {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    // 轻量模式下限制实际绘制像素，CSS 尺寸与鼠标拾取坐标不变。
    const cap = this.lightweight ? Math.min(1, Math.sqrt(1_000_000 / (w * h))) : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    this.renderer.setSize(w, h);
  }

  setLightweight(on) {
    if (on === this.lightweight) return;
    this.lightweight = on;
    this._resizeRenderer();
    this.renderer.shadowMap.enabled = !on;
    for (const mat of [this.solidMat, this.plantMat, this.waterMat]) mat.needsUpdate = true;
    if (on && this.sun.shadow.map) {
      this.sun.shadow.map.dispose();
      this.sun.shadow.map = null;
    }
    this.refreshShadow();
  }

  // ============ 世界尺寸变化：雾/阴影范围/相机距离 ============
  setWorldSize(size, center, world) {
    this._world = world;
    this._worldSize = size;
    this._worldCenter.copy(center);

    const d = size * 0.84;
    const sc = this.sun.shadow.camera;
    sc.left = -d; sc.right = d; sc.top = d; sc.bottom = -d;
    sc.far = Math.max(700, size * 4 + 260);
    sc.updateProjectionMatrix();

    this.scene.fog.near = size * 1.15;
    this.scene.fog.far = size * 3.4;
    this.controls.maxDistance = size * 3.2;

    this.buildClouds(size);
    this._updateSunPosition();
  }

  _updateSunPosition() {
    this.sun.position.copy(this._worldCenter).addScaledVector(this._sunDir, this._worldSize * 1.35 + 40);
    this.sun.target.position.copy(this._worldCenter);
    this.sun.target.updateMatrixWorld();
    this._shadowDirty = true;
    this.refreshShadow();
  }

  buildClouds(size) {
    if (this.clouds) {
      this.scene.remove(this.clouds);
      this.clouds.dispose();
      this.clouds.geometry.dispose();
      this.clouds.material.dispose();
      this.clouds = null;
    }
    const rand = seededRandom('clouds', 'global');
    const items = [];
    const nCluster = Math.round(size / 4.5);
    const spread = size * 2.4;
    for (let i = 0; i < nCluster; i++) {
      const cx = (rand() - 0.5) * spread;
      const cz = (rand() - 0.5) * spread;
      const cy = size * 0.52 + 26 + rand() * 10;
      const puffs = 2 + ((rand() * 4) | 0);
      for (let p = 0; p < puffs; p++) {
        items.push({
          x: cx + (rand() - 0.5) * 14,
          y: cy + (rand() - 0.5) * 2,
          z: cz + (rand() - 0.5) * 10,
          sx: 7 + rand() * 11,
          sy: 1.6 + rand() * 1.2,
          sz: 5 + rand() * 8,
        });
      }
    }
    const atmo = ATMOSPHERES[this._atmoName] || ATMOSPHERES.day;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshLambertMaterial({
      color: atmo.cloudColor, transparent: true, opacity: atmo.cloudOpacity, depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    items.forEach((c, i) => {
      m.compose(new THREE.Vector3(c.x, c.y, c.z), q, new THREE.Vector3(c.sx, c.sy, c.sz));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    this.clouds = mesh;
    this.scene.add(mesh); // 云不随世界重建，挂在场景上
  }

  // ============ 世界网格构建 ============
  clearWorld() {
    const kill = [];
    this.worldGroup.traverse((o) => { if (o.isMesh || o.isInstancedMesh) kill.push(o); });
    for (const o of kill) {
      if (o.isInstancedMesh) o.dispose();
      o.geometry.dispose();
      o.parent.remove(o);
    }
    this._chunks.clear();
    this._world = null;
    this._autoChunkSeq = 0;
    this.setHoverBox(null);
  }

  setChunk(cx, cz, chunkData) {
    const key = `${cx},${cz}`;
    const prev = this._chunks.get(key);
    if (prev) {
      if (prev.solid) {
        prev.solid.geometry.dispose();
        this.worldGroup.remove(prev.solid);
      }
      if (prev.water) {
        prev.water.geometry.dispose();
        this.worldGroup.remove(prev.water);
      }
    }

    let solidMesh = null;
    const solid = geomFromBuf(chunkData.solid, false);
    if (solid) {
      solidMesh = new THREE.Mesh(solid, this.solidMat);
      solidMesh.castShadow = true;
      solidMesh.receiveShadow = true;
      solidMesh.userData = { isSolidChunk: true, cx, cz };
      this.worldGroup.add(solidMesh);
    }

    let waterMesh = null;
    const water = geomFromBuf(chunkData.water, true);
    if (water) {
      waterMesh = new THREE.Mesh(water, this.waterMat);
      waterMesh.receiveShadow = true;
      waterMesh.renderOrder = 1;
      waterMesh.userData = { isWaterChunk: true, cx, cz };
      this.worldGroup.add(waterMesh);
    }

    if (solidMesh || waterMesh) {
      this._chunks.set(key, { solid: solidMesh, water: waterMesh });
    } else {
      this._chunks.delete(key);
    }
  }

  addChunk(chunkData, cx, cz) {
    if (cx === undefined || cz === undefined) {
      this.setChunk(`auto_${this._autoChunkSeq++}`, 0, chunkData);
    } else {
      this.setChunk(cx, cz, chunkData);
    }
  }

  // ============ 体素射线拾取与悬停预览 ============
  pickVoxel(clientX, clientY) {
    if (!this._world) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this._ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this._raycaster.setFromCamera(this._ndc, this.camera);
    const { origin, direction } = this._raycaster.ray;
    return this._world.pickVoxel(origin, direction);
  }

  setHoverBox(pos, mode = 'place') {
    if (!pos) {
      this._hoverBox.visible = false;
      return;
    }
    this._hoverBox.position.set(pos.x + 0.5, pos.y + 0.5, pos.z + 0.5);
    this._hoverMat.color.setHex(mode === 'break' ? 0xd9534f : 0x6ec96b);
    this._hoverBox.visible = true;
  }

  // ============ 截图（立即渲染一帧，无须开启 preserveDrawingBuffer） ============
  captureDataURL() {
    const prevHover = this._hoverBox.visible;
    this._hoverBox.visible = false;
    this.renderer.render(this.scene, this.camera);
    const url = this.canvas.toDataURL('image/png');
    this._hoverBox.visible = prevHover;
    return url;
  }

  addPlants(plants) {
    for (const [id, list] of plants) {
      const def = PLANTS[id];
      if (!def || !list.length) continue;
      const geo = buildCrossGeometry(def.tile, def.h);
      const mat = this.plantMat;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const up = new THREE.Vector3(0, 1, 0);
      const col = new THREE.Color();
      const tint = def.tint !== undefined ? def.tint : 1;
      list.forEach((p, i) => {
        q.setFromAxisAngle(up, p.rot * Math.PI / 2);
        m.compose(
          new THREE.Vector3(p.x + 0.5, p.y, p.z + 0.5), q,
          new THREE.Vector3(1, 1, 1),
        );
        im.setMatrixAt(i, m);
        const t = (0.9 + ((i * 37) % 16) / 16 * 0.16) * tint;
        col.setRGB(t, t, t);
        im.setColorAt(i, col);
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.receiveShadow = true;
      this.worldGroup.add(im);
    }
  }

  // 世界生成完毕：更新一次静态阴影
  refreshShadow() {
    this.renderer.shadowMap.needsUpdate = true;
  }

  focusOn(x, y, z, size, opts = {}) {
    const { smooth = false, duration = 600 } = opts;
    this.controls.maxPolarAngle = ORBIT_MAX_POLAR;
    const endTarget = new THREE.Vector3(x, y, z);
    const endPos = new THREE.Vector3(
      x + size * 0.58,
      y + size * 0.46,
      z + size * 0.66,
    );
    const reduceMotion = typeof window !== 'undefined' && window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (smooth && !reduceMotion) {
      this._camTween = {
        startPos: this.camera.position.clone(),
        endPos,
        startTarget: this.controls.target.clone(),
        endTarget,
        startAt: performance.now(),
        duration,
      };
      return;
    }
    this._camTween = null;
    this.controls.target.copy(endTarget);
    this.camera.position.copy(endPos);
    this.controls.update();
  }

  setAutoRotate(v) { this.controls.autoRotate = v; }

  restoreOrbit(position, target) {
    this._camTween = null;
    this.toggleFly(false);
    this.controls.autoRotate = false;
    const damping = this.controls.enableDamping;
    this.controls.enableDamping = false;
    this.controls.update(); // Discard momentum from the prior viewpoint.
    this.controls.target.fromArray(target);
    this.camera.position.fromArray(position);
    // A saved flight view can look higher than the regular orbit limit.
    const vertical = position[1] - target[1];
    const horizontal = Math.hypot(position[0] - target[0], position[2] - target[2]);
    const polar = Math.atan2(horizontal, vertical);
    this.controls.maxPolarAngle = Math.max(ORBIT_MAX_POLAR, Math.min(Math.PI, polar + 1e-10));
    this.controls.update();
    this.controls.enableDamping = damping;
  }

  // ============ 天空氛围预设（同步更新太阳角度与阴影贴图） ============
  setAtmosphere(name) {
    const key = ATMOSPHERES[name] ? name : 'day';
    const a = ATMOSPHERES[key];
    this._atmoName = key;
    this._sunDir.set(a.sunDir[0], a.sunDir[1], a.sunDir[2]).normalize();
    this.skyMat.uniforms.uSunDir.value.copy(this._sunDir);
    this.skyMat.uniforms.uStars.value = a.stars;
    this.skyMat.uniforms.uZenith.value.setHex(a.zenith);
    this.skyMat.uniforms.uHorizon.value.setHex(a.horizon);
    this.skyMat.uniforms.uBelow.value.setHex(a.below);
    this.skyMat.uniforms.uSunColor.value.setHex(a.sunGlow);
    this.sun.color.setHex(a.sun);
    this.sun.intensity = a.sunIntensity;
    this.hemi.color.setHex(a.hemiSky);
    this.hemi.groundColor.setHex(a.hemiGround);
    this.hemi.intensity = a.hemiIntensity;
    this.scene.fog.color.setHex(a.fog);
    this.renderer.toneMappingExposure = a.exposure;
    if (this.clouds) {
      this.clouds.material.color.setHex(a.cloudColor);
      this.clouds.material.opacity = a.cloudOpacity;
    }
    this._updateSunPosition();
  }

  // ============ 飞行模式 ============
  _bindFly() {
    const canvas = this.canvas;
    const fly = this.fly;

    // 具名句柄：dispose() 时可成对移除，避免泄漏
    this._onPointerLockChange = () => {
      if (!document.pointerLockElement && fly.on) {
        this.toggleFly(false);
      }
    };
    this._onMouseMove = (e) => {
      if (!fly.on || !document.pointerLockElement) return;
      fly.yaw -= e.movementX * 0.0023;
      fly.pitch -= e.movementY * 0.0023;
      fly.pitch = Math.max(-1.55, Math.min(1.55, fly.pitch));
    };
    this._onKeyDown = (e) => {
      const el = document.activeElement;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (el && el.closest('input, select, textarea, button, [contenteditable="true"]'))) return;
      if (e.code === 'Space' && fly.on) e.preventDefault();
      fly.keys[e.code] = true;
      if (e.code === 'KeyF') this.toggleFly(!fly.on);
    };
    this._onKeyUp = (e) => { fly.keys[e.code] = false; };
    this._onBlur = () => { fly.keys = {}; };

    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    document.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  toggleFly(on) {
    const fly = this.fly;
    if (on === fly.on) return;
    if (on) this._camTween = null;
    fly.on = on;
    if (on) {
      this.controls.enabled = false;
      const e = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
      fly.yaw = e.y; fly.pitch = e.x;
      fly.vel.set(0, 0, 0);
      if (typeof this.canvas.requestPointerLock === 'function') {
        try {
          const p = this.canvas.requestPointerLock();
          if (p && typeof p.catch === 'function') {
            p.catch(() => { if (this.fly.on) this.toggleFly(false); });
          }
        } catch {
          this.toggleFly(false);
          return;
        }
      } else {
        this.toggleFly(false);
        return;
      }
    } else {
      this.controls.enabled = true;
      this.controls.maxPolarAngle = ORBIT_MAX_POLAR;
      if (document.pointerLockElement) document.exitPointerLock();
      // 把轨道目标移到视线前方，衔接自然
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      this.controls.target.copy(this.camera.position).addScaledVector(fwd, 14);
    }
    if (this.onFlyChange) this.onFlyChange(on);
  }

  _updateFly(dt) {
    const fly = this.fly;
    const k = fly.keys;
    const fwdAmt = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0);
    const rightAmt = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    const upAmt = (k.Space ? 1 : 0) - ((k.ShiftLeft || k.ShiftRight) ? 1 : 0);

    const speed = 17;
    const dir = new THREE.Vector3();
    if (fwdAmt || rightAmt || upAmt) {
      const sinY = Math.sin(fly.yaw), cosY = Math.cos(fly.yaw);
      const cosP = Math.cos(fly.pitch);
      dir.set(
        -sinY * fwdAmt * cosP + cosY * rightAmt,
        Math.sin(fly.pitch) * fwdAmt + upAmt,
        -cosY * fwdAmt * cosP - sinY * rightAmt,
      ).normalize().multiplyScalar(speed);
    }
    fly.vel.lerp(dir, Math.min(1, dt * 9));
    this.camera.position.addScaledVector(fly.vel, dt);
    this.camera.position.y = Math.max(0.6, this.camera.position.y);

    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(fly.pitch, fly.yaw, 0, 'YXZ'));
    this.camera.quaternion.copy(q);
  }

  // ============ 主循环 ============
  // rAF 因窗口不可见被节流时，自动退化为定时器驱动，保证渲染与生成流程不卡死
  _scheduleNext() {
    if (!this._running) return;
    if (this._rafId || this._timerId) return;
    const rafHealthy = (performance.now() - this._lastRafAt) < 600;
    if (rafHealthy) {
      this._rafId = requestAnimationFrame(() => {
        this._rafId = 0;
        this._lastRafAt = performance.now();
        this._loop();
      });
    } else {
      this._timerId = setTimeout(() => {
        this._timerId = 0;
        this._loop();
      }, 16);
      requestAnimationFrame(() => { this._lastRafAt = performance.now(); }); // 探测 rAF 恢复
    }
  }

  _loop() {
    if (!this._running) return;
    this._lastFrameAt = performance.now();
    this._scheduleNext();
    const dt = Math.min(this._clock.getDelta(), 0.05);
    if (document.hidden) return;
    const t = this._clock.elapsedTime;

    if (this.fly.on) {
      this._updateFly(dt);
    } else if (this._camTween) {
      const tw = this._camTween;
      const u = Math.min(1, (performance.now() - tw.startAt) / tw.duration);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      this.camera.position.lerpVectors(tw.startPos, tw.endPos, ease);
      this.controls.target.lerpVectors(tw.startTarget, tw.endTarget, ease);
      const damping = this.controls.enableDamping;
      this.controls.enableDamping = false;
      this.controls.update();
      this.controls.enableDamping = damping;
      if (u >= 1) this._camTween = null;
    } else {
      this.controls.update();
      if (this.controls.maxPolarAngle > ORBIT_MAX_POLAR && this.controls.getPolarAngle() <= ORBIT_MAX_POLAR) {
        this.controls.maxPolarAngle = ORBIT_MAX_POLAR;
      }
    }

    // 星空闪烁与水面动画
    this.skyMat.uniforms.uTime.value = t;
    if (this._waterShader) this._waterShader.uniforms.uTime.value = t;
    this.waterTex.offset.set((t * 0.006) % 1, (t * 0.004) % 1);

    // 云漂移
    if (this.clouds) {
      this.clouds.position.x = ((t * 1.1) % 240) - 120;
      this.clouds.position.z = Math.sin(t * 0.02) * 10;
    }

    this.sky.position.copy(this.camera.position);

    if (this._shadowDirty) {
      this.renderer.shadowMap.needsUpdate = true;
      this._shadowDirty = false;
    }

    this.renderer.render(this.scene, this.camera);

    // 统计
    this._frames++;
    this._statTime += dt;
    if (this._statTime >= 0.5 && this.onStats) {
      const info = this.renderer.info.render;
      this.onStats({
        fps: Math.round(this._frames / this._statTime),
        calls: info.calls,
        tris: info.triangles,
      });
      this._frames = 0;
      this._statTime = 0;
    }
  }

  dispose() {
    this._running = false;
    clearInterval(this._watchdog);
    if (this._rafId) { cancelAnimationFrame(this._rafId); this._rafId = 0; }
    if (this._timerId) { clearTimeout(this._timerId); this._timerId = 0; }
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    document.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('blur', this._onBlur);
    window.removeEventListener('keyup', this._onKeyUp);
    this.controls.removeEventListener('start', this._cancelTween);
    this.canvas.removeEventListener('pointerdown', this._cancelTween);
    this.canvas.removeEventListener('wheel', this._cancelTween);
    this.controls.dispose();
    this.clearWorld();
    this.scene.remove(this._hoverBox);
    this._hoverBox.geometry.dispose();
    this._hoverMat.dispose();
    if (this.clouds) {
      this.scene.remove(this.clouds);
      this.clouds.dispose();
      this.clouds.geometry.dispose();
      this.clouds.material.dispose();
      this.clouds = null;
    }
    this.sky.geometry.dispose();
    this.sun.shadow.dispose();
    this.skyMat.dispose();
    this.solidMat.dispose();
    this.plantMat.dispose();
    this.waterMat.dispose();
    this.atlasTex.dispose();
    this.waterTex.dispose();
    this.renderer.dispose();
  }
}

function geomFromBuf(buf, hasWave) {
  if (!buf.idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
  if (hasWave) g.setAttribute('aWave', new THREE.Float32BufferAttribute(buf.wave, 1));
  g.setIndex(buf.idx);
  g.computeBoundingSphere();
  return g;
}
