[All guides](../index.md)  /  [Coverage by page](../coverage.md)

# 06 · Motion, biomechanics and interaction

68 pages · 06-motion-and-biomechanics-corrected.pdf

> The early door listing uses a single torque during replay. The correction evaluates the historical input at every physics tick. The two interfaces differ. The audit also covers locomotion and contact. [Read the audit](audit.md).

## Topics and worked examples

| Reading | PDF pages | Original pages |
| --- | ---: | ---: |
| [Task selection and motion planning](workflow.md) | 3–5 | 6–7 |
| [Frame clock, named streams, channel ownership and evaluation order](clock.md) | 5–7 | 8–11 |
| [Timeline, mixer seeking, replay and GSAP](seeking.md) | 7–9 | 11–13 |
| [Interpolation, easing, bounds and quaternion rotation](interpolation.md) | 9–11 | 13–16 |
| [Skeletons, skin weights and morph targets](skinning.md) | 11–14 | 16–19 |
| [Clip building, blending and mixer integrity](clips.md) | 14–17 | 19–22 |
| [Two-bone IK, CCD, FABRIK and blending](ik.md) | 17–19 | 22–25 |
| [Fixed steps, integration, collisions and contact](physics.md) | 19–21 | 25–27 |
| [Verlet constraints, springs, damping and follow-through](secondary-motion.md) | 21–24 | 27–30 |
| [Body proportions, joint ranges and balance](biomechanics.md) | 24–25 | 30–32 |
| [Gait, stride timing, pelvis motion and foot locking](locomotion.md) | 25–27 | 32–34 |
| [Gaze, blinks, FACS and competing expressions](face.md) | 27–29 | 35–36 |
| [Hinge torque, grasp coupling and events](interaction.md) | 29–30 | 37–39 |
| [Walk, reach, grasp and open a door](door.md) | 30–33 | 39–43 |
| [Gait cycle listing](gait-listing.md) | 34–36 | 44–46 |
| [Figure rig, facial expression and morph listings](rig-listing.md) | 36–40 | 46–49 |
| [Hinge and door scene listings and contact review](door-listing.md) | 40–43 | 49–52 |
| [Ball bounce, squash and settling](bounce.md) | 44–45 | 52–53 |
| [Motion troubleshooting and visual acceptance](diagnosis.md) | 45–46 | 53–56 |
| [Motion task mapping and decision sequence](decisions.md) | 46–47 | 56–57 |
| [Coverage and implementation limits](ledger.md) | 48–50 | 58–60 |
| [Bibliography](sources.md) | 50–51 | 61–62 |

## Corrections and evidence

| Reading | PDF pages | Source section |
| --- | ---: | ---: |
| [Corrections, technical audit and verification limits](audit.md) | 52–56 | Appendix A |

## Appendix C study listings

These excerpts preserve the source files in order. Line numbers refer to the accompanying source in the archive.

| Reading | PDF pages | Source lines |
| --- | ---: | ---: |
| [Historical torque, fixed-step integration and frame seeking](study-door.md) | 64–68 | 1–321 |

## Shared appendix

| Reading | PDF pages | Source section |
| --- | ---: | ---: |
| [Provenance, architecture, resource ownership and validation](../architecture.md) | 57–62 | Appendix B |
| [Shared conventions for the six guides](../contract.md) | 62–63 | Appendix B |

## Source navigation

| Reading | PDF pages | Original pages |
| --- | ---: | ---: |
| [Edition notes and original contents](contents.md) | 1–3 | 1–5 |

## In-text corrections

- [Original p. 42](door.md) — PAGES 42, 46 (LOCOMOTION.MJS) — FIXED CONST REASSIGNMENT &amp; DOUBLE PELVIS OFFSET
- [Original p. 49](rig-listing.md) — PAGES 49, 51–52 (HINGE.MJS &amp; EXAMPLE-DOOR.MJS) — CRITICAL: PER-TICK HISTORICAL FORCE REPLAY

## Across subjects

- [07 · Cuts, dissolves, camera switching and shot boundaries](../07-cinematography/cuts.md)
- [09 · Renderer profiles, integer frames and fractional evaluation](../09-rendering/frames.md)
- [09 · Temporal antialiasing, reprojection and history rejection](../09-rendering/taa.md)
- [07 · Intent, blocking, shot size, headroom and framing choices](../07-cinematography/staging.md)
- [07 · Screen direction, axis of action, rhythm and match cuts](../07-cinematography/continuity.md)
- [04 · Vertex attributes, indexing, groups and invalidation](../04-geometry/mesh-data.md)
- [04 · Twist, taper, bending, displacement and free-form deformation](../04-geometry/deformation.md)
- [04 · Creases, tangent frames, winding, bounds and memory](../04-geometry/normals.md)
- [05 · Height fields, normal maps, tangents, blur and ORM packing](../05-materials/maps.md)
- [09 · Exposure, shutter phase, stratified sampling and aliasing](../09-rendering/shutter.md)
- [05 · Painted steel hinge, field model, map baking and binding](../05-materials/hinge.md)
- [05 · Layer calculation, lighting comparisons and rope example](../05-materials/hinge-lighting.md)
- [05 · Wear causes, masks, linked channels and aging over time](../05-materials/aging.md)
- [04 · Visible mesh defects, causes and remedies](../04-geometry/diagnosis.md)
- [05 · Controlled comparisons and artificial-looking surfaces](../05-materials/diagnosis.md)
- [07 · Visual troubleshooting and acceptance checks](../07-cinematography/diagnosis.md)
- [08 · Diagnostics, numerical checks and visual acceptance](../08-environments/diagnosis.md)
- [09 · Motion checks, artifacts and production gates](../09-rendering/diagnosis.md)
