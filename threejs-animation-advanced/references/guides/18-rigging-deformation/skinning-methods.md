[Package index](../index-human-14-18.md) / [Rigging and deformation](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Skinning methods: linear blend, dual quaternions, and what three.js actually runs

**Guide 18** · Topic 18.5 · Skinning methods

> **Read when** a joint collapses, candy-wraps, or bulges; when you are deciding whether dual quaternion skinning is worth a custom shader; when normals or shadow silhouettes disagree with the lit surface; when you need to know the exact per-frame cost or the exact influence limit of the renderer.

**Required inputs** — `skinIndex`/`skinWeight` from [18.4](weight-generation.md); a bone hierarchy with rest world matrices; a pose as local rotations per joint ID ([18.1](skeleton-and-spaces.md), [18.2](joint-mechanics.md)). Units: metres and radians throughout; `Float64Array` column-major 4×4 matrices in the CPU reference, `Float32Array` in the renderer.

**Expected outputs** — deformed vertex positions; a quantitative method comparison you can reproduce (`node tests/acceptance.mjs`, `node tests/dqs.mjs`, `node tests/collapse_demo.mjs`); a decision on whether to ship LBS or DQS; correct normals and matching depth/shadow geometry.

**Prerequisites** — [18.3 threejs-binding](threejs-binding.md) (`boneInverses`, `Skeleton.update`, bind modes), [18.4](weight-generation.md).

**Related topics** — [18.3](threejs-binding.md), [18.4](weight-generation.md), [18.6 corrective-deformation](corrective-deformation.md), [14.8 topology-and-surface](../14-human-construction/topology-and-surface.md) (seam normals).

> **Correction warning.** Three.js r187 performs **linear blend skinning only**, with **exactly four influences**, in the vertex shader. VERIFIED negative results from the installed package: a case-insensitive search for `dualquat`, `dual_quat`, `dual quaternion` across `node_modules/three/src` and `node_modules/three/examples/jsm` returns **0 files**; likewise `fabrik` returns **0 files** (FABRIK does not exist in 0.187.0 at all); and there is no official pose-space-deformation or corrective-shape addon. Dual quaternion skinning is **not** a three.js feature. Everything in §D beyond the LBS chunk is a custom implementation and is labelled as such. The canonical LBS statement `v' = Σ wᵢ Cⱼᵢ v` is Lander, *Skin Them Bones*, 1998 [S1]; **no peer-reviewed "first LBS paper" exists**, so do not cite one.

> **What our numbers are.** The elbow-ring area of **51.2 %** at 140° flexion is **our measurement on our mesh and our rig**, not a literature value. No published paper states an LBS volume-loss percentage. [S20] states the *mechanism* in words — LBS "generates candy wrapper and joint collapsing because the linear blending produces shearing transformations that cause volume loss" — and that is the citable claim; the number is ours.

---

## A. When to use what

| Need | Method |
| --- | --- |
| Anything in three.js without touching a shader | **LBS**. It is what runs. |
| Forearm pronation/supination, a bending elbow or knee, a neck twist, where you can afford `onBeforeCompile` or TSL on every affected material **including the depth/shadow variants** | **DQS** [S3] + [S6], plus a bulge suppression corrective ([18.6](corrective-deformation.md)) |
| Non-uniform scale (squash-and-stretch on a skinned mesh), or bones carrying shear | LBS, or DQS in the two-phase form [S3] §4.2 / [S17] |
| Volume preservation as a hard requirement, not an approximation | Neither. Elastic/centres-of-rotation skinning [S20], or a physics deformer [S4]. |
| More than four influences per vertex, or more than ~250 bones in one skeleton | A modified `skinning_vertex.glsl.js` chunk plus the matching attribute `itemSize` — see §D.6 for what else you must patch. |
| Multi-revolution twist (a corkscrew forearm) | Nothing here. [S3] states corkscrew / multi-revolution fails for **both** LBS and DQS. You need differential blending or a per-joint twist chain. |

---

## B. Interface: what the renderer exposes

The entire GPU skinning path in r187, VERIFIED verbatim from `node_modules/three/src/renderers/shaders/ShaderChunk/skinning_vertex.glsl.js`:

```glsl
// skinning_vertex.glsl.js (three@0.187.0) — complete
#ifdef USE_SKINNING

	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );

	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;

	transformed = ( bindMatrixInverse * skinned ).xyz;

#endif
```

Four `skinned +=` lines. That literal count **is** the influence limit; it is not a uniform, not a define, and not configurable.

The paired normal chunk, VERbatim from `skinnormal_vertex.glsl.js` — complete:

```glsl
// skinnormal_vertex.glsl.js (three@0.187.0) — complete
#ifdef USE_SKINNING

	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;

	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;

	#ifdef USE_TANGENT

		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;

	#endif

#endif
```

The CPU reference implementation this chapter measures, verbatim from `src/rig.mjs`:

```js
// listing B.1 — complete, from src/rig.mjs
// Linear blend skinning, exactly the shader form: v' = sum_k w_k (M_k B_k^-1) v
export function skinLBS(pos, skinIndex, skinWeight, skinned) {
  const out = new Array(pos.length);
  for (let v = 0; v < pos.length; v++) {
    let x = 0, y = 0, z = 0;
    const p = pos[v];
    for (let k = 0; k < 4; k++) {
      const w = skinWeight[v * 4 + k];
      if (w === 0) continue;
      const m = skinned[skinIndex[v * 4 + k]];
      x += w * (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]);
      y += w * (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]);
      z += w * (m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]);
    }
    out[v] = [x, y, z];
  }
  return out;
}
```

Matrix helpers used by both skinners, verbatim (column-major: element `M[i][j] = m[j*4+i]`):

```js
// listing B.2 — complete, from src/rig.mjs
export function matFromPosQuat(p, q) {
  const [x, y, z, w] = q;
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  return new Float64Array([
    1 - (yy + zz), xy + wz, xz - wy, 0,
    xy - wz, 1 - (xx + zz), yz + wx, 0,
    xz + wy, yz - wx, 1 - (xx + yy), 0,
    p[0], p[1], p[2], 1
  ]);
}

export function matMul(a, b) {
  const o = new Float64Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}

export function matApply(m, v) {
  return [
    m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
    m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
    m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]
  ];
}
```

---

## C. Why: LBS from first principles

### C.1 Derivation, with every symbol and unit

Let

| Symbol | Meaning | Unit |
| --- | --- | --- |
| $v \in \mathbb{R}^3$ | a vertex position **in the geometry's local space** | m |
| $M_k \in \mathbb{R}^{4\times4}$ | bone $k$'s **world** transform in the current pose | m / rad (rotation part dimensionless) |
| $B_k \in \mathbb{R}^{4\times4}$ | bone $k$'s world transform **at bind time** | m |
| $C_k = M_k B_k^{-1}$ | the *skinned* transform: what bone $k$ did **relative to the bind pose** | m |
| $w_{vk} \in [0,1]$ | vertex $v$'s weight for bone $k$, $\sum_k w_{vk} = 1$ | dimensionless |
| $n$ | number of influences, $n \le 4$ | — |

At rest, $M_k = B_k$, so $C_k = I$ and $v' = v$: **LBS is identity-preserving by construction**, which is why the empty-pose test is the cheapest possible correctness gate. For a posed skeleton,

$$v' = \sum_{k=1}^{n} w_{vk}\, C_k\, v \qquad \text{(Lander 1998 [S1]; Kavan 2008 [S3] Eq. 1)}$$

$C_k v$ means the homogeneous product with $w=1$ and the result de-homogenised — and because every $C_k$'s bottom row is $[0,0,0,1]$, the sum of the bottom rows weighted by $\sum w = 1$ is again $[0,0,0,1]$. **That is what the normalisation of $w$ is for.** If $\sum w = 1 - \varepsilon$ the de-homogenisation divides by $1-\varepsilon$, scaling the whole vertex set about the local origin — the "vacuum" symptom in [18.3](threejs-binding.md).

The single thing to internalise: **LBS blends transforms, not rotations.** $C_k$ are matrices; the blend $\sum w_k C_k$ is a linear combination of matrices and is *not in general a rigid transform*. Its rotation part is the weighted sum of rotation matrices, which is not orthogonal. The consequence is shear — and shear is what destroys volume. [S20] states exactly this as the cause of candy-wrapping and joint collapse.

### C.2 The two-bone 180° collapse, proved

**Setup.** Two bones $A$ and $B$ meet at joint $J$. Put $J$ at the origin, both along $+\hat{y}$ at rest, so $C_A = R_A$ and $C_B = R_B$ are pure rotations about the origin and every bind matrix is $I$. Take the fold to be a rotation by angle $\phi$ about the unit axis $\hat{a}$, so $R_A = I$ and $R_B = \mathrm{rot}(\hat{a}, \phi)$.

**Claim.** For a vertex at $v$ with equal weights, the component of $v$ perpendicular to $\hat a$ is scaled by $\cos(\phi/2)$, and at $\phi = 180^\circ$ it is scaled by $0$: the vertex lands **exactly on the joint**.

**Proof.** Write $v = v_\parallel + v_\perp$ with $v_\parallel = (v\cdot\hat a)\hat a$. Rotation fixes $v_\parallel$ and acts on the perpendicular plane as a 2-D rotation: $R_B v_\perp = \cos\phi\, v_\perp + \sin\phi\,(\hat a \times v_\perp)$. With equal weights and $R_A = I$ (so $R_A v_\perp = v_\perp$):

$$v' = v_\parallel + \tfrac12\big[(1+\cos\phi)\,v_\perp + \sin\phi\,(\hat a\times v_\perp)\big]$$

Note the coefficient on $v_\parallel$ is **1**, not $\tfrac12$: both bones keep the axial component, so only the perpendicular part is averaged. Using $1+\cos\phi = 2\cos^2(\phi/2)$ and $\sin\phi = 2\sin(\phi/2)\cos(\phi/2)$:

$$v' = v_\parallel + \cos(\tfrac{\phi}{2})\Big[\cos(\tfrac{\phi}{2})\,v_\perp + \sin(\tfrac{\phi}{2})\,(\hat a\times v_\perp)\Big]$$

The bracket is a rotation of $v_\perp$ by $\phi/2$ about $\hat a$ and therefore has norm $\lVert v_\perp\rVert$ (since $v_\perp \perp \hat a \times v_\perp$ and $\lVert \hat a \times v_\perp \rVert = \lVert v_\perp \rVert$), so

$$\lVert v'_\perp \rVert = \cos(\phi/2)\,\lVert v_\perp \rVert$$

—a shrink **plus** a rotation by $\phi/2$. At $\phi=\pi$: $\lVert v'_\perp \rVert = 0$, and the vertex reduces to $v_\parallel$, i.e. to the projection onto the fold axis. For a hinge, the fold axis is perpendicular to the bone axis, so a vertex lying **on the bone axis** has $v_\parallel = 0$ and lands **exactly on the joint**. ∎

The general weight form (the "closed form" in [S3] §3, restated here in our own symbols): with weights $w_A, w_B$ (summing to 1) and rotation angles $\theta_A, \theta_B$ about a common axis, a point at **perpendicular radius** $r = \lVert v_\perp \rVert$ lands at perpendicular radius

$$\frac{\lVert v'_\perp \rVert}{r} = \sqrt{w_A^2 + w_B^2 + 2 w_A w_B \cos(\theta_B - \theta_A)}$$

which is the norm of the planar vector sum $w_A e^{i\theta_A} + w_B e^{i\theta_B}$. The parallel component is untouched, so the full displacement is this scaling-and-rotation of the cross-section about the fold axis. Setting $w_A = w_B = \tfrac12$, $\theta_A = 0$, $\theta_B = \pi$ gives $\sqrt{\tfrac14+\tfrac14-\tfrac12} = 0$, the collapse above.

**Numerical demonstration.** Executed: `node tests/collapse_demo.mjs`. Complete listing, verbatim from the file's `import` line to the last line — the file's own three-line header comment is replaced below by this listing's label, and nothing else is altered — and it is self-contained, running only against the shipped `src/rig.mjs` and `src/core.mjs`:

```js
// collapse_demo.mjs — complete listing, executed with `node tests/collapse_demo.mjs`
import { skinLBS, skinDQS, matFromPosQuat } from '../src/rig.mjs';
import { quatFromAxisAngle, vlen } from '../src/core.mjs';

// Two bones meeting at the origin (the joint). Bone A occupies y in [0, 0.30],
// bone B y in [-0.30, 0]. Rest = both along +Y, so every inverse-bind matrix is I.
const qA = [0, 0, 0, 1];                            // bone A unchanged
const qB = quatFromAxisAngle([1, 0, 0], Math.PI);   // bone B folded 180 deg
const mA = matFromPosQuat([0, 0, 0], qA);
const mB = matFromPosQuat([0, 0, 0], qB);
console.log('qA (x,y,z,w) =', JSON.stringify(qA), ' qB =', JSON.stringify(qB.map(x => +x.toFixed(9))));
console.log('real-part dot <qA,qB> =',
  (qA[0] * qB[0] + qA[1] * qB[1] + qA[2] * qB[2] + qA[3] * qB[3]).toFixed(12));

const si = new Uint16Array([0, 1, 0, 0]);

// (1) the on-axis vertex: r = 0.15 m from the joint
const v = [0, 0.15, 0];
const outL = skinLBS([v], si, new Float32Array([0.5, 0.5, 0, 0]), [mA, mB]);
const trDQS = [
  { id: 'A', m: mA, q: qA, t: [0, 0, 0, 0] },
  { id: 'B', m: mB, q: qB, t: [0, 0, 0, 0] }
];
const outD = skinDQS([v], si, new Float32Array([0.5, 0.5, 0, 0]), trDQS);
console.log('on-axis v =', JSON.stringify(v), 'r =', vlen(v).toFixed(12), 'm');
console.log('  LBS ->', outL[0].map(x => x.toFixed(12).replace('-0.000000000000', '0.000000000000')).join(', '),
  ' |v\'| =', vlen(outL[0]).toFixed(12), 'm');
console.log('  DQS ->', outD[0].map(x => x.toFixed(12)).join(', '),
  ' |v\'| =', vlen(outD[0]).toFixed(12), 'm');

// (2) the closed form for any weight split and any fold angle
function radiusRatio(wA, thA, wB, thB) {
  const x = wA * Math.cos(thA) + wB * Math.cos(thB);
  const z = wA * Math.sin(thA) + wB * Math.sin(thB);
  return Math.hypot(x, z);
}
console.log('\n|v\'|/r for a vertex at radius r, bone A at thetaA, bone B at thetaB:');
for (const [wA, thA, wB, thB] of [
  [0.5, 0, 0.5, Math.PI], [0.6, 0, 0.4, Math.PI], [0.7, 0, 0.3, Math.PI], [1.0, 0, 0.0, Math.PI],
  [0.5, 0, 0.5, 120 * Math.PI / 180], [0.5, 0, 0.5, 90 * Math.PI / 180],
  [0.5, 0, 0.5, 60 * Math.PI / 180], [0.5, 0, 0.5, 30 * Math.PI / 180]
]) {
  console.log('  wA=' + wA.toFixed(1) + ' thA=' + (thA * 180 / Math.PI).toFixed(0).padStart(3) + 'deg' +
    '  wB=' + wB.toFixed(1) + ' thB=' + (thB * 180 / Math.PI).toFixed(0).padStart(3) + 'deg' +
    '  ->  |v\'|/r = ' + radiusRatio(wA, thA, wB, thB).toFixed(6));
}
console.log('  analytic: |v\'|/r = sqrt(wA^2 + wB^2 + 2 wA wB cos(thB-thA));  ' +
  'wA=wB=0.5, dtheta=180deg -> sqrt(0.25+0.25-0.5) = ' +
  Math.sqrt(0.25 + 0.25 + 2 * 0.25 * Math.cos(Math.PI)).toFixed(12));

// (3) an off-axis vertex: the cross-section collapses radially, not translationally
const v2 = [0.05, 0.15, 0];
const outL2 = skinLBS([v2], si, new Float32Array([0.5, 0.5, 0, 0]), [mA, mB]);
const outD2 = skinDQS([v2], si, new Float32Array([0.5, 0.5, 0, 0]), trDQS);
const rr = Math.hypot(v2[0], v2[2]);
console.log('\noff-axis v =', JSON.stringify(v2), ' distance from the bone axis =', rr.toFixed(6), 'm');
console.log('  LBS ->', outL2[0].map(x => x.toFixed(9)).join(', '),
  ' |LBS| =', vlen(outL2[0]).toFixed(9), 'm');
console.log('  DQS ->', outD2[0].map(x => x.toFixed(9)).join(', '),
  ' |DQS| =', vlen(outD2[0]).toFixed(9), 'm');

// (4) the antipodal pair that Algorithm 2 exists to prevent: q and -q
const qBneg = qB.map(x => -x);
const trAnti = [
  { id: 'A', m: mA, q: qA, t: [0, 0, 0, 0] },
  { id: 'B', m: mB, q: qBneg, t: [0, 0, 0, 0] }
];
const outAnti = skinDQS([v], si, new Float32Array([0.5, 0.5, 0, 0]), trAnti);
console.log('\nantipodal sign flipped (qB -> -qB), same physical rotation:');
console.log('  DQS ->', outAnti[0].map(x => x.toFixed(9)).join(', '),
  ' |v\'| =', vlen(outAnti[0]).toFixed(9), 'm   (sign is irrelevant: q and -q are the same rotator)');
```

Output of that run:

```
qA (x,y,z,w) = [0,0,0,1]  qB = [1,0,0,0]
real-part dot <qA,qB> = 0.000000000000
on-axis v = [0,0.15,0] r = 0.150000000000 m
  LBS -> 0.000000000000, 0.000000000000, 0.000000000000  |v'| = 0.000000000000 m
  DQS -> 0.000000000000, 0.000000000000, 0.150000000000  |v'| = 0.150000000000 m

|v'|/r for a vertex at radius r, bone A at thetaA, bone B at thetaB:
  wA=0.5 thA=  0deg  wB=0.5 thB=180deg  ->  |v'|/r = 0.000000
  wA=0.6 thA=  0deg  wB=0.4 thB=180deg  ->  |v'|/r = 0.200000
  wA=0.7 thA=  0deg  wB=0.3 thB=180deg  ->  |v'|/r = 0.400000
  wA=1.0 thA=  0deg  wB=0.0 thB=180deg  ->  |v'|/r = 1.000000
  wA=0.5 thA=  0deg  wB=0.5 thB=120deg  ->  |v'|/r = 0.500000
  wA=0.5 thA=  0deg  wB=0.5 thB= 90deg  ->  |v'|/r = 0.707107
  wA=0.5 thA=  0deg  wB=0.5 thB= 60deg  ->  |v'|/r = 0.866025
  wA=0.5 thA=  0deg  wB=0.5 thB= 30deg  ->  |v'|/r = 0.965926
  analytic: |v'|/r = sqrt(wA^2 + wB^2 + 2 wA wB cos(thB-thA));
            wA=wB=0.5, dtheta=180deg -> sqrt(0.25+0.25-0.5) = 0.000000000000

off-axis v = [0.05,0.15,0]  distance from the bone axis = 0.050000 m
  LBS -> 0.050000000, 0.000000000, 0.000000000  |LBS| = 0.050000000 m
  DQS -> 0.050000000, 0.000000000, 0.150000000  |DQS| = 0.158113883 m

antipodal sign flipped (qB -> -qB), same physical rotation:
  DQS -> 0.000000000, 0.000000000, 0.150000000  |v'| = 0.150000000 m   (sign is irrelevant)
```

Plain-language reading of the two most important lines:

- **LBS puts the vertex on the joint** (`0.000000000000` from `0.15`). Every vertex whose blend straddles a 180° fold does this, which is why a fully-folded hinge degenerates to a point.
- **The off-axis row is the one that explains the elbow.** LBS returns `(0.05, 0, 0)`: the $x$-offset (which *lies on the fold axis* $\hat a = \hat x$) is untouched, the $y$-offset (perpendicular) vanished. So a folding elbow does not shrink uniformly — it **annihilates the length along the limb while keeping the offset along the bend axis**. That single distortion is the "crease" you see, and it is also why the measured elbow ring area is 51.2 % rather than something symmetric.
- DQS returns `(0.05, 0, 0.15)`, which is the original vector rotated 90°: a **rotator**, radius `0.158114 = sqrt(0.15²+0.05²)` preserved exactly.

### C.3 Twist loss: what LBS does to a pronating forearm

For a pure twist, bone $A$ holds still and bone $B$ rotates by $\theta$ about the limb axis $\hat y$. From the same decomposition, $\lVert v'_\perp\rVert = \sqrt{w_A^2 + w_B^2 + 2w_Aw_B\cos\theta}$ with $v_\parallel$ preserved. At $\theta = 90^\circ$ with equal weights that is $\sqrt{0.5} = 0.707$: **the cross-section of the forearm shrinks to 70.7 % of its radius (50 % of its area) in the blend band**, and the skin in the band rotates by only $45°$, so the hand turns less than the wrist bone. This is the candy-wrapper / screw effect. It is analytic (DERIVED from §C.2's closed form), and it is exactly the mechanism behind the measured elbow-ring collapse below.

### C.4 Dual quaternion skinning, derived exactly as [S3]

**Rotators as dual quaternions.** A rigid transform $S = \{R, t\}$ maps to

$$\hat q = q + \varepsilon\, p, \qquad p = \tfrac12\, t\, q, \qquad \varepsilon^2 = 0$$

with $q$ the unit rotation quaternion (order $[x,y,z,w]$ as everywhere in this package) and $t$ the translation read as a pure-vector dual quaternion. Applying $\hat q$ to a point $\hat v = v + \varepsilon 0$:

$$\hat v' = \hat q\, \hat v\, \hat q^{*}$$

whose **real part is a unit quaternion** $q' = q v_{\text{quat}} q^*$ (the rotation) and whose **dual part's vector** gives the translation. [S3, VERIFIED] two normalisation facts that matter for performance:

- The dual angle is $\hat\theta = \theta_0 + \varepsilon\theta$ — for a screw, $\theta = \theta_{\text{rot}} + \varepsilon\, d$ where $d$ is the translation along the axis.
- $\lVert \hat q \rVert = \lVert q_0 \rVert$, i.e. the dual quaternion norm's *dual component is zero* for a unit real part, so **full dual normalisation is unnecessary**: normalising the real part alone normalises the rotator. That is the single most-misimplemented line in DQS.

**Dual Linear Blending, exactly [S3] Eq. 11/15 and Algorithm 1:**

$$\mathrm{DLB}(\hat w; \hat q_1 \dots \hat q_n) = \frac{\sum_i \hat w_i \hat q_i}{\bigl\lVert \sum_i \hat w_i \hat q_i \bigr\rVert}$$

and, per [S3, VERIFIED], DLB is **homogeneous of degree 0 in the weights** $w$: scaling any subset of weights leaves the result unchanged provided they are not all zero. Consequences that are frequently stated wrongly:

1. **Convex weights are NOT required.** [S3] permits **negative weights** precisely because of the homogeneity. (This package still emits non-negative weights, because [S19] forbids negatives for export and LBS needs them.)
2. Because the blend is a sum of rotators in a 8-dimensional vector space, $\sum w_i \hat q_i$ can be **zero**, which is why the shipped code guards `Math.hypot(...) || 1e-12`.
3. Normalising only the real part is correct; normalising the dual part too is a **bug** that silently changes the translation.

**Antipodal alignment, [S3] Eq. (16) and Algorithm 2 with Lemma 5.** $q$ and $-q$ are the same rotation, so the blend is sign-ambiguous and can take the "long way" through configuration space. Algorithm 2 as transcribed from [S3]: set $s_1 = 0$, and for $i > 1$ set $s_i = 0$ if $\langle q_{j1}, q_{ji}\rangle \ge 0$ else $s_i = 1$, i.e. flip the sign of $\hat q_{ji}$ when its **real-part dot product with the first influence** is negative; Lemma 5 is the statement that this makes the blended rotation continuous and picks the shorter arc. Note the subtlety the shipped code implements literally — the reference is **the first influence, not the running sum**:

```js
// listing C.4 — from src/rig.mjs skinDQS, the alignment test
if (first) { sign = 1; first = false; }
else if (q[0] * rvx + q[1] * rvy + q[2] * rvz + q[3] * rw < 0) sign = -1;
```

Here `rvx..rw` is the **running sum** built so far, so the implementation aligns each quaternion to the accumulated blend rather than to $q_{j1}$. [S3] Algorithm 2 aligns to the first. The two differ when three or more influences straddle the antipode. Flagged as a deviation to verify against [S3] if you port this code — it is invisible at ≤ 2 influences and at small angles, and the collapse demo above confirms sign-invariance for the 2-influence case (`antipodal sign flipped … |v'| = 0.150000000 m`).

The shipped DQS, verbatim from `src/rig.mjs`:

```js
// listing C.5 — complete, from src/rig.mjs
// Dual quaternion skinning. q_hat = q + eps*p with p = 0.5*t*q (Kavan et al.
// 2008, Algorithm 1 + Eq. 11/15). Antipodal alignment by the sign of the
// real-part dot product against the first influence.
export function skinDQS(pos, skinIndex, skinWeight, transforms) {
  const out = new Array(pos.length);
  for (let v = 0; v < pos.length; v++) {
    let rw = 0, rvx = 0, rvy = 0, rvz = 0, pw = 0, pvx = 0, pvy = 0, pvz = 0;
    let sign = 1, first = true;
    for (let k = 0; k < 4; k++) {
      const w = skinWeight[v * 4 + k];
      if (w === 0) continue;
      const T = transforms[skinIndex[v * 4 + k]];
      const q = T.q, t = T.t;                    // t = 0.5 * p * q
      if (first) { sign = 1; first = false; }
      else if (q[0] * rvx + q[1] * rvy + q[2] * rvz + q[3] * rw < 0) sign = -1;
      rw += w * sign * q[3]; rvx += w * sign * q[0]; rvy += w * sign * q[1]; rvz += w * sign * q[2];
      pw += w * sign * t[3]; pvx += w * sign * t[0]; pvy += w * sign * t[1]; pvz += w * sign * t[2];
    }
    const n = Math.hypot(rw, rvx, rvy, rvz) || 1e-12;
    rw /= n; rvx /= n; rvy /= n; rvz /= n;
    pw /= n; pvx /= n; pvy /= n; pvz /= n;
    // t = 2 * (dual part) * conj(real part), read off the vector part. This is
    // the inverse of p_hat = 0.5 * t_hat * q used when the dual part was built.
    const r = [rvx, rvy, rvz, rw];
    const d = [pvx, pvy, pvz, pw];
    const tq = quatMul(d, [-r[0], -r[1], -r[2], r[3]]);
    const p = pos[v];
    out[v] = vadd(quatRotateLocal(r, p), [2 * tq[0], 2 * tq[1], 2 * tq[2]]);
  }
  return out;
}
```

Note line `const n = Math.hypot(rw, rvx, rvy, rvz) || 1e-12;` and the fact that **only the real part is normalised** — both dual components are divided by the *same* `n`, which is the [S3] "full dual normalisation is unnecessary" result applied correctly. `quatRotateLocal` is the standard `v + 2·cross(q_vec, cross(q_vec, v) + q_w·v)` expansion and `dualTranslate` builds `p = 0.5·t·q`:

```js
// listing C.6 — complete, from src/rig.mjs
// dual part p_hat = 0.5 * translation * q
function dualTranslate(m, q) {
  const t = [m[12], m[13], m[14]];
  const pq = quatMul([t[0], t[1], t[2], 0], q);
  return [0.5 * pq[0], 0.5 * pq[1], 0.5 * pq[2], 0.5 * pq[3]];
}
```

**Where DQS is worse, stated in the paper's own terms.** [S3] reports that DQS produces *"somewhat unnatural bulging"* under **bending** while working well under **twisting**. Our measurements corroborate the direction of that claim on a real body (§C.5: DQS elbow ring 114.8 % vs rest, arm-lift ring 213.7 %), and the remedy is a corrective that *removes* volume, which is a [18.6](corrective-deformation.md) problem, not a weighting problem. For scale/shear/non-uniform transform, DQS is **rigid-only** and [S3] §4.2 prescribes a two-phase approach; [S17] (Frozen, *Enhanced DQS for Production Use*) gives the production form: separate the scale/shear phase from the rotator phase, distinguish **compensating** from **non-compensating** joints, and bind support joints in phase 1 while leaving them unbound in phase 2. [S18] claims to remove the bulging entirely — **existence verified, content not opened, marked REPORTED**; do not rely on it.

### C.5 The measured comparison, and the log-blending trap

Full deformation sweep on character A, executed with `node tests/acceptance.mjs` (identical output to `out_acceptance.txt`). Volume is the closed signed volume of the whole skinned mesh relative to rest; ring areas are Newell-projected polygon areas of the construction's own recorded elbow (20 verts) and knee (16 verts) rings.

| Pose | LBS vol | DQS vol | max\|LBS−DQS\| (m) | worst edge stretch (LBS) | elbow ring LBS | elbow ring DQS | knee ring |
| --- | --- | --- | --- | --- | --- | --- | --- |
| rest | 0.00 % | −0.00 % | 0.00000 | 0.0 % | 100 % | 100 % | 100 % / 100 % |
| arm lift 90° (abduction) | **+0.79 %** | **+1.53 %** | 0.04849 | **172.2 %** | **174.6 %** | **213.7 %** | 100 % / 100 % |
| elbow bend 140° | −0.63 % | −0.27 % | **0.09044** | 111.6 % | **51.2 %** | **114.8 %** | 100 % / 100 % |
| elbow 140° + forearm twist 90° | −1.09 % | −0.31 % | 0.09057 | 110.7 % | **47.5 %** | **105.6 %** | 100 % / 100 % |
| deep squat (hips 120°, knees 130°) | **−36.11 %** | **−27.66 %** | 0.09241 | **1054.9 %** | 100 % | 100 % | 100 % / 100 % |
| heel lift 25° | −0.66 % | −0.72 % | 0.00328 | 67.5 % | 100 % | 100 % | 100 % / 100 % |
| asymmetric reach | −2.12 % | −1.95 % | 0.05943 | 263.3 % | 100 % | 100 % | 100 % / 100 % |

Rows read individually, because the interesting part is where the two methods *disagree*:

- **Twist is DQS's win, exactly as [S3] predicts.** Adding a 90° forearm twist to the bend takes the LBS ring from 51.2 % → **47.5 %** while DQS only goes 114.8 % → **105.6 %**. LBS loses a further 3.7 points to the twist; DQS loses 9 points *toward correct*, i.e. its bulge shrinks as the twist blends in. Global volume under the same pose: LBS −1.09 %, DQS −0.31 %.
- **Bend is DQS's cost.** At 140°, DQS over-inflates the elbow to 114.8 % of the rest section where the truth is closer to 100 %. That is the "somewhat unnatural bulging" [S3] admits, and it is why the shipped corrective targets the *LBS* deficit (51.2 %) rather than the DQS one ([18.6](corrective-deformation.md)).
- **Arm abduction shows a different failure entirely.** LBS +0.79 % volume but a 174.6 % ring and a **172.2 % worst-edge stretch** — and DQS is *worse* on both (1.53 %, 213.7 %). The stretch number says the problem is not blend non-rigidity but **weights**: the shoulder region carries `clavicle.L` on up to 98 % of armpit vertices ([18.4](weight-generation.md) §C.3), so lifting the arm drags torso skin. Switching skinning method will not help; changing the region rules will.
- **The deep squat is not a skinning-method problem.** −36.11 % vs −27.66 % is a 8.5-point gap, but *both* are catastrophic, and the localisation run (`node tests/squat_probe.mjs`) shows why: leg-region surface area stays at 97.9–98.7 % (LBS) while **pelvis-region area falls to 63.3 %** (LBS) / 92.2 % (DQS), and foldover faces rise only 89 → 101. The volume is being expelled by the hip junction weights crushing the pelvis shell, and the sampled knee ring is *uninformative* — all 16 of its vertices carry > 2 % weight on `shin.L` **only**, so that ring undergoes a rigid rotation and reports exactly 100.0 % by construction. Treat the "knee ring 100 %" column as an instrument artefact, not a pass.
- **Heel lift and asymmetric reach barely separate the methods** (max disagreement 0.00328 m and 0.05943 m). If a pose is mostly one bone per vertex, method choice is noise.

**The invariant that ties the methods together, measured.** A vertex with a **single** influence must give LBS = DQS *exactly*: one rotator blended with weight 1 is that rotator. `node tests/dqs.mjs`:

```
v 0 LBS-DQS 3.33e-16 | |LBS - chestWorld| 1.19e-1 | chestWorld vs rest 0.00e+0
   LBS 0.1159,1.2785,0.0230 DQS 0.1159,1.2785,0.0230
v 1 LBS-DQS 3.33e-16 | |LBS - chestWorld| 1.06e-1 | chestWorld vs rest 0.00e+0
   LBS -0.0941,1.2976,-0.0320 DQS -0.0941,1.2976,-0.0320
v 2 LBS-DQS 2.22e-16 | |LBS - chestWorld| 1.90e-1 | chestWorld vs rest 0.00e+0
   LBS 0.1015,1.1369,0.1014 DQS 0.1015,1.1369,0.1014
chest skinned q [0,-0.01326,0.34176,0.93969] t 0.81054,0.29479,0.01144
```

**3.33e-16 m** worst agreement across three test vertices at 40° of chest rotation (a single bone `chest`, `skinWeight = [1,0,0,0]`) — float64 epsilon, i.e. **exact**. `|LBS − chestWorld|` of 0.106–0.190 m is the vertex's real distance from the rotated bone origin (correct, not an error), and `chestWorld vs rest = 0.00e+0` confirms the skinned translation is about the bind-time origin as it must be for a pure rotation. **This is the test that would catch a broken DQS.** If your DQS does not reduce to your LBS at one influence, the bug is in your dual arithmetic, not in the pose.

And the empty-pose identity for the whole mesh: **LBS max 6.714e-8 m, DQS max 6.868e-16 m** (`node tests/acceptance.mjs`). DQS reaches float64 exactly; LBS is at the float32 position-storage floor (see [18.4](weight-generation.md) §D.7 — `ulp ≈ 1.19e-7 m` for coordinates near 1 m, so 6.714e-8 is **0.56 ulp**, which is storage, not error).

### C.6 Volume, scale, and non-uniform transforms

- **LBS** blends matrices, so a vertex between two bones at ~90° gets a blend matrix with determinant ≠ 1: volume is not preserved locally. Globally the measured change is small for limb poses (−0.3 % to −2.1 %) and large only where weights are bad (squat, pelvis).
- **DQS** blends rotators; the blended real part is normalised to unit norm, so **each vertex is moved by an isometry** and local lengths along the blend are preserved. Global volume still changes because different vertices get different isometries — DQS is not a volume-preserving map. Measured: DQS beats LBS on every flexion row above except arm lift and heel lift.
- **Non-uniform scale is out of scope for DQS.** [S3] §4.2 says so explicitly and prescribes a two-phase method; [S17] is the production write-up (phase 1 applies scale/shear with support joints bound, phase 2 blends rotators with support joints unbound). If you scale a `SkinnedMesh` non-uniformly in three.js you are back in pure LBS territory and the shear is real.
- **Alternative to DQS for twist transfer** (not implemented in this package): fit per-bone affine transforms (LBS + linear, i.e. "blending the matrices *and* their linear parts with a proper polar decomposition"), or use [S4]'s swing–twist deformer, which composes an **SLERP'd twist** with a **linearly blended swing** — a cheaper middle ground that keeps the twist without the DQS bulge. [S5] is *not* an alternative skinning method; it fits LBS parameters to example skins (muscle bulges included) and is often miscited as a DQS paper — see [sources.md](sources.md) §Corrections.
- **Log-matrix blending** ([S16]) is the third option and the one people reach for when they have read about DQS but not implemented it. [S16]'s finding is a limit, not a recommendation: log-matrix blending **is not robust beyond roughly 90° of twist or bend because the matrix logarithm's inverse is non-injective**. Our own arm-lift (90° abduction) and elbow-bend (140°) rows are both outside that range, so do not expect it to rescue this character.

---

## D. Build

### D.1 How a pose becomes the transform list both skinners consume

```js
// listing D.1 — complete, from src/rig.mjs
export function poseTransforms(spec, boneOrder, pose) {
  const worldPose = {}, worldRest = {};
  const out = [];
  for (const id of boneOrder) {
    const j = spec.joints[id];
    // A pose entry is a delta composed onto the rest rotation, so an empty pose
    // reproduces the bind exactly and M_k B_k^-1 is the identity.
    const delta = (pose && pose[id] && pose[id].rotation) || [0, 0, 0, 1];
    const localQ = quatNormalize(quatMul(j.localRotation, delta));
    const localT = (pose && pose[id] && pose[id].translation) || j.localTranslation;
    const mL = matFromPosQuat(localT, localQ);
    const mR = matFromPosQuat(j.localTranslation, j.localRotation);
    const w = j.parent ? matMul(worldPose[j.parent], mL) : mL;
    const wr = j.parent ? matMul(worldRest[j.parent], mR) : mR;
    worldPose[id] = w;
    worldRest[id] = wr;
    // exactly Skeleton.update(): boneMatrices[i] = bone.matrixWorld * boneInverses[i]
    const skinned = matMul(w, invertRigid(wr));
    const q = quatFromMatrix(skinned);
    out.push({ id, m: skinned, q, t: dualTranslate(skinned, q), restWorld: [wr[12], wr[13], wr[14]] });
  }
  return out;
}
```

The loop is valid only because `Object.keys(spec.joints)` puts every parent before its child (see [18.1](skeleton-and-spaces.md)); `worldPose[j.parent]` is read before it exists otherwise. It mirrors three.js exactly: `boneMatrices[i] = bone.matrixWorld * boneInverses[i]`, VERIFIED in `node_modules/three/src/objects/Skeleton.js` `update()`:

```js
const matrix = bones[ i ] ? bones[ i ].matrixWorld : _identityMatrix;
_offsetMatrix.multiplyMatrices( matrix, boneInverses[ i ] );
_offsetMatrix.toArray( boneMatrices, i * 16 );
```

### D.2 Two bugs this build actually shipped, and the tests that caught them

This is the most valuable section in the chapter. Both are arithmetic-adjacency errors that a plausible-looking test cannot see.

**Bug 1 — `invertRigid` computed −R·t instead of −Rᵀ·t.** For a column-major rigid matrix the inverse is

$$\begin{bmatrix} R & t \\ 0 & 1 \end{bmatrix}^{-1} = \begin{bmatrix} R^{\mathsf T} & -R^{\mathsf T} t \\ 0 & 1 \end{bmatrix}$$

because $R^{-1} = R^{\mathsf T}$ only for an orthonormal $R$. Writing $-R\,t$ produces a position error that **grows with the bone's rotation** and is zero at identity. It showed up as a **0.27 m deviation at the clavicle** in this package's own empty-pose identity test; after the fix the same test reads **6.714e-8 m** (LBS) and **6.868e-16 m** (DQS). The corrected code, verbatim:

```js
// listing D.2 — complete, from src/rig.mjs. The comment is the lesson.
function invertRigid(m) {
  // Column-major rigid matrix: M[i][j] = m[j*4+i]. The inverse is
  //   [ R^T | -R^T t ]
  // The translation term is -R^T t, NOT -R t. Writing R t leaves a position
  // error that grows with the bone's rotation; that single transpose bug showed
  // up as a 0.27 m deviation at the clavicle in this package's own identity test.
  const t = [m[12], m[13], m[14]];
  const it = [
    -(m[0] * t[0] + m[1] * t[1] + m[2] * t[2]),
    -(m[4] * t[0] + m[5] * t[1] + m[6] * t[2]),
    -(m[8] * t[0] + m[9] * t[1] + m[10] * t[2])
  ];
  return new Float64Array([m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, it[0], it[1], it[2], 1]);
}
```

Read `it[0] = -(m[0]*t0 + m[1]*t1 + m[2]*t2)`: that is the **first column** of $M$ dotted with $t$, i.e. row 0 of $R^{\mathsf T}$ times $t$. Correct.

**Bug 2 — `quatFromMatrix` written with row-major indices returns the conjugate.** In column-major storage $M[i][j] = m[j\cdot4+i]$, so

$$x = M[2][1] - M[1][2] = m[6] - m[9]$$

and *not* the familiar `m[9] - m[6]`. Using the row-major expression yields $q^* = q^{-1}$, an **inverse rotation**. **An identity-pose test cannot catch this, because a zero rotation is self-inverse.** It was caught by the single-bone LBS-vs-DQS equality invariant (§C.5) — under a 40° rotation the two methods stopped agreeing — and by the same reasoning the shipped `quatFromMatrix` is written to make the storage order explicit:

```js
// listing D.3 — complete, from src/rig.mjs
export function quatFromMatrix(m) {
  // Column-major storage: M[i][j] = m[j*4+i]. The vector part of the extracted
  // quaternion is therefore
  //   x = (M[2][1] - M[1][2]) = m[6] - m[9]
  // and NOT the row-major m[9] - m[6]. Reading it the row-major way returns the
  // conjugate, i.e. the inverse rotation, which an identity-pose test cannot see
  // because a zero rotation is its own inverse.
  const tr = m[0] + m[5] + m[10];
  let q;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    q = [(m[6] - m[9]) / s, (m[8] - m[2]) / s, (m[1] - m[4]) / s, 0.25 * s];
  } else if (m[0] > m[5] && m[0] > m[10]) {
    const s = Math.sqrt(1 + m[0] - m[5] - m[10]) * 2;
    q = [0.25 * s, (m[4] + m[1]) / s, (m[8] + m[2]) / s, (m[6] - m[9]) / s];
  } else if (m[5] > m[10]) {
    const s = Math.sqrt(1 + m[5] - m[0] - m[10]) * 2;
    q = [(m[4] + m[1]) / s, 0.25 * s, (m[9] + m[5]) / s, (m[8] - m[2]) / s];
  } else {
    const s = Math.sqrt(1 + m[10] - m[0] - m[5]) * 2;
    q = [(m[8] + m[2]) / s, (m[9] + m[5]) / s, 0.25 * s, (m[1] - m[4]) / s];
  }
  return quatNormalize(q);
}
```

**The lesson, generalised into a rule:** an identity test validates only that your code fixes the identity element. It is blind to every error in the conjugate/inverse class, because those errors vanish at identity. Minimum test set for any skinning implementation: (1) empty pose → identity to a few float32 ulp; (2) **one bone, one influence, non-zero angle → LBS == DQS**; (3) one bone, weight 1 → the deformed vertex equals the analytically rotated vertex about that bone's rest world position; (4) two bones at 180° with equal weights → the LBS vertex is at the joint and the DQS vertex is not. (3) is what the acceptance script's `AT-A2 single-bone test` line is for; on the shipped mesh it reports **`0 vertices with weight > 0.999 on upperArm.L, worst deviation 0.000e+0 m`** — which *passes* but proves nothing, because no vertex qualified. That is a **vacuous test** and a defect in the acceptance harness: the falloff with `d0` and `clavicle.L`'s region reach means no arm vertex is ever pure single-bone. Fix by rotating `toe.L` or by temporarily forcing a pure weight set.

### D.3 Normals under skinning: when the missing inverse-transpose is wrong

three.js blends the *matrix* and applies it directly to the normal ([S26], VERIFIED listing at the top of §B): `skinMatrix = Σ wₖ Cₖ`, then `objectNormal = skinMatrix · objectNormal`. There is **no inverse-transpose**.

| Condition | Is that correct? |
| --- | --- |
| Every $C_k$ is a pure rotation ($\det = 1$, orthonormal) **and** $\sum w = 1$ | Not strictly: $\sum w_k R_k$ is not orthogonal, so the result is a rotated *and* sheared vector. But for two nearby bones the shear is second-order and re-normalising the (already unit-length) `objectNormal` after the blend — which three's fragment stage does — hides it. Acceptable, and this is what every shipped three.js character does. |
| Bones carry **non-uniform scale** | **Wrong, visibly.** The correct transform for normals is $(C^{\mathsf T})^{-1}$ (or $C$ if $C$ is a similarity). A bone scaled $(1, 1, 0.3)$ will make the shader's normals non-perpendicular to the deformed surface — the classic "squashed bone, specular highlight slides" artefact. |
| Large-angle blends (the elbow at 140°, the arm at 90° abduction) | **Wrong enough to see**: the same non-orthogonality that collapses the ring area also tilts the normal by the shear angle. Measured worst edge stretch of 172.2 % (arm lift) and 111.6 % (elbow) means the *tangent* plane is heavily sheared, so the blended normal is off the true surface normal by many degrees. This shows up as a moving highlight that slides across a bend rather than staying anchored. Inspect moving highlights, not just silhouettes — the acceptance pass here did not render, so this specific consequence is an **expectation, not a verified observation**. |
| Tangents (`USE_TANGENT`) | Also blended by `skinMatrix` with no inverse-transpose, so normal-map lighting (NRR) inherits the same shear error, plus loss of orthonormality between normal and tangent. |

Repair options, cheapest first: keep bones un-scaled and put scale in the mesh's own matrix; if you must scale, patch `skinnormal_vertex` to compute `transpose(inverse(mat3(skinMatrix)))` (expensive per vertex, and `inverse` is not available in all GLSL ES versions — do it analytically for a 3×3); or skin normals from a DQS real part, which *is* a rotator and needs no inverse-transpose by definition.

### D.4 Performance and renderer limits (measured + VERIFIED source)

CPU reference costs, single-threaded Node v24.15.0, `Float64Array`/plain-array code, character A:

| Operation | Cost | Notes |
| --- | --- | --- |
| `generateWeights` (whole rig) | 19.2–22.2 ms | one-time, CPU, fine at load |
| `poseTransforms` (22 bones, full hierarchy + quaternion extraction) | 0.128 ms / call | per frame |
| `skinLBS` over 1570 vertices | **0.074 ms** | reference only |
| `skinDQS` over 1570 vertices | **0.497 ms** | ≈ **6.7× LBS** on the CPU |

**Do not skin on the CPU for rendering.** Three.js never does: `USE_SKINNING` is defined purely from the object type — VERIFIED at `node_modules/three/src/renderers/webgl/WebGLPrograms.js:339`, `skinning: object.isSkinnedMesh === true`, consumed at `WebGLProgram.js:538` as `parameters.skinning ? '#define USE_SKINNING' : ''`. There is no flag to select a CPU path, and a CPU skinned mesh cannot feed the GPU per frame at any reasonable cost. The **only** legitimate CPU skinning is `SkinnedMesh.getVertexPosition()` / `applyBoneTransform()` for raycasting, physics and tests — and note that `computeBoundingBox`/`computeBoundingSphere` on `SkinnedMesh` iterate **every vertex** calling `getVertexPosition` (VERIFIED: `node_modules/three/src/objects/SkinnedMesh.js` lines 125 and 154), so calling them every frame on a hero character is a full CPU skin per frame. Call them once, then pad or manage the bound yourself.

**Bone delivery in r187 is a texture, always.** VERIFIED from `node_modules/three/src/renderers/shaders/ShaderChunk/skinning_pars_vertex.glsl.js`: the only declaration is `uniform highp sampler2D boneTexture;` and `getBoneMatrix` reconstructs a `mat4` from four `texelFetch` calls. **There is no `mat4 boneMatrices[N]` uniform-array path left in r187** — if you remember one, and the associated per-platform uniform-count limit, that is superseded. Wiring: `WebGLRenderer` calls `if ( skeleton.boneTexture === null ) skeleton.computeBoneTexture();` then sets `boneTexture` (VERIFIED `WebGLRenderer.js` ~2707–2709).

`Skeleton.computeBoneTexture()` sizing, VERIFIED from source with its own comment:

```js
// layout (1 matrix = 4 pixels)
//      RGBA RGBA RGBA RGBA (=> column1, column2, column3, column4)
//  with  8x8  pixel texture max   16 bones * 4 pixels =  (8 * 8)
//       16x16 pixel texture max   64 bones * 4 pixels = (16 * 16)
//       32x32 pixel texture max  256 bones * 4 pixels = (32 * 32)
//       64x64 pixel texture max 1024 bones * 4 pixels = (64 * 64)
let size = Math.sqrt( this.bones.length * 4 ); // 4 pixels needed for 1 matrix
size = Math.ceil( size / 4 ) * 4;
size = Math.max( size, 4 );
const boneMatrices = new Float32Array( size * size * 4 );
```

For the shipped 22 bones: $\lceil \sqrt{88}/4\rceil \cdot 4 = \lceil 2.345\rceil \cdot 4 = 12$, so a **12×12 RGBA32F** texture holding up to 36 bones, of which 22 are used. Two operational consequences: (a) `boneMatrices` is **`Float32Array`**, so every bone matrix is quantised to float32 *before* the shader sees it — the direct cause of the 1.054e-7 m rest deviation in [18.4](weight-generation.md) §D.7; (b) the texture is allocated once by `computeBoneTexture`, and `Skeleton.update()` writes into `this.boneMatrices` which `computeBoneTexture` **replaced** with the padded array, and then sets `boneTexture.needsUpdate = true`. If you add bones after the first render you must force `computeBoneTexture()` again or the extra bones read as whatever the padding held.

Per-frame cost, VERIFIED at `node_modules/three/src/renderers/webgl/WebGLObjects.js:46`: for each rendered `SkinnedMesh`, `if (updateMap.get(skeleton) !== frame) { skeleton.update(); updateMap.set(skeleton, frame); }` — so `Skeleton.update()` runs **once per skeleton per rendered frame**, regardless of how many meshes share it. Sharing a skeleton across LODs is therefore free in a way that sharing across separately-updated scenes is not.

### D.5 Custom shader work required for DQS

Because there is no DQS in core or addons, shipping it means replacing the matrix blend with a rotator blend. Per bone you must deliver 8 floats (the real + dual quaternion) instead of 16 (the matrix) — cheaper to upload, more arithmetic in the shader — and you must extract $q, p$ on the CPU from the *same* `M_k B_k^{-1}` product, i.e. `quatFromMatrix` + `dualTranslate` from §D.2, keeping their column-major handling exact.

Two supported routes:

```js
// Route 1 — onBeforeCompile. Educational skeleton, NOT a finished patch:
// you must add the dual-quaternion attribute/uniform, the DLB function, and
// the alignment loop, then replace BOTH chunk includes.
mat.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <skinbase_vertex>', DUAL_FROM_TEXTURE_DECL)   // your sampler + fetch
    .replace('#include <skinning_vertex>',  DQS_POSITION_BLEND)
    .replace('#include <skinnormal_vertex>', DQS_NORMAL_BLEND);      // rotator: no inverse-transpose needed
  mat.customProgramCacheKey = () => 'dqs-v1';                       // REQUIRED, else programs are shared with LBS
};
```

```js
// Route 2 — TSL (Node material). The chunk you are replacing is
// skinning_vertex; the node equivalent composes the same DLB. Sketch only:
// skinningPositionNode / positionLocal pipeline, sampling your dual-quat texture
// with textureLoad, then applying q*(v + eps*0)*q* by hand.
```

Non-negotiable details, each of which is a silent-failure bug:

1. **`customProgramCacheKey`.** Without it, two materials that differ only by this patch reuse one compiled program.
2. **Skin normals with the rotator.** After DLB the real part is unit-norm by construction, so `objectNormal = q' * n * q'⁻¹` is exactly right and needs no inverse-transpose — this *removes* the §D.3 defect class. Do not re-blend matrices for normals in a DQS patch.
3. **Bind matrix handling.** The LBS chunk wraps with `bindMatrix`/`bindMatrixInverse`. DQS must do the same, or `DetachedBindMode` skeletons and transformed meshes break (see [18.3](threejs-binding.md)).
4. **Depth/shadow parity — the requirement people forget.** VERIFIED chunk order in the depth-producing shader libraries at r187:

   | ShaderLib file | VERIFIED line numbers | Vertex chunk order |
   | --- | --- | --- |
   | `meshphysical.glsl.js` | 40, 41, 42 | `begin_vertex` → `morphtarget_vertex` → **`skinning_vertex`** |
   | `shadow.glsl.js` | ~18, 21, 22, 23 | `begin_vertex` → `morphtarget_vertex` → **`skinning_vertex`** |
   | `depth.glsl.js` | 33, 34, 35 | `begin_vertex` → `morphtarget_vertex` → **`skinning_vertex`** |
   | `distance.glsl.js` | 31, 32, 33 | `begin_vertex` → `morphtarget_vertex` → **`skinning_vertex`** |

   The same `#include <skinning_vertex>` chunk text is compiled into **four or more** shader programs. If you patch only `MeshStandardMaterial`, the *shadow map and any depth pass still skin with LBS*, so the shadow silhouette and the lit silhouette disagree — a bent elbow casts a straight elbow's shadow, and depth-of-field / soft-particle / SSAO edges are wrong everywhere the methods differ, i.e. exactly at the joints, by up to the measured **0.09044 m** (≈ 26–103 px, [18.4](weight-generation.md) §D.7). Patch the chunk **globally** via `THREE.ShaderChunk.skinning_vertex = …`, or patch every affected library, and verify by rendering a skinned mesh onto a receiving plane in a strong directional light at a bent pose.
5. **CPU/GPU parity for physics.** Any raycast, cloth or contact you compute with `applyBoneTransform` is LBS. If the render is DQS, the contact point is on a surface you are not drawing. State the error budget (§C.5's max method difference is your bound).

### D.6 Decision for this package

Ship **LBS** on the GPU (free, correct, four influences) plus the **CPU DQS as a diagnostic**, plus a **corrective for the elbow** ([18.6](corrective-deformation.md)). Rationale, from the measurements: DQS wins decisively only on the forearm twist (47.5 % → 105.6 % ring) and the squat (−36.11 % → −27.66 %), and it *loses* on the shoulder (174.6 % → 213.7 % ring) where the real fault is weights. A corrective that restores 17 points of the 48.8-point elbow collapse ([18.6](corrective-deformation.md) §D) closes about a third of the gap that DQS would have closed, without patching four shader libraries and a depth pass. Adopt DQS only when pronation-heavy shots make the twist deficit the dominant complaint — and then adopt it together with a bulge-reduction corrective, because [S3]'s own limitation note and our 114.8 % elbow ring agree.

---

## E. Errors

| Symptom | Likely cause | Diagnostic | Repair |
| --- | --- | --- | --- |
| Character is inside-out / collapses to a smear at one joint | 180°-class fold under LBS (§C.2) | set both bones to 90° and 179°; watch the ring area | weights: widen the blend band so no vertex straddles 180°; or DQS for that joint |
| Forearm skin rotates with the upper arm (twist not transferred) or a spiral crease | twist loss / candy wrapper, §C.3 | measure the ring area + rotation of a mid-forearm ring | DQS, or a swing–twist deformer [S4]; check for a missing twist bone |
| Joint inflates like a balloon when bent | DQS bulge ([S3], our 114.8 % / 213.7 %) | ring area > ~110 % under DQS while LBS is ≤ 100 % | negative/contractive corrective ([18.6](corrective-deformation.md)); [S18] claims a method (REPORTED, not opened) |
| Vertex rotates the wrong way by a small angle | `quatFromMatrix` conjugate bug (§D.2, bug 2) | the single-influence LBS==DQS test | fix the column-major index order; **do not** rely on an identity test |
| Vertex drifts further off the more the bone rotates | `−R t` instead of `−Rᵀ t` (§D.2, bug 1) | empty-pose identity, then the same at 45° | `invertRigid` as listed |
| Mesh is 1.8 m from where it should be at rest | calling `applyBoneTransform(i, target)` with a fresh `Vector3(0,0,0)` instead of `getVertexPosition(i, target)` — you skinned the origin | read back with `getVertexPosition(i, v.set(0,0,0))` | use `getVertexPosition` (this exact mistake is documented in the acceptance script's comment) |
| Shadow silhouette does not match the body | custom skinning patched only the colour material | render against a receiving plane | §D.5 item 4 |
| Specular highlight slides on a bent limb | blended normal without inverse-transpose under shear (§D.3) | compare `computeVertexNormals` on the deformed mesh against the shader normal | rotator-based normals, or keep bones unscaled |
| Extra bones freeze after you add them | `boneTexture` not recomputed | inspect `skeleton.boneTexture.image.width` vs needed size | `skeleton.computeBoneTexture()` after the change |
| `more than 4 influences` silently ignored | attribute has `itemSize` 4 / chunk adds four terms | `geometry.attributes.skinWeight.itemSize` | patch the chunk **and** `skinning_pars_vertex` **and** the depth/normal libs |
| DQS differs from LBS on a vertex that touches only one bone | broken dual arithmetic (§C.5) | `node tests/dqs.mjs` must report ≤ ~1e-15 | fix `dualTranslate` or the `2·dual·conj(real)` reconstruction |

---

## F. Skill rule

1. **Three.js r187 = LBS, 4 influences, GPU.** `USE_SKINNING` comes from `object.isSkinnedMesh`; the influence count is the number of `skinned +=` lines in `skinning_vertex.glsl.js`. Nothing about skinning is configurable without patching a chunk.
2. **Know the collapse exactly**: equal weights across a 180° fold put the vertex *on the joint*, and the surviving component is the one along the fold axis. `|v'|/r = sqrt(wA² + wB² + 2 wA wB cos Δθ)`. Reproduce it with `node tests/collapse_demo.mjs` before "fixing" it.
3. **DQS normalises the real part only** ([S3]: $\lVert\hat q\rVert = \lVert q_0\rVert$), and **does not require convex weights** (DLB is homogeneous of degree 0 in $w$). It is rigid-only; non-uniform scale needs the two-phase form [S3] §4.2, [S17].
4. **Antipodal alignment is not optional** for ≥3 influences; [S3] Eq. 16 / Algorithm 2 aligns to the *first* influence, and this package's CPU reference aligns to the *running sum* — know which one your port implements.
5. **Ship these four tests for any skinner**: empty pose → identity within a few float32 ulp; one influence at a non-zero angle → LBS == DQS (measured 3.33e-16 m); single bone weight 1 → analytic rotation about the bone's rest world position; two bones at 180° → LBS at the joint, DQS not. An identity test alone is blind to conjugate/inverse bugs.
6. **Blending matrices without an inverse-transpose is fine for unit rotations of nearby bones and wrong under scale or heavy shear** — and both conditions occur in this build (172.2 % worst edge stretch).
7. **If you change skinning, change the depth and shadow paths too.** `shadow`, `depth` and `distance` all include `skinning_vertex`; a mismatch is a 0.09 m / tens-of-pixels silhouette error at a joint.
8. **Do not skin on the CPU for rendering, and do not call `SkinnedMesh.computeBoundingSphere()` per frame** — both are a full CPU skin.
9. Cite LBS to Lander 1998 [S1]. There is no peer-reviewed "first LBS paper"; do not invent one.
