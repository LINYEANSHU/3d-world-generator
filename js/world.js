// ============================================================
// world.js — 体素世界数据结构（列主序 Uint8Array，垂直访问连续）
// ============================================================
import { B, OPAQUE } from './blocks.js';

export class World {
  constructor(sx, sz, sy) {
    this.sx = sx;   // x 方向方块数
    this.sz = sz;   // z 方向方块数
    this.sy = sy;   // 高度
    this.data = new Uint8Array(sx * sz * sy);
    // 占用掩码：村庄/道路/树干等保护标记，防止植被覆盖
    this.flags = new Uint8Array(sx * sz);
  }

  idx(x, y, z) { return (x * this.sz + z) * this.sy + y; }

  // 越界规则：y<0 视为实心（避免渲染世界底面），
  // 水平越界与 y>=sy 视为空气（露出微缩世界的立体断面）
  get(x, y, z) {
    if (y < 0) return B.STONE;
    if (x < 0 || x >= this.sx || z < 0 || z >= this.sz || y >= this.sy) return B.AIR;
    return this.data[(x * this.sz + z) * this.sy + y];
  }

  set(x, y, z, id) {
    if (x < 0 || x >= this.sx || z < 0 || z >= this.sz || y < 0 || y >= this.sy) return;
    this.data[(x * this.sz + z) * this.sy + y] = id;
  }

  // 按穿过网格面的顺序前进（3D DDA），无需把鼠标射线与整片地形的三角面求交。
  // 和网格一样，水不拦截射线，底面不可见，玻璃间不生成内部面。
  pickVoxel(origin, direction) {
    const o = [origin.x, origin.y, origin.z];
    const d = [direction.x, direction.y, direction.z];
    const size = [this.sx, this.sy, this.sz];
    const step = [Math.sign(d[0]), Math.sign(d[1]), Math.sign(d[2])];
    let axis = -1, enter = 0, exit = Infinity;
    for (let i = 0; i < 3; i++) {
      if (!step[i]) {
        if (o[i] < 0 || o[i] >= size[i]) return null;
        continue;
      }
      const a = -o[i] / d[i], b = (size[i] - o[i]) / d[i];
      const near = Math.min(a, b);
      if (near >= enter) { enter = near; axis = i; }
      exit = Math.min(exit, Math.max(a, b));
    }
    if (enter >= exit || !Number.isFinite(exit)) return null;

    const cell = [0, 0, 0], next = [Infinity, Infinity, Infinity];
    const delta = [Infinity, Infinity, Infinity];
    for (let i = 0; i < 3; i++) {
      const p = o[i] + enter * d[i];
      // 恰在边界上时选射线即将进入的格子，钳位吸收浮点误差。
      const index = step[i] < 0 ? Math.ceil(p) - 1 : Math.floor(p);
      cell[i] = Math.max(0, Math.min(size[i] - 1, index));
      if (!step[i]) continue;
      next[i] = (cell[i] + (step[i] > 0 ? 1 : 0) - o[i]) / d[i];
      delta[i] = Math.abs(1 / d[i]);
      if (axis < 0 && p === cell[i] + (step[i] < 0 ? 1 : 0)) axis = i;
    }

    for (;;) {
      const [x, y, z] = cell;
      const block = this.data[(x * this.sz + z) * this.sy + y];
      if (axis >= 0 && block !== B.AIR && block !== B.WATER) {
        const nx = axis === 0 ? -step[0] : 0;
        const ny = axis === 1 ? -step[1] : 0;
        const nz = axis === 2 ? -step[2] : 0;
        const adjacent = this.get(x + nx, y + ny, z + nz);
        if (!OPAQUE[adjacent] && !(block === B.GLASS && adjacent === B.GLASS)) {
          return {
            hit: { x, y, z },
            place: { x: x + nx, y: y + ny, z: z + nz },
            normal: { x: nx, y: ny, z: nz },
          };
        }
      }
      const time = Math.min(next[0], next[1], next[2]);
      if (time >= exit) return null;
      // 穿过棱或顶点时同时跨轴，避免选到只擦边的方块。
      for (let i = 0; i < 3; i++) {
        if (next[i] !== time) continue;
        axis = i;
        cell[i] += step[i];
        if (cell[i] < 0 || cell[i] >= size[i]) return null;
        next[i] += delta[i];
      }
    }
  }

  // 列最高非空气方块高度（不含水）-1 表示空列
  columnTop(x, z) {
    if (x < 0 || x >= this.sx || z < 0 || z >= this.sz) return -1;
    const base = (x * this.sz + z) * this.sy;
    for (let y = this.sy - 1; y >= 0; y--) {
      const b = this.data[base + y];
      if (b !== B.AIR && b !== B.WATER) return y;
    }
    return -1;
  }

  flag(x, z, v) {
    if (x < 0 || x >= this.sx || z < 0 || z >= this.sz) return;
    this.flags[x * this.sz + z] = v;
  }
  getFlag(x, z) {
    if (x < 0 || x >= this.sx || z < 0 || z >= this.sz) return 0;
    return this.flags[x * this.sz + z];
  }

  // 世界数据校验和（用于验证相同 seed 可复现）
  checksum() {
    let h = 2166136261 >>> 0;
    const d = this.data;
    for (let i = 0; i < d.length; i++) {
      h ^= d[i];
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }
}
