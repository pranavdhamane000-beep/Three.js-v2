# Guide navigation

Use the topic references linked from [SKILL.md](../SKILL.md) for implementation steps and acceptance checks. Use the sources below for complete code listings, property tables, formulas, diagrams and evidence. All page numbers refer to the physical PDF pages, including front matter.

| Source | Original | Searchable text | How to use it |
|---|---|---|---|
| A · Framework architecture | [Framework PDF](sources/framework.pdf) | [Framework text](sources/text/framework.txt) | Shared interfaces, renderer choices, frame evaluation, resource ownership and validation |
| B · Implementation supplement | [Supplement PDF](sources/supplement.pdf) | [Supplement text](sources/text/supplement.txt) | Version-specific corrections, algorithm listings and capability-specific tests |
| C · Visual quality and GPU | [Visual and GPU PDF](sources/visual-gpu.pdf) | [Visual and GPU text](sources/text/visual-gpu.txt) | Renderer-specific art direction, effects, hardware diagnostics and frame capture |
| M · Movement and contact | [Original Markdown guide](sources/movement.md) | Same file | Legacy rig conventions, staged movement, contact math, reference helpers and motion QA |
| F · Fact-video production | [Original canal-lock workflow](sources/fact-video-workflow.md) | Same file | Reference review, one sourced fact, shot design, frame rendering and video verification |

A governs shared contracts when recipes conflict. B supplies algorithm detail and C supplies visual adapters for the correct renderer family. M supplies motion staging and legacy rig integration. F supplies the production sequence for [fact videos and explainers](fact-video-workflow.md). Use the reconciled pages over superseded instructions. Verify the installed Three.js release and available modules before using code or interpreting an old API name.

## Find an exact property or listing

1. Use the relevant topic guide and its citations to identify the likely PDF and page. Open a linked page directly, or find its line range in the [180-page index](sources/page-index.md).
2. For an exact API symbol, property name, or acceptance test, search the local plain-text copies. The sources and any embedded code listings are available without network access.

```sh
rg -n -i -F 'iridescenceThicknessMinimum' references/sources/text
rg -n -i -F 'forceWebGL' references/sources/text
rg -n -F '===== PDF page 54 =====' references/sources/text/framework.txt
rg -n '^(##|###) ' references/sources/movement.md
```

3. Read only the match and surrounding lines. Check the original PDF when a table's columns, equation, glyph, or code indentation is ambiguous. When applying a property, identify valid types/defaults, coordinate and color spaces, dependencies, version and renderer support, and one acceptance check.
4. Inspect extracted source attachments as text. [Source manifest and embedded files](sources/manifest.md) lists the original files and includes the framework's `core.mjs` and `geometry.mjs`, the visual `visual-recipes.mjs` and `frame-queue.mjs`, and their original tests, smoke page and logs. Those are reusable reference snippets and evidence from their stated environments. Review imports and adapt the code to the current project before running it.

## Locate the full detail

| Need | Exact source scope |
|---|---|
| Revision precedence, roadmap, known gaps, original test boundary | [A pp. 1–8](sources/framework.pdf#page=1), [75–81](sources/framework.pdf#page=75); [B pp. 1–10](sources/supplement.pdf#page=1), [58–68](sources/supplement.pdf#page=58); [C pp. 1–2](sources/visual-gpu.pdf#page=1), [17–18](sources/visual-gpu.pdf#page=17), [30–31](sources/visual-gpu.pdf#page=30) |
| Version pins, native APIs, breaking changes, exactly which properties exist | [A pp. 9–14](sources/framework.pdf#page=9); [B pp. 6–9](sources/supplement.pdf#page=6), [58](sources/supplement.pdf#page=58) |
| Existing framework migration, shared interfaces, mesh adapter and invalidation | [A pp. 15–25](sources/framework.pdf#page=15); [B pp. 5, 13–14](sources/supplement.pdf#page=5) |
| Curves, seeded math, all geometry constructors, operators, topology and UVs | [A pp. 26–42](sources/framework.pdf#page=26); [B pp. 10–34](sources/supplement.pdf#page=10) |
| Field IR, baking, PBR data maps, material channels and backend compilers | [A pp. 43–50](sources/framework.pdf#page=43); [B pp. 28–34](sources/supplement.pdf#page=28); [C pp. 8–9](sources/visual-gpu.pdf#page=8) |
| Toon styling, lighting, shadows, color, composers and GPU fallback | [A pp. 51–53](sources/framework.pdf#page=51); [C pp. 3–13](sources/visual-gpu.pdf#page=3), [19–23](sources/visual-gpu.pdf#page=19) |
| Keyframe tracks, bone and morph math, IK, camera and contact motion | [A pp. 54–57](sources/framework.pdf#page=54); [B pp. 35–38](sources/supplement.pdf#page=35); [M §§1–12 and Appendices A–B](sources/movement.md) |
| Particles, constraints, water/wind, seeded scatter, WFC, L-systems | [A pp. 57–61](sources/framework.pdf#page=57); [B pp. 39–52](sources/supplement.pdf#page=39); [C pp. 10, 24–26](sources/visual-gpu.pdf#page=24) |
| Interaction, performance, serialization, ownership, exporter tradeoffs | [A pp. 61–67](sources/framework.pdf#page=61); [B pp. 58–64](sources/supplement.pdf#page=58); [C pp. 11–13](sources/visual-gpu.pdf#page=11) |
| Geometry, renderer, animation and performance validators | [A pp. 68–79](sources/framework.pdf#page=68); [B pp. 53–57](sources/supplement.pdf#page=53); [C pp. 16 and 30–31](sources/visual-gpu.pdf#page=16); [M §11 and Appendix B](sources/movement.md#11-numeric-and-visual-acceptance) |
| Fact-video shot planning, narration timing, preview workflow and MP4 checks | [F §§1–8 and reuse notes](sources/fact-video-workflow.md), [reusable workflow](fact-video-workflow.md) |
| Final PNG pixels, row orientation, encoder backpressure, video QA | [A pp. 52–53 and 67](sources/framework.pdf#page=52); [C pp. 14–16 and 27–31](sources/visual-gpu.pdf#page=14) |

A and C's embedded test records describe r160 reference tests. The standalone moving-target demo has its own r187 test suite and WebGL 2 smoke coverage. Advanced recipes need their own current-release, target-backend tests.
