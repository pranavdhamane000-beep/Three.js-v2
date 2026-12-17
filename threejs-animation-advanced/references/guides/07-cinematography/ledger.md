[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Source coverage

**Guide 07** · Corrected PDF 40–42 · Original pages 49–51 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

## Chapter 10 Coverage Ledger

The ledger maps every assigned source range and listing to its destination in this volume, records what was retained, corrected, replaced or left historical, what research extended it, and what remains open. Status meanings: integrated (usable substance present locally), corrected (integrated in its later, corrected form), replaced (re-implemented self-contained with attribution), historical (documented for provenance, not recommended), unresolved (evidence incomplete; consequence stated). Source access was complete for the assigned ranges; the excerpts themselves start or end mid-chapter, which is noted where it bounds what could be retained.

| Source (guide, pages) | Status | Destination and treatment | Extension / limits |
| --- | --- | --- | --- |
| G01 pp.56-57 (att. 4-5) - Ch 17: framing contract, tracks, shake, transitions, multi-camer a | corrected + integrated | Framing (8 corners, fill, near/far): 3.4. Path parameterization + roll policy: 4.2-4.3. Shake: 4.4. transitionCuts cut/dissolve/move + named-track switching: 4.6. Off-axis/ortho: 3.5 | Research extended fill derivation (tangency proof), Frenet-flip evidence (issue 5503) and parallel-transport fix; roll(t) curve kept as authored data |
| G02 p.13 (att. 11) - 3.6 corrected auto-framing pointer | corrected | Applied as the sole framing contract in 3.4; earlier six-corner fill-multiplied helper not reproduced | CameraUtils.frameCorner s retained as the sanctioned off-axis special case (3.5) |

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 47 -->

#### Original Guide Page 50

| Source (guide, pages) | Status | Destination and treatment | Extension / limits |
| --- | --- | --- | --- |
| G01 pp.61-62 (att. 6-7) - Ch 21 interaction: raycasting, drag, hover/drop, helpers, conflicts, cleanup | integrated | Isolation contract + registerInteraction surface: 6.1. Raycast/instance hits, constrained dragging, hover/drop, transform helpers: 6.2. Camera-control conflicts + cleanup: 6.3 | Version verification (getHelper r169, Object3D.dispose r186) via migration guide + r187 docs; capture-mode validator assertion retained |
| G02 pp.63-64 (att. 12-13) - 13.5 preview customization, selection/control corrections, batch ids | integrated | Table 14 corrections folded into 6.2-6.3 (TransformControls getHelper, controls events, instanceId/batchId, BatchedMesh addInstance, LOD async SimplifyModifier, GLTFExporter parseAsync) | three-mesh-bvh kept optional and version-label ed (0.10.0 in source); three-mesh-bvh current version UNVERIFIED here |
| G01 p.64 (att. 8) - 23.4 text and annotation policy | integrated | CanvasTexture default + system-font variability + callout conventions + troika exception policy: 6.4; working makeLabel listing | roundRect availability per runtime noted as environment-dependent (graceful degradation: plain rect) |
| G01 pp.85-86 (att. 9-10) - A.3/A.4: GSAP adapter, seek, shot boundaries, timeline ownership | corrected + replaced | Ownership table + insertion point: 1.5. Shot boundaries, seekable cameras, Euler policy, discrete predicates, disposal, regression oracle: 4.7. Adapter contract summarized: 4.8 | Native lane compiler replaces the GSAP runtime path (4.2); GSAP adapter marked historical-unverified per the source's own runtime-gate note |
| G02 pp.74-76 (att. 14-16) - B.5-B.7 lane compilers, choreograph y, advanced patterns | replaced + integrated | Pure sampler re-implemented dependency-free with identical contract and math oracle: 4.2. applyShot ported to applyLanes + slerpPose: 4.8. Advanced patterns (stagger, orbit, quaternion crossfade, material, repeat): 4.8 prose. Descriptor/choreography applied in 8.8 | advanced-shot.mjs lane values reused as the shape of the workshop lane table; local-vs-global frame rule kept (half-open, local = frame - start) |
| G03 pp.4-5 (att. 17-18) - tone, atmosphere, warm/cool recipe, shadow tuning | integrated | Tone-curve table + single-owner rule: 5.4. Warm key/cool fill + env policy: 5.1. Texel-width math + bias discipline: 5.5. Fog baseline: 5.6 | Release verification added (Neutral r162, AgX r160, OutputPass r153; PCFSoft deprecation r182) |
| G03 p.16 (att. 19) - contact sheet + VQ gates | integrated | Six-angle + shot-specific/continuity sheets: 6.5 (Fig. 6.1). VQ1-VQ6 table with volume checks: Table 6.1 | Continuity-pair review added from Chapter 7 practice; integration order callout retained |
| G03 pp.32-38 (att. 20-26) - C.0-C.6 production map, photometry, rigs, area/cookie, CSM, diagnostics, choreograp hy | integrated | C.0 manifest vocabulary: 1.4 + 8.8 header. C.1 photometry + calibration: 5.3. C.2 rigs + basis helper: 5.2. C.3 area lights/cookies: 5.2 note (below). C.4 filters/cascades: 5.5. C.5 diagnostics + Beer-Lambert: 5.5-5.6. C.6 choreography + timing edges: 5.7 and 8.4/8.8 | LTC/cookie specifics summarized, not re-derived; path-tracer rows (C.0) out of scope - left to Guide 09 |
| Listing 02/advanced-sh ot.mjs (att. 27) | replaced | Lane shape and the gate/key-light pattern re-used in the workshop LANES (8.8); original 120-frame shot described in 4.8 | Keys after frame 119 uncaptured warning honored by half-open design |

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 48 -->

#### Original Guide Page 51

| Source (guide, pages) | Status | Destination and treatment | Extension / limits |
| --- | --- | --- | --- |
| Listing 02/advanced-fix ture.mjs (att. 28) | integrated (pattern) | Fixture pattern (tracked geos/mats, dispose(), profile switch) re-used in workshop-scene.mjs (8.8); HDR/IBL internals not reproduced - Guide 02/03 territory | Asset-free substitutions: procedural env instead of makeHDR import |
| Listing 02/advanced-gs ap.mjs (att. 29-30) | replaced | validateLanes + compileEaseLanes ported GSAP-free (4.2); applyShot/slerpPose ported (4.8); paused-timeline adapter documented historical (4.8) | Runtime gate (gsap-real-te st.mjs) noted as never-run in source; pure sampler is the accepted path |
| G01 16.1a-16.7 (att. 2-3) - deterministic timeline, keyframe API, IK, blending | corrected + partial | mixer.timeScale=1 correction + reset/replay vs snapshot: 1.5. Stage order + sampleClipAtFrame oracle: 1.5. Keyframe API/morph binding, IK, blend trees: out of scope - Guide 06 | IK and rigging depth delegated to Guide 06 as declared in 1.1 |
| G02 3.5 mirror kernel (att. 11) | historical | Not integrated - body/asset construction belongs to Guide 06; noted to prevent accidental re-derivation | None |
| G03 C.0 path-tracer rows (att. 20) | historical | Photoreal path inserts explicitly out of scope (optical rendering - Guide 09); manifest profile vocabulary retained | Path-tracer version claims superseded per source; not re-verified here |

Table 10.1 - Coverage ledger: assigned source ranges

Gaps and consequences, stated plainly: the excerpts do not include the framework's lighting helper internals referenced by the fixture (advanced-lighting.mjs), so Section 5.2 defines rig construction locally from the G03 C.2 numbers; the GSAP runtime gate never executed in the source environment, so the timeline adapter cannot be claimed verified and the pure sampler stands in; three-mesh-bvh's current version is unverified beyond the source's 0.10.0 note; and the excerpts' mid-chapter boundaries mean chapter-internal cross-references of the originals (e.g. "B §3.8 fixture") were reconstructed from context rather than read directly. Research resolved all of these to usable local form except where marked UNVERIFIED inline.
