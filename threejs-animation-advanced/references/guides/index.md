# Three.js animation research

[Skill workflow](../../SKILL.md) · [Task map](../routes.md) · [Source inventory](../provenance.md)

## Human characters

Use the [v2 interface](interface-human-19-21.md) for all five subjects. The [construction index](index-human-14-18.md) and [motion index](index-human-19-21.md) give reading paths and symptom tables.

| Subject | Topics | Key reference | Troubleshooting |
| --- | ---: | --- | --- |
| [14 · Human construction](14-human-construction/index.md) | 9 | [Geometry revisions](construction-revisions.md) | [Diagnosis](14-human-construction/diagnosis.md) |
| [18 · Rigging and deformation](18-rigging-deformation/index.md) | 8 | [Rig conversion](construction-integration.md) | [Diagnosis](18-rigging-deformation/diagnosis.md) |
| [19 · Full-body IK and balance](19-full-body-ik/index.md) | 7 | [Contacts](19-full-body-ik/contacts.md) | [Diagnosis](19-full-body-ik/diagnosis.md) |
| [20 · Biomechanics](20-biomechanics/index.md) | 7 | [Segment mechanics](20-biomechanics/segment-mechanics.md) | [Diagnosis](20-biomechanics/diagnosis.md) |
| [21 · Locomotion](21-locomotion/index.md) | 9 | [Gait and phase](21-locomotion/gait-and-phase.md) | [Diagnosis](21-locomotion/diagnosis.md) |

For human proportions and weights, use [14.1 measurements](14-human-construction/measurements.md) and [18.4 weight generation](18-rigging-deformation/weight-generation.md) in place of Guide 06’s generic proportion table and capsule heuristic. See [the rigging audit](18-rigging-deformation/audit.md) for the limits of those shortcuts.

## General animation and production

| Subject | Topics | PDF pages | Corrections |
| --- | ---: | ---: | --- |
| [04 · Object construction and geometry](04-geometry/index.md) | 23 | 95 | [Audit](04-geometry/audit.md) · [Fixes](04-geometry/issues.md) |
| [05 · Material optics, wear and aging](05-materials/index.md) | 19 | 62 | [Audit](05-materials/audit.md) |
| [06 · Motion, biomechanics and interaction](06-motion/index.md) | 22 | 68 | [Audit](06-motion/audit.md) |
| [07 · Cinematography and direction](07-cinematography/index.md) | 17 | 66 | [Audit](07-cinematography/audit.md) |
| [08 · Environments and natural phenomena](08-environments/index.md) | 23 | 91 | [Audit](08-environments/audit.md) |
| [09 · Temporal rendering and optics](09-rendering/index.md) | 17 | 68 | [Audit](09-rendering/audit.md) |

## Start with a task

**Shape a cable or curved tube**  
[04 · curves](04-geometry/curves.md) · [04 · Example · frames](04-geometry/study-frames.md) · [04 · sweeps](04-geometry/sweeps.md) · [04 · UV mapping](04-geometry/uv-mapping.md)

**Design a manufactured object for a close-up**  
[04 · shape design](04-geometry/shape-design.md) · [04 · lamp](04-geometry/lamp.md) · [05 · metals](05-materials/metals.md) · [07 · framing](07-cinematography/framing.md)

**Show wear on a painted hinge**  
[05 · aging](05-materials/aging.md) · [05 · hinge](05-materials/hinge.md) · [05 · audit](05-materials/audit.md) · [05 · Example · hinge](05-materials/study-hinge.md)

**Build a body and correct a collapsing elbow**

[Surface construction](14-human-construction/profiles-and-lofts.md) · [Binding](18-rigging-deformation/threejs-binding.md) · [Skinning](18-rigging-deformation/skinning-methods.md) · [Correctives](18-rigging-deformation/corrective-deformation.md)

**Animate a walk and a grasp**  
[Footsteps](21-locomotion/trajectory-and-footsteps.md) · [Weight transfer](20-biomechanics/forces-and-weight.md) · [Foot roll](21-locomotion/foot-roll-and-lock.md) · [Multiple targets](19-full-body-ik/multi-effector-ik.md) · [Prop interaction](06-motion/interaction.md)

**Plan a sequence of connected shots**  
[07 · staging](07-cinematography/staging.md) · [07 · continuity](07-cinematography/continuity.md) · [07 · cuts](07-cinematography/cuts.md) · [07 · workshop](07-cinematography/workshop.md)

**Build a rainy forest scene**  
[08 · terrain](08-environments/terrain.md) · [08 · erosion](08-environments/erosion.md) · [08 · water](08-environments/water.md) · [08 · placement](08-environments/placement.md) · [08 · rain](08-environments/rain.md) · [08 · audit](08-environments/audit.md)

**Match a lens to a moving subject**  
[07 · lens](07-cinematography/lens.md) · [09 · audit](09-rendering/audit.md) · [09 · Example · lens](09-rendering/study-lens.md) · [09 · optics](09-rendering/optics.md)

**Investigate blur, flicker or ghosting**  
[09 · shutter](09-rendering/shutter.md) · [09 · velocity](09-rendering/velocity.md) · [09 · TAA](09-rendering/taa.md) · [09 · diagnosis](09-rendering/diagnosis.md)

**Check frame export**  
[09 · frames](09-rendering/frames.md) · [09 · accumulation](09-rendering/accumulation.md) · [09 · capture](09-rendering/capture.md)

## Reading the PDF editions of Guides 04–09

Page ranges in the indexes use the corrected PDF viewer order. The printed “Original Guide Page” markers refer to the earlier edition. Adjacent topics can share a page. The corrected documents call the code appendix A in their opening notes. The actual listings appear in Appendix C.

The same Appendix B appears in every PDF. Its [architecture and validation notes](architecture.md) and [shared conventions](contract.md) are stored once. The [page map and verification record](coverage.md) lists every destination.

**Forest example.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../corrected-guides-review.md).

**Figures.** The revised PDFs contain captions without the diagrams. Links in the relevant chapters open the 22 figures in the earlier local PDFs. Keep the existing `corrected-research-guides/.working` directory beside this library for those links.
