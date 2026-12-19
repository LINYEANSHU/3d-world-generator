import { B } from './blocks.js';
import { WORLD_H } from './generator.js';

export const CHECKPOINT_KEY = 'block-world.checkpoint';
export const VALID_ATMOSPHERES = ['day', 'dawn', 'dusk', 'overcast', 'night'];

const range = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const vector = value => Array.isArray(value) && value.length === 3 &&
  value.every(component => range(component, -100000, 100000));

export function decodeCheckpoint(text) {
  const { version, params, view, edits } = JSON.parse(text) || {};
  if ((version !== 1 && version !== 2) || !params || !view ||
      typeof params.seedStr !== 'string' || !params.seedStr.trim() ||
      ![96, 128, 160, 192].includes(params.size) ||
      !range(params.mountainAmp, 0, 2) || !range(params.vegetation, 0, 2) ||
      !Number.isInteger(params.waterDelta) || !range(params.waterDelta, -3, 4) ||
      !Number.isInteger(params.villageCount) || !range(params.villageCount, 0, 3) ||
      !VALID_ATMOSPHERES.includes(view.atmosphere) ||
      typeof view.autoRotate !== 'boolean' ||
      !vector(view.position) || !vector(view.target) ||
      Math.hypot(...view.position.map((component, i) => component - view.target[i])) < 1 ||
      !Number.isSafeInteger(view.landmark) || view.landmark < -1) {
    throw new Error('Invalid world checkpoint');
  }
  if (version === 1) return { params, view };
  const limit = params.size * params.size * WORLD_H;
  const allowed = [B.AIR, B.STONE, B.PLANK, B.LEAVES_CHERRY, B.GLOW];
  if (!Array.isArray(edits) || edits.length > limit ||
      edits.some(edit => !Array.isArray(edit) || edit.length !== 2 ||
        !Number.isInteger(edit[0]) || edit[0] < 0 || edit[0] >= limit ||
        edit[0] % WORLD_H === 0 || !allowed.includes(edit[1]))) {
    throw new Error('Invalid voxel edits');
  }
  return { params, view, edits };
}

export function encodeCheckpoint(params, view, edits = []) {
  const text = JSON.stringify(edits.length ? { version: 2, params, view, edits } : { version: 1, params, view });
  decodeCheckpoint(text);
  return text;
}
