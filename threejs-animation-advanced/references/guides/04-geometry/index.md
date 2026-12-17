[All guides](../index.md)  /  [Coverage by page](../coverage.md)

# 04 · Object construction and geometry

95 pages · 04-procedural-object-construction-corrected.pdf

> The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. [Read the audit](audit.md).

## Topics and worked examples

| Reading | PDF pages | Original pages |
| --- | ---: | ---: |
| [Units, time, seeds and renderer choices](foundations.md) | 3–4 | 5–6 |
| [Construction decisions and inspection workflow](construction-plan.md) | 4–5 | 7–8 |
| [Vertex attributes, indexing, groups and invalidation](mesh-data.md) | 5–7 | 9–10 |
| [Creases, tangent frames, winding, bounds and memory](normals.md) | 7–9 | 11–13 |
| [Curve sampling and parallel transport](curves.md) | 9–11 | 13–14 |
| [Seeded randomness, Poisson sampling, noise fields and replay](noise.md) | 11–13 | 14–16 |
| [Profiles, curvature, degeneracy and sweeps](sweeps.md) | 13–16 | 16–19 |
| [Lofts, revolution, extrusion, NURBS and patches](lofts.md) | 16–18 | 20–22 |
| [Polygons, heightfields, SDFs, Surface Nets and composites](implicit-surfaces.md) | 18–20 | 22–24 |
| [Selection, bevels, Boolean operations and CSG](operators.md) | 20–23 | 24–28 |
| [Twist, taper, bending, displacement and free-form deformation](deformation.md) | 23–26 | 28–31 |
| [Subdivision, smoothing, simplification, LOD and mirroring](smoothing.md) | 27–28 | 31–32 |
| [UV projections, islands, texel density and seams](uv-mapping.md) | 28–29 | 32–34 |
| [Silhouette, screen error, wall thickness, asymmetry and dents](shape-design.md) | 29–33 | 34–38 |
| [Adjustable lamp design, hierarchy and derived dimensions](lamp.md) | 33–35 | 38–41 |
| [Lamp pivots, cable routing, propagation and close-ups](lamp-assembly.md) | 36–40 | 41–45 |
| [Organic pear shape and seeded variation](pear.md) | 40–42 | 45–47 |
| [Topology checks, mesh repair and multi-angle inspection](validation.md) | 42–44 | 47–50 |
| [Export readiness, baking and interchange formats](export.md) | 44–46 | 51–52 |
| [Visible mesh defects, causes and remedies](diagnosis.md) | 46–47 | 52–53 |
| [Intent, chapter choices and example decisions](decisions.md) | 47–50 | 53–55 |
| [Source coverage and remaining limitations](ledger.md) | 50–52 | 56–58 |
| [References and primary documentation](sources.md) | 52–53 | 58–59 |

## Corrections and evidence

| Reading | PDF pages | Source section |
| --- | ---: | ---: |
| [Corrections, technical audit and verification limits](audit.md) | 54–57 | Appendix A |
| [Geometry defects, corrections and verification results](issues.md) | 58–63 | Appendix A |

## Appendix C study listings

These excerpts preserve the source files in order. Line numbers refer to the accompanying source in the archive.

| Reading | PDF pages | Source lines |
| --- | ---: | ---: |
| [Mesh conversion, creased normals, tangents and finalization](study-mesh.md) | 71–74 | 1–244 |
| [Parallel transport and closed-loop twist](study-frames.md) | 74–75 | 245–305 |
| [Random streams, Poisson distribution, fBm and Voronoi](study-noise.md) | 75–78 | 306–478 |
| [Tube radius and profile sweep](study-sweep.md) | 78–80 | 479–644 |
| [Loft sections, resampling and alignment](study-loft.md) | 80–82 | 645–779 |
| [Clamped knots, SDF blending and Surface Nets](study-implicit.md) | 82–84 | 780–925 |
| [Region selection and draw ranges](study-regions.md) | 85–86 | 926–1023 |
| [Deformation, smoothing and mirroring](study-deform.md) | 86–90 | 1024–1274 |
| [Texel density, screen error and lamp profiles](study-density.md) | 90–92 | 1275–1421 |
| [Signed volume, validation and repair](study-repair.md) | 92–95 | 1422–1629 |

## Shared appendix

| Reading | PDF pages | Source section |
| --- | ---: | ---: |
| [Provenance, architecture, resource ownership and validation](../architecture.md) | 64–69 | Appendix B |
| [Shared conventions for the six guides](../contract.md) | 69–70 | Appendix B |

## Source navigation

| Reading | PDF pages | Original pages |
| --- | ---: | ---: |
| [Edition notes and original contents](contents.md) | 1–3 | 1–4 |

## In-text corrections

- [Original p. 14](curves.md) — PAGE 14, LISTING 4-1 (TRANSPORTFRAMES) — SUPERSEDED BY GUIDE_04_HELPERS.MJS
- [Original p. 21](lofts.md) — PAGES 21–23, LISTINGS 5-2 &amp; 5-3 (CLAMPEDKNOTS, SURFACENETS) — FIXED
- [Original p. 29](deformation.md) — PAGE 29, LISTING 7-2 (DISPLACEGEOMETRY) — FIXED PRECEDENCE &amp; NOISE BINDING
- [Original p. 35](shape-design.md) — PAGES 35–36 (§9.3) &amp; PAGE 47 (§11.1) — CORRECTED SAGITTA SEGMENT COUNTS

## Across subjects

- [05 · Height fields, normal maps, tangents, blur and ORM packing](../05-materials/maps.md)
- [06 · Skeletons, skin weights and morph targets](../06-motion/skinning.md)
- [05 · Surface pipeline, UVs and triplanar mapping](../05-materials/coordinates.md)
- [05 · Seeded seamless noise and fractal fields](../05-materials/noise.md)
- [05 · Wear causes, masks, linked channels and aging over time](../05-materials/aging.md)
- [08 · Seeded streams, hashing, noise and fractal fields](../08-environments/fields.md)
- [08 · Landforms, grids, normals, slope and terrain materials](../08-environments/terrain.md)
- [08 · Hydraulic and thermal erosion, drainage, moisture and exposure](../08-environments/erosion.md)
- [08 · Waves, derivatives, foam, shorelines, streams and oceans](../08-environments/water.md)
- [08 · L-systems, turtles, branching, space colonization and structures](../08-environments/vegetation.md)
- [08 · Botanical form, field-driven placement, instancing and LOD](../08-environments/placement.md)
- [08 · Plant deformation, gusts, wind phases and shadow agreement](../08-environments/wind.md)
- [08 · Budgets, caching, pooling, tiling and large worlds](../08-environments/performance.md)
- [07 · Bounding-box fit, off-axis projection, clipping and visibility](../07-cinematography/framing.md)
- [07 · Preview isolation, raycasting, labels and contact sheets](../07-cinematography/preview.md)
- [05 · Optical constants, metals, corrosion, paint and clearcoat](../05-materials/metals.md)
- [07 · Motivated light, starting rigs, ratios and exposure](../07-cinematography/lighting.md)
- [05 · Controlled comparisons and artificial-looking surfaces](../05-materials/diagnosis.md)
- [06 · Motion troubleshooting and visual acceptance](../06-motion/diagnosis.md)
- [07 · Visual troubleshooting and acceptance checks](../07-cinematography/diagnosis.md)
- [08 · Diagnostics, numerical checks and visual acceptance](../08-environments/diagnosis.md)
- [09 · Motion checks, artifacts and production gates](../09-rendering/diagnosis.md)
