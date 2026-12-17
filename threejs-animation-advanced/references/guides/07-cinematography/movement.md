[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Movement motives, arc length, paths, aim and roll

**Guide 07** · Corrected PDF 14–16 · Original pages 16–19 · [Page map](../coverage.md)

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Easing lanes, trauma decay and shot selection](study-motion.md)

**Original diagrams**  
[Figure 4.1 on p. 19](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=19)

**Related topics**  
[07 · shake](shake.md) · [09 · velocity](../09-rendering/velocity.md) · [09 · shutter](../09-rendering/shutter.md)

---

## Chapter 4 Camera Motion, Transitions and Shake

Static cameras stage; moving cameras speak. This chapter turns movement vocabulary into deterministic mathematics: the taxonomy of moves and the narrative motives that pick between them (4.1), arc-length path parameterization and a dependency-free easing compiler (4.2), aim and roll control (4.3), seeded trauma shake (4.4), speed, collision and visibility control (4.5), frame-exact cuts, dissolves and multi-camera switching (4.6), shot boundaries and seekable camera changes (4.7), and the lane/shot compiler adapted from the source listings with full attribution (4.8).

### 4.1 The movement taxonomy and its motives

Every camera move is a sentence with a verb; the table below pairs the classical moves with what they communicate and their deterministic implementation. Sources: movement definitions follow the standard practitioner taxonomy \[44\]; the motive column is the widely taught convention - treat it as a strong default to be overridden by the beat analysis, not as physics.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 14 -->

#### Original Guide Page 17

