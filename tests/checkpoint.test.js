import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as checkpoint from '../js/checkpoint.js';
import { B } from '../js/blocks.js';
import { WORLD_H } from '../js/generator.js';

const params = { seedStr: '雪山 & 2026', size: 128, mountainAmp: 1.5, waterDelta: -2, vegetation: 0.8, villageCount: 3 };
const view = { atmosphere: 'dusk', autoRotate: false, position: [24, 35, 36], target: [8, 20, 18], landmark: 1 };

test('world checkpoint round-trips the exact rendered seed and viewpoint', () => {
  const encoded = checkpoint.encodeCheckpoint(params, view);
  assert.deepEqual(checkpoint.decodeCheckpoint(encoded), { params, view });
});

test('world checkpoint persists dawn and night atmospheres and rejects unknown ones', () => {
  for (const atmosphere of ['dawn', 'night']) {
    const atmoView = { ...view, atmosphere };
    const encoded = checkpoint.encodeCheckpoint(params, atmoView);
    assert.deepEqual(checkpoint.decodeCheckpoint(encoded), { params, view: atmoView });
  }
  assert.throws(() => checkpoint.encodeCheckpoint(params, { ...view, atmosphere: 'eclipse' }));
});

test('malformed or incompatible checkpoints fail before replacing a world', () => {
  assert.throws(() => checkpoint.decodeCheckpoint('{'));
  const encoded = checkpoint.encodeCheckpoint(params, view);
  const corrupt = JSON.parse(encoded);
  corrupt.view.position = corrupt.view.target;
  assert.throws(() => checkpoint.decodeCheckpoint(JSON.stringify(corrupt)));
  corrupt.version = 99;
  assert.throws(() => checkpoint.decodeCheckpoint(JSON.stringify(corrupt)));
});

test('sculpted saves preserve removals and placements while untouched saves stay at v1', () => {
  const edits = [[1, B.AIR], [params.size * params.size * WORLD_H - 1, B.GLOW]];
  const text = checkpoint.encodeCheckpoint(params, view, edits);
  assert.deepEqual(checkpoint.decodeCheckpoint(text), { params, view, edits });
  assert.equal(JSON.parse(checkpoint.encodeCheckpoint(params, view, [])).version, 1);
});

test('reject invalid, out-of-bounds or bedrock edits before regeneration', () => {
  for (const edits of [null, [[1]], [[-1, B.AIR]], [[WORLD_H, B.AIR]], [[1.5, B.AIR]],
    [[params.size * params.size * WORLD_H + 1, B.PLANK]], [[2, 200]], [[3, B.TALLGRASS]]]) {
    assert.throws(() => checkpoint.decodeCheckpoint(JSON.stringify({ version: 2, params, view, edits })));
  }
});
