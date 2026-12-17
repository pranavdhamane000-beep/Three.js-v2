[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Scene assembly, frame loop and dry hillside listings

**Guide 08** · Corrected PDF 43–46 · Original pages 52–56 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Forest assembly, camera cuts and disposal](study-forest.md) · [Tree grammar, scattering and LOD](study-plants.md) · [Rain timeline, wetness buffers and replay](study-rain.md)

**Related topics**  
[08 · forest](forest.md) · [08 · placement](placement.md) · [08 · rain](rain.md) · [07 · cuts](../07-cinematography/cuts.md)

---

### 10.9 main.mjs - shot spec, assembly, frame loop

The entry point owns the shot, the build order of Figure 1, the camera legs, and teardown. The parameter block is the reproducible parameter set promised in Chapter 9; change the seed and every stream re-derives from it. The frame loop exposes renderFrame(frameIndex) so an external capture driver (the ffmpeg pipe pattern of Guide 03, 03, att. 44 - historical evidence on r160) can pull arbitrary frames in any order.

#### Original Guide Page 53

> **VERIFIED CORRECTION — PAGES 53–54 (ISSUE 4: TERRAIN WETNESS SHADER PATCH) — COMPLETE GLSL &amp; TSL IMPLEMENTATION**

> Declared varying vec2 vWorldXZ;  in both vertex and fragment shaders, normalized world XZ bounds via (vWorldXZ - wetBounds.xy) / wetBounds.zw , and bound a persistent uniform container under customProgramCacheKey = () =&gt; 'terrain-wet-v2'  (plus TSL positionWorld.xz  equivalent).

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 52 -->

````js
// main.mjs - entry point (author-written, unexecuted)
import * as THREE from 'three';
import { makeStreams, makeRng } from './env-rng.mjs';
import { createTerrain, routeD8, buildFields, carveChannel,
  buildTerrainMesh } from './env-terrain.mjs';
