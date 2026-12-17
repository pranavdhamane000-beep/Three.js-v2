[All guides](../index.md)  /  [Coverage by page](../coverage.md)

# 08 · Environments and natural phenomena

91 pages · 08-procedural-environments-corrected.pdf

> The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). [Read the audit](audit.md).

## Topics and worked examples

| Reading | PDF pages | Original pages |
| --- | ---: | ---: |
| [Environment workflow and conventions](workflow.md) | 3–6 | 5–8 |
| [Seeded streams, hashing, noise and fractal fields](fields.md) | 6–8 | 8–11 |
| [Landforms, grids, normals, slope and terrain materials](terrain.md) | 8–10 | 11–13 |
| [Hydraulic and thermal erosion, drainage, moisture and exposure](erosion.md) | 10–12 | 13–16 |
| [Waves, derivatives, foam, shorelines, streams and oceans](water.md) | 12–15 | 16–20 |
| [L-systems, turtles, branching, space colonization and structures](vegetation.md) | 15–17 | 20–21 |
| [Botanical form, field-driven placement, instancing and LOD](placement.md) | 17–18 | 22–23 |
| [Plant deformation, gusts, wind phases and shadow agreement](wind.md) | 18–20 | 24–26 |
| [Emitters, curl fields, trails, rain, wetness and runoff](rain.md) | 20–22 | 26–28 |
| [Outdoor light, clouds, shadows and atmosphere](sky.md) | 22–24 | 28–30 |
| [Budgets, caching, pooling, tiling and large worlds](performance.md) | 24–25 | 30–32 |
| [Forest stream after rainfall and contrasting dry hillside](forest.md) | 25–28 | 33–36 |
| [Random stream and noise listings](field-listing.md) | 28–30 | 37–39 |
| [Terrain, erosion, hydrology and channel listings](terrain-listing.md) | 30–34 | 39–43 |
| [Stream surface and foam listing](water-listing.md) | 34–36 | 43–45 |
| [Vegetation, tree archetypes and scatter listings](plant-listing.md) | 36–39 | 45–48 |
| [Instanced wind and shadow listing](wind-listing.md) | 39–40 | 48–50 |
| [Rain, wetness, sky and shadow listings](weather-listing.md) | 40–43 | 50–52 |
| [Scene assembly, frame loop and dry hillside listings](forest-listing.md) | 43–46 | 52–56 |
| [Diagnostics, numerical checks and visual acceptance](diagnosis.md) | 46–47 | 56–58 |
| [Coverage ledger](ledger.md) | 47–49 | 58–59 |
| [Conditional choices and example decision sequence](decisions.md) | 49–51 | 60–61 |
| [Bibliography](sources.md) | 51–52 | 61–62 |

## Corrections and evidence

| Reading | PDF pages | Source section |
| --- | ---: | ---: |
| [Corrections, technical audit and verification limits](audit.md) | 53–57 | Appendix A |

## Appendix C study listings

These excerpts preserve the source files in order. Line numbers refer to the accompanying source in the archive.

| Reading | PDF pages | Source lines |
| --- | ---: | ---: |
| [Random streams, hashes and fractal fields](study-fields.md) | 65–67 | 1–173 |
| [Height sampling, terrain generation and erosion](study-terrain.md) | 67–71 | 174–394 |
| [D8 routing, moisture fields, channel and mesh](study-drainage.md) | 71–75 | 395–696 |
| [Analytic stream, shoreline and foam](study-water.md) | 75–77 | 697–823 |
| [Tree grammar, scattering and LOD](study-plants.md) | 77–82 | 824–1141 |
| [Instance wind and shadows](study-wind.md) | 82–84 | 1142–1287 |
| [Rain timeline, wetness buffers and replay](study-rain.md) | 84–87 | 1288–1476 |
| [Sun, sky, environment and shadows](study-sky.md) | 87–88 | 1477–1570 |
| [Forest assembly, camera cuts and disposal](study-forest.md) | 88–91 | 1571–1766 |

## Shared appendix

| Reading | PDF pages | Source section |
| --- | ---: | ---: |
| [Provenance, architecture, resource ownership and validation](../architecture.md) | 58–63 | Appendix B |
| [Shared conventions for the six guides](../contract.md) | 63–64 | Appendix B |

## Source navigation

| Reading | PDF pages | Original pages |
| --- | ---: | ---: |
| [Edition notes and original contents](contents.md) | 1–3 | 1–4 |

## In-text corrections

- [Original p. 48](plant-listing.md) — PAGES 48, 54–55 (ISSUE 1: VEGETATION ATTACHMENT, LOD &amp; DISPOSAL) — FIXED IN SRC/GUIDE_08_FOREST_STREAM.MJS
- [Original p. 51](weather-listing.md) — PAGES 51, 54 (ISSUES 2, 3, 5: RAIN TIMELINE, UINT8ARRAY BUFFER ISOLATION &amp; DETERMINISTIC SEEKING)
- [Original p. 53](forest-listing.md) — PAGES 53–54 (ISSUE 4: TERRAIN WETNESS SHADER PATCH) — COMPLETE GLSL &amp; TSL IMPLEMENTATION

## Across subjects

- [04 · Seeded randomness, Poisson sampling, noise fields and replay](../04-geometry/noise.md)
- [05 · Wet and dry stone and varnished wood](../05-materials/stone-wood.md)
- [04 · Subdivision, smoothing, simplification, LOD and mirroring](../04-geometry/smoothing.md)
- [07 · Cuts, dissolves, camera switching and shot boundaries](../07-cinematography/cuts.md)
- [04 · Visible mesh defects, causes and remedies](../04-geometry/diagnosis.md)
- [05 · Controlled comparisons and artificial-looking surfaces](../05-materials/diagnosis.md)
- [06 · Motion troubleshooting and visual acceptance](../06-motion/diagnosis.md)
- [07 · Visual troubleshooting and acceptance checks](../07-cinematography/diagnosis.md)
- [09 · Motion checks, artifacts and production gates](../09-rendering/diagnosis.md)
