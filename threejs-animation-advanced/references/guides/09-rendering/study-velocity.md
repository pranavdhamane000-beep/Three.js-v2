[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Motion vectors and displacement

**Guide 09** · Corrected PDF 66–67 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_09_temporal_rendering.mjs` · lines 353–432. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Companion reading**  
[Motion vectors, deformation, occlusion and velocity buffers](velocity.md)

**Names in this excerpt**  
`approxImageVelocityPxPerSec`, `approxBlurPx`, `trackingAngularVelocityRadPerSec`, `exactExposureDisplacementPx`, `computeMotionVectorNDC`, `ndcVelocityToPxLength`

---

````js
// ---------------------------------------------------------------------------
// 3. Motion Vectors & Screen-Space Displacement
// ---------------------------------------------------------------------------

export function approxImageVelocityPxPerSec(focalLengthPx, worldSpeedMps, depthM) {
  return (focalLengthPx * worldSpeedMps) / depthM;
}

export function approxBlurPx(focalLengthPx, worldSpeedMps, depthM, fps, angleDeg = 180) {
  return approxImageVelocityPxPerSec(focalLengthPx, worldSpeedMps, depthM) * exposureSeconds({ fps, angle: angleDeg });
}

/**
 * Exact angular pan rate (rad/s) for a stationary camera at (0, camY, 0) tracking
 * a target moving at speedMps along X at depthZ.
 */
export function trackingAngularVelocityRadPerSec(x, speedMps, depthZ) {
  return (speedMps / depthZ) / (1 + (x / depthZ) ** 2);
}

/**
 * Measure exact screen-space displacement of a 3D trajectory across an exposure [open, close].
 */
export function exactExposureDisplacementPx({
  pointAtTime,
  camPosAtTime,
  targetAtTime,
  openSec,
  closeSec,
  vFovDeg,
  width,
  height,
  near = 0.1,
  far = 100,
}) {
  const p0 = projectWorldPoint(pointAtTime(openSec), {
    camPos: camPosAtTime(openSec),
    target: targetAtTime(openSec),
    vFovDeg,
    width,
    height,
    near,
    far,
  });
  const p1 = projectWorldPoint(pointAtTime(closeSec), {
    camPos: camPosAtTime(closeSec),
    target: targetAtTime(closeSec),
    vFovDeg,
    width,
    height,
    near,
    far,
  });
  return {
    dxPx: p1.xPx - p0.xPx,
    dyPx: p1.yPx - p0.yPx,
    distPx: Math.hypot(p1.xPx - p0.xPx, p1.yPx - p0.yPx),
    start: p0,
    end: p1,
  };
}

/**
 * Compute NDC motion vector v = ndc_curr - ndc_prev (matching Three.js r187 VelocityNode).
 * Multiply by 0.5 for UV-space offset.
 */
export function computeMotionVectorNDC(worldPosCurr, worldPosPrev, viewProjCurr, viewProjPrev) {
  const cCurr = mulMat4Vec4(viewProjCurr, [worldPosCurr[0], worldPosCurr[1], worldPosCurr[2], 1]);
  const cPrev = mulMat4Vec4(viewProjPrev, [worldPosPrev[0], worldPosPrev[1], worldPosPrev[2], 1]);
  const ndcCurrX = cCurr[0] / cCurr[3];
  const ndcCurrY = cCurr[1] / cCurr[3];
  const ndcPrevX = cPrev[0] / cPrev[3];
  const ndcPrevY = cPrev[1] / cPrev[3];
  return [ndcCurrX - ndcPrevX, ndcCurrY - ndcPrevY];
}

export function ndcVelocityToPxLength(vNdc, width, height) {
  return Math.hypot(vNdc[0] * width * 0.5, vNdc[1] * height * 0.5);
}

````
