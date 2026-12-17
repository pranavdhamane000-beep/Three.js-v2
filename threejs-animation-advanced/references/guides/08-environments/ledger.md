[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Coverage ledger

**Guide 08** · Corrected PDF 47–49 · Original pages 58–59 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

## 12  Coverage Ledger

Every assigned source range and listing, its destination in this guide, what was retained or corrected, what research extended it, and what remains open. Status meanings: integrated (retained and taught locally), corrected (retained with an explicit fix), replaced (superseded by a later source ruling, stated), historical (kept as evidence, not a live dependency), unresolved (gap, consequence named).

| Source (orig / att.) | Destination | Status and notes |
| --- | --- | --- |
| 01 pp. 26-29 / att. 2-5: curves, frames, PRNGs, noise, fields | Ch. 2 §2.1-2.4; listings 10.1-10.2 | Integrated. Curve-frame material (Frenet/parallel transport) summarized only - sweeps are Guide 01 territory; this volume’s plants use the turtle, so the double-reflection sketch is retained as background, marked untested by the source itself |
| 01 pp. 46-47 / att. 6-7: texture contract, baker, color spaces | Ch. 3 §3.4; Ch. 7 wash-out row | Integrated for the rules this volume needs (albedo sRGB, data NoColorSpace, linear HDR); packing maps (ORM) deferred to the source’s Companion B reference - no packing needed here |
| 01 pp. 57-63 / att. 8-14: emitter schema, closed-form vs replay, GPU particles, recipes, generate registry, grammars, scatter, caching, ch. 22 budgets, ch. 23 lifecycle | Ch. 7 §7.1-7.3; Ch. 5 §5.1, 5.4; Ch. 8 §8.1-8.4; Ch. 1 contract | Integrated. GPU-compute particles kept optional and excluded from offline determinism, per source. Rapier physics rows (ch. 19) are historical for this volume - no rigid bodies needed; the migration lesson is cited |
| 02 pp. 38-43 / att. 15-20: curl fields, trails, pooling, recipe table, edge cases, AT-P tests | Ch. 7 §7.2-7.3; Ch. 11 checks | Integrated; the standalone emitter inside is marked superseded by the source itself (01 ch. 18 governs). Trail vertical-segment fix and curl scale ≥ 0.3 retained verbatim as limits |
| 02 pp. 48-52 / att. 21-25: fBm family, Bridson, L-system + turtle, terrain builder, WFC verdict, AT-PR tests | Ch. 2 §2.3-2.4; Ch. 5 §5.2, 5.6; Ch. 3 §3.3-3.4; listings 10.2, 10.5 | Integrated with corrections: stream management replaced by 01 §6.2 per the source’s own ruling; simplex options retained as labeled alternatives; WFC kept out of dependencies as ruled |

#### Original Guide Page 59

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 58 -->

| Source (orig / att.) | Destination | Status and notes |
| --- | --- | --- |
| 02 pp. 63-64 / att. 26-27: audit matrix rows (raycast instanceId, TransformControls r169, batching, LOD r186 async SimplifyModifier, three-mesh-bvh 0.10.0, pooling, Object3D.dispose r186, PMREM dispose) | Ch. 5 §5.7; Ch. 8 §8.2, 8.5; Ch. 10 §10.11 | Integrated. Version-sensitive rows (SimplifyModifier async, Object3D.dispose) are cited as the sources’ r186-era claims and re-verified where this guide relies on them (BatchedMesh constructor re-verified at r187 source; SimplifyModifier not used in listings) |
| 03 pp. 9-10 / att. 28-29: triplanar, texture decisions, water sketch, foam, wind sketch, atmospheric continuity | Ch. 3 §3.4; Ch. 4 §4.2-4.4; Ch. 6 §6.2; Ch. 7 §7.5 | Integrated. TSL triplanar recipe kept labeled as the node-renderer route; strict-route equivalent described (onBeforeCompile pattern) |
| 03 pp. 24-26 / att. 30-32: analytic waves + derivatives, shore mask, makeWater, windOffset, installWind, limits | Ch. 4 §4.2-4.4; Ch. 6 §6.2, 6.4; listings 10.4, 10.6 | Integrated and adapted (declared in §10.11): depth-field shore distance, flow-advection foam, gust extension. r160 test evidence retained as historical; re-verify shader chunk names on new three.js pins |
| 03 pp. 34-37 / att. 33-36: lighting rigs, area lights/IBL/cookies, shadow filtering + cascades + CSM addon, diagnostics, Beer-Lambert | Ch. 7 §7.5-7.8 | Integrated. Area-light/cookie material compressed to one paragraph - studio rigs are out of this volume’s scope; cascade formula and cost note retained; CSM constructor options re-verified at r187 |
| 03 visual-recipes.mjs / att. 37-42 | Ch. 4, 6 listings via att. 30-32 (same functions); ink/edge/hatch recipes summarized | Integrated for water/wind; outline and hatch passes are summarized as out-of-scope stylized tools (they belong to the visual-styling volume) - explicitly labeled, not silently dropped |
| 03 smoke.html / att. 43 | Ch. 11 §11.2; Ch. 10 §10.9 capture note | Historical: a browser smoke test exercising water/wind/ink on the pinned r160 runtime; retained as the model for a smoke page, not reproduced line-by-line |
| 03 test.mjs + test-results.txt / att. 44-45 | Ch. 11 §11.2 checks; Ch. 4/6 evidence citations | Historical evidence: "10 tests passed, Three.js r160" quoted once; individual tests converted into this guide’s acceptance checks. No new test outcomes are claimed by this volume |
| Research additions (web-verified this session) | Ch. 3 erosion/hydrology; Ch. 4 Gerstner limits; Ch. 5 botany; Ch. 6 GPU Gems 3 model; Ch. 7 sky/clouds; Ch. 8 tiles/origin | Integrated with links in Ch. 14; parameter tables marked typical where the primary source could not be quoted |

Table 21. Coverage ledger: every assigned range and file has a destination.

Incomplete source access, stated precisely. The attachment preserves selected pages only. Consequences handled in this guide: (1) Companion B implementations referenced by Guide 01/02 (L-system expansion details, packed maps, verlet code) are unavailable - replaced by local implementations (§10.5) and recorded above; (2) Guide 01 chapters 11 and 24 test harnesses are outside the excerpts, so GPU/CPU parity claims are kept as policy, not as reproduced fixtures; (3) Guide 02’s chapter 9 physics body is only partially excerpted - irrelevant here, since no rigid-body feature of this volume depends on it; (4) the original project ZIP, helper modules (frame-queue.mjs, three.mjs) and the three source guides’ full text are assumed absent from the implementing machine - this guide defines every required input and helper locally, and no listing imports anything beyond three.js core and official addons.
