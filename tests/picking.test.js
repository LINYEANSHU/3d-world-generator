import assert from 'node:assert/strict';
import { test } from 'node:test';
import { B } from '../js/blocks.js';
import { World } from '../js/world.js';

const v = (x, y, z) => ({ x, y, z });

test('enter each face from outside the world and return the adjacent placement cell', () => {
  const world = new World(7, 6, 5);
  world.set(2, 3, 4, B.STONE);
  for (const [x, y, z] of [[1,0,0], [-1,0,0], [0,1,0], [0,-1,0], [0,0,1], [0,0,-1]]) {
    const origin = v(2.5 + 20 * x, 3.5 + 20 * y, 4.5 + 20 * z);
    assert.deepEqual(world.pickVoxel(origin, v(-x, -y, -z)), {
      hit: v(2, 3, 4), place: v(2 + x, 3 + y, 4 + z), normal: v(x, y, z),
    });
  }
});

test('water and removed blocks are transparent to picking, glass is selectable', () => {
  const world = new World(32, 3, 4);
  const ray = () => world.pickVoxel(v(22.5, 1.5, 2.5), v(-1, 0, 0));
  world.set(19, 1, 2, B.WATER);
  world.set(16, 1, 2, B.GLASS);
  world.set(15, 1, 2, B.PLANK);
  assert.equal(ray().hit.x, 16);
  world.set(16, 1, 2, B.AIR);
  assert.equal(ray().hit.x, 15);
  world.set(15, 1, 2, B.AIR);
  assert.equal(ray(), null);
});

test('handle exact boundaries, diagonal grazes and rays with no visible surface', () => {
  const world = new World(4, 4, 4);
  world.set(3, 1, 2, B.GLOW);
  world.set(2, 1, 1, B.STONE);
  world.set(1, 0, 1, B.STONE);
  assert.deepEqual(world.pickVoxel(v(4, 1, 2), v(-1, 0, 0)).hit, v(3, 1, 2));
  assert.equal(world.pickVoxel(v(0, 1.5, 0), v(1, 0, 1)), null);
  assert.equal(world.pickVoxel(v(1.5, -1, 1.5), v(0, 1, 0)), null);
  assert.equal(world.pickVoxel(v(2.5, 1.5, 1.5), v(0, 0, 0)), null);
  assert.equal(world.pickVoxel(v(4, 1.5, 1.5), v(0, 0, 1)), null);
  assert.equal(world.pickVoxel(v(-2, 1.5, 1.5), v(-1, 0, 0)), null);
});
