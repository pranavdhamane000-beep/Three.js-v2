[All guides](index.md)  /  Appendix B

# Provenance, architecture, resource ownership and validation

Identical in all six corrected editions. [04 pp. 64–69](04-geometry/index.md) · [05 pp. 50–55](05-materials/index.md) · [06 pp. 57–62](06-motion/index.md) · [07 pp. 51–56](07-cinematography/index.md) · [08 pp. 58–63](08-environments/index.md) · [09 pp. 54–59](09-rendering/index.md)

The recovery notes describe the sources available to the original authors. Claims about unavailable files refer to their research package.

See also [Shared conventions for the six guides](contract.md).

---

## Appendix B — Cross-Guide Shared Technical Contract &amp; Recovered Architecture (Phase 7)

## Phase 7: Cross-Guide Consistency, Knowledge Recovery &amp; Shared Technical Contract

Scope &amp; Baseline: three@0.187.0  (r187, published 2026-10-30, MIT)

Sources Audited:

- supplement-advanced.txt  &amp; supplement-advanced.pdf  (81 pp., 14 embedded files)

- visual-gpu-advanced.txt  &amp; visual-gpu-advanced.pdf  (44 pp., 8 embedded files)

- 09-temporal-rendering-complete.txt  (Ch. 12 Coverage Ledger, pp. 46–49) &amp; Guides 04 – 08  (cross-referenced contracts)

- six-guide-review.md  &amp; threejs-skill-assessment.md

## 1. Provenance &amp; Recovery Boundary ( framework-advanced.pdf )

framework-advanced.pdf  (cited in supplement-advanced.txt  as A = Generalized-Procedural-3D-Framework- Research-Guide-Deduplicated.pdf , 81 pp., and in visual-gpu-advanced.txt  / Guides 04 – 09  as Guide 01: Generalized Procedural Framework) was not included in from D skill.zip .

### What Was Recovered (from supplement-advanced , visual-gpu-advanced , Embedded Files, and Guides 04 – 09 )

- Validation Families V1–V5 &amp; V6.6: Complete check tables for V1.1–V1.8  (Geometry), V2.1–V2.5 (Topology), V3.1–V3.6  (UVs) in Guide 04  §12.1; V4.1–V4.5  (Materials/Textures) in Guide 05 §G05-01.6; V5.1, V5.2, V5.4, V5.5, V5.6  (Animation/Skinning/Physics) in Guides 04 / 06 ; V6.6 (Resource stability) in Guide 06  §2.2; plus production gates VQ1–VQ6  ( visual-gpu-advanced.txt  p. 16) and temporal gates TQ1–TQ6  ( 09  §11.3).

- 14 Capability Categories: Complete 73-requirement audit matrix across all 14 capability categories in supplement-advanced.txt  Ch. 13 (Tables 10–14) and temporal mapping in 09  §12.3.

- Core Contracts &amp; Algorithms: MeshData  semantic adapters ( fromBufferGeometry , toBufferGeometry ), finalizeMesh  invalidation order (Guide 04  §3.2, §3.6), versioned scene descriptors &amp; canonicalJSON  registry summary (Guide 04  §12.4), mulberry32  / sfc32  / hash32 PRNGs (Guide 04  §4.2, 08  §1513), ResourcePool  ref-counting ownership rule (Guides 04 – 06 , 09 §2.6), sampleClipAtFrame  ( 06  §3.3), hash32 / valueNoise2 / bakeScalarRGBA  ( 05  §1-3/1-4), and renderer profile binding rules ( 09  §2.1).

- All 22 Embedded Files from supplement-advanced.pdf  (14) and visual-gpu-advanced.pdf  (8), including advanced-profiles.json , advanced-math.mjs , advanced-qa.mjs , advanced-gsap.mjs , advanced-lighting.mjs , advanced-path.mjs , frame-queue.mjs , and package.json .

### What Remains Unrecovered (Exclusive to Unattached framework-advanced.pdf )

- Verbatim 15-Principle Table: Guide 01  Ch. 29/30's exact numbered 15-principle traceability table (noted as historical framework-wide scope in 09  §12.1 p. 47).

<!-- •  •  •  •  •  •  •  •  •  -->

- Full 01/core.mjs , 01/geometry.mjs , 01/test.mjs  Listings: Only selected excerpts ( sampleClipAtFrame , hash32 / valueNoise2 , bakeScalarRGBA ) and algorithmic summaries were carried into Guides 04 – 09 .

- Full V6.1–V6.5  Sub-Check Table: Only V6.6  and the VQ1–VQ6  / TQ1–TQ6  umbrella gates are present; the original Guide 01  pp. 69–70 V6.1–V6.5  rows are not verbatim in the extracted guides.

