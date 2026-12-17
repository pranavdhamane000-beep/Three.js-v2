[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Coverage, corrections and unresolved limits

**Guide 09** · Corrected PDF 41–44 · Original pages 47–50 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

## Chapter 12. Coverage Ledger

Every assigned source range and listing is accounted for below. Status values: integrated (material absorbed into this volume’s chapters), corrected (an explicit later fix or a verified primary source changed it), replaced (a better substitute is given), historical (retained as evidence/provenance only), unresolved (no complete local treatment possible - consequences stated). Attachment page numbers refer to 09-temporal-rendering-sources.pdf.

### 12.1 Excerpt ranges

| Source (original pages / attachment) | Destination | Status and treatment |
| --- | --- | --- |
| 01 pp. 1-20 (att. 2-21) - Ch. 1-4, revision guide | 2.1, 2.2, 10.4, 12 | Integrated. Renderer family table, binding rules and manifest (2.1); r187 pin verified against npm (0.187.0, 2026-10-30); migration increments; the prior-ZIP assumptions and local module resolution recorded as historical context only - this volume assumes no ZIP exists; architecture critiques and preserve/extend/rewrite summarized; clean route is Chapter 10. |
| 01 pp. 50-54 (att. 22-26) - Ch. 14-16 | 2.1, 2.3, 7.7, 10.4 | Integrated. Both post-processing families (2.1/2.3); interactive vs offline loops and the frame contract (2.2); exactly-one display transform and pass ordering (2.3); asynchronous capture and the drawFrame/renderFrame contract (10.4). |
| 01 pp. 61-81 (att. 28-48) - Ch. 21-30 + corrections | 2.2, 2.6, 4.3, 8.4, 11, 12.3 | Integrated selectively. Reproducibility ladder L0-L2 (2.2); resource leases/disposal (2.6); stateless evaluation and seek/replay (4.3); budgets and measurement (8.4, 11.3); validation V1-V6 instantiated as TQ gates (11.3). The 14-capability and 15-principle traceability tables are historical here: their scope is the whole framework, not this volume; the mapping in 12.3 records where each capability’s temporal-relevant part lives. |
| 01 pp. 82-89 (att. 49-56) - A.0-A.7 | 2.1, 2.6, 8.3, 11.3 | Integrated. Profile choices and dependency candidates (2.1, bibliography); frame-job policy with per-frame reset and the independent-exposure accumulator (8.3); acceptance matrix adapted as TQ gates (11.3); evidence limits quoted verbatim. |
| 02 pp. 1-10 (att. 57-66) - Ch. 1-2 | 2.1, 10.4, 12.2 | Integrated + corrected. The 13-corrections table is re-verified where temporal: PCFSoftShadowMap deprecated r186 (used in 10.4); TAARenderPass semantics re-derived from r187 source (6.2); corrections with no temporal bearing (fonts, exporters, controls) are marked historical with their fixes noted. |
| 02 pp. 52-69 (att. 67-84) - Ch. 11-14 + B.0 | 2.6, 8, 11 | Integrated. Render validators and golden-image logic into TQ3/TQ6; dependency pins reconciled in the bibliography (three@0.187.0, three-mesh-bvh@0.10.1, three-gpu-pathtracer@0.0.31, gsap@3.15.1 as optional); the 14-category audit rows relevant to rendering validated here; historical tests distinguished from planned ones throughout (no new outcomes claimed). |

#### Original Guide Page 48

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 47 -->

| Source (original pages / attachment) | Destination | Status and treatment |
| --- | --- | --- |
| 02 pp. 77-81 (att. 85-89) - B.8-B.12 | 2.6, 8.2, 8.3, 11 | Integrated. Finite sample limits and convergence-by-counts (8.2-8.3); deadlines as failures, never budgets (2.6, 8.3); dirty-state routing (8.3); device loss and cleanup (2.6); each acceptance condition restated with evidence expectations (11.3). |
| 03 pp. 1-5 (att. 90-94) - profiles, color, atmosphere, AO, post | 2.1, 2.3, 7.7 | Integrated. Profile authority and single-output-owner (2.1); color pipeline and pass ordering (2.3); DOF placement in the chain (7.7); the pmndrs/N8AO adapter noted as optional (2.1). |
| 03 pp. 11-18 (att. 95-102) - headless/GPU/capture/FFmpeg | 2.4, 2.5, 2.6, 11 | Integrated. Deterministic capture contract and PNG-default route (2.4); ordered queue and FFmpeg streaming retained verbatim (2.5); memory estimates (2.6); ffprobe/blackdetect QA (11.2); headless GPU probing summarized with its honest limits (2.6). |
| 03 pp. 27-44 (att. 103-120) - capture implementation + C.0-C.12 | 2.3-2.6, 7, 8, 11 | Integrated. flipRGBA/rgbaPNG/readLegacyTarget (2.4); bounded queue + streamPNG (2.5); C.0 production map (2.1 manifest vocabulary); C.1 light energy and exposure independence (7.6); C.7 transport and MIS (8.2); C.9 SPP presets, RMSE, thin-lens rule and the instantaneous-pose limitation (8.1, 7.1, quoted); C.10 memory/throughput and no-temporal-reuse policy (8.4, 6); C.11 P1-P5 offline path capture (11.3). |

### 12.2 Source listings

| Listing | Destination / status |
| --- | --- |
| 01/core.mjs | Historical. MeshData contracts, registry, ResourcePool, invalidation, field CPU, sampleClipAtFrame. Not needed to use this volume; the only pieces used conceptually are the lease pattern (2.6) and absolute-time sampling (4.3), both restated locally. |
| 01/test.mjs, 01/t est-results.txt | Historical evidence. 15 CPU/geometry fixtures passed on the bundled r160, Node v22.16.0 - recorded as the only executed tests behind the source guides; not re-run here. |
| 02/advanced-READ ME.txt | Integrated as the acceptance procedure behind TQ gates (11.3): extract-isolated, no --force installs, capture 0/60/119/0/60 replay, watchdog supervision. |
| 02/advanced-prof iles.json | Integrated into the manifest vocabulary of 2.1 and the path defaults of 8.2 (spp 128, MIS on, denoiser none, resetPerFrame true, requireActualBackend). |
| 02/advanced-fixt ure.mjs | Replaced by the wheel-behind-the-post scene (10.3) as this volume’s reference fixture; the original room fixture remains Guide 03 C.8’s photorealistic example. |
| 02/advanced-path .mjs | Integrated conceptually (finite-SPP job, convergence by sample counts, dirty routing, per-frame reset) into 8.3; the API surface is re-verified against three-gpu-pathtracer 0.0.31 WebGPU API.md; the concrete class is superseded by the package’s own WebGPUPathTracer. |
| 02/advanced-qa.m js, 02/advanced-r esults.txt | Historical evidence. 13 CPU/mocked checks passed on Node v24.24.0; mock passes prove control flow only - the source’s own boundary, restated in 8.2. |
| 02/advanced-smok e.html | Integrated as the pattern for window.drawFrame(f) (10.4); superseded by main.mjs for this volume. |
| 02/package.json | Integrated pins re-verified: three 0.187.0 (npm latest), three-gpu-pathtracer 0.0.31 (repo release, Dec 2026), three-mesh-bvh 0.10.1, gsap 3.15.1 optional; vite dev-only. |
| 03/frame-queue.m js | Retained verbatim with attribution (2.5): runBounded + streamPNG are the production queue of this volume. |
| 03/test.mjs, 03/t est-results.txt | Historical evidence. 10 tests on the bundled r160 (wave/wind/ink/queue/FFmpeg); the queue and FFmpeg rows are the evidence behind 2.5’s contracts. |
| 03/smoke.html | Historical. Browser smoke harness; authoring-environment attempts did not complete - hence this volume labels all new code as unexecuted reference (10). |
| 03/README.txt | Integrated as the honesty boundary: no r187 or hardware GPU test is claimed anywhere in this guide. |

#### Original Guide Page 49

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 48 -->

### 12.3 Capability mapping (temporal scope)

Guide 01’s 14-capability traceability matrix is historical for the full framework; the temporal-relevant slice maps as follows. Capabilities 1-4 (geometry, materials, textures, UV) and 9-12 (particles, physics, generation, interaction) are out of this volume’s scope and remain owned by Guides 01-02; nothing in this guide requires them beyond pure scene evaluation.

| Capability (Guide 01 Ch. 29) | This volume’s section |
| --- | --- |
| 5. Lighting and shadows | 2.3, 10.3 (fitted shadow, warm key / cool fill retained) |
| 6. Rendering and post-processing | 2.1, 2.3, 4, 5, 6, 7.7 |
| 7. Animation and motion | 2.2, 3, 4.3, 4.5 |
| 8. Camera and cinematography | 3.2, 7, 9.2 |
| 13. Performance and optimization | 2.6, 8.4, 11.3 |
| 14. Scene and asset management | 2.1 manifest, 2.6 ownership, 10.4 entry contract |

### 12.4 Corrections applied to source material

| Source statement | Correction / verification | Where |
| --- | --- | --- |
| Renderer guidance could conflate WebGPURenderer’s WebGL2 backend with legacy WebGLRenderer (01 §2.3a) | kept as binding; restated with the three-plus-one profile table | 2.1 |
| PCFSoftShadowMap recommended for shadow presets (older guides) | deprecated since r186; the reference uses PCFShadowMap (02 corrections table, verified r187) | 10.4 |
| TAARenderPass treated as a general TAA | r187 source: no reprojection, static scenes only; TRAA is the node-family traa() route | 6.2 |
| “A path-traced sample count at a fixed pose does not integrate motion” (source prompt; 03 C.9) | retained; extended with the K × N nested budget and the independent exposure accumulator | 8.1, 8.3 |
| PhysicalCamera field names unasserted in sources (03 C.9) | verified in three-gpu-pathtracer 0.0.31 API.md: cameras with getCameraRayFn (PhysicalCamera) supply ray generation; individual field names still not asserted locally - flagged in 7.3 | 7.3 |
| mediabunny usage sketch (01 §15.3) | re-verified against current docs: add(timestampSeconds, durationSeconds), Output/Mp4OutputFormat/BufferTarget, frame-rate snapping; listing updated | 2.5 |
| Motion blur options in the sources were historical or absent | new first-party evidence: r187 MotionBlur TSL node, VelocityNode source, TRAANode, official examples - all verified in release source | 5.2, 5.3, 6.2 |

### 12.5 Limits, omissions and unresolved items

• Not executed. All new code in Chapters 4, 5, 9, 10 is author-written reference code against verified APIs; no browser, GPU, r187 or encoding run backs it. The executed evidence remains the sources’ r160 CPU/queue/FFmpeg tests (12.2). This is the single largest boundary; TQ gates exist to close it in implementation.

• PhysicalCamera parameter surface. The WebGPU API documents the camera’s role; individual field

names (focus distance, aperture scale) must be read from the installed package at implementation time - same

#### Original Guide Page 50

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 49 -->

boundary the source guide declared.

• History-based TRAA internals. traa() is verified at the API and example level; its internal rejection/clipping policy is not documented in this volume’s sources, so Chapter 6 teaches the general algorithm from the primary literature and treats the node as a first-party application of it.

• Out-of-scope volumes. Lighting and material models (Guide 05), geometry, skinning authoring and physics engines are referenced only where the temporal contract needs them; no attempt is made to reproduce them.

• Browser milestones. WebGPU coverage percentages and Chrome headless specifics are quoted as

source-attributed claims (Guide 01 §2.2, Guide 03 pp. 11-12) with their own dates; re-verify at deployment time rather than treating them as constants.
