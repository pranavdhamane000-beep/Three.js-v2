[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Workshop sequence and numerical checks

**Guide 07** · Corrected PDF 64–66 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_07_cinematography.mjs` · lines 399–582. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Companion reading**  
[Workshop blocking, lens calculations, reveal and color script](workshop.md) · [Workshop implementation and wordless product example](workshop-listing.md) · [Screen direction, axis of action, rhythm and match cuts](continuity.md)

**Names in this excerpt**  
`WORKSHOP_SHOTS`, `WORKSHOP_POSES`, `WORKSHOP_LANES`, `evaluateWorkshopFrame`, `runMathChecks`

---

````js
// ---------------------------------------------------------------------------
// 6. Five-Shot Workshop Sequence (Guide 07 Chapter 8, Corrected)
// ---------------------------------------------------------------------------

export const WORKSHOP_SHOTS = [
  { id: 'S1', start: 0, end: 84, fovYDeg: 50 },
  { id: 'S2', start: 84, end: 192, fovYDeg: 27.7 },
  { id: 'S3', start: 192, end: 264, fovYDeg: 15.8 },
  { id: 'S4', start: 264, end: 312, fovYDeg: 39.7 },
  { id: 'S5', start: 312, end: 360, fovYDeg: 50 },
];

export const WORKSHOP_POSES = {
  S1: { pos: [0.5, 1.65, 2.35], aim: [1.7, 1.15, 0.1] },
  S2: { pos: [0.6, 1.55, 0.75], aim: [2.3, 1.5, -0.45] },
  S3: { pos: [2.3, 1.05, 0.3], aim: [3.0, 0.85, -0.55] },
  S4: { pos: [0.6, 1.3, 1.6], aim: [2.45, 1.2, -0.45] },
  S5: { pos: [0.5, 1.65, 2.35], aim: [1.7, 1.15, 0.1] },
};

export const WORKSHOP_LANES = [
  { id: 'walkX', keys: [{ f: 0, v: -3.6 }, { f: 6, v: -3.6 }, { f: 78, v: 1.9, ease: 'power2.inOut' }] },
  { id: 'walkZ', keys: [{ f: 0, v: 0 }, { f: 6, v: 0 }, { f: 78, v: -0.35, ease: 'power2.inOut' }] },
  {
    id: 'headYaw',
    keys: [
      { f: 0, v: 1.35 },
      { f: 78, v: 1.35 },
      { f: 92, v: 1.62, ease: 'sine.inOut' },
      { f: 264, v: 1.62 },
      { f: 274, v: 1.45, ease: 'sine.inOut' },
    ],
  },
  {
    id: 'armLift',
    keys: [
      { f: 0, v: 0 },
      { f: 170, v: 0 },
      { f: 196, v: 0.9, ease: 'power2.inOut' },
      { f: 216, v: 1.15, ease: 'power2.out' },
      { f: 220, v: 1.05, ease: 'sine.out' },
      { f: 240, v: 0.2, ease: 'power2.inOut' },
    ],
  },
  { id: 'lampI', keys: [{ f: 0, v: 0 }, { f: 214, v: 0 }, { f: 222, v: 2.5, ease: 'sine.out' }] },
  { id: 'shadeE', keys: [{ f: 0, v: 0 }, { f: 214, v: 0 }, { f: 222, v: 1.0, ease: 'sine.out' }] },
  { id: 'bounceI', keys: [{ f: 0, v: 0 }, { f: 220, v: 0 }, { f: 240, v: 0.5, ease: 'sine.out' }] },
  // Corrected: rimPre drives a dedicated warm pre-rim light (not cool window1) and fades out as lamp turns on
  {
    id: 'rimPre',
    keys: [
      { f: 0, v: 0 },
      { f: 140, v: 0 },
      { f: 152, v: 0.35, ease: 'sine.inOut' },
      { f: 214, v: 0.35 },
      { f: 222, v: 0, ease: 'sine.out' },
    ],
  },
];

const sampleWorkshopLanes = compileEaseLanes(WORKSHOP_LANES);

/**
 * Pure deterministic evaluator for the 5-shot workshop sequence at integer `frame` in [0, 360).
 * Note: armRotationZ is +vals.armLift (positive Z rotation swings downward arm forward toward +X desk).
 */
export function evaluateWorkshopFrame(frame) {
  if (!Number.isSafeInteger(frame) || frame < 0 || frame >= 360) {
    throw new Error('frame out of [0, 360): ' + frame);
  }
  const { shot, local } = resolveShot(WORKSHOP_SHOTS, frame);
  const vals = sampleWorkshopLanes(frame);
  const p = WORKSHOP_POSES[shot.id];
  const pos = [...p.pos];

  if (shot.id === 'S4') {
    const t = Math.min(1, Math.max(0, (local - 8) / 40));
    const u = 0.5 - 0.5 * Math.cos(t * Math.PI);
    const alpha = 0.097 * u;
    pos[0] = p.pos[0] + (p.aim[0] - p.pos[0]) * alpha;
    pos[1] = p.pos[1] + (p.aim[1] - p.pos[1]) * alpha;
    pos[2] = p.pos[2] + (p.aim[2] - p.pos[2]) * alpha;
  }

  return {
    frame,
    shot: shot.id,
    local,
    camera: {
      pos,
      aim: [...p.aim],
      fovYDeg: shot.fovYDeg,
      aspect: 16 / 9,
      near: 0.1,
      far: 50,
    },
    actor: {
      pos: [vals.walkX, 0, vals.walkZ],
      headYawRad: vals.headYaw,
      armRotationZRad: +vals.armLift, // Corrected sign (+X reach toward lamp)
    },
    lights: {
      lampIntensity: Math.max(0, vals.lampI),
      lampCastShadow: frame >= 218,
      shadeEmissiveIntensity: Math.max(0, vals.shadeE),
      bounceIntensity: Math.max(0, vals.bounceI),
      preRimIntensity: Math.max(0, vals.rimPre),
      windowIntensity: 0.8, // Held constant per Table 8.5
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Self-Checks when executed directly
// ---------------------------------------------------------------------------

function assertClose(actual, expected, tol, label) {
  if (Math.abs(actual - expected) > tol) {
    throw new Error(`${label}: expected ${expected}, got ${actual} (tol ${tol})`);
  }
}

export function runMathChecks() {
  // Check 1: Guide 09 reconciliation (1920x1080, 50mm, 36mm sensor width -> 22.895 deg)
  const g09Fov = fovYFromFocalLength(50, { filmGaugeMm: 36, aspect: 16 / 9, fit: 'horizontal' });
  assertClose(g09Fov, 22.895, 0.002, 'Guide 09 50mm on 36mm @ 16:9 vFOV');
  const g09Focal = focalLengthFromFovY(22.895, { filmGaugeMm: 36, aspect: 16 / 9, fit: 'horizontal' });
  assertClose(g09Focal, 50.0, 0.01, 'Guide 09 inverse focal length');

  // Check 2: Three.js default filmGauge=35 at 16:9
  const threeDefaultFov = fovYFromFocalLength(50, { filmGaugeMm: 35, aspect: 16 / 9, fit: 'horizontal' });
  assertClose(threeDefaultFov, 22.275, 0.002, 'Three.js default 50mm on 35mm @ 16:9 vFOV');

  // Check 3: Guide 07 24mm vertical gate (3:2)
  assertClose(focalLengthFromFovY(50, { fit: 'vertical-24mm' }), 25.734, 0.01, 'S1 24mm-gate eq');
  assertClose(focalLengthFromFovY(27.7, { fit: 'vertical-24mm' }), 48.72, 0.05, 'S2 24mm-gate eq');
  assertClose(focalLengthFromFovY(15.8, { fit: 'vertical-24mm' }), 86.47, 0.05, 'S3 24mm-gate eq');
  assertClose(focalLengthFromFovY(39.7, { fit: 'vertical-24mm' }), 33.24, 0.05, 'S4 24mm-gate eq');

  // Check 4: Section 3.4 fitBoundsToFrame worked example
  assertClose(fitSphereDistance(1.25, 42, 16 / 9, 0.85), 4.03, 0.005, 'Section 3.4 sphere fit');

  // Check 5: 180-degree axis cross products for S1..S5
  const actorStop = [1.9, -0.35];
  const lampXZ = [3.0, -0.55];
  const expectedCross = { S1: 2.69, S2: 0.95, S3: 0.795, S4: 1.885, S5: 2.69 };
  for (const [id, exp] of Object.entries(expectedCross)) {
    const p = WORKSHOP_POSES[id].pos;
    assertClose(axisSideCrossXZ(actorStop, lampXZ, [p[0], p[2]]), exp, 0.001, `Axis cross ${id}`);
  }

  // Check 6: Half-open shot boundaries
  if (resolveShot(WORKSHOP_SHOTS, 83).shot.id !== 'S1') throw new Error('f83 should be S1');
  if (resolveShot(WORKSHOP_SHOTS, 84).shot.id !== 'S2') throw new Error('f84 should be S2');
  if (resolveShot(WORKSHOP_SHOTS, 191).shot.id !== 'S2') throw new Error('f191 should be S2');
  if (resolveShot(WORKSHOP_SHOTS, 192).shot.id !== 'S3') throw new Error('f192 should be S3');
  if (resolveShot(WORKSHOP_SHOTS, 359).shot.id !== 'S5') throw new Error('f359 should be S5');

  // Check 7: Corrected trauma shake multi-event decay
  // Event 1 at f10 (+0.8), Event 2 at f15 (+0.4), decay 0.5/s @ 30fps, eval at f40:
  // f10: 0.8 -> f15: 0.8 - 0.5*(5/30) = 0.71667 + 0.4 -> clamped 1.0 -> f40: 1.0 - 0.5*(25/30) = 0.58333
  const tr = evaluateTraumaAtFrame(40, [{ frame: 10, add: 0.8 }, { frame: 15, add: 0.4 }], 0.5, 30);
  assertClose(tr, 0.583333, 1e-5, 'Multi-event trauma decay');

  // Check 8: Workshop evaluator determinism & NDC sanity
  const f264a = evaluateWorkshopFrame(264);
  const f264b = evaluateWorkshopFrame(264);
  if (JSON.stringify(f264a) !== JSON.stringify(f264b)) throw new Error('Non-deterministic frame 264');
  const s4HeadNDC = projectPointNDC([1.9, 1.62, -0.35], f264a.camera.pos, f264a.camera.aim, f264a.camera);
  const s4LampNDC = projectPointNDC([3.0, 1.2, -0.55], f264a.camera.pos, f264a.camera.aim, f264a.camera);
  if (!(s4HeadNDC.x < 0 && s4LampNDC.x > 0)) throw new Error('S4 screen direction violated');

  return {
    g09Fov: Number(g09Fov.toFixed(3)),
    threeDefaultFov: Number(threeDefaultFov.toFixed(3)),
    s4HeadNDCx: Number(s4HeadNDC.x.toFixed(3)),
    s4LampNDCx: Number(s4LampNDC.x.toFixed(3)),
    status: 'ALL_CHECKS_PASSED',
  };
}

if (typeof process !== 'undefined' && process.argv?.[1] && import.meta.url.endsWith('/' + process.argv[1].split(/[\\/]/).pop())) {
  console.log(JSON.stringify(runMathChecks(), null, 2));
}
````
