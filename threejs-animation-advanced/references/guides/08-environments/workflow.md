[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Environment workflow and conventions

**Guide 08** · Corrected PDF 3–6 · Original pages 5–8 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

#### Original Guide Page 5

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 4 -->

## 1  How to Use This Guide

This volume is a self-contained working manual for one job: generating realistic 3D environment videos - terrain, water, vegetation, wind and weather - entirely in code with JavaScript and Three.js. It is written for an LLM agent that receives a brief, chooses an approach, implements a scene, inspects the result, and fixes what looks wrong. Every method needed to reach that result is defined locally, with its inputs, units, algorithms, failure symptoms and corrections. Nothing here requires another document, a project archive, or a helper repository to be present on your machine.

### 1.1 The entry task

The canonical task for this guide reads: "translate terrain, climate, vegetation and weather choices into a deterministic environment with coupled motion." In practice that means four coupled systems share one world: a heightfield in metres carried by explicit grids; environmental fields (slope, flow accumulation, moisture, wetness) derived from that heightfield; vegetation placed by field rules and animated by wind; and weather (rain, clouds, light) that modulates the whole. The worked example in Chapter 9 walks one 100 m × 100 m forest stream after rainfall from brief to scene graph, and Chapter 10 supplies the complete reference implementation that produces it. An agent should be able to load Chapters 2-8 on demand for any technique, and load Chapter 10 whole when implementing.

Prioritize, in this order: physical processes (water must run downhill; sediment must be conserved), numerical stability (every explicit update declares its time-step limit), ecology (plants respond to moisture, light and shelter, not to dice alone), and scaling (draw-call and instance budgets before camera quality). When a brief is underspecified, choose defaults from the decision tables in each chapter and state the choice in your report; do not silently guess.

### 1.2 Task index

Phrased as realistic user requests, these are the retrievable units of this guide. Each row names the section that fulfils it, the inputs you must have, and what the deliverable looks like. Prerequisites are always local: Chapter 2 for randomness and noise, Chapter 1 for the contract.

#### Original Guide Page 6

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 5 -->

| Request (trigger) | Go to | Required inputs | Deliverable |
| --- | --- | --- | --- |
| "Generate a deterministic terrain from a landform description." | Ch. 2, 3 | Landform intent, plot size, seed | Heightfield mesh + slope coloring + fields |
| "Make it look eroded, with valleys and a stream." | Ch. 3 §3.5-3.7 | Heightfield, seed, erosion budget | Eroded grid, flow field, carved channel |
| "Add a river or stream with foam and wet banks." | Ch. 4 | Terrain fields, water level | Water mesh + foam mask + wetness map |
| "Put a forest on it that respects the landscape." | Ch. 5 | Moisture/slope fields, species rules | Instanced vegetation with placement rationale |
| "Everything should sway in the wind." | Ch. 6 | Wind direction/strength, instances | Shader wind on plants and shadows |
| "It should be raining / after rain." | Ch. 7 | Shot spec, wetness field | Rain particles, darkened wet ground, cloud layer |
| "Light it like an overcast afternoon; make the sun low." | Ch. 7 §7.5-7.8 | Sun direction, sky model choice | Sun + hemisphere + fog + shadow fit |
| "It runs too slow / too many draw calls." | Ch. 8 | Perf budget, scene inventory | Instance/batch/LOD plan under budget |
| "Give me the full runnable example." | Ch. 9, 10 | The brief | main.mjs scene with reproducible parameters |
| "It looks wrong - fix it." | Ch. 11 | Symptom description + frame capture | Diagnosis and targeted correction |

Table 1. Task index: user request to section, inputs and deliverable.

### 1.3 Minimum complete workflow

1.  Parse the brief. Extract: plot size in metres, landform intent, water presence and level, biome/climate, weather at capture time, camera behavior, and any seed. Map each unknown to a default from the chapters (undecided water level: Ch. 4; undecided biome: Ch. 5 species table; undecided wind: Ch. 6 defaults).

2.  Fix the shot and the seed. Define the shot object (width, height, fps, frameCount, seed) and derive all random streams from the seed (Ch. 2). Write them into the parameter block that Chapter 10 shows in main.mjs.

3.  Build terrain first, in build time. Generate the heightfield, run erosion only if the brief wants it, then compute slope, aspect, flow accumulation, moisture and the water level (Ch. 3). These fields are the substrate every later system reads.

4.  Derive water and placement from fields, never from dice alone. Water surface and foam follow the channel and shoreline fields (Ch. 4); plants follow moisture, slope and shelter through Poisson-disk scattering (Ch. 5).

5.  Couple motion through one clock. Wind, water, rain and camera all evaluate at t = frameIndex / fps with fixed steps for simulated subsystems (Ch. 6, 7). Never sample wall-clock time in an offline shot.

6.  Assemble, light and budget. Instanced rendering with LOD bands, the outdoor light rig, fog matched to the sky, and a draw-call budget check (Ch. 7, 8).

7.  Inspect and correct. Render probe frames, compare against the acceptance checks and the troubleshooting table (Ch. 11), fix causes not symptoms, and re-check determinism by rebuilding with the same seed.

#### Original Guide Page 7

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 6 -->

### 1.4 The shared authoring contract

This guide is one of six subject volumes that share a common authoring contract. The contract is a discipline, not a downloadable runtime: the helpers it names are defined in Chapter 10 and nowhere else is required. Repeat these conventions in every deliverable you produce.

| Contract item | Rule in this volume |
| --- | --- |
| Units | Metres for distance, seconds for time, radians for angles. Celsius only as climate narrative; never in simulation code. |
| World frame | Right-handed, Y-up. Terrain lives in the XZ plane; +X east, -Z north by convention. Camera looks toward -Z of its local frame unless the brief says otherwise. |
| Shot definition | {width, height, fps, frameCount, seed}. Camera aspect = width/height always; a mismatched aspect is a defect, not a style. |
| Time | t = frameIndex / fps. Frame indices are integers in \[0, frameCount). Subframe sampling adds a declared fractional offset only. No wall-clock reads in evaluation paths. |
| Simulation steps | Stateful systems (erosion passes, shallow water, particle replay) advance fixed dt from frame 0; seeking replays or fast-forwards deterministically with declared checkpoints. |
| Randomness | Math.random() is banned in generation paths. Named seeded streams (Ch. 2); spatial decisions use coordinate hashing, not sequential draws. |
| Ownership | Each subsystem owns its channels: terrain owns the height array; water owns surface displacement and foam; wind owns vertex displacement of plants and their shadow materials; weather owns rain and cloud state. A channel has exactly one owner. |
| Color | Generate and light in linear color; THREE.ColorManagement and the default outputColorSpace = SRGBColorSpace (r152+) perform the single display transform at render time. Data textures (normals, masks, heights) are NoColorSpace. |
| Renderer | Strict route: WebGLRenderer with GLSL (onBeforeCompile injection). WebGPURenderer with TSL is optional and labeled where it appears; GPU compute is non-deterministic-critical and never used for offline captures. |
| Resources | Whoever creates a geometry, material, texture or render target disposes it; the reference implementation returns dispose() handles from every factory. |

Table 2. The shared authoring contract as applied by this guide.

### 1.5 Provenance and evidence rules

Three source guides (01 Framework, 02 Implementation, 03 Visual and GPU) supply the foundations; their relevant pages were provided as an attachment for this volume and are cited as (01, p. N / att. M) style pairs - the original guide page and the attachment page. Where the sources disagree, a later explicit correction supersedes an earlier example: for instance, Guide 02 retires its own standalone emitter in favor of Guide 01 chapter 18 (02, p. 38 / att. 15), and Guide 02 chapter 10 preserves the fBm and domain-warp algorithms while deferring stream management to Guide 01 (02, p. 45 / att. 21). Chapter 12 accounts for every assigned page and file, with status and reasons.

Web research extends the sources with primary literature and versioned primary artifacts: papers are cited with authors, year and venue; three.js claims are verified against the r187 source tree or official docs at citation time, and any claim I could not verify is labeled unverified. Code in the listings of Chapter 10 is author-written for this guide and unexecuted; it adapts (with attribution) the tested r160 recipes from Guide 03, and where it does, the adaptation notes say exactly what changed and why. I claim no new test outcomes: the only recorded test evidence

#### Original Guide Page 8

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 7 -->

is the source test run quoted in Chapter 11.

History that shaped this subject is compressed where it aids judgment: Guide 02 chapter 9 records the project’s migration from hand-rolled physics to the Rapier engine (02, p. 40 / att. 20) - irrelevant to rigid bodies here, but its lesson (prefer verified implementations for hard numerics) recurs in every chapter. Wave-function collapse is kept out of the dependency set for the same reason the sources give: the maintained packages are image-oriented (02, p. 48 / att. 24), and this volume’s placement needs are met by fields and Poisson disks.

### 1.6 Reading order and load-on-demand

The attachment’s suggested reading order for its own excerpts is 02, then 03, then 01: Chapter 8 of Guide 02 (curl fields, trails, recipes) and Chapter 10 (noise, scatter, grammars, terrain) are the working core; Guide 03 contributes the water, wind and lighting recipes; Guide 01 contributes the determinism layer, emitter contract and performance budgets. In this guide the same order maps to Chapters 4-6 (from 03 and 02), Chapter 2 (from 01), and everything else. Chapters are deliberately independent: an agent implementing only rain loading needs Chapters 1, 2, 7 and 10.

Deeper exploration beyond this volume: surface optics (reflections, transmission, SSS) belong to Guide 05 and temporal image reconstruction (TAA-style accumulation) to Guide 09; both are referenced only where a boundary decision is needed (water shading depth, offline accumulation). This guide is complete without them; every essential step to produce its example is local.