- Exact Text of A §2.2, §5.6, §6.2, §7.2–7.4a, §16.1a, §17.2, §18.1–18.2, §19.1, §23.4, §24–27 : Referenced by section number in supplement-advanced.txt  reconciliation callouts; their operative rules are restated across Guides 04 – 09 .

## 2. Recovered Knowledge from supplement-advanced  &amp; visual-gpu-advanced

### 2.1 Scene Serialization &amp; Versioned Scene Descriptions

- Versioned Asset Descriptors (Guide 04  §12.4): Scenes serialize assets as { id, geometry: { id, version, seed, params }, surfaces, shading, rig? } .

- Canonical Serialization: Keys are sorted ( canonicalJSON ), numbers use stable formatting, and no JavaScript code strings or serialized callbacks are permitted ( advanced-gsap.mjs  rejects non-string or unregistered easing functions).

- Determinism Guarantee: A descriptor + (seed, version)  reproduces the asset bit-for-bit on a pinned runtime ( three@0.187.0 ). Raw binary snapshots, when used, require a versioned codec with explicit bounds validation before allocation; regenerating from the descriptor is the default.

- Profile Manifest ( advanced-profiles.json ): Scenes record schemaVersion: 1 , baseline: "three@0.187.0" , active profile, fps , lighting , path , and capture  settings.

### 2.2 Generator Registration &amp; Framework Architecture

- Three-Document Authority Split ( visual-gpu-advanced.txt  p. 1, supplement-advanced.txt  p. 5):

1. Guide 01 (Framework): Public APIs, MeshData  contracts, generator registry, ResourcePool , deterministic time, validation harness.

2. Guide 02 (Supplement): Algorithms, mathematical recipes, library adapters, AT-\*  acceptance tests.

3. Guide 03 (Visual/GPU): Stylized shading, GPU deployment, bounded capture, VQ1–VQ6  gates.

- Named Builder Registry ( assets.mjs ): Maps { id, version }  descriptors to pure generator functions; never evaluates eval  or serialized JS.

- Surface/Shading Separation ( defineSurface  / compileMaterial , Guide 05  §G05-01.7): Surface descriptors declare physical properties; compilers target MeshStandardMaterial , MeshPhysicalMaterial , MeshToonMaterial , unlit, matcap, Phong, or TSL nodes, reporting { channel, reason }  for unsupported channels rather than silently dropping them.

### 2.3 Resource Leasing &amp; Cache Invalidation

- Resource Ownership &amp; Leasing ( ResourcePool ): Whoever constructs a GPU/CPU resource owns and disposes it ( geometry.dispose() , material.dispose() , texture.dispose() , renderer.dispose() , PMREMGenerator.dispose() , Object3D.dispose()  since r186). Reference-counted pools dispose at zero; render targets and PMREM outputs are disposed by owners in try ... finally  blocks ( supplement-advanced.txt  p. 56, 09  §2.6), never by generic scene traversal.

- Geometry Invalidation Contract ( finalizeMesh , Guide 04  §3.6):

- Position edit $\rightarrow$ invalidates normals, tangents, BoundingBox , BoundingSphere , BVH.

<!-- •  •  •  •  •  •  •  •  •  •  •  •  •  -->

- Index / topology edit $\rightarrow$ invalidates all per-vertex attributes, material groups, and morph correspondence.

- UV edit $\rightarrow$ invalidates tangents and UV metrics (not bounds).

- Material group edit $\rightarrow$ invalidates groups only.

- Canonical Finalize Order: remap -&gt; UV -&gt; normals (creasedNormalsInPlace) -&gt; tangents (MikkTSpace) -&gt; computeBoundingBox/Sphere -&gt; validateMesh .

- Temporal / Path-Tracer Dirty Routing ( 09  §2.7, advanced-path.mjs ): Dirty flags \['scene', 'transform', 'camera', 'material', 'lights', 'env'\]  route to granular tracer.update\*()  calls; any invalidation triggers tracer.reset() . Fixed-SPP offline jobs reset per frame ( resetPerFrame: true ).

### 2.4 Reconciled Module Dependencies ( package.json  + supplement-advanced  Ch. 12)

