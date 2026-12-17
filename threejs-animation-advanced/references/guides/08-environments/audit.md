[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Corrections, technical audit and verification limits

**Guide 08** · Corrected PDF 53–57 · [Page map](../coverage.md)

The checks and outcomes below are reported by the source authors. The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md).

---

## Appendix A — Verified Corrections &amp; Technical Audit (Guide 08)

## Guide 08 Audit &amp; Technical Corrections — Procedural Environments, Ecosystems and Natural Phenomena

Target: three@0.187.0  (WebGLRenderer + GLSL onBeforeCompile  strict route)

Audited Sources:

- Extracted Guide 08 text: /working_dir/c_1610498360c32997/work/audit/extracted_text/08-procedural-environments-complete.txt  (2,993 lines, 62 pages)

- Original prompt: /working_dir/c_1610498360c32997/work/extracted_d_skill/ThreeJS-research-by-topic new/08-procedural-environments/08-procedural-environments-prompt.txt

- Prior review: /working_dir/c_1610498360c32997/work/extracted_d_skill/six-guide-review.md

Deliverables Produced &amp; Verified:

- Corrected reference module: /working_dir/c_1610498360c32997/work/src/guide_08_forest_stream.mjs ( node --check  passed; 7/7 CPU math, seeking, buffer-isolation, shader-patch, and scene-integration tests passed under a Three.js r187 mock).

- This audit report: /working_dir/c_1610498360c32997/work/audit/guide_08_audit.md .

## 1. Fixes for All 5 Known Issues

### Issue 1 — Scattered Vegetation Never Attached to Scene &amp; Incomplete LOD/Wind/ Disposal (pp. 48, 54–55)

- Root Cause: In main.mjs  (lines 2488–2495), scatterVegetation(...)  returns \[{ name, mesh, points }\] , and installWind(...)  is called on each pl.mesh , but scene.add(pl.mesh)  is omitted (unlike hillside.mjs  line 2580). Additionally:

- buildTreeArchetype  returns { high, low } , yet scatterVegetation  only instantiates high  and ignores low  and sp.tint .

- PlaneGeometry  leaf quads use default THREE.FrontSide , culling half the leaves from behind.

- branchCylinder  omits geo.translate(0, length \* 0.5, 0)  before applyQuaternion , shifting every branch backward by half its length.

- main.mjs  provides no dispose()  implementation to tear down wind handles, plant materials, geometries, or renderer.

- Correction ( guide_08_forest_stream.mjs ):

- Attaches both pl.mesh  (high LOD) and pl.lowMesh  (low LOD) to scene  and installs wind on both.

- Implements hysteresis-based pl.updateLOD(camera.position)  triggered only on camera cuts inside setLeg(frame) .

- Uses sp.tint  for per-species instanceColor , THREE.DoubleSide  for leaf-bearing vegetation, computeBoundingSphere() , and geo.translate(0, length \* 0.5, 0)  for flush joint alignment.

- Implements env.dispose()  tearing down wind handles, plant meshes/materials, archetype geometries, weather, water, terrain, sky/PMREM, and renderer in reverse build order.

<!-- •  •  •  •  •  •  •  •  •  •  •  •  •  •  •  -->

### Issue 2 — rainIntensity  Initialized to 0  and Never Updated (pp. 51, 54)

- Root Cause: createWeather  initializes const state = { rainIntensity: 0 } , and main.mjs  never updates weather.state.rainIntensity  or passes P.wind  ( dir , speed ) to createWeather . As a result, mesh.count  stays 0 , no rain streaks render, and wetness decays monotonically toward 0 .

- Correction:

- Added pure deterministic rainTimeline(t, timeline)  matching Chapter 9 §9.6 (onset 0 → 0.9  over t ∈ \[0, 6\] s , steady 0.9  over \[6, 18\] s , cessation 0.9 → 0  over \[18, 22\] s , post-rain drying t &gt; 22 s ).

- Coupled windDir  and windSpeed  from P.wind  into createWeather : streak tilt uses full atan2(windSpeed, vFall)  (not scaled by fade ), and drop XZ positions advect horizontally by windDir \* windSpeed \* phase  wrapped to plot bounds.

