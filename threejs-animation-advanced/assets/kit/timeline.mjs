export const DEFAULT_FPS = 30;
export const DEFAULT_WIDTH = 1080;
export const DEFAULT_HEIGHT = 1920;

/**
 * Clamp a number to [0, 1].
 * @param {number} x
 * @returns {number}
 */
export const clamp = (x) => Math.max(0, Math.min(1, x));

/**
 * Cubic smoothstep on [0, 1].
 * @param {number} x
 * @returns {number}
 */
export function smooth(x) {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
}

/**
 * Linear interpolation between a and b at factor t.
 * @param {number} a
 * @param {number} b
 * @param {number} t
 * @returns {number}
 */
export const mix = (a, b, t) => a + (b - a) * t;

/**
 * Gentle acceleration/deceleration curve retaining motion across the full shot.
 * @param {number} p Normalized progress in [0, 1].
 * @returns {number}
 */
export const shotProgress = (p) => mix(clamp(p), smooth(p), 0.66);

/**
 * Sample a deterministic integer frame on a finite timeline.
 * @param {number} index Frame index.
 * @param {number} [fps=30] Frames per second.
 * @param {number} [frames=150] Total frame count (last valid frame is frames - 1).
 * @returns {{ frame: number, time: number, progress: number }}
 */
export function frameSample(index, fps = DEFAULT_FPS, frames = 150) {
  if (!Number.isFinite(index)) throw new TypeError('Frame must be finite');
  if (!Number.isFinite(fps) || fps <= 0) throw new RangeError('fps must be positive');
  if (!Number.isFinite(frames) || frames < 1) throw new RangeError('frames must be >= 1');
  const total = Math.trunc(frames);
  const frame = Math.max(0, Math.min(total - 1, Math.trunc(index)));
  return {
    frame,
    time: frame / fps,
    progress: total > 1 ? frame / (total - 1) : 0,
  };
}

/**
 * Map a scene timestamp (seconds) into an eased [0, 1] progress for a beat window [startSec, endSec].
 * @param {number} time Current time in seconds.
 * @param {number} startSec Beat start time in seconds.
 * @param {number} endSec Beat end time in seconds.
 * @param {(t: number) => number} [ease=smooth] Easing function accepting [0, 1].
 * @returns {number}
 */
export function beatProgress(time, startSec, endSec, ease = smooth) {
  if (endSec <= startSec) return time >= startSec ? 1 : 0;
  return ease(clamp((time - startSec) / (endSec - startSec)));
}

/**
 * Component-wise linear interpolation between two numeric arrays (e.g. [x, y, z] camera points).
 * @param {number[]} a
 * @param {number[]} b
 * @param {number} p
 * @returns {number[]}
 */
export const glide = (a, b, p) => a.map((value, i) => mix(value, b[i], p));