| Package | Pinned Version | License | Role &amp; Constraints |
| --- | --- | --- | --- |
| three | 0.187.0 | MIT | Core + examples/jsm addons (examples/fonts/ excluded from npm; no unbundled runtime font fetches) |
| three-mesh-bvh | 0.10.1 | MIT | Spatial BVH (computeBoundsTree, firstHitOnly); must resolve single three instance |
| three-gpu-pathtracer | 0.0.31 | MIT | WebGPUPathTracer (path-webgpu profile) |
| gsap | 3.15.1 | Standard (no-charge) | Optional; use gsap.parseEase() only as pure frame sampler, never a running clock |
| @dimforge/rapier3d-compat | 0.21.0 | Apache-2.0 | Optional rigid-body physics (inlines WASM; initialize once before use) |
| three-bvh-csg | 0.0.19 | MIT | Optional CSG booleans (must share three + three-mesh-bvh instance) |
| three-subdivide | 1.1.5 | MIT | Optional Loop subdivision (output is non-indexed; weld after) |
| alea | 1.0.1 | MIT | Optional PRNG for simplex-noise (pure-code mulberry32/sfc32 preferred) |
| vite | 8.2.2 | MIT | Dev-only preview server |

<!-- •  •  •  •  •  -->

\*Policy:\* Pure-code implementations are preferred over poisson-disk-sampling@2.3.1  and wavefunctioncollapse@2.1.0 . manifold-3d  ships separate WASM and must be bundled locally or disabled.

### 2.5 Validation Rules V1–V6, VQ1–VQ6, and TQ1–TQ6

- V1 (Geometry, Guide 04  Table 12-1): V1.1  NaN/Inf positions; V1.2  Index range &lt; V ; V1.3 Degenerate faces ( area &lt; 1e-12  or repeated indices); V1.4  Zero normals ( length &lt; 1e-8 ); V1.5 Winding/orientation (closed solid signed volume $&gt; 0$); V1.6  Bounds freshness ( &lt;= 1e-4 ); V1.7 Duplicate vertices ( eps 1e-6 , warn &gt; 5% ); V1.8  Attribute lengths ( == V \* itemSize ).

- V2 (Topology, Guide 04  Table 12-2): V2.1  Manifold edges (1 boundary or 2 interior on position-welded graph); V2.2  Edge-face parity ( 3F ); V2.3  Connectivity (1 component or declared parts); V2.4  Closed boundary loops; V2.5  Self-intersection.

- V3 (UVs, Guide 04  Table 12-2): V3.1  UV range \[-2, 3\] ; V3.2  Degenerate UV triangles; V3.3 MikkTSpace tangent handedness; V3.4  Stretch ( &gt;2.5  warn, &gt;4  err); V3.5  Island overlap; V3.6 Texel density variance ( &gt;2x  warn).

- V4 (Materials/Textures, Guide 05  §G05-01.6): V4.1  Color spaces ( SRGBColorSpace  for color/ emissive, NoColorSpace  for data, LinearSRGBColorSpace  for HDR); V4.2  Nonzero texture sizes within GPU caps; V4.3  Channel presence per compiler matrix; V4.4  Alpha/blending semantics; V4.5 Geometry groups match materials array.

- V5 (Animation/Physics, Guides 04 / 06 ): V5.1  Track continuity ( &lt;= maxSpeed \* dt \* 1.5  at 4x fps); V5.2  Quaternion norm &amp; hemisphere continuity ( dot &gt;= 0 ); V5.4  Skinning weights sum to 1.0 ± 1e-4 , no NaNs, all bones used; V5.5  Morph targets match base position  layout; V5.6  Physics stability (no spikes &gt; maxV \* 10 , no tunneling).

- V6 / VQ1–VQ6 / TQ1–TQ6 (Rendering &amp; Temporal): V6.6  Stable resource counts across repeated build/render/dispose; VQ1  Color &amp; lighting (single tone map); VQ2  Shader &amp; ink compile/ stability; VQ3  Approved backend &amp; GPU budgets; VQ4  Deterministic capture (first/mid/last hash/ tolerance); VQ5  Delivery integrity ( ffprobe  count/dims/fps); VQ6  Lifecycle disposal; TQ1–TQ6 Temporal specializations (shutter math, exposure linearity, L1 determinism, stateless seek, queue integrity, lifecycle).

### 2.6 Fourteen Capability Categories ( supplement-advanced.txt  Ch. 13, 09  §12.3)

1. 3D Shapes &amp; Geometry ( geometry.mjs , deformation.mjs ): loft, parametric, deformations, CSG, NURBS, subdivision, MarchingCubes, mirroring, validateMesh v2 .

2. Materials ( materials.mjs ): MeshPhysicalMaterial  extended channels, MeshToonMaterial ( RedFormat ).

3. Textures ( textures.mjs ): normal (Sobel), ORM packing, emissive ( SRGBColorSpace ).

4. UV Mapping ( uv.mjs ): seam-aware projection/welding, shelf-packed atlases, onBeforeCompile triplanar.

5. Lighting &amp; Shadows ( lighting.mjs ): RoomEnvironment  + PMREMGenerator , Reflector / Refractor / Water , contact shadows/ GTAOPass , threePointRig .

6. Rendering &amp; Post-Processing ( postprocessing.mjs ): EffectComposer  + OutputPass  last, GTAOPass , SMAAPass , BokehPass .

