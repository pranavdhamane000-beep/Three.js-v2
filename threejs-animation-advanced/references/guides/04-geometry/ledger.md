[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Source coverage and remaining limitations

**Guide 04** · Corrected PDF 50–52 · Original pages 56–58 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md) and [issue details](issues.md).

---

#### Original Guide Page 56

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 52 -->

## 15  Coverage Ledger

This ledger links every assigned source range and listing to its destination in this guide, what was retained or corrected, what internet research extended, and any remaining limits. Status labels: integrated (usable substance reproduced locally), corrected (retained with an explicit fix), replaced (a later or better source supersedes it, stated), historical (kept as evidence, not as an instruction), unresolved (gap identified and scoped). Original page numbers refer to the source guides' own numbering; attachment pages refer to this volume's source PDF.

| Source (guide, section, page) | Attachm ent | Destination | Status and notes |
| --- | --- | --- | --- |
| 01 ch. 5 (5.1-5.4, 5.5-5.6 revised), pp. 21-26 | 2-7 | 3.2, 3.3, 3.6, 3.7 | integrated + corrected: MeshData records, adapters, invalidation tables and memory budget reproduced; GPU-only/instanced rejections kept; corrected where the blanket zero-loss interop claim was already revised (5.5) |
| 01 ch. 6 (6.1-6.3), pp. 26-29 | 6-9 | 4.1, 4.2, 4.3 | integrated: curves capability map, PRNG pair, hash32, noise kit, Voronoi; double-reflection sketch retained with Wang et al. citation; sin/cos cross-engine caveat kept (4.2) |
| 01 ch. 7 (7.1-7.11) incl. 7.3a, 7.4a revised, pp. 29-33 | 9-12 | 5.1-5.6, 9.4 | integrated + corrected: constructor catalog, sweep/loft contracts, acceptance fixtures (S1-S7, L1-L4) kept; correction: official LoftGeometry (r187 docs) exposes { closed, capStart, capEnd } only - the closedRing/closedPath split is the framework wrapper's contract, reproduced as the 5.4 algorithm |
| 01 ch. 8 (8.1-8.5) incl. bevel + boolean decision, pp. 33-36 | 13-16 | 6.1-6.5 | integrated: pipeline, seven selectors, operator catalog, three bevel tiers; corrected: three-bvh-csg version is 0.0.19 (npm registry; the source's '0.19' is shorthand), Evaluator.useGroups defaults true |
| 01 ch. 9 (9.1-9.3), pp. 36-37 | 17-18 | 3.4, 3.3 | integrated: topology domains, crease compiler, MikkTSpace requirement, skin/morph contracts (weights normalized, V5.4/V5.5) |
| 01 ch. 10 (10.1-10.5), pp. 37-39 | 18-20 | 8.1-8.4 | integrated: projection formulas, generator UV conventions, texel density, island/overlap analysis, deferred unwrapping limits (8.4) |
| 01 p. 39 bevel distinctions | 21 | 6.4 | integrated: extrusion bevels vs convex-edge handling vs visual approximations; general filleting marked research-grade |
| 01 p. 57 (17.2-17.3) corrected auto-framing | 24 | 10.6 (Listing 10-6), 12.3 | integrated: r/sin(theta) framing, fill factor, NDC/8-corner requirement condensed to the helper; shake/multi-camera summarized, motion details deferred to Guide 06 |
| 01 pp. 63-65 (23.x, 23.2a-b revised, 24, 26) | 25-27 | 12.4, 1.3 | integrated + historical: descriptor/registry model, resource ownership, determinism stack (24.1 table condensed), layer diagram summarized; r160-era serialization claims labeled historical where unverified at r187 |
| 01 pp. 68-70 (25.1-25.8) validators V1-V6 | 28-30 | 12.1, 12.2 | integrated: V1/V2/V3 tables, fixtures, repair contract; V4-V6 condensed into 12.3 gates (VQ1-VQ6) with 03 p. 16; V5 physics items deferred to Guide 06 |

#### Original Guide Page 57

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 53 -->

| Source (guide, section, page) | Attachm ent | Destination | Status and notes |
| --- | --- | --- | --- |
| 02 pp. 10-27 ch. 3-5 (deep dives D1-D3) | 31-48 | 5.2, 5.5-5.9, 6.4, 7.1-7.6, 9.4 | integrated + replaced: builder inventory table verified at r187 docs; the source's own superseded sections (3.3 loft, 3.4 sweep, 3.6 framing, 5.3 topology rules) are replaced by Guide 01's revised contracts per its labels; corrected: MarchingCubes init takes resolution (r187 source), not a field; three-subdivide verified (npm + repo) |
| 02 pp. 52-54 ch. 11 (validateMesh v2) | 49-51 | 12.2 | integrated + corrected: v2 checks (duplicate faces, orphans, manifold classes, scale-aware degeneracy) reproduced; corrected to state the welded-topology vs render-vertex boundary distinction explicitly (Section 3.1) per Guide 01's revised V1/V2 contract |
| 03 p. 9 triplanar / texture polish | 52 | 8.1 | integrated (labeled optional): TSL triplanarTexture recipe kept as node-renderer optional with a verify-against-pinned-release warning; texture-decision table folded into 8.3/9.6 |
| 03 p. 16 visual QA gates | 53 | 12.3 | integrated: six-angle contact sheet + VQ1-VQ6 gates; view/frame criteria concretized for the lamp (10.7) |
| 03 p. 40 photorealistic fixture | 54 | 1.4, 12.3 | integrated (context only): room/sphere fixture numbers retained as inspection-scene context; glass/transmission material chemistry deferred to Guide 05 |
| 01/core.mjs listing | 55-57 | 3.2 (Listing 3-1), 4.2 (4-2), 1.3 | integrated: canonicalJSON/registry pattern summarized in 12.4; ResourcePool ownership rule kept in 3.3 and 4.4; code retyped for standalone use |
| 01/geometry.mjs listing | 58-60 | 5.3, 5.4 (4-1, 5-1) | integrated: sweep/loft algorithms and guards drive Sections 5.3-5.4; listing retyped and abridged where display-wrapped |
| 01/test.mjs + test-results.txt | 61-63 | 12.4, 5.4 callout | historical: 15 PASS record quoted as r160 evidence with explicit re-run requirement |
| Research: LoftGeometry docs (threejs.org, r187) | - | 5.4 | extension: verified constructor options + winding rule; supersede the source's assumed option set |
| Research: MarchingCubes addon source at r187 tag | - | 5.8 | extension: verified init(resolution)/reset/update/isolation behavior and maxPolyCount warning path |
| Research: NURBSUtils docs (r187) | - | 5.6 | extension: 10-function API surface incl. calcVolumePoint verified |
| Research: SimplifyModifier docs (r187) | - | 7.5 | extension: async Promise contract + 'approximate vertices to remove' verified; r186 rewrite confirmed |
| Research: three-bvh-csg repo + npm 0.0.19; three-subdivide repo | - | 6.5, 7.3 | extension: brush constraints, ops enum, peer deps (three &gt;= 0.179.0, three-mesh-bvh &gt;= 0.9.11) verified; LoopSubdivision.modify params verified |
| Research: Quilez smin article + Shadertoy demos | - | 5.8 | extension: polynomial/exponential smooth-min formulas with exact forms; demo+code pairing (article + Shadertoy lt3BW2, Ml3Gz8) |
| Research: Wang et al. 2008 (ACM TOG; MSR PDF); Gibson 1998 (Springer) | - | 4.1, 5.8 | extension: primary citations for parallel transport and Surface Nets |
| Research: r187 release status + cadence | - | 1.5 | extension: threejs.org current-release notice + announcement posts; exact-day release dates differ between secondary sources, so only month-level dating is claimed |

Table 15-1. Coverage ledger: source -&gt; destination -&gt; status

#### Original Guide Page 58

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 54 -->

### 15.1 Unavailable evidence and remaining limits

• Release-attribution gap: the claim that LoftGeometry shipped in r185 (source 02) could not be confirmed against the release notes fetched in this session; the r187-era docs verify the API but not the introduction release. Treat 'added around r185' as unverified provenance.

• TSL triplanar node signature: the node recipe from 03 p. 9 could not be verified against versioned TSL docs in this session; it is labeled optional and requires checking at the pinned release before use.

• Marching cubes example pairing: the official webgl_marchingcubes example page and the addon source were verified independently; a line-by-line pairing of the example's parameter values against r187 was not performed.

• r160-to-r187 behavior drift: the source guides' verified-at-r160 claims (adapter semantics, noise parity, test record) were re-verified only where r187 docs/sources were fetched; anything unfetched is labeled historical, and no claim in this guide depends on an unfetched r160 behavior.

• Framework runtime: per the series contract, no downloadable runtime is implied; all helpers are defined in this guide and the descriptor/registry machinery is specified, not shipped.

Every essential technique the assigned coverage names - MeshData adapters, invalidation, frames, seeds, noise, the full constructor catalog, region selectors, bevel tiers, booleans, deformers, FFD, subdivision, smoothing, simplification, UV levels, texel density, islands, validators V1-V3, repairs, framing, inspection, export - has a self-contained treatment above. The deliberately deferred items (material chemistry, motion control, automatic unwrapping, dual contouring with feature preservation, adaptive octree grids) are labeled deferred with their guide or scope decision, not silently dropped.
