import { mix, smooth } from './timeline.mjs';

/**
 * Deterministic 32-bit integer hash mapped to [0, 1].
 * @param {number} x
 * @param {number} y
 * @param {number} seed
 * @returns {number}
 */
export function hash(x, y, seed = 0) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/**
 * Smooth 2D value noise in [0, 1].
 * @param {number} x
 * @param {number} y
 * @param {number} seed
 * @returns {number}
 */
export function field(x, y, seed = 0) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = smooth(x - i);
  const v = smooth(y - j);
  return mix(
    mix(hash(i, j, seed), hash(i + 1, j, seed), u),
    mix(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), u),
    v
  );
}

/**
 * 4-octave fractal Brownian noise in [0, 1].
 * @param {number} x
 * @param {number} z
 * @param {number} seed
 * @returns {number}
 */
export function fractal(x, z, seed = 0) {
  return (
    0.56 * field(x, z, seed) +
    0.28 * field(2.03 * x, 2.03 * z, seed + 18) +
    0.11 * field(4.12 * x, 4.12 * z, seed + 90) +
    0.05 * field(8.3 * x, 8.3 * z, seed + 162)
  );
}

/**
 * Fold a [0, 1] noise value into a sharp ridge peak in [0, 1].
 * @param {number} value
 * @returns {number}
 */
export const ridge = (value) => 1 - Math.abs(value * 2 - 1);

/**
 * Smoothstep remap from [start, end] to [0, 1].
 * Handles start === end safely by stepping at start.
 * @param {number} value
 * @param {number} start
 * @param {number} end
 * @returns {number}
 */
export const ramp = (value, start, end) => {
  if (end === start) return value >= start ? 1 : 0;
  return smooth((value - start) / (end - start));
};

/**
 * Deterministic seeded PRNG returning values in [0, 1].
 * @param {number} seed
 * @returns {() => number}
 */
export const randomFrom = (seed = 0) => {
  let index = 0;
  return () => hash(index++, seed, 793);
};
