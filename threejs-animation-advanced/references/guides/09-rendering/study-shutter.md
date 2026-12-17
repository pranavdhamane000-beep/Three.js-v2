[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Stratified exposure and shutter timing

**Guide 09** · Corrected PDF 64–66 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_09_temporal_rendering.mjs` · lines 239–352. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Companion reading**  
[Exposure, shutter phase, stratified sampling and aliasing](shutter.md) · [Linear HDR accumulation, transparency and subframe evaluation](accumulation.md) · [Display transforms, readback, video encoding, memory and reset](capture.md) · [Frame queue, capture and minimal blur example](pipeline-listing.md)

**Names in this excerpt**  
`exposureSeconds`, `shutterWindow`, `makeShutterRng`, `normalizedWeights`, `shutterSampleTimes`, `spokeAliasingAudit`

---

````js
// ---------------------------------------------------------------------------
// 2. Shutter Mathematics & Deterministic Stratified Sampling
// ---------------------------------------------------------------------------

export function exposureSeconds({ fps, angle = 180 }) {
  if (!Number.isFinite(fps) || fps <= 0) throw new Error('fps must be positive');
  if (!Number.isFinite(angle) || angle <= 0 || angle > 720) {
    throw new Error('angle must be in (0, 720] degrees');
  }
  return (angle / 360) / fps;
}

export function shutterWindow(f, { fps, angle = 180, phase = 0 }) {
  const T = exposureSeconds({ fps, angle });
  const tf = f / fps;
  const open = tf + phase / fps - T / 2;
  return { open, close: open + T, T, tf };
}

function mix32(a, b) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export function makeShutterRng(seed, frame, streamId = 0) {
  let a = mix32(mix32(seed, frame), streamId);
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizedWeights(K, windowType = 'box') {
  if (!Number.isInteger(K) || K < 1) throw new Error('K must be a positive integer');
  if (windowType === 'box') return Array(K).fill(1 / K);
  if (windowType === 'raised-cosine') {
    const raw = [];
    let sum = 0;
    for (let k = 0; k < K; k++) {
      const u = (k + 0.5) / K;
      const w = 0.5 * (1 - Math.cos(2 * Math.PI * u));
      raw.push(w);
      sum += w;
    }
    return raw.map(w => w / sum);
  }
  throw new Error(`Unsupported windowType: ${windowType}`);
}

/**
 * Generate K stratified sample times and normalized weights, with optional shot-interval clipping.
 * If clipRange = [shotStartSec, shotEndSec) is provided, strata outside the shot are dropped
 * and surviving weights are renormalized to sum to 1 (never averaging across a hard cut).
 */
export function shutterSampleTimes(f, {
  fps,
  angle = 180,
  phase = 0,
  K = 8,
  jitter = true,
  rng = null,
  windowType = 'box',
  clipRange = null,
  loopDurationSec = null,
}) {
  if (!Number.isInteger(K) || K < 1) throw new Error('K must be a positive integer');
  if (jitter && !rng) throw new Error('jitter requires a seeded rng stream');
  const { open, T } = shutterWindow(f, { fps, angle, phase });
  const baseWeights = normalizedWeights(K, windowType);
  const times = [];
  const weights = [];

  for (let k = 0; k < K; k++) {
    const u = jitter ? rng() : 0.5;
    let t = open + ((k + u) / K) * T;
    if (loopDurationSec !== null && loopDurationSec > 0) {
      t = ((t % loopDurationSec) + loopDurationSec) % loopDurationSec;
    }
    if (clipRange && (t < clipRange[0] || t >= clipRange[1])) {
      continue;
    }
    times.push(t);
    weights.push(baseWeights[k]);
  }

  if (times.length === 0) {
    // Fallback to clamped frame center if entire window fell outside clipRange
    const clamped = Math.min(Math.max(f / fps, clipRange[0]), clipRange[1] - 1e-9);
    return { times: [clamped], weights: [1] };
  }

  const wSum = weights.reduce((acc, v) => acc + v, 0);
  return {
    times,
    weights: weights.map(w => w / wSum),
  };
}

export function spokeAliasingAudit({ spokes, revPerSec, fps }) {
  const spokePassHz = spokes * revPerSec;
  const nyquistHz = fps / 2;
  const degPerFrame = (revPerSec * 360) / fps;
  return {
    spokePassHz,
    nyquistHz,
    aliases: spokePassHz > nyquistHz,
    degPerFrame,
  };
}

````
