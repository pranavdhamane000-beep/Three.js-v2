# Three.js animation research

**Six corrected guides · 450 PDF pages · December 2026**

Choose a subject for the chapter list, or start with a task below. Each chapter links to its technical audit. The original examples remain available for comparison alongside the correction notes. Code is included as study material.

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

**Animate a walk and a grasp**  
[06 · locomotion](06-motion/locomotion.md) · [06 · IK](06-motion/ik.md) · [06 · interaction](06-motion/interaction.md) · [06 · Example · door](06-motion/study-door.md)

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

## Reading the editions

Page ranges in the indexes use the corrected PDF viewer order. The printed “Original Guide Page” markers refer to the earlier edition. Adjacent topics can share a page. The corrected documents call the code appendix A in their opening notes. The actual listings appear in Appendix C.

The same Appendix B appears in every PDF. Its [architecture and validation notes](architecture.md) and [shared conventions](contract.md) are stored once. The [page map and verification record](coverage.md) lists every destination.

**Forest example.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../corrected-guides-review.md).

**Figures.** The revised PDFs contain captions without the diagrams. Links in the relevant chapters open the 22 figures in the earlier local PDFs. Keep the existing `corrected-research-guides/.working` directory beside this library for those links.

