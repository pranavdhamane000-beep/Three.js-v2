[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Conditional choices and example decision sequence

**Guide 08** · Corrected PDF 49–51 · Original pages 60–61 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

#### Original Guide Page 60

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 59 -->

## 13  Skill Extraction Index

The conditional rules an agent should retain from this volume, the reusable functions with their signatures, and one sample task with its expected decision sequence. Load chapters on demand; Chapter 10 is the only chapter that must load whole for implementation.

### 13.1 Decision rules (conditional, by domain)

• If the brief names landform adjectives (mountain, hills, valley) then pick the fBm mode and amplitudes from Table 2 (§3.1) and declare them; never leave base noise unparameterized.

• If water is visible within 30 m of camera then analytic waves + baked shore mask; if flow must obey terrain or rise then virtual pipes with a CFL-checked dt; if ocean-scale then flag out of scope (§4.1, §4.7).

• If plants must respect the landscape then scatter = field rules → Poisson disks → instance tables, in that order, one documented order (§5.6).

• If more than one plant sways then per-instance seeded phases are mandatory before any gust work (§6.3).

• If shadows shimmer or fit is loose during travel then refit on cuts only and consider CSM (§7.7) - single fitted map first.

• If a frame must render standalone then every consumer must be a pure function of (frame, seed) or replay from checkpoints - reject any wall-clock dependency in review.

• If draw calls exceed budget then instance → batch → merge, in that order (§8.2), before touching shading.

### 13.2 Reusable function signatures

| Function | Chapter | Contract |
| --- | --- | --- |
| makeStreams(rootSeed) → {stream(name), sfc(name), spawn(parent), hash32} | 10.1 | Named streams; children derive from parents; Math.random banned |
| makeFbm(seed, {octaves, gain, lacunarity, mode}) → f(x, y) | 10.2 | \[0, 1\] output, normalized; modes fbm/ridged/billow |
| createTerrain(THREE, params, streams) → grid {heights, N, dx, hMax} | 10.3 | Owns the height array; erosion + thermal applied inside |
| routeD8(grid) → {filled, acc} | 10.3 | Pit-filled, hydrologically connected accumulation |
| buildFields(grid, route, opts) → {slope, aspect, moisture, solar, distWater, acc} | 10.3 | Single source of truth for placement and water consumers |
| makeStreamWater(THREE, {sampleH, domain, waves, flowDir, foamWidth}) → {mesh, update(t), dispose()} | 10.4 | Owns surface displacement + foam; positive depth = water |
| buildTreeArchetype(THREE, rng, opts) → {high, low} | 10.5 | Merged geometry LOD pair; disposes intermediates |
| poissonDisk2D(rand, w, h, minDist, k=30) → points | 10.5 | Min-distance property by construction; O(N) |
| scatterVegetation(THREE, grid, fields, rng, {species}) → \[{name, mesh, points}\] | 10.5 | Emits InstancedMesh + userData.phases; rules-then-scatter order |

#### Original Guide Page 61

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 60 -->

| Function | Chapter | Contract |
| --- | --- | --- |
| installWind(THREE, instancedMesh, {phases, dir, amp, omega, ...}) → {update(t), dispose()} | 10.6 | Opaque instanced meshes only; patches depth + distance materials; restores state on dispose |
| createWeather(THREE, opts) → {mesh, update(t, dt), state, wetTex, dispose()} | 10.7 | Closed-form rain; wetness texture upload; fixed-dt decay |
| createSkyAndLights(THREE, renderer, scene, opts) → {sky, sun, hemi, fitShadow(box), dispose()} | 10.8 | World-space rig; PMREM disposed; fog horizon-matched |
| renderFrame(env, frameIndex) | 10.9 | Pure in (frame, seed): camera leg, water, wind, weather, render |

Table 22. Reusable entry points. All are defined in Chapter 10 listings.

### 13.3 Sample task and expected decision sequence

Task: "A 40-second drone shot over a misty river bend at dawn, dew on the grass, no rain." Expected decisions, in order: (1) shot spec {1920×1080, fps 30, frameCount 1200, new seed} (Ch. 1); (2) landform: rolling hills + explicit bend carve from accumulation - Table 2 row 3 (§3.1, §3.7); (3) water: analytic waves + shore mask, mist via FogExp2 and a low fogFar - no volumetrics, camera never enters cloud (§4.1, §7.5-7.6); (4) dawn sun elevation \~8°, warm hemisphere ground, shadow fit refits per leg (§7.5, §9.7); (5) dew = wetness state at rest 0.5 without rain - weather module with intensity 0 and raised baseline (§7.4, §10.7); (6) vegetation: moisture-tolerant species near the bend, rules-then-scatter (§5.6); (7) wind: gentle amp, long period (§6.1 defaults for a big stiff scene); (8) budget check: 4-6 draw calls for vegetation, single shadow map refit on cuts (§8.1, §9.7); (9) acceptance: motion strip for mist drift and gust travel, numerical checks from §11.2 (Ch. 11). Failure recovery: any step that fails its check returns to the chapter’s troubleshooting table before touching parameters elsewhere.
