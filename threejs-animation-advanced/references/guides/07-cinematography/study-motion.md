[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Easing lanes, trauma decay and shot selection

**Guide 07** · Corrected PDF 61–64 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_07_cinematography.mjs` · lines 195–398. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Companion reading**  
[Movement motives, arc length, paths, aim and roll](movement.md) · [Camera shake, trauma decay, speed and collision checks](shake.md) · [Cuts, dissolves, camera switching and shot boundaries](cuts.md)

**Names in this excerpt**  
`EASE_FNS`, `validateLanes`, `compileEaseLanes`, `fbm`, `evaluateTraumaAtFrame`, `makeShake`, `resolveShot`

---

````js
// ---------------------------------------------------------------------------
// 3. Native GSAP-Free Easing Lane Compiler (Guide 07 §4.2)
// ---------------------------------------------------------------------------

export const EASE_FNS = {
  none: (u) => u,
  linear: (u) => u,
  'power1.in': (u) => u * u,
  'power1.out': (u) => 1 - (1 - u) ** 2,
  'power1.inOut': (u) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2),
  'power2.in': (u) => u ** 3,
  'power2.out': (u) => 1 - (1 - u) ** 3,
  'power2.inOut': (u) => (u < 0.5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3),
  'power3.in': (u) => u ** 4,
  'power3.out': (u) => 1 - (1 - u) ** 4,
  'power3.inOut': (u) => (u < 0.5 ? 8 * u ** 4 : 1 - 8 * (1 - u) ** 4),
  'power4.in': (u) => u ** 5,
  'power4.out': (u) => 1 - (1 - u) ** 5,
  'power4.inOut': (u) => (u < 0.5 ? 16 * u ** 5 : 1 - 16 * (1 - u) ** 5),
  'sine.in': (u) => 1 - Math.cos((u * Math.PI) / 2),
  'sine.out': (u) => Math.sin((u * Math.PI) / 2),
  'sine.inOut': (u) => 0.5 - 0.5 * Math.cos(u * Math.PI),
  'expo.in': (u) => (u ? 2 ** (10 * u - 10) : 0),
  'expo.out': (u) => (u === 1 ? 1 : 1 - 2 ** (-10 * u)),
  'expo.inOut': (u) =>
    u === 0 || u === 1
      ? u
      : u < 0.5
        ? 2 ** (20 * u - 10) / 2
        : (2 - 2 ** (-20 * u + 10)) / 2,
};

export function validateLanes(lanes) {
  if (!Array.isArray(lanes) || lanes.length === 0) throw new Error('empty lanes');
  const ids = new Set();
  for (const { id, keys } of lanes) {
    if (
      typeof id !== 'string' ||
      !id ||
      ids.has(id) ||
      !Array.isArray(keys) ||
      keys.length < 2 ||
      keys[0].f !== 0
    ) {
      throw new Error(`invalid lane: ${id}`);
    }
    ids.add(id);
    keys.forEach((k, i) => {
      if (
        !Number.isSafeInteger(k.f) ||
        k.f < 0 ||
        !Number.isFinite(k.v) ||
        (i && k.f <= keys[i - 1].f)
      ) {
        throw new Error(`invalid key in lane ${id} at index ${i}`);
      }
      if (k.ease !== undefined && !(k.ease in EASE_FNS)) {
        throw new Error(`unregistered deterministic ease: ${k.ease}`);
      }
    });
  }
}

export function compileEaseLanes(source) {
  validateLanes(source);
  const lanes = source.map((l) => ({
    id: l.id,
    keys: l.keys.map((k) => ({ ...k, ease: EASE_FNS[k.ease ?? 'none'] })),
  }));
  return function sample(frame) {
    if (!Number.isSafeInteger(frame) || frame < 0) {
      throw new Error('invalid frame clock: ' + frame);
    }
    const out = Object.create(null);
    for (const { id, keys } of lanes) {
      let v = keys[0].v;
      if (frame >= keys[keys.length - 1].f) {
        v = keys[keys.length - 1].v;
      } else if (frame > 0) {
        let lo = 1;
        let hi = keys.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (keys[mid].f < frame) lo = mid + 1;
          else hi = mid;
        }
        const b = keys[lo];
        const a = keys[lo - 1];
        const u = (frame - a.f) / (b.f - a.f);
        v = frame === b.f ? b.v : a.v + (b.v - a.v) * b.ease(u);
      }
      out[id] = v;
    }
    return out;
  };
}

// ---------------------------------------------------------------------------
// 4. Deterministic Trauma Shake (Corrected Event-by-Event Decay)
// ---------------------------------------------------------------------------

function hash3(i, j, k, seed) {
  let h = (i * 374761393 + j * 668265263 + k * 2147483647) ^ (seed * 1274126177);
  h = (h ^ (h >>> 13)) * 1274126177;
  return (((h ^ (h >>> 16)) >>> 0) / 4294967295) * 2 - 1;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x, y, z, seed) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  const fx = smooth(x - i);
  const fy = smooth(y - j);
  const fz = smooth(z - k);
  const n = (a, b, c) => hash3(i + a, j + b, k + c, seed);
  const lerp = (a, b, t) => a + (b - a) * t;
  return lerp(
    lerp(lerp(n(0, 0, 0), n(1, 0, 0), fx), lerp(n(0, 1, 0), n(1, 1, 0), fx), fy),
    lerp(lerp(n(0, 0, 1), n(1, 0, 1), fx), lerp(n(0, 1, 1), n(1, 1, 1), fx), fy),
    fz
  );
}

export function fbm(x, y, z, seed, octaves = 3) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let o = 0; o < octaves; o++) {
    v += valueNoise(x * freq, y * freq, z * freq, seed + o * 101) * amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return v;
}

/**
 * Evaluate deterministic trauma at `frame` by stepping event-by-event with clamping in [0, 1].
 * Fixes Guide 07 §4.4 bug where decay was double-counted and negative values bled across events.
 */
export function evaluateTraumaAtFrame(frame, traumaEvents = [], decayPerSec = 0.5, fps = 30) {
  const sorted = [...traumaEvents].sort((a, b) => a.frame - b.frame);
  let trauma = 0;
  let prevFrame = 0;
  for (const e of sorted) {
    if (e.frame > frame) break;
    trauma = Math.max(0, trauma - decayPerSec * ((e.frame - prevFrame) / fps));
    trauma = Math.min(1, trauma + e.add);
    prevFrame = e.frame;
  }
  trauma = Math.max(0, trauma - decayPerSec * ((frame - prevFrame) / fps));
  return trauma;
}

export function makeShake({
  seed = 1,
  freq = 1.6,
  decayPerSec = 0.5,
  posAmpM = 0.045,
  rotAmpDeg = 0.9,
  fps = 30,
  traumaEvents = [],
} = {}) {
  const sorted = [...traumaEvents].sort((a, b) => a.frame - b.frame);
  return function evaluateShake(frame) {
    const trauma = evaluateTraumaAtFrame(frame, sorted, decayPerSec, fps);
    const amount = trauma * trauma;
    const t = frame / fps;
    const posOffset = [
      fbm(t * freq, 0.5, 0.5, seed) * amount * posAmpM,
      fbm(t * freq, 7.5, 2.5, seed + 1) * amount * posAmpM,
      fbm(t * freq, 3.5, 9.5, seed + 2) * amount * posAmpM,
    ];
    const rotOffsetDeg = [
      fbm(t * freq, 5.5, 1.5, seed + 3) * amount * rotAmpDeg,
      fbm(t * freq, 8.5, 4.5, seed + 4) * amount * rotAmpDeg,
      fbm(t * freq, 2.5, 6.5, seed + 5) * amount * rotAmpDeg,
    ];
    return { trauma, amount, posOffset, rotOffsetDeg };
  };
}

// ---------------------------------------------------------------------------
// 5. Half-Open Shot Resolver (Guide 07 §4.7)
// ---------------------------------------------------------------------------

export function resolveShot(shots, frame) {
  if (!Number.isSafeInteger(frame) || frame < 0) {
    throw new Error('bad frame: ' + frame);
  }
  const shot = shots.find((s) => frame >= s.start && frame < s.end);
  if (!shot) {
    const last = shots[shots.length - 1];
    if (last && frame === last.end) {
      throw new Error(`frame === last.end (exclusive): ${frame}; frameCount is ${last.end}`);
    }
    throw new Error('no shot owns frame ' + frame);
  }
  return { shot, local: frame - shot.start };
}

````