### Issue 3 — Wetness Buffer Corruption ( Float32Array  Shared with UnsignedByteType

DataTexture ) (p. 51)

- Root Cause: env-weather.mjs  (lines 2319–2321, 2343–2346) passes wetness  ( Float32Array ) directly into new THREE_.DataTexture(wetness, N, N, THREE_.RedFormat, THREE_.UnsignedByteType) , then writes wetTex.image.data\[k\] = Math.round(255 \* Math.min(1, wetness\[k\])) . Writing 0..255  into wetTex.image.data  overwrites wetness\[k\] , corrupting the next simulation step and violating WebGL2's Uint8Array  expectation for UnsignedByteType . Furthermore, N = 129  is not divisible by 4, so the default unpackAlignment = 4  causes row-stride skew/errors on upload.

- Correction:

- Separated wetness = new Float32Array(N \* N)  (simulation state in \[0, 1\] ) from wetUpload = new Uint8Array(N \* N)  (GPU upload buffer).

- Configured wetTex = new THREE_.DataTexture(wetUpload, N, N, THREE_.RedFormat, THREE_.UnsignedByteType)  with colorSpace = THREE_.NoColorSpace , flipY = false , unpackAlignment = 1 .

- Quantizes into wetUpload\[k\] = Math.round(255 \* clamp(wetness\[k\], 0, 1))  and sets wetTex.needsUpdate = true  only when quantized bytes change.

### Issue 4 — Undeclared Shader Varying vWorldXZ  in Terrain Wetness Patch (pp. 53–54)

- Root Cause: main.mjs  (lines 2465–2478) samples texture2D(wetMap, vWorldXZ).r  in the fragment shader without declaring vWorldXZ  in either shader, without normalizing world XZ metres ( \[-50, 50\] ) to \[0, 1\]  UV space, and with an if (!wetPatch.value) return;  guard that silently caches an unpatched shader under 'terrain-wet-v1'  if compiled before wetPatch.value  is set.

- Correction (GLSL onBeforeCompile ):

- Uses a persistent uniform container wetUniform = { value: null }  and wetBounds = { value: new THREE_.Vector4(-size \* 0.5, -size \* 0.5, size, size) }  so onBeforeCompile  always patches cleanly.

- Vertex shader declares varying vec2 vWorldXZ;  and sets vWorldXZ = (modelMatrix \* vec4(transformed, 1.0)).xz;  at #include &lt;begin_vertex&gt; .

- Fragment shader declares varying vec2 vWorldXZ; uniform sampler2D wetMap; uniform vec4 wetBounds; , normalizes vec2 wuv = clamp((vWorldXZ - wetBounds.xy) / wetBounds.zw, 0.0, 1.0); , samples texture2D(wetMap, wuv).r , and darkens diffuseColor.rgb \*= (1.0 - 0.30 \* w);  under customProgramCacheKey = () =&gt; 'terrain-wet-v2' .

- TSL / WebGPU Equivalent ( MeshStandardNodeMaterial ):

<!-- •  •  •  •  •  •  •  •  •  •  •  •  •  •  •  -->

````js
  import { positionWorld, vec2, vec4, float, texture, clamp, uniform } from 'three/tsl';
  const uWetBounds = uniform(new THREE.Vector4(-size * 0.5, -size * 0.5, size, size));
  const wuv = clamp(positionWorld.xz.sub(uWetBounds.xy).div(uWetBounds.zw), 0.0, 1.0);
  const w = texture(wetTex, wuv).r;
  mat.colorNode = baseColorNode.mul(float(1.0).sub(w.mul(0.30)));
````

### Issue 5 — Non-Deterministic Weather Simulation Seeking

- Root Cause: env-weather.mjs  mutates wetness\[k\]  incrementally in-place from its previous state on each update(t, dt)  call. Seeking directly to frame 500 executes only 1 step instead of 500, and backward seeks ( 500 → 100 ) inherit frame 500's wetness.

- Correction:

- Implemented deterministic fixed-step ( dt = 1 / fps ) integration with snapshot checkpoints every checkpointInterval  frames (default 30  = 1 s).

