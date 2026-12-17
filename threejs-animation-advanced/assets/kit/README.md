# Three.js Reusable Environment & Animation Library

Modular Three.js ES modules (`0.187.0`) for high-visual-quality procedural 3D scenes, dynamic water reflections, volumetric HDR cloud skies, terrain excavation, vegetation, and audio-synced rendering.

## Modules & Exported Functions

### 1. `fields.mjs` (6 functions)
- `hash(x, y, seed)` — deterministic hash in `[0, 1]`
- `field(x, y, seed)` — smooth 2D value noise in `[0, 1]`
- `fractal(x, z, seed)` — 4-octave fBm noise in `[0, 1]`
- `ridge(value)` — folds `[0, 1]` into sharp ridge peaks
- `ramp(value, start, end)` — smoothstep remap to `[0, 1]`
- `randomFrom(seed)` — deterministic seeded PRNG `() => number`

### 2. `timeline.mjs` (7 functions)
- `clamp(x)` — clamps to `[0, 1]`
- `smooth(x)` — cubic smoothstep
- `mix(a, b, t)` — linear interpolation
- `shotProgress(p)` — gentle ease curve retaining motion
- `frameSample(index, fps, frames)` — `{ frame, time, progress }`
- `beatProgress(time, startSec, endSec, ease)` — maps audio beat windows `[startSec, endSec]` to `[0, 1]`
- `glide(a, b, p)` — component-wise array/point interpolation

### 3. `quality.mjs` (1 function + `PROFILES`)
- `qualityFor(name)` — returns `'preview'`, `'high'`, or `'ultra'` reflection/shadow/sky budgets

### 4. `sky.mjs` (1 function + `SKY_PRESETS`)
- `lightLandscape(renderer, scene, settingsOrPreset, quality)` — raymarched volumetric HDR cloud panorama (`HalfFloatType`), `PMREMGenerator` IBL (`scene.environment`), `HemisphereLight`, shadow-fitted `DirectionalLight`, and fog.
- Built-in presets: `'daylight'`, `'desert'`, `'mountain'`, `'river'`, `'sea'`.

### 5. Grass and ground
- `addMeadowEnvironment(scene, options)` — [curved grass on a soil heightfield](#sunset-meadow-and-colour-grade) for a flat lawn or rolling ground.
- `grassMaterial(options)` — `1024×1024` procedural turf + bump atlas with rotated dual-UV anti-tiling and stratified soil wall blending.
- `addField(scene, options)` — multi-tile field with editable central patch (`excavate(heightAt)`). Negative heights cut trenches/moats and expose soil automatically.

### 6. `terrain.mjs` (6 functions)
- `colors(values)` — hex/CSS array to `THREE.Color[]`
- `addTerrain(scene, profile)` — foreground-focused heightfield (`'earth' | 'sand' | 'stone'`) with slope/height vertex coloring
- `depthTexture(bed, bounds, size)` — `HalfFloatType` `RedFormat` bed texture for water depth
- `irregularPeak(x, z, opts)` — procedural ridged hill/mountain builder
- `terrainRocks(height, bounds, count, filter, seed, sizing)` — seeded rock placement generator
- `addRocks(scene, placements, settings)` — instanced weathered strata rocks with welded normals & optional clearcoat

### 7. `vegetation.mjs` (3 functions)
- `clearCorridor(x, z, a, b, radius)` — keeps tree crowns clear of moving camera paths
- `woodland(height, patches, eligible, seed, kind, nearZ)` — seeded multi-patch forest placements
- `addTrees(scene, groundY, placements)` — 4 species (3 broadleaf + 1 conifer), ribbed bark, folded 3D leaf clusters, `InstancedMesh`, wind sway + synced shadow depth

### 8. `water.mjs` (1 function + `WATER_PRESETS`)
- `addWater(scene, settings, light, quality)` — oblique-clipped live planar reflections (`HalfFloatType`), `bedHeight` depth absorption, wave normals, Fresnel, caustics, and foam (`style`: `0` pool, `1` lake, `2` river, `3` sea). Supports `setLevel(y)` for rising/falling water and automatically adapts to any camera aspect ratio (`9/16` or `16/9`).

### 9. `lifecycle.mjs` (2 functions)
- `createRenderer(canvas, width, height, options)` — WebGL2 renderer with `PCFShadowMap`, `ACESFilmicToneMapping`, and `SRGBColorSpace`
- `disposeScene(scene)` — releases all geometries, materials, textures, and `InstancedMesh` buffers

### Barrel Export
Import individually or all at once via `index.mjs`.

## Sunset meadow and colour grade

- `addSunsetLighting(renderer, scene, options)` defaults to the Shot 01 sky. Use `sky` to override `sun`, `sunHalo`, `cloudShade`, `cloudLight` and exposure. Set `fog` or `fill` to `null` to disable that part of the lighting.
- `addmiddaylight(renderer, scene, options)` sets up a blue HDR sky, high sun, cooler fill and light atmospheric haze. It accepts the same overrides as `addSunsetLighting()`. Use the lens's neutral grade for midday colour.
- `addMeadowEnvironment(scene, options)` returns `terrain` and `update(time)`. Set `heightAt(x, z)` and use a `clearingMask(x, z)` from 0 to 1 to shape openings. Set `ground.color` for the soil and `grass.palette` for the blades. Each grass patch contains `[minX, maxX, minZ, maxZ, clumpCount]`.
- `createLandscapeLens(renderer, { grade: SUNSET_GRADE })` returns `render`, `resize`, and `dispose`. Call `lens.render(scene, camera, { distance })` with a perspective camera and the focus distance along the camera's view direction. The optional `near` and `far` ranges each specify a sharp distance from focus and a blur falloff distance. Set `farBlur` when creating the lens to adjust distant softness. Omitting `grade` uses a neutral colour grade.

## Meadow soil and clearings

The soil mesh casts and receives shadows, and the visible grass comes from curved geometry. Use `ground.segments`, `ground.centerDetail`, and `ground.foregroundDetail` to focus the mesh resolution. Set `ground.textureRepeat` in scene units to scale the soil grain.

Use `clearingMask(x, z)` to reveal soil and reduce grass coverage. Use `ground.cutouts` for disjoint openings entirely inside the bounds, such as a pool or trench. Each cutout is a polygon of `[x, z]` points. A `ground.surfaces` entry applies a finish defined by an `outline` or by a `mask(x, z)` in `[0, 1]`, with `color` and optional `roughness` and `grain`.

```js
const meadow = addMeadowEnvironment(scene, {
  heightAt: (x, z) => .04 * x + .25 * Math.sin(z * .2),
  clearingMask: (x, z) => Math.max(0, 1 - Math.hypot(x, z) / 3),
  ground: {
    bounds: [-20, 20, -20, 20],
    color: 0x59582e,
    cutouts: [[[-8, -4], [-4, -4], [-4, 2], [-8, 2]]],
  },
});

const { heightAt, isGround, surfaceAt } = meadow.terrain.userData.terrain;
```

`isGround()` checks bounds and cutouts. `surfaceAt()` returns the last surface with at least half coverage. Use these queries to position props on the mesh.

## Rendering (`render.py`)
Supports both portrait (`1080×1920`) and landscape (`1920×1080`), keyframe review, and optional `--audio` muxing:
```powershell
python render.py review --root path/to/scene --width 1080 --height 1920 --frames 150
python render.py video  --root path/to/scene --width 1080 --height 1920 --frames 300 --audio voiceover.mp3
```