| Move | What changes | Conventional motive | Implementation notes |
| --- | --- | --- | --- |
| Pan / tilt | Aim rotates about camera axis | Reveal, follow gaze, connect subjects | Animate aim point on an arc; keep radius; ease inOut; never tween Euler angles directly (G02 B.7 &#124; att. p.16) |
| Dolly in / out | Position along view axis | Realization, tension (in); isolation (out) | Animate distance to subject along the aim ray; fovY constant unless dollying a zoom |
| Truck / pedesta l | Position sideways / vertically | Parallax of a row; level change | Animate position on a line parallel to subject plane; keep aim fixed or track subject |
| Arc / orbit | Position on circle around subject | Show 3D form, ceremony, unease | Tween unwrapped azimuth + radius + height, compute xz by sin/cos, then lookAt (G02 B.7) |
| Crane / jib | Position + aim large vertical sweep | Establish, elevate, exit with scale | Animate height and aim together; beware Frenet roll - use fixed up (4.3) |
| Follow | Position lags subject | Companionship, pursuit | Aim at subject anchor; smooth follow with exponential damping in preview only - offline uses keyframed targetPath (4.3) |
| Rack focus | Focus distance, not pose | Redirect attention within a locked frame | Animate focus uniform (Section 3.2, Guide 09 handles the pass); 8-16 frame ramps |
| Handheld | Small noisy pose offsets | Unease, documentary realism | Seeded trauma shake (4.4); amount 0.15-0.3, never zero-mean-per-frame jitter |
| Zoom (fovY) | Focal length only | Tension without parallax (or dolly-zoom combos) | Animate fovYDeg + updateProjectionMat rix per frame; re-solve distance for matched framing (3.3) |

Table 4.1 - Camera moves: what changes, what it says, how to build it deterministically

### 4.2 Paths, arc-length parameterization and native easing

A camera path is a three.js CatmullRomCurve3 through authored waypoints (curveType "centripetal" default avoids overshoot; "chordal" and "catmullrom" with tension 0.5 are the alternatives \[8\]). Sampling it by the polynomial parameter t gives non-constant speed - the camera hurries through tight bends. curve.getPointAt(u) reparameterizes by arc length: u in \[0, 1\] is interpreted through an internal cumulative-length table (arcLengthDivisions, default 200; raise it for long paths), so equal u steps are equal metres \[7\]. The standard recipe: author keys in frames, map frame to eased progress u = ease((frame - f0) / span), sample position with getPointAt(u). Speed changes are then authored purely as easing choices - a "settle" is ease-out on u, not a bent curve.

The source listings bind eased lanes through GSAP (optional third-party; free for all uses since 3.13, 2025

\[38\]). This volume prefers a native JavaScript compiler with the same data contract so the core pipeline has zero dependencies; the GSAP adapter remains in Section 4.8 as an optional authoring convenience with its own runtime gate. The native module below implements the whitelisted ease families (named exactly as GSAP names them for descriptor compatibility: power1-4 = quad..quint per the GSAP naming table \[38\], sine, expo, linear/none), validates lanes exactly as G02 B.5 does (unique ids, two or more keys, first key at frame 0, strictly increasing integer frames, finite values), and samples with binary search + the same math oracle: value = a + (b - a) · ease(u) with u = (frame - a.f)/(b.f - a.f) and the ease belonging to the destination key (G02 B.5 | att. p.14).

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 15 -->

#### Original Guide Page 18

easing-lanes.mjs (native GSAP-free lane compiler; adapted from G02 B.5/advanced-gsap.mjs | att. pp.14, 29-30;

````js
// Data contract (identical to the source listing):
//   lane = { id: string, keys: [{ f: int, v: number, ease?: string }] }
// Validation: unique ids; >= 2 keys; keys[0].f === 0; strictly increasing
// integer frames; finite values; ease is a whitelisted NAME (no functions).
const EASE_FNS = {
  'none': u => u, 'linear': u => u,
  'power1.in': u => u * u, 'power1.out': u => 1 - (1 - u) ** 2,
  'power1.inOut': u => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2),
  'power2.in': u => u ** 3, 'power2.out': u => 1 - (1 - u) ** 3,
  'power2.inOut': u => (u < 0.5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3),
  'power3.in': u => u ** 4, 'power3.out': u => 1 - (1 - u) ** 4,
  'power3.inOut': u => (u < 0.5 ? 8 * u ** 4 : 1 - 8 * (1 - u) ** 4),
  'power4.in': u => u ** 5, 'power4.out': u => 1 - (1 - u) ** 5,
  'power4.inOut': u => (u < 0.5 ? 16 * u ** 5 : 1 - 16 * (1 - u) ** 5),
  'sine.in': u => 1 - Math.cos((u * Math.PI) / 2),
  'sine.out': u => Math.sin((u * Math.PI) / 2),
  'sine.inOut': u => 0.5 - 0.5 * Math.cos(u * Math.PI),
  'expo.in': u => (u ? 2 ** (10 * u - 10) : 0),
  'expo.out': u => (u === 1 ? 1 : 1 - 2 ** (-10 * u)),
  'expo.inOut': u => (u === 0 || u === 1 ? u
      : u < 0.5 ? 2 ** (20 * u - 10) / 2 : (2 - 2 ** (-20 * u + 10)) / 2),
};
export function validateLanes(lanes) {
  if (!Array.isArray(lanes) || lanes.length === 0) throw Error('empty lanes');
  const ids = new Set();
  for (const { id, keys } of lanes) {
    if (typeof id !== 'string' || !id || ids.has(id) || !Array.isArray(keys)
        || keys.length < 2 || keys[0].f !== 0) throw Error('invalid lane');
    ids.add(id);
    keys.forEach((k, i) => {
      if (!Number.isSafeInteger(k.f) || k.f < 0 || !Number.isFinite(k.v)
          || (i && k.f <= keys[i - 1].f)) throw Error('invalid key');
      if (k.ease !== undefined && !(k.ease in EASE_FNS))
        throw Error('unregistered deterministic ease: ' + k.ease);
    });
  }
}
export function compileEaseLanes(source) {
  validateLanes(source);
  const lanes = source.map(l => ({ id: l.id,
      keys: l.keys.map(k => ({ ...k, ease: EASE_FNS[k.ease ?? 'none'] })) }));
  return function sample(frame) {
    if (!Number.isSafeInteger(frame) || frame < 0)
      throw Error('invalid frame clock');
    const out = Object.create(null);
    for (const { id, keys } of lanes) {
      let v = keys[0].v;
      if (frame >= keys[keys.length - 1].f) v = keys[keys.length - 1].v;
      else if (frame > 0) {
        let lo = 1, hi = keys.length - 1;          // first key with f >= frame
        while (lo < hi) { const mid = (lo + hi) >> 1;
          if (keys[mid].f < frame) lo = mid + 1; else hi = mid; }
        const b = keys[lo], a = keys[lo - 1];
        const u = (frame - a.f) / (b.f - a.f);
        v = frame === b.f ? b.v : a.v + (b.v - a.v) * b.ease(u);
      }
      out[id] = v;
    }
    return out;
  };
}
````

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 16 -->

#### Original Guide Page 19

Figure 4.1 - The whitelisted ease families. In/out suffix semantics: "in" starts slow, "out" ends slow, "inOut" both. Author perception

anchors: power2.inOut for camera legs, power3.out for impacts, sine.inOut for aim drift.

### 4.3 Aim constraints, up vectors and roll control

A camera's orientation is fully determined by a view direction F (from eye to target), a reference up U, and one extra degree of freedom: roll about F. three.js builds the basis as Matrix4.lookAt(eye, target, up): camera +Z = normalize(eye - target) (so the camera looks down its local -Z), camera X = normalize(up × Z), camera Y = Z × X, with degenerate fixes when eye equals target or up is parallel to the view axis \[6\]. Object3D.lookAt exposes the same construction; it does not support non-uniformly scaled parents \[52\]. The practical consequence: to aim a camera deterministically, set position, call lookAt(aimPoint) with a stable world-space aim, and control roll separately - never by feeding tilted "up" vectors into lookAt, which couples aim and roll.

Roll policy is a contract, not an afterthought. Curve-based camera rigs are tempted to use

curve.computeFrenetFrames() for orientation; the Frenet normal is undefined on straight segments and can

flip at inflections, producing sudden 180° roll jumps - a documented three.js failure mode in tube construction

\[46\]. The framework contract therefore uses Frenet frames only with a fixed up-vector fallback, keeps artistic roll as a separate roll(t) curve in degrees, and applies it as a rotation about the view axis after aim (G01 §17.1 | att. p.3). The rigorous fix for transport along arbitrary curves is a rotation-minimizing (parallel-transport) frame \[45\]; for shot work the fixed-up construction (right = F × up, trueUp = right × F, then Gram-Schmidt re-orthogonalize) plus explicit roll keys covers every case in this volume. Follow damping (the lerp toward the target with 1 - exp(-k·dt) used in interactive mode) is preview-only sugar; offline evaluation uses exact tracking or an authored targetPath, because a damped state variable is hidden state that seeking cannot restore (G01 §17.1 | att. p.3).

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 17 -->