7. Animation &amp; Motion ( animation.mjs ): keyframe buildClip , skeletal skinning ( normalizeSkinWeights ), morph targets, AnimationAction  blending.

<!-- •  •  •  •  •  •  -->

8. Camera &amp; Cinematography ( camera.mjs ): aspect-aware framing ( frameBounds ), seeded camera shake, CatmullRomCurve3  tracking.

9. Particles &amp; VFX ( particles.mjs ): allocation-free emitters, ribbon trails, curl-noise smoke/fire, shockwaves.

10. Physics &amp; Constraints ( physics.mjs ): Rapier rigid bodies, Verlet rope/cloth, Archimedes buoyancy.

11. Procedural Generation ( procedural.mjs ): SimplexNoise /fBm/domain warp, Bridson Poisson-disk, L-system turtle, ridged terrain, pure-code WFC.

12. Interaction ( interaction.mjs ): Raycaster , TransformControls.getHelper()  (r169+), dev-only preview controls.

13. Performance &amp; Optimization ( optimization.mjs ): InstancedMesh , BatchedMesh , async SimplifyModifier  (r186+), three-mesh-bvh , object pooling.

14. Scene &amp; Asset Management ( assets.mjs ): builder/model registry, geometry.toJSON  caching, GLTFExporter.parseAsync , Object3D.dispose() .

### 2.7 Fifteen Architectural Principles (Reconstructed from Cross-References)

\*(Note: The verbatim numbered table in Guide 01  Ch. 29/30 was in unattached framework-advanced.pdf . The governing architectural principles enforced across Guides 04 – 09  and the embedded modules are:\*

1. Pure-code, asset-free generation (no runtime external models, images, or unbundled fonts).

2. Single public frame entry point ( evaluateAtFrame(frameIndex) ).

3. Stateless, order-independent frame evaluation (replay from checkpoints for physics/particles).

4. Deterministic seeded PRNG streams ( hash32 , mulberry32 , sfc32 ; zero Math.random()  / Date.now() ).

5. Versioned, canonical scene descriptors without serialized JS code.

6. Semantic MeshData  separation from GPU BufferGeometry .

7. Explicit attribute invalidation and single-point finalizeMesh  order.

8. Surface/shading separation ( defineSurface  vs compileMaterial ) with explicit capability reporting.

9. Linear-sRGB working space with exactly one display transform ( OutputPass  / RenderPipeline ).

10. Strict renderer-family isolation (never mix EffectComposer / ShaderMaterial / onBeforeCompile  with WebGPURenderer ).

11. Explicit resource ownership ( ResourcePool  / try-finally  disposal; zero silent leaks).

12. Pinned dependency manifest ( three@0.187.0 ) with single resolved instance.

13. Bounded-memory ordered capture ( runBounded  + streamPNG  with backpressure and atomic .partial.mp4  rename).

14. Finite convergence budgets where deadlines are failures, never sample-count shortcuts.

15. Gate-driven validation ( V1–V6 , VQ1–VQ6 , TQ1–TQ6 , AT-\* ) with deliberately-invalid test fixtures.)

### 2.8 Embedded Reference Patterns

- advanced-profiles.json : Authoritative schema v1 manifest ( three@0.187.0 , fps: 30 , linear-srgb , shadowMapSize: 2048 , spp: 128 , bounces: 8 , denoiser: "none" , resetPerFrame: true , requireActualBackend: true ).

<!-- •  -->

- advanced-math.mjs : fitSunBox  (half-texel snapping to eliminate shadow shimmer + near-pole fallback), bakeRadiance  (equirectangular linear HDR Float32Array ), pointLux  (inverse-square), srgbDecode .

- advanced-gsap.mjs : validateLanes  + compileEaseLanes  (uses gsap.parseEase  as a pure function of integer frame, rejecting duplicate timestamps and unregistered eases).

- advanced-lighting.mjs : applySunFit , makeHDR , installLegacyIBL  (restoring prior environment on teardown).

- advanced-path.mjs : assertPathSettings , configurePathTracer , converge  (checks getSampleCountsAsync().finished === 1  and min &gt;= spp , with timeout rejection), makePathJob (backend verification + dirty routing + reset() ).

- frame-queue.mjs : runBounded  (capacity-limited async producer/ordered consumer copying reused buffers) + streamPNG  (pipes PNG frames to ffmpeg

libx264 -crf 17 -pix_fmt yuv420p , writes .partial.mp4  and atomically renames on exit 0).

- advanced-qa.mjs  &amp; test.mjs : 13 CPU/mocked checks ( advanced-results.txt ) + 10 r160 CPU/ FFmpeg checks ( test-results.txt ).
