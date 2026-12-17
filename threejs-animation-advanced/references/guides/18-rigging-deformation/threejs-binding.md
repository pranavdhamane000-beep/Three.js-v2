[Package index](../index-human-14-18.md) / [Rigging and deformation](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Three.js skinning binding — `Bone`, `Skeleton`, `SkinnedMesh` (r187)

**Guide 18** · Topic 18.3 · Three.js binding, verified against r187

> **Read when** a procedural character will not bind, is glued to its bind pose after posing, collapses toward the origin when animated, raycasts the wrong way, or shows a normal/lighting seam along a bent limb — and you need the exact line of `three@0.187.0` that decides the behaviour rather than a documentation paraphrase.

**Required inputs**
- A `BufferGeometry` with a `position` attribute already in **mesh-local** (bind) space, plus `skinIndex` and `skinWeight` attributes (Topic 18.4).
- A hierarchy of `THREE.Bone` nodes whose rest transforms come from the same landmarks as the mesh (Topic 18.1, `../legacy-interface-v1.md` §2–3).
- The pinned package. Everything below was read from `node_modules/three` at **REVISION 187** (`three@0.187.0`), not recalled from docs.

**Expected outputs**
- A bound `THREE.SkinnedMesh` whose rest skin reproduces the undeformed vertices to the float32 floor (measured, §Tests).
- A trace of every matrix the renderer touches, so you can predict GPU vs CPU disagreement.
- Three named tests — rest identity, transformed-mesh, one-bone — with what this build measured and what it did **not**.

**Prerequisites** · [18.1 skeleton-and-spaces](skeleton-and-spaces.md) (bone bases, inverse bind matrices, quaternion `[x,y,z,w]`), [18.4 weight-generation](weight-generation.md) (what a legal weight row looks like), [v1 interface](../legacy-interface-v1.md).

**Related topics** · [18.1](skeleton-and-spaces.md) · [18.4](weight-generation.md) · [18.5 skinning-methods](skinning-methods.md) · [14.8 topology-and-surface](../14-human-construction/topology-and-surface.md) · [18.7 retargeting](retargeting.md) · [v1 interface](../legacy-interface-v1.md)

> **Correction warning.** Two API facts that circulate as `BufferGeometry` methods or `Object3D` helpers are **not** true in r187: `normalizeSkinWeights()` lives on `SkinnedMesh` (`src/objects/SkinnedMesh.js:262`), never on `BufferGeometry` (a search of `src/core/BufferGeometry.js` finds no such method — **NOT-FOUND**); and the per-vertex CPU helper is `applyBoneTransform(index, target)` (`src/objects/SkinnedMesh.js:319`), not the old `boneTransform` name. A third warning specific to this build: `applyBoneTransform` does **not** read the position attribute — feeding it a fresh `Vector3` skins the **origin**, which is how this package's own rest check first reported a spurious **1.8 m** error before it was fixed to call `getVertexPosition` instead (`tests/acceptance.mjs:81-83`). Every three.js claim below carries a file:line read from the installed package and a provenance label: **[core]**, **[addon]**, **[custom]**, **[research]**.

---

## A. The three objects, and who owns what

The skinned stack is three cooperating objects, all **[core]**:

| Object | File (r187) | What it stores | What it never stores |
| --- | --- | --- | --- |
| `Bone` | `src/objects/Bone.js:17` | `isBone = true` (`:33`), `type = 'Bone'` (`:35`). It is a plain `Object3D`: `position`, `quaternion`, `scale`, `matrixWorld`, parent links. | Any skinning role of its own. A bone is just a node; the `Skeleton` decides which bones are in the palette and in what array order. |
| `Skeleton` | `src/objects/Skeleton.js:37` | `bones[]` (`:55`), `boneInverses[]` (`:62`), flat `boneMatrices` Float32Array (`:71`, `:114`), optional `boneTexture` (`:89`). | It does not own the bind matrix. The mesh does. |
| `SkinnedMesh` | `src/objects/SkinnedMesh.js:38` | `bindMode` (`:69`), `bindMatrix` (`:76`), `bindMatrixInverse` (`:83`), the `skeleton` reference, and CPU geometry helpers. | It does not recompute bone inverses on every bind unless asked (§B). |

The array **order** of `Skeleton.bones` is the index space of `skinIndex`. Vertex bone index `i` selects `skeleton.bones[i]` / `skeleton.boneInverses[i]`. In this package the order is `Object.keys(spec.joints)` — the 22 joint IDs of the contract, so index 0 = `root`, index 21 = `toe.R`. The measured `skinIndex` maximum is therefore 21 with 22 bones (`out_acceptance.txt`, A2). **This coupling of order ↔ weight index is a [custom] invariant, not a three.js guarantee**: reorder the bones array and every weight becomes a different bone.

```mermaid
graph LR
  M[SkinnedMesh] -->|skeleton ref| S[Skeleton]
  S -->|bones[i], boneInverses[i]| B0[Bone root]
  B0 --> B1[Bone pelvis]
  B1 --> B2[Bone ...]
  M -->|bindMatrix, bindMatrixInverse| G[(geometry: position, skinIndex, skinWeight)]
```

*Plain-language equivalent.* The `SkinnedMesh` holds the geometry and two base matrices and points at one `Skeleton`. The `Skeleton` is just two parallel arrays — the bones and their inverse bind matrices — plus a flat buffer the shader reads. A vertex's `skinIndex` is an offset into those arrays, so the arrays' order is part of the contract.

## B. `bind`, `calculateInverses`, and the initialization order trap

`SkinnedMesh.bind(skeleton, bindMatrix?)` — `src/objects/SkinnedMesh.js:230`:

```js
// [core] SkinnedMesh.js:230-247, abbreviated to the verified branch
bind( skeleton, bindMatrix ) {
  this.skeleton = skeleton;
  if ( bindMatrix === undefined ) {
    this.updateMatrixWorld( true );       // :236  mesh world must be current
    this.skeleton.calculateInverses();    // :238  inverses FROM bone.matrixWorld now
    bindMatrix = this.matrixWorld;        // :240  mesh world IS the bind matrix
  }
  this.bindMatrix.copy( bindMatrix );                       // :244
  this.bindMatrixInverse.copy( bindMatrix ).invert();       // :245
}
```

Two consequences that are easy to get wrong:

1. **`calculateInverses` runs only in the no-argument branch.** If you pass an explicit `bindMatrix`, the skeleton keeps whatever `boneInverses` it already had — and those were computed once inside `Skeleton`'s constructor (`src/objects/Skeleton.js:118-120` → `:148`). So both the `Skeleton` **and** `bind()` snapshot the bones' **world** matrices at the moment of the call. `calculateInverses` (`Skeleton.js:148`) does exactly `boneInverses[i] = bone[i].matrixWorld⁻¹` (`:158`), reading the **already-updated** `matrixWorld`.

2. Therefore the initialization order is fixed, not stylistic: pose the hierarchy in rest → `updateMatrixWorld(true)` **on the bones** → build `Skeleton` → `bind()`. If you pose *after* the skeleton exists and then bind with no argument, you have silently reset `boneInverses` to the *posed* frames and the character is glued to that pose. The shipped code does the ordering explicitly (`tests/acceptance.mjs:73-80`):

```js
// [custom] driver code that respects the r187 order
const { bones, order } = skeletonFromSpec(THREE, spec); // position+quaternion set from spec.joints
skinnedMesh.add(root);
skinnedMesh.updateMatrixWorld(true);      // mesh world -> identity here
root.updateMatrixWorld(true);             // every bone.matrixWorld current, at REST
const skeleton = new THREE.Skeleton(order.map(id => bones[id])); // calcInverses at rest
skinnedMesh.bind(skeleton);               // bindMatrix = mesh.matrixWorld (identity)
```

`Skeleton.pose()` (`src/objects/Skeleton.js:171`) is the escape hatch: it recovers each bone's bind-time world matrix from `boneInverses[i]` inverted (`:181`), then re-derives local `position/quaternion/scale` (`:195-206`). Use it to snap back to rest after editing bones, not to fix a mis-ordered bind.

## C. Bind modes — what a moving mesh does to the skin

`bindMode` defaults to `AttachedBindMode` (`src/objects/SkinnedMesh.js:69`; the two constants are imported from `../constants.js` at `:8`). The behaviour lives entirely in `updateMatrixWorld`:

```js
// [core] SkinnedMesh.js:290-308
updateMatrixWorld( force ) {
  super.updateMatrixWorld( force );                      // :292 refresh this.matrixWorld
  if ( this.bindMode === AttachedBindMode )
    this.bindMatrixInverse.copy( this.matrixWorld ).invert();   // :296  tracks the MESH
  else if ( this.bindMode === DetachedBindMode )
    this.bindMatrixInverse.copy( this.bindMatrix ).invert();    // :300  tracks the STORED bind
  else warn( 'SkinnedMesh: Unrecognized bindMode: ' + this.bindMode ); // :304
}
```

- **Attached** (default): `bindMatrixInverse` is recomputed from the mesh's live `matrixWorld` **every** matrix update. This is the "shares the skeleton's world space" mode: the bones are children of (or co-move with) the mesh, so when you move the mesh, the skinned result moves rigidly with it — you are placing a whole character by transforming the mesh, which is what you want for one mesh per character.
- **Detached**: `bindMatrixInverse` is fixed to the `bindMatrix` captured at bind time. Moving the mesh's `matrixWorld` does **not** drag the skin out of the original bind space. This is for **sharing one skeleton across several meshes** (swap a head, a coat, a weapon onto the same rig) — the second mesh must not pull the bones.

The matrix palette the shader ultimately sees is `M_k · B_k⁻¹` where `M_k = bone[k].matrixWorld` and `B_k⁻¹ = boneInverses[k]`; the mesh base matrices wrap it on the outside (see §F). The CPU mirror of the whole thing, in the exact GPU order, is `applyBoneTransform` (`SkinnedMesh.js:319`): it maps the input through `bindMatrix` (`:339`), blends `bone.matrixWorld · boneInverses` (`:349`) by weight (`:351`), and finally applies `bindMatrixInverse` (`:364`).

> **This is analytical from source.** This pass did **not** render a mesh at a non-identity transform and re-measure the skin; the round-trip number we did measure (`local→world→local`, 4.441e-16 m for A, 2.776e-16 m for B, `out_acceptance.txt` A2) exercises `Matrix4.invert`, not a moved-mesh skin. The transformed-mesh test below is therefore marked as *proposed*, not *executed*.

## D. `skinIndex` / `skinWeight` and the four-influence ceiling

The shader chunk `skinbase_vertex.glsl.js` fetches exactly four matrices, one per weight slot, no more, no fewer:

```glsl
// [core] src/renderers/shaders/ShaderChunk/skinbase_vertex.glsl.js:4-7
mat4 boneMatX = getBoneMatrix( skinIndex.x );
mat4 boneMatY = getBoneMatrix( skinIndex.y );
mat4 boneMatZ = getBoneMatrix( skinIndex.z );
mat4 boneMatW = getBoneMatrix( skinIndex.w );
```

`skinIndex` is a vec4 and `skinWeight` is a vec4, so **four influences per vertex is the hard limit in core**, and `normalizeSkinWeights` divides by the 4-component L1 sum:

```js
// [core] SkinnedMesh.js:262-288, verified
const scale = 1.0 / vector.manhattanLength();       // :272  |x|+|y|+|z|+|w|
if ( scale !== Infinity ) vector.multiplyScalar( scale );  // :274-276
else vector.set( 1, 0, 0, 0 );                        // :280  zero-sum fallback
skinWeight.setXYZW( i, vector.x, vector.y, vector.z, vector.w ); // :284
```

Note `manhattanLength()` is the sum of **absolute** values (`:272`), so it only behaves as "weights sum to one" when weights are non-negative. A negative weight passes normalisation into a value that still sums to 1 but produces the well-known inside-out collapse; keep weights ≥ 0 at generation (Topic 18.4). The zero-sum fallback to `(1,0,0,0)` (`:280`) means an all-zero row silently becomes **100 % bone 0** rather than collapsing — bone 0 in this build is `root`, so a dropped region becomes a rigid blob welded to the pelvis, a subtle failure mode to test for.

Measured weight quality for the shipped bind (`out_acceptance.txt`, A2, character A): sums within `[0.999999955297, 1.000000037253]`, **0** invalid entries (no negative weights, no `skinIndex ≥ boneCount`), **0** unused bones, mean **2.973** influences per vertex, 122 vertices with a single influence, 640 with four. (The requesting brief listed 2.973 / 122→126 / 640→641; the values above are what `node tests/acceptance.mjs` reproduces today — see the disclosure note in [18.8 rig-study](rig-study.md#reproducing).)

## E. The matrix palette and the bone-texture path

In r187 the vertex program **always** reads bone matrices from a texture, not from a uniform array. `skinning_pars_vertex.glsl.js` defines only a `sampler2D boneTexture` and a `getBoneMatrix` that pulls four consecutive texels per matrix:

```glsl
// [core] src/renderers/shaders/ShaderChunk/skinning_pars_vertex.glsl.js:7-20
uniform highp sampler2D boneTexture;
mat4 getBoneMatrix( const in float i ) {
  int size = textureSize( boneTexture, 0 ).x;
  int j = int( i ) * 4; int x = j % size; int y = j / size;   // 4 texels = 1 matrix
  vec4 v1 = texelFetch( boneTexture, ivec2( x,   y ), 0 );
  vec4 v2 = texelFetch( boneTexture, ivec2( x+1, y ), 0 );
  vec4 v3 = texelFetch( boneTexture, ivec2( x+2, y ), 0 );
  vec4 v4 = texelFetch( boneTexture, ivec2( x+3, y ), 0 );
  return mat4( v1, v2, v3, v4 );
}
```

The texture is built lazily. The renderer, when it sees a skinned mesh, asks the skeleton for its texture and computes one if missing:

```js
// [core] src/renderers/WebGLRenderer.js:2698-2709
if ( object.isSkinnedMesh ) {
  p_uniforms.setOptional( _gl, object, 'bindMatrix' );
  p_uniforms.setOptional( _gl, object, 'bindMatrixInverse' );
  const skeleton = object.skeleton;
  if ( skeleton ) {
    if ( skeleton.boneTexture === null ) skeleton.computeBoneTexture();  // :2707
    p_uniforms.setValue( _gl, 'boneTexture', skeleton.boneTexture, textures ); // :2709
  }
}
```

`computeBoneTexture` (`src/objects/Skeleton.js:261`) sizes the square texture as `size = ceil( sqrt(bones·4) / 4 ) · 4`, floored at 4 (`:270-272`), allocated `Float32Array(size*size*4)` and wrapped in a `DataTexture(..., RGBAFormat, FloatType)` (`:274-277`). For the 22-bone build that is `sqrt(88) ≈ 9.38 → ceil(9.38/4)=3 → 3·4 = 12`, i.e. a 12×12 float32 RGBA texture (144 texels ≥ 88 needed). The comment in `Skeleton.js:263-268` spells the ladder: 8×8 → 16 bones, 16×16 → 64, 32×32 → 256, 64×64 → 1024.

So the practical palette ceiling in r187 is **not** the legacy 70-bone uniform limit — it is (a) `FloatType` texture support and the GPU's `MAX_TEXTURE_SIZE` / vertex-texture-unit budget, and (b) the four-influences-per-vertex cap from §D, which bites far sooner than any bone count. A 22-bone humanoid is nowhere near either limit; a creature with hundreds of fingers would need bone-texture support, not a smaller uniform array. **[core]**

## F. Shader chunk order — where morphs, skin and normals meet

`meshphysical.glsl.js` fixes the include order in `main()` (`src/renderers/shaders/ShaderLib/meshphysical.glsl.js:33-44`):

```
normals : beginnormal → morphnormal → skinbase → skinnormal → defaultnormal → normal
        :   :33            :34           :35        :36          :37          :38
positions: begin_vertex → morphtarget_vertex → skinning_vertex → displacementmap_vertex → project_vertex
        :   :40             :41                   :42               :43                       :44
```

The load-bearing read: **morphs are applied before skinning** (morphtarget_vertex `:41` precedes skinning_vertex `:42`), and the morph delta is therefore authored in **bind/local space**. `skinning_vertex.glsl.js` is exactly four weighted matrix terms and the bind inverse, matching the CPU `applyBoneTransform`:

```glsl
// [core] skinning_vertex.glsl.js:4-12
vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
vec4 skinned  = boneMatX * skinVertex * skinWeight.x;   // :7
skinned += boneMatY * skinVertex * skinWeight.y;        // :8
skinned += boneMatZ * skinVertex * skinWeight.z;        // :9
skinned += boneMatW * skinVertex * skinWeight.w;        // :10
transformed = ( bindMatrixInverse * skinned ).xyz;      // :12
```

In LaTeX, the skinned position is

$$v' = \Big(\text{bindMatrix}^{-1}\sum_{k=0}^{3} w_k\,(\mathbf{M}_k\mathbf{B}_k^{-1})\,\text{bindMatrix}\Big)\,v,\qquad \sum_k w_k = 1$$

and `USE_SKINNING` (the `#ifdef` guarding every chunk above) is derived **solely** from the object type, not any material flag:

```js
// [core] src/renderers/webgl/WebGLPrograms.js:339
skinning: object.isSkinnedMesh === true,
```

There is **no `material.skinning` switch in r187** — the flag `material.skinning` that older versions required was removed; you get skinning by using a `SkinnedMesh`. When a plain material is reused on both skinned and non-skinned objects, the renderer forces a program rebuild on the mismatch (`WebGLRenderer.js:2484-2488`: it re-links if `object.isSkinnedMesh` disagrees with the cached `materialProperties.skinning`), which is a first-draw hitch, not a correctness bug.

## G. Normals: blended matrices, no inverse-transpose

`skinnormal_vertex.glsl.js` builds a single blended matrix and pushes the object normal (and tangent) through it:

```glsl
// [core] src/renderers/shaders/ShaderChunk/skinnormal_vertex.glsl.js:4-15
mat4 skinMatrix  = skinWeight.x * boneMatX;              // :5-8
skinMatrix  = bindMatrixInverse * skinMatrix * bindMatrix; // :9
objectNormal  = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;  // :11
#ifdef USE_TANGENT
  objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz; // :15
#endif
```

The correct transform of a normal is the **inverse-transpose** of the deformation; here the four `boneMatX..W` (= `M_k·B_k⁻¹`) are summed *before* any transpose and applied directly. For pure rotations `M⁻ᵀ = M`, so it is exact; under **non-uniform scale** or a bad normalisation it is subtly wrong — the classic symptom is a specular seam sliding along an elbow or a bulging highlight on a scaling limb. This is a **[core]** behaviour you cannot switch off; if your rig permits bone scale ≠ 1 you correct it in your own shader chunk (Topic 18.5, [custom]). Because normals are skinned from `objectNormal`, and `beginnormal_vertex`/`morphnormal_vertex` (`meshphysical.glsl.js:33-34`) run first, **morph normal deltas are also skinned** — morph normals must likewise be authored in bind space.

## H. Morph attributes and the CPU-pick disagreement

`SkinnedMesh.getVertexPosition(index, target)` (`src/objects/SkinnedMesh.js:213`) is *not* just `applyBoneTransform` — it first calls `super.getVertexPosition`, which **does** fold in morph influences, and *then* applies the bones:

```js
// [core] SkinnedMesh.js:213-220
getVertexPosition( index, target ) {
  super.getVertexPosition( index, target );   // :215  Mesh.js:184 — reads position + morphs
  this.applyBoneTransform( index, target );    // :217  bones only
  return target;
}
// [core] Mesh.getVertexPosition, src/objects/Mesh.js:186-195 (excerpt)
const position = geometry.attributes.position;
const morphPosition = geometry.morphAttributes.position;
const morphTargetsRelative = geometry.morphTargetsRelative;
target.fromBufferAttribute( position, index );
const morphInfluences = this.morphTargetInfluences;
if ( morphPosition && morphInfluences ) {
  // Mesh.js continues (from :197) accumulating each influence's delta
  // (relative or absolute per morphTargetsRelative) into target — morphs ARE applied.
}
```

So the disagreement rule is narrower than it is usually stated, and worth getting exactly right:

- **`applyBoneTransform` alone ignores morphs** (**[core]** verified: `SkinnedMesh.js:319-366` never touches `morphAttributes`). If your CPU picker / hit-testing / vertex-authoring tool calls `applyBoneTransform` directly (as the older Guide 06 recipe did, `skinning.md:28`), it disagrees with the GPU on any **morphing** mesh.
- **`getVertexPosition` agrees with the GPU in order** (morph then bone), because it delegates morphs to `Mesh.getVertexPosition`. Use *it* for CPU picks on a morphing skinned mesh, not `applyBoneTransform`.
- The remaining CPU/GPU gap after that fix is pure **precision**: `boneMatrices` are Float32Array (`Skeleton.js:114`) and a CPU pick reads the same float32 attribute the GPU uploaded, so position picks track within the float32 floor (§Tests); normals still differ from the GPU by the missing inverse-transpose (§G).

`morphTargetsRelative` (default **false**, absolute targets) must match how your delta arrays were authored, or a corrective morph renders at double strength. That is a `[custom]` authoring invariant, not a three.js feature.

## I. Bounding volumes and raycasting — both CPU, both O(V)

Neither bounding volume is maintained for you. `computeBoundingBox` (`SkinnedMesh.js:109`) and `computeBoundingSphere` (`:138`) both loop **every** vertex through `getVertexPosition` (`:123-127`, `:152-157`) — that is O(V) bone blends per call — and their doc comments state the contract: the box is *not* auto-computed and *"should be recomputed per frame"* when animated (`:104-108`); the sphere is *"automatically computed once when it is needed"* (`:132-137`).

`raycast` (`SkinnedMesh.js:178-211`) then does:

1. If `boundingSphere === null`, compute it (`:187`) — **once**, and it will be **stale** as soon as the pose changes unless you recompute.
2. Transform the sphere by `matrixWorld` and early-out on a miss (`:190-192`).
3. Bring the ray into mesh-local space (`:196-197`).
4. If a `boundingBox` exists, test the ray against it in local space (`:201-205`) — skipped entirely if you never called `computeBoundingBox`.
5. Per-triangle intersection via `_computeIntersections`, which pulls vertices with `getVertexPosition` (`Mesh.js:462-464`).

Consequences for a hero character: frustum culling and picking both lean on a bounding sphere computed from the **rest** (or first-hit) pose, so a limb that swings far in animation can be culled or missed. Recompute the sphere (or set a generous `boundingSphere` yourself) when the animation envelope exceeds rest. This is why the shipped build records `geometry.boundingSphere.radius = 0.9120` m (A) / `0.8325` m (B) (`out_acceptance.txt`, A2) as the reference envelope.

## J. Depth / shadow parity

The skinning chunks are reused verbatim in the depth and shadow programs, so a shadow matches the lit silhouette:

| Program | File | Skin includes |
| --- | --- | --- |
| Standard | `ShaderLib/meshphysical.glsl.js` | `skinbase` `:35`, `skinning` `:42` |
| Shadow (basic) | `ShaderLib/shadow.glsl.js` | `skinbase` `:17`, `skinning` `:23` |
| Depth (`MeshDepthMaterial`) | `ShaderLib/depth.glsl.js` | `skinbase` `:21`, `morphtarget` `:34`, `skinning` `:35` |

Because every one of them sets `USE_SKINNING` from `object.isSkinnedMesh` (§F) and reads the same `boneTexture`, custom skinning that you inject into **only** `meshphysical` will desync depth from colour — the shadow keeps the stock LBS while the lit mesh moves. If you replace skinning (e.g. DQS, Topic 18.5) you must override **all three** chunks, `skinbase/skinning/skinnormal` and the `#define USE_SKINNING` path, or accept the mismatch. **[core]**

## K. Tests — the three the brief demands, run against 0.187.0

All three were executed with `node tests/acceptance.mjs` in the scratch workspace. Numbers below are from the current `out_acceptance.txt`; where the requesting brief gave a slightly different figure it is bracketed.

### K.1 Rest identity — skinned rest == undeformed **[executed]**

Rebuild the geometry as a real `SkinnedMesh`, bind at rest, read every vertex back with `getVertexPosition`, and compare to the source positions.

- Character A: **max 1.054e-7 m**, mean 2.036e-8 m (brief said mean 2.042e-8, radius 0.9126 — observed 2.036e-8 and 0.9120).
- Character B: **max 1.036e-7 m**, mean 1.917e-8 m.

Why ~1e-7 m and not ~1e-16 m: this is the **float32 attribute floor, not a skinning bug**. The position attribute is uploaded as a `Float32BufferAttribute` (`tests/acceptance.mjs:69`) and `boneMatrices` is a Float32Array (`Skeleton.js:114`); the original `b.mesh.pos` are JS doubles. Float32 relative epsilon is $2^{-23}\approx1.19\times10^{-7}$, so a coordinate near the bounding radius $0.91$ m has one unit-in-last-place of

$$0.91 \times 2^{-23} \approx 1.08\times10^{-7}\ \text{m}$$

which is exactly the observed 1.054e-7 m maximum. A mean of ~0.2 ULP is consistent with round-to-nearest. **Tolerance rule for the suite:** on a 1.75 m body, rest-identity error ≤ ~1.5e-7 m is *pass*; anything larger means a bind-order bug (mis-ordered §B), a non-identity bind matrix, or reading `applyBoneTransform(origin)` instead of `getVertexPosition`.

### K.2 Transformed mesh — Attached vs Detached **[analytical, proposed; NOT executed as a render]**

The prediction, straight from §C: set the mesh's own `transform` to a non-identity (e.g. `mesh.position.set(0, 0, 0.5)`, `mesh.rotation.y = 0.4`) with bones **not** moved to follow, then compare.

- **Attached**: `bindMatrixInverse` is rebuilt from `matrixWorld` each update (`:296`), so the skin tracks the mesh — a vertex follows the mesh transform rigidly; the character moves as a unit. Expected: no relative distortion.
- **Detached**: `bindMatrixInverse` stays pinned to the stored `bindMatrix` (`:300`), so the vertices keep their original bind-space placement and the mesh's new `matrixWorld` does **not** carry them — the skin appears to lag/detach from the transformed mesh. Use it only when a second object drives the bones.

Run it:

```js
// [custom] proposed check — NOT part of the executed pass; add before shipping
mesh.position.set(0, 0.5, 0); mesh.updateMatrixWorld(true);
const v = new THREE.Vector3();
mesh.getVertexPosition(0, v);          // Attached: v follows the +0.5 y shift
mesh.bindMode = THREE.DetachedBindMode; mesh.updateMatrixWorld(true);
mesh.getVertexPosition(0, v);          // Detached: v does not, bindMatrixInverse is pinned
```

Honesty note: this build moved the mesh transform only implicitly (mesh stayed at identity during every executed measurement), so **K.2 is source-derived, not measured**. The matrix `invert` path it shares with §I was measured round-trip at 4.441e-16 m.

### K.3 One-bone rotation — weight-1 vertices land on the analytic arc **[partially satisfied — 0 qualifying vertices]**

The assertion: rotate a single bone by a known angle and check that vertices carried **only** by that bone (weight ≈ 1) move to the exact analytic rigid rotation about that bone's pivot, within a stated tolerance (the suite uses 1e-6 m).

What the shipped `AT-A2` check actually found (`out_acceptance.txt`, A2): **0 vertices have `skinWeight[i·4] > 0.999` with `skinIndex[i·4] === upperArm.L`** for either character, so the max deviation over the qualifying set is vacuously `0.000e+0 m`. The test **passes but proves nothing**, because there is no vertex that *only* the upper arm moves. This is expected from the generator: distance-falloff weights (`rig.mjs:159-201`) always keep at least the `clavicle`/`forearm` neighbour above the `prune = 0.004` threshold (`rig.mjs:188`) on a limb, so a mid-upper-arm vertex is a *blend*, never weight-1. The 122 single-influence vertices that do exist come from the **zero-sum fallback** (`rig.mjs:167-180`) and isolated caps, not from `upperArm.L`.

Two honest ways to make K.3 a real test:

1. **Synthetic control (cheap, recommended).** Build a throwaway geometry with three vertices: `v0` weighted `(1,0,0,0)→upperArm.L`, plus one at the origin and one at a known offset. Rotate `upperArm.L` 90° about `Z`, read `getVertexPosition`, and compare to `rotateAbout(v, upperArm.L.restWorld, [0,0,1], 90°)`. A passing result here validates `bind`/`update`/`getVertexPosition` wiring in isolation.
2. **Hard-core band (touches the shipped build).** After `generateWeights`, zero out the 2nd–4th influences for a chosen core band of each bone (e.g. vertices whose dominant bone exceeds 0.98) before binding. This gives genuine weight-1 vertices to assert against, at the cost of a visible hard boundary — so do it on a debug geometry, not the hero.

The `getVertexPosition` vs `applyBoneTransform` distinction (§H) is the reason this test originally reported **1.8 m** instead of ~0: feeding `applyBoneTransform` a fresh `Vector3` transforms the origin, not the vertex. Always seed with `getVertexPosition(i, target)`.

## L. Ownership, dispose, and reuse

- **`Skeleton.dispose()`** (`src/objects/Skeleton.js:316`) disposes only `boneTexture` (`:320`) and `previousBoneTexture` (`:328`). The bones and the geometry are **not** owned by the skeleton — do not expect `dispose()` to free them. Free bones by dropping the hierarchy; free geometry via `geometry.dispose()`; free the material via `material.dispose()`.
- The `boneTexture` is **shared** if you share a skeleton across meshes (Detached mode). Disposing it while any mesh still renders re-uploads on next draw via `computeBoneTexture` (`WebGLRenderer.js:2707`), which is correct but costs an upload — dispose skeletons only when the whole rig retires.
- `Skeleton.clone()` (`Skeleton.js:250`) copies `bones` **by reference** into a new array with the same `boneInverses` — a shallow clone that still mutates the original bone objects. For an independent instance use the **[addon]** `SkeletonUtils.clone(source)` (`examples/jsm/utils/SkeletonUtils.js:392`, exported at `:493`), which deep-copies meshes *and* skeletons and rewires skin — needed when you want two characters from one template that can be posed apart.

## M. Negative results — what r187 does **not** give you

Verified absent by `grep -ril` over `src/` and `examples/jsm/` (all **NOT-FOUND** in r187):

| Feature | Status | Where it must come from instead |
| --- | --- | --- |
| Dual-quaternion skinning (`dualquat`/`dual_quat`/`dual quaternion`) | **NOT-FOUND** | [custom] `rig.mjs:skinDQS`, Topic 18.5 (Kavan et al. 2008) |
| FABRIK solver | **NOT-FOUND** | [custom]; `examples/jsm/animation/` holds only `AnimationClipCreator.js` and `CCDIKSolver.js` |
| Corrective / pose-space deformation addon | **NOT-FOUND** | [custom], Topic 18.6 |
| `SkeletonUtils.copy` / `.merge` | **NOT-FOUND** (exports are `retarget, retargetClip, clone` only, `SkeletonUtils.js:492-496`) | write your own merge, or use `GLTFLoader`/`BufferGeometryUtils` |
| `material.skinning` toggle | removed | set by `object.isSkinnedMesh` (`WebGLPrograms.js:339`) |

A **loader** note, **[addon]**: `GLTFLoader` maps glTF `JOINTS_0 → skinIndex` and `WEIGHTS_0 → skinWeight` (`examples/jsm/loaders/GLTFLoader.js:2339-2340`) preserving the accessor's component type — `5123 → Uint16Array`, `5126 → Float32Array` (`:2293`, `:2300-2302`) — and warns `THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled.` (`:3997`) when either is absent. Your [custom] generator should mirror this: emit `skinIndex` as `Uint16BufferAttribute` and `skinWeight` as `Float32BufferAttribute` (as the acceptance path does at `tests/acceptance.mjs:70-71`), so an authored rig can be round-tripped through glTF without a type mismatch.

## Extraction quick reference

- **Signatures** (r187, [core]): `SkinnedMesh.bind(skeleton, bindMatrix?)` → sets `bindMatrix`/`bindMatrixInverse`, calls `skeleton.calculateInverses()` only when `bindMatrix` omitted (`:230-247`); `SkinnedMesh.normalizeSkinWeights()` (`:262`); `SkinnedMesh.getVertexPosition(index, target)` morphs + bones (`:213`); `SkinnedMesh.applyBoneTransform(index, target)` bones only, does not read position (`:319`); `Skeleton.update()` writes `boneMatrices[i] = bone.matrixWorld · boneInverses[i]` (`:217-233`); `Skeleton.computeBoneTexture()` sizes `ceil(sqrt(bones·4)/4)·4`, min 4 (`:261-285`).
- **Rules**: pose bones in rest → `updateMatrixWorld(true)` → `new Skeleton` → `bind()`; `USE_SKINNING` comes from `isSkinnedMesh` only; morphs before skin, in bind space; normals blend matrices with no inverse-transpose; bounding sphere is computed once and goes stale under animation; skeleton owns only its texture.
- **Executed here**: rest identity 1.054e-7 m (A) / 1.036e-7 m (B); weight sums `[0.99999996, 1.00000004]`; 0 invalid, 0 unused; `skinIndex` max 21 / 22 bones; round-trip 4.441e-16 m; one-bone test 0 qualifying vertices (**partially satisfied**).
- **Unverified**: any rendered image; the Attached/Detached moved-mesh skin (analytical only); the on-GPU normal seam under non-uniform scale.
