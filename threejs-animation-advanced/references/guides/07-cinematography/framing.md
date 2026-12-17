[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Bounding-box fit, off-axis projection, clipping and visibility

**Guide 07** · Corrected PDF 12–13 · Original pages 14–16 · [Page map](../coverage.md)

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Sensor gates, projection and bounds](study-lens.md)

**Original diagrams**  
[Figure 3.1 on p. 15](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=15)

**Related topics**  
[04 · shape design](../04-geometry/shape-design.md) · [04 · validation](../04-geometry/validation.md) · [07 · preview](preview.md) · [07 · lens](lens.md) · [09 · optics](../09-rendering/optics.md) · [09 · wheel](../09-rendering/wheel.md)

---

### 3.4 Aspect-aware framing: the corrected bounding-box fit

Framing an object means choosing a camera distance such that the object's bounds stay inside a target fill of the frame. The naive approach - put the bounds' half-height over tan(fovY/2) - fails twice: it ignores aspect (a 16:9 frame is wider than tall, so the horizontal axis may be the constraining one), and it ignores that a sphere at distance d subtends a silhouette half-angle asin(r/d), not atan(r/d). G01 §17.2 (att. p.4-5) publishes the corrected contract, which this volume adopts verbatim and derives:

tanY = tan(fovY/2), tanX = aspect · tanY theta = atan( fill · min(tanX, tanY) ) d ≥ r / sin(theta) (r = enclosing bounding-sphere radius, fill in (0, 1\])

Why min(tanX, tanY): the frustum's narrower axis has the smaller half-angle tangent; fitting the sphere into the narrower axis guarantees both. Why sin and not tan: the sphere is tangent to a frustum side plane of half-angle theta exactly when r = d·sin(theta) - the tangency condition, not a plane height condition. Numeric sanity check (computed): r = 1.25 m, fovY = 42°, aspect 16:9, fill 0.85 gives tanY = 0.3839, tanX = 0.6824, theta = 18.07°, d = 1.25/sin(18.07°) = 4.030 m. The two wrong variants would place the camera at 3.256 m (r/tanY - sphere bulges through the side planes) or 3.488 m (r/sin(fovY/2) - ignores the fill fraction and aspect). The contract then verifies rather than trusts: project all eight Box3 corners through the camera and require |ndc.x| ≤ fill, |ndc.y| ≤ fill, -1 ≤ ndc.z ≤ 1 and positive camera-space depth; if any check fails, increase d and repeat. Off-axis or orthographic cameras skip the sphere math and fit projected corners directly (Section 3.5).

fit-bounds.mjs (aspect-aware fit; adapted from G01 §17.2 contract | att. p.4-5; author-adapted, unexecuted)

````js
import * as THREE from 'three';
const CORNERS = [];
for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1])
  CORNERS.push([x, y, z]);
// Chooses a camera position along dir so the bounding box fills <= fill of the
// frame. Returns the distance actually used. Throws if bounds are degenerate.
export function fitBoundsToFrame(camera, box, { fill = 0.85, dir = null,
    marginM = 0.0 } = {}) {
  if (fill <= 0 || fill > 1) throw new Error('fill must be in (0, 1]');
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const r = sphere.radius;
  if (!(r > 0)) throw new Error('degenerate bounds: radius ' + r);
  const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const tanX = camera.aspect * tanY;
  const theta = Math.atan(fill * Math.min(tanX, tanY));
  let d = r / Math.sin(theta) + marginM;      // corrected tangency distance
  const center = sphere.center.clone();
  const back = (dir ?? new THREE.Vector3(0, 0, 1)).clone().normalize();
  for (let i = 0; i < 8; i++) {               // verify; grow distance if needed
    camera.position.copy(center).addScaledVector(back, d);
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const ok = CORNERS.every(([x, y, z]) => {
      const p = new THREE.Vector3(
        x ? box.max.x : box.min.x, y ? box.max.y : box.min.y,
````

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 12 -->

#### Original Guide Page 15

````js
        z ? box.max.z : box.min.z).project(camera);
      const inFront = camera.position.distanceTo(center) > 0 && p.z <= 1;
      return inFront && Math.abs(p.x) <= fill && Math.abs(p.y) <= fill
        && p.z >= -1;
    });
    if (ok) return d;
    d *= 1.08;                                // +8 percent per retry; 8 passes
  }
  throw new Error('fitBoundsToFrame: corners still outside fill after retries');
}
````

Figure 3.1 - The corrected fit geometry. The sphere is tangent to the narrower frustum axis; d = r/sin(theta) with theta scaled by fill and

by min(tanX, tanY). Verification projects all eight corners and asserts the NDC contract (Section 3.6).

CORRECTION CARRIED FROM SOURCES G02 §3.6 (att. p.11) explicitly retires its earlier six-corner, fill-multiplied framing helper in favor of this contract, and forbids keeping a second framing helper in parallel. The only sanctioned special case is the exact off-axis rectangle, which CameraUtils.frameCorners solves (Section 3.5).

### 3.5 Off-axis projection and the orthographic case

Some shots are deliberately asymmetric: framing through a doorway exactly, rendering a portal, or composing a split-screen where each view must fill its sub-rectangle. An off-axis frustum has a view direction that no longer passes through the frame center; the general construction is Kooima's generalized perspective projection: given eye point pe and screen corners pa, pb, pc, build vectors to the corners, derive the signed frustum extents l, r, b, t on the screen plane at distance d, and compose the final projection as P·M (frustum matrix times screen-basis matrix); an on-axis projection is the special case l = -r, b = -t \[41\].

In three.js you rarely build this matrix by hand. CameraUtils.frameCorners(camera, bottomLeft,

bottomRight, topLeft, estimateViewFrustum) sets projection and orientation to frame an arbitrary

world-space rectangle exactly - note the fourth argument is a boolean, not an options object - and the portal example uses it with false \[13\]. The docs warn that frameCorners ignores the camera's standard parameters: do not call updateProjectionMatrix() afterwards or you will overwrite the computed matrix. For sub-rectangle

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 13 -->

#### Original Guide Page 16

rendering (two-viewer split, tiled capture), camera.setViewOffset(fullW, fullH, x, y, w, h) renders a window of a larger virtual frame and must be cleared with clearViewOffset() \[6\]. Orthographic cameras frame by fitting the projected corners directly (per the G01 contract): set left/right/top/bottom to the bounds' extents along the camera's screen axes plus margin, with no sphere tangent math - a sphere test is meaningless without perspective. For off-axis fit verification, reuse the eight-corner NDC assertion unchanged; it is projection-agnostic.

### 3.6 Clipping, visibility and framing assertions

Three checks cover nearly every "my subject vanished / got cut" incident. Clip range: near and far must contain the subject and its context - a fit camera that hugs the bounding sphere (d = 4.03 m in the worked example) needs near well below the sphere's near extent (use near ≤ d - r and far ≥ d + r, then round for numerics).

Frustum membership: build new THREE.Frustum().setFromProjectionMatrix(new

THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)) and use

intersectsBox (conservative, never false-negative - safe for culling) or containsPoint for exact point tests \[21\].

NDC assertions: the corner projections of Section 3.4 double as per-shot acceptance tests - "subject head |ndc.y| ≤ 0.62 at every frame of the shot" is a regression test that survives refactoring. Stale bounding volumes are the classic cause of objects disappearing when the camera moves; after moving geometry, refresh geometry.boundingSphere or call computeBoundingSphere() (the "objects disappear when panning" failure in G01 §22.2 | att. p.7).