- seekToStep(frameIndex)  restores the latest checkpoint &lt;= frameIndex  when seeking backward (or continuing forward) and steps deterministically using rainTimeline(step \* dt) .

- Verified by unit test: sequential 0..700  vs arbitrary shuffled seeks \[700, 150, 500, 0, 660, 500, 330, 150, 700\]  produce bit-identical Float32Array  and Uint8Array buffers.

## 2. Deep Review of Subsystems A–F

### A. Terrain ( env-noise.mjs , env-terrain.mjs )

1. World Coordinate Frame Mismatch (Critical): createTerrain  generated heights on x, z ∈ \[0, size\] , scatterVegetation  scattered in \[0, size\] , and sampleGrid  indexed \[0, size\] , whereas PlaneGeometry(size, size)  rotated -π/2  around X spans \[-size/2, +size/2\] , matching water

domain:

\[-45, -45, 45, 45\]  and camera.legs . Fixed all subsystems to use world-centered XZ \[-size/2, +size/2\] , with sampleGrid  converting (worldX + size \* 0.5) / dx .

2. Stale hMax  &amp; Negative-Height Division: hMax  was computed before erosion and channel carving, and hMin  was never tracked. Added recomputeHeightBounds(g)  after erosion and inside carveChannel , normalizing lowland as 1 - (h - hMin) / max(1e-4, hMax - hMin) .

3. Noise Frequency Scaling: In createTerrain , passing raw metre coordinates (x, z)  directly into makeFbm  (period 1 m) produced high-frequency static rather than readable hills on a 100 m plot. Scaled by 0.035 m⁻¹  for macro landform structure.

4. Double-Darkening of Bank Wetness: buildTerrainMesh  statically darkened cells with distWater &lt; 2.5  by 28.5% , and the wetMap  shader darkened them again by 30% . Moved bank wetness baseline ( 0.95  within bankWidth = 2.5 m ) into createWeather  so wetMap  is the single owner of wetness darkening.

### B. Erosion &amp; Hydrology ( env-terrain.mjs )

1. dropletErosion  Inverted Capacity &amp; Corrupted dh  (Critical):

- dh  was computed from the integer corner at(i0 \* dx, j0 \* dx) - at(x, z)  instead of hOld - hNew .

- cap = Math.max(-dh, minSlope) \* ...  used -dh  when dh &gt; 0  meant downhill—clamping capacity to minSlope  on downhill runs and increasing capacity uphill! Fixed to Math.max(dh, minSlope) .

- if (sediment &gt; cap || dh &lt; 0)  computed drop = Math.min(sediment - cap, 0.05) \* deposition , which was negative when dh &lt; 0  and sediment &lt; cap , creating mass out of nowhere. Fixed to clamp drop ∈ \[0, sediment\]  and deposit min(sediment, -dh)  on uphill steps.

<!-- •  •  •  •  •  •  •  •  -->

- brush  weights were unnormalized ( Σ w ≈ 14.5  for radius = 3 ), multiplying erosion by \~14.5×. Normalized brush  weights so Σ w = 1 .

2. thermalErosion  Negative-Height Bug: Math.min(..., heights\[k\])  became negative whenever heights\[k\] &lt; 0 , digging holes instead of smoothing. Replaced with conserved excess transfer move = (maxDiff - talus) \* 0.5 \* rate  independent of sign.

3. routeD8  Broken Pit Fill: Sorting cells once and raising to minNeighbor + 1e-4  in-place failed to fill multi-cell depressions. Replaced with Barnes et al. (2014) Priority-Flood min-heap seeded from boundary cells and steepest-slope D8 accumulation weighted by dx  vs dx \* √2 .

4. Non-Deterministic Math.sin  &amp; Manhattan Distance in buildFields : Replaced Math.sin moisture wiggle with hash2(i, j, moistureSeed)  and 4-neighbor BFS with 8-neighbor Chamfer/ Euclidean distance ( dx  / dx \* √2 ). Recomputed slope , aspect , and solar  inside carveChannel  so post-carve banks are accurate.

### C. Vegetation ( env-plants.mjs )

1. branchCylinder  Joint Offset: Translated CylinderGeometry  by (0, length \* 0.5, 0)  before applyQuaternion  so branches start at the turtle's from  pose rather than poking backward by length / 2 .

