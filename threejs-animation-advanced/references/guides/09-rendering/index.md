[All guides](../index.md)  /  [Coverage by page](../coverage.md)

# 09 · Temporal rendering and optics

68 pages · 09-temporal-rendering-corrected.pdf

> For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. [Read the audit](audit.md).

## Topics and worked examples

| Reading | PDF pages | Original pages |
| --- | ---: | ---: |
| [Task selection, minimum workflow and conventions](workflow.md) | 3–5 | 5–7 |
| [Renderer profiles, integer frames and fractional evaluation](frames.md) | 5–6 | 7–8 |
| [Display transforms, readback, video encoding, memory and reset](capture.md) | 6–11 | 9–13 |
| [Exposure, shutter phase, stratified sampling and aliasing](shutter.md) | 11–13 | 13–16 |
| [Linear HDR accumulation, transparency and subframe evaluation](accumulation.md) | 13–18 | 16–22 |
| [Motion vectors, deformation, occlusion and velocity buffers](velocity.md) | 18–22 | 22–26 |
| [Temporal antialiasing, reprojection and history rejection](taa.md) | 22–25 | 26–29 |
| [Thin lenses, depth of field, focus pulls and composition order](optics.md) | 25–27 | 29–33 |
| [Path tracing, sampling budgets, reset and denoising](path-tracing.md) | 27–29 | 33–35 |
| [Wheel behind a post, blur, occlusion, focus and seeking](wheel.md) | 29–32 | 36–39 |
| [Shutter scheduler and wheel scene listings](wheel-listing.md) | 32–36 | 39–42 |
| [Frame queue, capture and minimal blur example](pipeline-listing.md) | 36–40 | 43–45 |
| [Motion checks, artifacts and production gates](diagnosis.md) | 40–41 | 45–47 |
| [Coverage, corrections and unresolved limits](ledger.md) | 41–44 | 47–50 |
| [Intent mapping and decision rules](decisions.md) | 44–46 | 50–52 |
| [Bibliography and source register](sources.md) | 46–48 | 52–54 |
| [Original numerical verification and provenance](numerical-checks.md) | 48–49 | 54–56 |

## Corrections and evidence

| Reading | PDF pages | Source section |
| --- | ---: | ---: |
| [Corrections, technical audit and verification limits](audit.md) | 50–53 | Appendix A |

## Appendix C study listings

These excerpts preserve the source files in order. Line numbers refer to the accompanying source in the archive.

| Reading | PDF pages | Source lines |
| --- | ---: | ---: |
| [Camera optics, projection and tracking](study-lens.md) | 61–64 | 1–238 |
| [Stratified exposure and shutter timing](study-shutter.md) | 64–66 | 239–352 |
| [Motion vectors and displacement](study-velocity.md) | 66–67 | 353–432 |
| [Thin lens, focus pulls, budgets and history](study-focus.md) | 67–68 | 433–510 |

## Shared appendix

| Reading | PDF pages | Source section |
| --- | ---: | ---: |
| [Provenance, architecture, resource ownership and validation](../architecture.md) | 54–59 | Appendix B |
| [Shared conventions for the six guides](../contract.md) | 59–60 | Appendix B |

## Source navigation

| Reading | PDF pages | Original pages |
| --- | ---: | ---: |
| [Edition notes and original contents](contents.md) | 1–3 | 1–4 |

## In-text corrections

- [Original p. 30](optics.md) — PAGES 30, 36, 41–42, 54 (PRIMARY ISSUE: HORIZONTAL-FIT FOV &amp; TRACKING TARGETY) — FIXED IN SRC/GUIDE_09_TEMPORAL_RENDERING.MJS
- [Original p. 42](wheel-listing.md) — PAGES 42–46 (ACCUMULATE.MJS, VELOCITYPASS.MJS, ENCODE.MJS) — FIXED

## Across subjects

- [06 · Frame clock, named streams, channel ownership and evaluation order](../06-motion/clock.md)
- [06 · Timeline, mixer seeking, replay and GSAP](../06-motion/seeking.md)
- [07 · Cuts, dissolves, camera switching and shot boundaries](../07-cinematography/cuts.md)
- [05 · Color spaces, DataTexture and material selection](../05-materials/color.md)
- [05 · Photometry, environment lighting, shadows, exposure and roughness](../05-materials/lighting.md)
- [07 · Tone mapping, shadows, fog and light choreography](../07-cinematography/atmosphere.md)
- [06 · Fixed steps, integration, collisions and contact](../06-motion/physics.md)
- [06 · Verlet constraints, springs, damping and follow-through](../06-motion/secondary-motion.md)
- [06 · Ball bounce, squash and settling](../06-motion/bounce.md)
- [07 · Movement motives, arc length, paths, aim and roll](../07-cinematography/movement.md)
- [07 · Camera shake, trauma decay, speed and collision checks](../07-cinematography/shake.md)
- [05 · Glass, plastics, porous stone, wood, cloth and skin](../05-materials/dielectrics.md)
- [05 · Woven fabric, thick glass and translucent skin](../05-materials/fabric-glass-skin.md)
- [07 · Motivated light, starting rigs, ratios and exposure](../07-cinematography/lighting.md)
- [07 · Pinhole projection, sensor gates, focal lengths and perspective](../07-cinematography/lens.md)
- [07 · Bounding-box fit, off-axis projection, clipping and visibility](../07-cinematography/framing.md)
- [04 · Visible mesh defects, causes and remedies](../04-geometry/diagnosis.md)
- [05 · Controlled comparisons and artificial-looking surfaces](../05-materials/diagnosis.md)
- [06 · Motion troubleshooting and visual acceptance](../06-motion/diagnosis.md)
- [07 · Visual troubleshooting and acceptance checks](../07-cinematography/diagnosis.md)
- [08 · Diagnostics, numerical checks and visual acceptance](../08-environments/diagnosis.md)
