[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Troubleshooting material defects

**Guide 05** · Corrected PDF 38–39 · Original pages 43–44 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

### G05-08.1 Troubleshooting table

Consolidated from the recipes, the diagnosis chapter and the source validators. The column 'distinguish' names the observation that separates this cause from its neighbors; the 'acceptance check' is the test to run after fixing. Build-time rows come first because they are the cheapest to check and the most often misread as aesthetic problems.

#### Original Guide Page 44

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 41 -->

| Symptom | Likely cause | Distinguish | Remedy | Acceptance check |
| --- | --- | --- | --- | --- |
| Texture looks gray/flat, no detail | DataTexture defaults: NearestFilter, ClampToEdge, missing needsUpdate | Pixels are hard squares; map updates not visible | dataTexture helper: LinearFilter + RepeatWrapping + needsUpdate (Listing 1-4) | AT-T4 defaults audit |
| Albedo washed out | colorSpace tag missing on color map | Data maps look correct; error is uniform in color | Tag SRGBColorSpace; canvas art too (Table 1-2) | V4.1 inventory |
| Normal map light wrong | normalMap tagged sRGB, or Y convention flipped | Bumps read as dents; seam edges inverted | NoColorSpace; OpenGL +Y; wrapped central differences | AT-T1 cone test |
| AO/roughness/metalness mixed up | ORM channels swapped | Crevices shiny or metals matte | aoMap R, roughnessMap G, metalnessMap B (packORM) | AT-T2 channel isolation |
| Tiles show a seam line | non-periodic noise at repeat boundary | Seam exactly at period multiples | periodicNoise2 lattice wrap (Listing 1-3) | AT-T3 wrap difference &lt; 1e-6 |
| Atlas tiles bleed | RepeatWrapping on atlas | Colors leak across tile borders | ClampToEdge for atlas tiles; 2 px padding | AT-U3 rect audit |
| Displacement breaks shadows | caster bounds exclude displaced positions | Shadow clips at displaced silhouettes | Union deformed bounds before fit (G05-01.8) | Six-view containment |
| Shadow acne stripes | bias/normalBias misfit; depth span too large | Stripes on receivers at grazing light; single-light test | bias -0.0001 start, normalBias \~0.5 texel; refit bounds | Bias sweep log |
| Shadow detached (peter-panning) | normalBias too large | Contact gap grows with texel size | Reduce normalBias; raise map resolution after refit | Gap &lt; 1% object size |
| Edge shimmer in shadows | frustum re-fit each frame | Crawl syncs with camera motion | Freeze half-extents; texel-snap center (Listing 1-5) | Static-shot A/B frames identical |
| Speckle fireflies on bright metal | roughness too low for analytic lights | Random bright dots at low roughness | Clamp roughness \~0.045 floor on analytic lights | Grazing-shot stability |
| Reflections do not match the scene | env not rebaked after scene change | Mirror probe shows stale panels | Rebake PMREM after descriptor change; keep owner alive | Probe-vs-scene horizon match |
| Everything double-bright after composer | two tone-mapping passes | Post pipeline has OutputPass plus renderer tone mapping | One output owner (G05-01.8) | Gray anchor 0.461 sRGB |
| Wear pattern swims in animation | world-space fields on moving asset | Freeze camera, move object: pattern stays world-locked | Rest-space coordinates (G05-03.5) | Object-translate test |
| Field non-deterministic across runs | hidden state or wall-clock in field | Two bakes differ byte-wise | Pure functions of (coords, seed, params); t = frame/fps | Byte-compare two bakes |
| Cracks along seams after deformation | welded UV seam without tangent rebuild | Gaps at seam under motion | Duplicate seam vertices, rebuild tangents (G05-01.2) | V3.3 handedness probe |
| Node material rejected on legacy | TSL used on WebGLRenderer | Errors reference three/webgpu imports | Profile discipline (G05-07 lead); strict route first | Profile manifest |

Table 8-1: Troubleshooting. Rows consolidate Guide 02 §6.8 tests (AT-T/AT-U), the V1-V6 validators, Guide 02 B.2 bias sweep and Guide 03 C.5 diagnostics.