2. Low-LOD Silhouette: Replaced the naive 30% slice (which stripped all leaves) with primary branches ( depth &lt;= 2 ) plus 25% of leaf quads.

3. World-Space Wind Gusts ( env-wind.mjs ): env-wind.mjs  previously passed local position.xz  to gust(wxz, windT) , giving every tree the same gust at (0, 0) . Fixed to compute windWXZ = (modelMatrix \* instanceMatrix \* vec4(position, 1.0)).xz  under #ifdef USE_INSTANCING , and added objectNormal = normalize(objectNormal);  after the Jacobian shear.

### D. Water ( env-water.mjs )

1. Inverted Depth Sign (Critical): main.mjs  passed sampleH: (x, z) =&gt; P.water.waterLevel - sampleGrid(g, x, z)  while env-water.mjs  computed depthAt = (x, z) =&gt; -sampleH(x, z) , inverting water and land in the shoreline mask. Replaced with explicit sampleDepth(x, z)  (positive = water).

2. Missing waterLevel  Elevation (Critical): makeStreamWater  left the water mesh at y = 0  instead of waterLevel = 1.6 m . Set mesh.position.y = waterLevel .

### E. Atmosphere, Sky &amp; Shadows ( env-sky.mjs , main.mjs )

1. Light-Space Shadow Frustum Bug (Critical): fitShadow(box)  assigned world box.min.x / box.max.x  to sun.shadow.camera.left / right , shifting the orthographic frustum off-center from sun.target.position . Fixed to symmetric light-space half-extents ±r  around sun.target.position .

2. Per-Frame Shadow Refit: main.mjs  called fitShadow  every frame around camera.position , violating the cut-only rule (§9.7) and causing shadow swimming. Fixed setLeg(frame)  to refit shadows and rebuild LOD bands only when legIdx !== currentLegIdx .

### F. System Integration ( main.mjs , hillside.mjs )

- hillside.mjs  ReferenceError: Lines 2560, 2563, 2564 reference THREE_  when the module imports THREE .

- Full Pipeline Parity: guide_08_forest_stream.mjs  unifies all modules with consistent centered coordinates, single-owner fields, cut-only LOD/shadow updates, deterministic seeking, and complete dispose() .

<!-- •  •  •  -->

## 3. Verification Summary

| Check | Result | Scope / Notes |
| --- | --- | --- |
| node --check guide_08_forest_stream.mjs | PASS | Zero syntax errors |
| 1. RNG &amp; Noise (mulberry32, makeFbm) | PASS | Bit-identical streams; \[0, 1\] bounds over 64×64 |
| 2. Erosion &amp; Priority-Flood D8 | PASS | Droplet &amp; thermal mass conserved (&lt; 1e-2); 0 interior pits |
| 3. Water Derivative &amp; waterLevel | PASS | Analytic vs central-diff &lt; 1e-7; mesh.position.y === 1.6 |
| 4. Turtle 90° &amp; Poisson Disk | PASS | F+F turns 90° around X; all pairs &gt;= minDist |
| 5. Wind Root Anchor &amp; Slope | PASS | offset(0) === 0; analytic slope &lt; 1e-7 |
| 6. Weather Timeline, Buffer Isolation &amp; Seeking | PASS | Separate Float32Array/Uint8Array, unpackAlignment=1, bit-identical arbitrary seeks |
| 7. Full Scene Integration &amp; Disposal | PASS | Plants attached, vWorldXZ + wetBounds patched, dispose() verified (Three.js r187 mock; GPU WebGL2 render unexecuted in headless sandbox) |

### Runtime WebGL 2.0 Fixes (Verified in Headless Chromium)

- installWind  GLSL fix: Prevented duplicate vec2 windWXZ  declaration between #include &lt;beginnormal_vertex&gt;  and #include &lt;begin_vertex&gt;  when normals === true .

- dropletErosion  bilinear deposition: Replaced single-cell deposition with 4-corner bilinear deposition and 0.25 \* dx  per-step erosion cap, eliminating Float32

NaN  blowup after \~29,200 droplets ( 0  NaNs, bounded \[-0.272, 4.822\] ).

<!-- •  •  -->
