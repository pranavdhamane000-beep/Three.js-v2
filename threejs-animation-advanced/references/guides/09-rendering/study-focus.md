[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Thin lens, focus pulls, budgets and history

**Guide 09** · Corrected PDF 67–68 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_09_temporal_rendering.mjs` · lines 433–510. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Companion reading**  
[Renderer profiles, integer frames and fractional evaluation](frames.md) · [Thin lenses, depth of field, focus pulls and composition order](optics.md) · [Wheel behind a post, blur, occlusion, focus and seeking](wheel.md) · [Shutter scheduler and wheel scene listings](wheel-listing.md) · [Original numerical verification and provenance](numerical-checks.md) · [Temporal antialiasing, reprojection and history rejection](taa.md) · [Path tracing, sampling budgets, reset and denoising](path-tracing.md)

**Names in this excerpt**  
`apertureDiameterMM`, `circleOfConfusionMM`, `circleOfConfusionPx`, `hyperfocalDistanceM`, `depthOfFieldLimitsM`, `focusDistanceAt`, `estimateMemoryBytes`, `estimatePathTracingCost`, `validateHistoryPolicy`

---

````js
// ---------------------------------------------------------------------------
// 4. Thin-Lens Optics & Focus Pulls
// ---------------------------------------------------------------------------

export function apertureDiameterMM(focalMM, fNumber) {
  return focalMM / fNumber;
}

export function circleOfConfusionMM(depthM, focusM, focalMM, fNumber) {
  const Z = depthM * 1000;
  const s = focusM * 1000;
  if (Z <= focalMM || s <= focalMM) throw new Error('Distance must exceed focal length');
  const A = apertureDiameterMM(focalMM, fNumber);
  const vZ = (focalMM * Z) / (Z - focalMM);
  const vs = (focalMM * s) / (s - focalMM);
  return (A * Math.abs(vZ - vs)) / vZ;
}

export function circleOfConfusionPx(depthM, focusM, focalMM, fNumber, pixelPitchMM) {
  return circleOfConfusionMM(depthM, focusM, focalMM, fNumber) / pixelPitchMM;
}

export function hyperfocalDistanceM(focalMM, fNumber, cMaxMM = 0.03) {
  return (focalMM * focalMM) / (fNumber * cMaxMM) / 1000;
}

export function depthOfFieldLimitsM(focusM, focalMM, fNumber, cMaxMM = 0.03) {
  const A = apertureDiameterMM(focalMM, fNumber);
  const sm = focusM * 1000;
  const denomNear = cMaxMM * (sm - focalMM) + A * focalMM;
  const denomFar = A * focalMM - cMaxMM * (sm - focalMM);
  const zNearM = (A * focalMM * sm) / denomNear / 1000;
  const zFarM = denomFar > 0 ? (A * focalMM * sm) / denomFar / 1000 : Infinity;
  return { zNearM, zFarM, totalM: zFarM - zNearM };
}

export function focusDistanceAt(f, focusConfig = SHOT.focus, easing = 'smoothstep') {
  const { from, to, startFrame, endFrame } = focusConfig;
  if (f <= startFrame) return from;
  if (f >= endFrame) return to;
  const u = (f - startFrame) / (endFrame - startFrame);
  const s = easing === 'linear' ? u : u * u * (3 - 2 * u);
  return from + (to - from) * s;
}

// ---------------------------------------------------------------------------
// 5. Memory, Path-Tracing Budget & History Policy
// ---------------------------------------------------------------------------

export function estimateMemoryBytes({ width, height, includeVelocity = true, float32Accum = false }) {
  const px = width * height;
  const rgba8 = px * 4;
  const scene16F = px * 8;
  const accum = px * (float32Accum ? 16 : 8);
  const depth32 = px * 4;
  const velocity16F = includeVelocity ? px * 8 : 0;
  return {
    rgba8,
    scene16F,
    accum,
    depth32,
    velocity16F,
    totalRenderTargets: scene16F + accum + depth32 + velocity16F,
  };
}

export function estimatePathTracingCost({ width, height, frameCount, K, spp, secPerSubframe }) {
  const tracerFrames = K * frameCount;
  const totalLightSamples = tracerFrames * spp * width * height;
  const relativeStandardError = 1 / Math.sqrt(spp);
  const totalSeconds = tracerFrames * secPerSubframe;
  return { tracerFrames, totalLightSamples, relativeStandardError, totalSeconds };
}

export function validateHistoryPolicy({ prevFrame, currFrame, cutOccurred = false }) {
  if (cutOccurred || prevFrame === null || prevFrame === undefined) return 'reset';
  return currFrame === prevFrame + 1 ? 'keep' : 'reset';
}
````
