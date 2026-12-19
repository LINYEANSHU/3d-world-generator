// Run on Node 22.15+ with: node tests/picking.bench.mjs
// Exercise the actual Three.js triangle picker from f2c2cae and the current
// Viewer on an identical set of screen coordinates. No WebGL context required.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from '../lib/three.module.min.js';
import { generateTerrain } from '../js/generator.js';
import { decorateWorld } from '../js/structures.js';
import { seededRandom } from '../js/noise.js';

registerHooks({
  resolve(name, context, next) {
    if (name === 'three') return { url: new URL('../lib/three.module.min.js', import.meta.url).href, shortCircuit: true };
    return next(name, context);
  },
});
const { Viewer } = await import('../js/scene.js');
const { meshChunk, CHUNK } = await import('../js/mesher.js');
const params = { seedStr: '2026', size: 128, mountainAmp: 1, waterDelta: 0, vegetation: 1, villageCount: 2 };
const terra = generateTerrain(params);
decorateWorld(terra, params);
const viewer = Object.create(Viewer.prototype);
const rect = { left: 0, top: 0, width: 1280, height: 720 };
Object.assign(viewer, {
  _world: terra.world, _chunks: new Map(), worldGroup: new THREE.Group(),
  canvas: { getBoundingClientRect: () => rect },
  camera: new THREE.PerspectiveCamera(55, rect.width / rect.height, 0.5, 1500),
  _raycaster: new THREE.Raycaster(), _ndc: new THREE.Vector2(),
  solidMat: new THREE.MeshLambertMaterial(), waterMat: new THREE.MeshPhongMaterial(),
});
for (let x = 0; x < params.size / CHUNK; x++) {
  for (let z = 0; z < params.size / CHUNK; z++) {
    viewer.setChunk(x, z, meshChunk(terra.world, x, z, terra.seedHash));
  }
}
const solids = [...viewer._chunks.values()].map(c => c.solid).filter(Boolean);
viewer.camera.position.set(138.24, 73.88, 148.48);
viewer.camera.lookAt(64, 15, 64);
viewer.camera.updateMatrixWorld();

function triangles(x, y) {
  const { _ndc, _raycaster, camera, canvas } = viewer;
  const r = canvas.getBoundingClientRect();
  _ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
  _raycaster.setFromCamera(_ndc, camera);
  const [first] = _raycaster.intersectObjects(solids, false);
  if (!first) return null;
  const { point, face: { normal: n } } = first;
  const cell = s => ({
    x: Math.floor(point.x + s * n.x),
    y: Math.floor(point.y + s * n.y),
    z: Math.floor(point.z + s * n.z),
  });
  return { hit: cell(-0.01), place: cell(0.01), normal: { x: n.x || 0, y: n.y || 0, z: n.z || 0 } };
}

const random = seededRandom('2026', 'pointer');
const points = Array.from({ length: 512 }, () => [random() * rect.width, random() * rect.height]);
const direct = viewer.pickVoxel.bind(viewer);
const expected = points.map(([x,y]) => triangles(x, y));
assert.deepEqual(points.map(([x,y]) => direct(x, y)), expected);
function measure(pick) {
  const times = [];
  for (let i = 0; i < 7; i++) {
    const start = performance.now();
    let hits = 0;
    for (const [x, y] of points) if (pick(x, y)) hits++;
    times.push(performance.now() - start);
    assert.equal(hits, expected.filter(Boolean).length);
  }
  return times.sort((a, b) => a - b)[3];
}
const oldMs = measure(triangles), newMs = measure(direct);
console.log({ samples: points.length, hits: expected.filter(Boolean).length, oldMs, newMs, ratio: oldMs / newMs });
