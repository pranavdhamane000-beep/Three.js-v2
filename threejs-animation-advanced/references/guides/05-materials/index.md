[All guides](../index.md)  /  [Coverage by page](../coverage.md)

# 05 · Material optics, wear and aging

62 pages · 05-material-realism-corrected.pdf

> The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. [Read the audit](audit.md).

## Topics and worked examples

| Reading | PDF pages | Original pages |
| --- | ---: | ---: |
| [Task selection, shared conventions and file map](workflow.md) | 2–5 | 4–7 |
| [Surface pipeline, UVs and triplanar mapping](coordinates.md) | 5–7 | 7–10 |
| [Seeded seamless noise and fractal fields](noise.md) | 7–9 | 10–11 |
| [Height fields, normal maps, tangents, blur and ORM packing](maps.md) | 9–11 | 11–13 |
| [Color spaces, DataTexture and material selection](color.md) | 11–13 | 14–15 |
| [Photometry, environment lighting, shadows, exposure and roughness](lighting.md) | 13–17 | 16–20 |
| [Optical constants, metals, corrosion, paint and clearcoat](metals.md) | 17–18 | 20–21 |
| [Glass, plastics, porous stone, wood, cloth and skin](dielectrics.md) | 18–20 | 22–24 |
| [Wear causes, masks, linked channels and aging over time](aging.md) | 20–23 | 24–27 |
| [Brushed metal and chipped painted steel](brushed-metal.md) | 23–25 | 27–29 |
| [Wet and dry stone and varnished wood](stone-wood.md) | 25–26 | 29–31 |
| [Woven fabric, thick glass and translucent skin](fabric-glass-skin.md) | 26–28 | 31–33 |
| [Controlled comparisons and artificial-looking surfaces](diagnosis.md) | 28–31 | 33–36 |
| [Painted steel hinge, field model, map baking and binding](hinge.md) | 31–34 | 36–39 |
| [Layer calculation, lighting comparisons and rope example](hinge-lighting.md) | 34–37 | 39–42 |
| [Toon ramps, outlines, hatching, banded occlusion and rim light](stylization.md) | 37–38 | 42–43 |
| [Troubleshooting material defects](troubleshooting.md) | 38–39 | 43–44 |
| [Coverage and task lookup](ledger.md) | 39–42 | 44–47 |
| [Bibliography and source notes](sources.md) | 42–43 | 47–48 |

## Corrections and evidence

| Reading | PDF pages | Source section |
| --- | ---: | ---: |
| [Corrections, technical audit and verification limits](audit.md) | 44–49 | Appendix A |

## Appendix C study listings

These excerpts preserve the source files in order. Line numbers refer to the accompanying source in the archive.

| Reading | PDF pages | Source lines |
| --- | ---: | ---: |
| [Color, luminance, photometry, Fresnel and noise](study-optics.md) | 57–59 | 1–149 |
| [Hinge field, aging and sample verification](study-hinge.md) | 59–62 | 150–328 |

## Shared appendix

| Reading | PDF pages | Source section |
| --- | ---: | ---: |
| [Provenance, architecture, resource ownership and validation](../architecture.md) | 50–55 | Appendix B |
| [Shared conventions for the six guides](../contract.md) | 55–56 | Appendix B |

## Source navigation

| Reading | PDF pages | Original pages |
| --- | ---: | ---: |
| [Edition notes and original contents](contents.md) | 1–2 | 1–3 |

## In-text corrections

- [Original p. 13](maps.md) — PAGE 13, LISTING 1-4 (BOXBLUR) — NON-MUTATING BUFFER
- [Original p. 33](fabric-glass-skin.md) — PAGE 33, LISTING 4-3 (TSL SKIN WRAP DIFFUSE) — NDOTL VS NDOTV
- [Original p. 37](hinge.md) — PAGES 37–39, LISTING 6-1 (BAKEHINGEMAPS, HINGEFIELD, G05-06.3) — SUPERSEDED BY SRC/HINGE_CALC.MJS

## Across subjects

- [04 · Curve sampling and parallel transport](../04-geometry/curves.md)
- [04 · Profiles, curvature, degeneracy and sweeps](../04-geometry/sweeps.md)
- [04 · Lofts, revolution, extrusion, NURBS and patches](../04-geometry/lofts.md)
- [04 · Creases, tangent frames, winding, bounds and memory](../04-geometry/normals.md)
- [04 · UV projections, islands, texel density and seams](../04-geometry/uv-mapping.md)
- [04 · Organic pear shape and seeded variation](../04-geometry/pear.md)
- [04 · Seeded randomness, Poisson sampling, noise fields and replay](../04-geometry/noise.md)
- [04 · Vertex attributes, indexing, groups and invalidation](../04-geometry/mesh-data.md)
- [04 · Twist, taper, bending, displacement and free-form deformation](../04-geometry/deformation.md)
- [06 · Skeletons, skin weights and morph targets](../06-motion/skinning.md)
- [07 · Tone mapping, shadows, fog and light choreography](../07-cinematography/atmosphere.md)
- [09 · Display transforms, readback, video encoding, memory and reset](../09-rendering/capture.md)
- [04 · Adjustable lamp design, hierarchy and derived dimensions](../04-geometry/lamp.md)
- [04 · Lamp pivots, cable routing, propagation and close-ups](../04-geometry/lamp-assembly.md)
- [07 · Motivated light, starting rigs, ratios and exposure](../07-cinematography/lighting.md)
- [09 · Linear HDR accumulation, transparency and subframe evaluation](../09-rendering/accumulation.md)
- [06 · Hinge torque, grasp coupling and events](../06-motion/interaction.md)
- [06 · Walk, reach, grasp and open a door](../06-motion/door.md)
- [08 · Waves, derivatives, foam, shorelines, streams and oceans](../08-environments/water.md)
- [08 · Emitters, curl fields, trails, rain, wetness and runoff](../08-environments/rain.md)
- [08 · Outdoor light, clouds, shadows and atmosphere](../08-environments/sky.md)
- [04 · Visible mesh defects, causes and remedies](../04-geometry/diagnosis.md)
- [06 · Motion troubleshooting and visual acceptance](../06-motion/diagnosis.md)
- [07 · Visual troubleshooting and acceptance checks](../07-cinematography/diagnosis.md)
- [08 · Diagnostics, numerical checks and visual acceptance](../08-environments/diagnosis.md)
- [09 · Motion checks, artifacts and production gates](../09-rendering/diagnosis.md)