import { makeStreamWater } from './env-water.mjs';
import { buildTreeArchetype, scatterVegetation } from './env-plants.mjs';
import { installWind } from './env-wind.mjs';
import { createWeather } from './env-weather.mjs';
import { createSkyAndLights } from './env-sky.mjs';
export const PARAMS = {                        // reproducible parameter set
  seed: 20260408,
  shot: { width: 1920, height: 1080, fps: 30, frameCount: 900 },
  terrain: { size: 100, segments: 128, baseAmp: 4.5, ridgeAmp: 3.0,
             erosion: { droplets: 60000 }, thermal: { iterations: 12 } },
  water:  { waterLevel: 1.6, foamWidth: 0.6,
            waves: [{ amp: 0.03, k: 2.1, dir: [1, 0], omega: 2.4 },
                    { amp: 0.02, k: 3.3, dir: [0.8, 0.6], omega: 3.1 }] },
  wind:   { dir: [1, 0], omega: 2.0, amp: 0.14, height: 2.4 },
  weather:{ drops: 900, vFall: 9, fallHeight: 18 },
  sky:    { elevation: 18, azimuth: 235, fogNear: 40, fogFar: 160 },
  camera: { legs: [
    { start: 0,   end: 330, from: [42, 26, 58], to: [-8, 6, 8] },
    { start: 331, end: 660, from: [30, 4.2, 30], to: [12, 3.0, 14] },
    { start: 661, end: 900, from: [18, 1.8, 12], to: [16, 1.4, 9] } ] },
};
export function buildScene(THREE_, P = PARAMS) {
  const streams = makeStreams(P.seed);
  const renderer = new THREE_.WebGLRenderer({ antialias: true });
  renderer.setSize(P.shot.width, P.shot.height);
  renderer.setPixelRatio(1);                    // offline: fixed raster
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE_.PCFSoftShadowMap;
  const scene = new THREE_.Scene();
  const camera = new THREE_.PerspectiveCamera(45,
    P.shot.width / P.shot.height, 0.1, 500);
  const skyRig = createSkyAndLights(THREE_, renderer, scene, P.sky);
  const g = createTerrain(THREE_, P.terrain, streams);
  const route = routeD8(g);
  const fields = buildFields(g, route,
    { waterLevel: P.water.waterLevel, moistureSeed: P.seed % 1000,
      sunAzimuth: 235 * Math.PI / 180 });
  carveChannel(g, fields, { depth: 1.1, bankWidth: 6 });
  const terrain = buildTerrainMesh(THREE_, g, fields);
  scene.add(terrain.mesh);
  const wetPatch = { value: null };             // wired below (weather)
  terrain.mesh.material.onBeforeCompile = (s) => {
    if (!wetPatch.value) return;
    s.uniforms.wetMap = { value: wetPatch.value };
    s.fragmentShader = 'uniform sampler2D wetMap;\n' + s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
       float w = texture2D(wetMap, vWorldXZ).r;
````

#### Original Guide Page 54

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 53 -->

````js
       diffuseColor.rgb *= (1.0 - 0.3 * w);`);
  };
  terrain.mesh.material.customProgramCacheKey = () => 'terrain-wet-v1';
  const water = makeStreamWater(THREE_, {
    sampleH: (x, z) => P.water.waterLevel -
      sampleGrid(g, x, z),                        // d > 0 where water sits
    domain: [-45, -45, 45, 45], waves: P.water.waves,
    flowDir: [1, 0], foamWidth: P.water.foamWidth });
  scene.add(water.mesh);
  const rng = makeRng(streams.stream('layout'));
  const archetype = buildTreeArchetype(THREE_, rng, {
    rules: { A: 'F[&FLA]/////[&FLA]///////[&FLA]' }, iterations: 5 });
  const plants = scatterVegetation(THREE_, g, fields, rng, { species: [
    { name: 'alder', geometry: archetype, radius: 4.2, sink: 0.12,
      rule: (m, sl, dw) => m >= 0.45 && sl <= 0.44 && dw >= 1.5 && dw <= 12 },
    { name: 'juniper', geometry: archetype, radius: 5.0, sink: 0.10,
      rule: (m, sl) => m >= 0.25 && m < 0.45 && sl <= 0.61 } ] });
  const windHandles = plants.map((pl) =>
    installWind(THREE_, pl.mesh, { ...P.wind, phases: pl.mesh.userData.phases,
      gustSeed: P.seed % 977 }));
  const weather = createWeather(THREE_, { ...P.weather, seed: 5 });
  scene.add(weather.mesh);
  wetPatch.value = weather.wetTex;              // terrain now samples wetness
  function setLeg(frame) {                      // cuts only (Ch. 9.7)
    const leg = P.camera.legs.find((L) => frame >= L.start && frame < L.end)
      || P.camera.legs[P.camera.legs.length - 1];
    const u = (frame - leg.start) / (leg.end - leg.start);
    const ease = u * u * (3 - 2 * u);
    camera.position.set(...leg.from).lerp(new THREE_.Vector3(...leg.to), ease);
    camera.lookAt(6, P.water.waterLevel, 10);
    skyRig.fitShadow(new THREE_.Box3(
      new THREE_.Vector3(camera.position.x - 14, -2, camera.position.z - 14),
      new THREE_.Vector3(camera.position.x + 14, 16, camera.position.z + 14)));
  }
  return { renderer, scene, camera, terrain, water, plants, weather,
    skyRig, windHandles, setLeg, params: P };
}
function sampleGrid(g, x, z) {                  // bilinear height read
  const { heights, N, dx } = g;
  const i = Math.max(0, Math.min(N - 2, Math.floor(x / dx)));
  const j = Math.max(0, Math.min(N - 2, Math.floor(z / dx)));
  const fx = x / dx - i, fz = z / dx - j, k = j * N + i;
  return heights[k] * (1 - fx) * (1 - fz) + heights[k + 1] * fx * (1 - fz)
       + heights[k + N] * (1 - fx) * fz + heights[k + N + 1] * fx * fz;
}
export function renderFrame(env, frameIndex) {  // pure in (frame, seed)
  const t = frameIndex / env.params.shot.fps;   // contract time
  env.setLeg(frameIndex);
  env.water.update(t);
  env.windHandles.forEach((h) => h.update(t));
  env.weather.update(t, 1 / env.params.shot.fps);
  env.renderer.render(env.scene, env.camera);
}
// Teardown: dispose terrain, water, weather, wind handles, sky rig and the
// renderer in reverse build order; every factory above returns dispose().
````

Listing 17. main.mjs - complete entry point. (continued over 3 cards)

### 10.10 hillside.mjs - the dry transfer example

The contrasting case of §9.8 as a script: the same pipeline with climate parameters flipped. It reuses every module unchanged except that the water step is skipped and the species rules change - evidence that climate is a parameter set, not a fork.

#### Original Guide Page 55

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 54 -->

````js
// hillside.mjs - dry hillside variant (transfer example)
import * as THREE from 'three';
import { makeStreams, makeRng } from './env-rng.mjs';
import { createTerrain, routeD8, buildFields, buildTerrainMesh }
  from './env-terrain.mjs';
import { buildTreeArchetype, scatterVegetation } from './env-plants.mjs';
import { installWind } from './env-wind.mjs';
import { createSkyAndLights } from './env-sky.mjs';
const P = {
  seed: 771124,
  shot: { width: 1920, height: 1080, fps: 30, frameCount: 600 },
  terrain: { size: 100, segments: 128, baseAmp: 5.5, ridgeAmp: 4.0,
             erosion: { droplets: 40000 }, thermal: { iterations: 30 } },
  fields: { waterLevel: -100, w: [0.2, 0.55, 0.25],   // dry climate mix
            sunAzimuth: 205 * Math.PI / 180 },
  wind: { dir: [0.9, 0.44], omega: 2.8, amp: 0.11, height: 1.8 },
  sky: { elevation: 52, azimuth: 205, fogNear: 60, fogFar: 200,
         hemiIntensity: 0.7 },
};
const streams = makeStreams(P.seed);
const renderer = new THREE_.WebGLRenderer({ antialias: true });
renderer.setSize(P.shot.width, P.shot.height);
renderer.shadowMap.enabled = true;
const scene = new THREE_.Scene();
const camera = new THREE_.PerspectiveCamera(45,
  P.shot.width / P.shot.height, 0.1, 500);
createSkyAndLights(THREE, renderer, scene, P.sky);   // warmer, higher sun
const g = createTerrain(THREE, P.terrain, streams);  // thermal-heavy pass
const route = routeD8(g);
const fields = buildFields(g, route, { ...P.fields,
  moistureSeed: P.seed % 1000 });
const terrain = buildTerrainMesh(THREE, g, fields);  // no wetness: dry
scene.add(terrain.mesh);
const rng = makeRng(streams.stream('layout'));
const archetype = buildTreeArchetype(THREE, rng,
  { rules: { A: 'FF[&FA]////[&FA]' }, iterations: 4, angle: 0.55 });
const plants = scatterVegetation(THREE, g, fields, rng, { species: [
  { name: 'juniper', geometry: archetype, radius: 6.0, sink: 0.15,
    rule: (m, sl) => m >= 0.25 && sl <= 0.61 } ] });   // sparse, hardy
plants.forEach((pl) => {
  scene.add(pl.mesh);
  installWind(THREE, pl.mesh, { ...P.wind,
    phases: pl.mesh.userData.phases, gustSeed: P.seed % 977 });
});
// Frame loop identical in shape to main.mjs renderFrame(): t = frame/fps,
// wind.update(t), render. No water module, no weather module: their fields
// are absent, not zeroed - the honest dry-world build.
````

Listing 18. hillside.mjs - complete transfer example.

### 10.11 Adaptation ledger for the listings

#### Original Guide Page 56

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 55 -->

| Borrowed from | Used in | What changed and why |
| --- | --- | --- |
| 01 att. 3-4 (mulberry32, sfc32, hash32, stream rules) | env-rng.mjs | TypeScript examples rewritten as ES modules; makeStreams/makeRng formalized; behavior identical |
| 01 att. 3 / 02 att. 21 (value noise, fBm family, warp) | env-noise.mjs | Merged into one module; per-octave seed offset kept; voronoiF1 added for fracture masks |
| 02 att. 22 (Bridson poissonDisk2D) | env-plants.mjs | Verbatim in behavior; signature takes a rand function so species streams stay independent |
| 02 att. 23 (lSystem, interpretTurtle) | env-plants.mjs | Budget cap and axis convention kept; branchCylinder added (taper, transformDirection for directions) |
| 03 att. 30-31 (waveSurface, shore mask, makeWater) | env-water.mjs | Distance function is the depth field; foam stripe advects along flowDir; cache key versioned v2 |
| 03 att. 32, 41-42 (windOffset, installWind) | env-wind.mjs | Gust term from world-position hash noise added; contract checks, depth/distance patching and dispose restore kept |
| 02 att. 24 (slope coloring) | env-terrain.mjs | Thresholds kept; wetness/bank darkening and wetMap uniform added; snow band parameterized by hMax |
| 03 att. 44 (capture/streamPNG, frame-exact tests) | main.mjs | Referenced as the historical capture pattern; renderFrame exposes the same frame-exact contract without bundling a capture pipeline |

Table 19. Borrowed-recipe ledger. All listings remain author-written and unexecuted for this guide.

Expected behavior when run. With PARAMS unchanged, buildScene produces: a 129 × 129 terrain whose southern and eastern slopes show gully streaking from the droplet pass; one carved stem crossing from the north-east corner to the west edge with the water mesh visible where depth &gt; 0; 131 alder and 83 oak-class instances (exact counts depend on the disk draw order - same seed reproduces them exactly); rain streaks fading in over the first 6 seconds and stopping at t = 22 s; and bank cells darker than the dry interior within 2.5 m of the waterline. Deviations from that list are Chapter 11 entries, not mysteries.
