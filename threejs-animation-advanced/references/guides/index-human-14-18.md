# Human construction and rigging

> **Edition 2.** Use [v2 interchange](interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

**Guides 14 · 18 · 17 topic files · three@0.187.0 (r187) · [Archived v1](legacy-interface-v1.md)**

Two subjects that must be read together but can be opened apart. Guide 14 builds a human body from measurements; Guide 18 binds it to a skeleton and deforms it. Neither imports a mesh, a rig, a clip, a capture file or a trained model.

| Subject | Topics | Files | Audit | Diagnosis |
| --- | ---: | --- | --- | --- |
| [14 · Human anatomy and procedural body construction](14-human-construction/index.md) | 9 | [index](14-human-construction/index.md) · [sources](14-human-construction/sources.md) | [audit](14-human-construction/audit.md) | [diagnosis](14-human-construction/diagnosis.md) |
| [18 · Skeletal rigging and anatomical deformation](18-rigging-deformation/index.md) | 8 | [index](18-rigging-deformation/index.md) · [sources](18-rigging-deformation/sources.md) | [audit](18-rigging-deformation/audit.md) | [diagnosis](18-rigging-deformation/diagnosis.md) |

Package files: [shared interface](interface-human-14-18.md) · [coverage ledger](coverage-human-14-18.md)

[All guides](index.md) · [Bind and convert an existing rig](construction-integration.md) · [Plan human motion](index-human-19-21.md)

---

## Start with a task

The request column is written the way a person actually types it.

| You are trying to… | Read, in order |
| --- | --- |
| "make a human, not capsules" | [14 · parametric-shape](14-human-construction/parametric-shape.md) → [14 · profiles-and-lofts](14-human-construction/profiles-and-lofts.md) → [14 · construction-study](14-human-construction/construction-study.md) |
| "the proportions look wrong / too tall-legged" | [14 · measurements](14-human-construction/measurements.md) → [14 · construction-study](14-human-construction/construction-study.md) §Second character |
| "I only know the height, I need everything else" | [14 · measurements](14-human-construction/measurements.md) §Fitting missing measurements |
| "the body looks like a tube / no shape to it" | [14 · anatomical-forms](14-human-construction/anatomical-forms.md) → [14 · limbs](14-human-construction/limbs.md) |
| "the torso and arms fuse into a blob" | [14 · torso-and-junctions](14-human-construction/torso-and-junctions.md) → [14 · topology-and-surface](14-human-construction/topology-and-surface.md) |
| "how do I attach a limb without a hole" | [14 · torso-and-junctions](14-human-construction/torso-and-junctions.md) §Cutting openings |
| "hands and feet look wrong close up" | [14 · hands-feet](14-human-construction/hands-feet.md) |
| "UVs pinch / seams crack when I bend it" | [14 · topology-and-surface](14-human-construction/topology-and-surface.md) |
| "the mesh is broken and I don't know which rule it violates" | [14 · topology-and-surface](14-human-construction/topology-and-surface.md) §Validators, then [14 · diagnosis](14-human-construction/diagnosis.md) |
| "rig won't bind / mesh glued to the bind pose" | [18 · threejs-binding](18-rigging-deformation/threejs-binding.md) → [18 · audit](18-rigging-deformation/audit.md) |
| "bone axes are mirrored / roll is wrong" | [18 · skeleton-and-spaces](18-rigging-deformation/skeleton-and-spaces.md) §Bases |
| "how far should each joint actually bend" | [18 · joint-mechanics](18-rigging-deformation/joint-mechanics.md) |
| "weighting by hand is taking forever / armpit bleeding" | [18 · weight-generation](18-rigging-deformation/weight-generation.md) |
| "elbows collapse and forearms candy-wrapper" | [18 · skinning-methods](18-rigging-deformation/skinning-methods.md) → [18 · corrective-deformation](18-rigging-deformation/corrective-deformation.md) |
| "corrective shapes without sculpting anything" | [18 · corrective-deformation](18-rigging-deformation/corrective-deformation.md) |
| "one animation, two different bodies" | [18 · retargeting](18-rigging-deformation/retargeting.md) |
| "put it all together and show me it works" | [18 · rig-study](18-rigging-deformation/rig-study.md) |
| "something looks wrong in motion and I can't name it" | [18 · diagnosis](18-rigging-deformation/diagnosis.md) |

## Minimal reading paths

**Build a body you can animate (new project).**
Start with [v2 dimensions and bind data](interface-human-14-18.md). Read 14.1–14.6 for measurements and shape, then apply the [revisions](construction-revisions.md) to 14.7–14.8 and 18.1–18.4. Use 14.9 and 18.8 as v1 case studies.

**Fix one broken deformation.**
18.diagnosis → the named topic → 18.5 or 18.6 → re-run the acceptance checks in 18.8 §Verification. Do not read Guide 14 unless the repair changes topology, because a topology change invalidates skin weights, morph correspondence and UVs at once (`14-human-construction/topology-and-surface.md` §Propagation).

**Change a character's proportions.**
14.1 → 14.9 → 18.7 → 18.8 §Transfer. Rebind after the change; weights are a function of geometry, not of the rig.

## Implied dependencies

These are needed by the chapters above and are easy to forget:

- **A joint centre is an estimate, not a landmark.** Skin-marker error to the true femoral head centre is 10.8–22.7 mm in vivo and palpation error alone is 15.8 ± 10.2 mm at the lateral malleolus. Any rig that reads a joint straight off a surface marker inherits that error. See 14.1 §Error budget, 18.1 §Bind.
- **Segment length is not the same as the external surface.** The shoulder's outer span (bideltoid) is 1.23 × the bony span (biacromial) on ANSUR II medians. A limb modelled between joint centres with a radius from the same landmarks is too narrow at the deltoid and too wide at the wrist. See 14.1, 14.6.
- **Ring correspondence decides deformation flow.** Vertices that must travel together through a bend have to be in the same column of the same loft; a bridge that reorders columns moves the seam into the middle of the muscle. See 14.4 §Correspondence, 14.5 §Flow.
- **Topology is a contract with every other attribute.** Changing the index buffer invalidates all per-vertex attributes, material groups and morph correspondence; moving positions invalidates normals, tangents, bounds and any acceleration structure. See 14.8 §Propagation.
- **Morphs are applied before skinning in r187.** Drive bind-space corrective weights from the solved pose before drawing. Post-skin corrections require a separate deformation stage. See 18.6 §Ordering (verified chunk order in `meshphysical.glsl.js`).
- **Levels of freedom you do not use are still budget you pay.** The shipped body is 1570 logical vertices / 3136 triangles; every acceptance number in this package was measured on that mesh, so a different tessellation invalidates them. See 14.4 §Resolution.

## Decision map: symptom → first file

| What you see or measure | Start here |
| --- | --- |
| Limbs look like sausages pinned to a box; silhouette has no bones in it | [14.2 anatomical-forms](14-human-construction/anatomical-forms.md) — the section landmarks are not being written into the profiles |
| Surface has a visible twist running along a limb | [14.4](14-human-construction/profiles-and-lofts.md) §Frames — Frenet frames flip at inflections; use rotation-minimising transport |
| Pinched seam or a stripe of flat shading on one meridian | [14.8](14-human-construction/topology-and-surface.md) §Seams |
| Hole or non-manifold edge where an arm meets the torso | [14.5](14-human-construction/torso-and-junctions.md) §Cutting openings — boundary length must equal the rim length, or a bridge must be used |
| Mesh collapses to a point when the rig moves | [18.4](18-rigging-deformation/weight-generation.md) §Normalisation — weights do not sum to 1 |
| Mesh stays glued in the bind pose | [18.3](18-rigging-deformation/threejs-binding.md) §Bind order — `Skeleton` built after posing |
| Skin slides or bulges at the armpit when the arm rises | [18.4](18-rigging-deformation/weight-generation.md) §Leakage, then [18.6](18-rigging-deformation/corrective-deformation.md) |
| Forearm turns into a sugar-cane under twist | [18.5](18-rigging-deformation/skinning-methods.md) §Twist |
| Joint looks like it lost volume, ring area drops | [18.5](18-rigging-deformation/skinning-methods.md) §Volume, [18.6](18-rigging-deformation/corrective-deformation.md) §Bulge |
| Wrist rotates half as much as the forearm bone | [18.5](18-rigging-deformation/skinning-methods.md) §Pronation spread, [18.2](18-rigging-deformation/joint-mechanics.md) |
| A hand or foot is on the wrong side, or a whole rig is mirrored | [18.1](18-rigging-deformation/skeleton-and-spaces.md) §Bases — left-handed frame from `cross(ref, y)` |
| Animation looks right on one body, broken on another | [18.7](18-rigging-deformation/retargeting.md) |
| Feet slide / contacts pop when you add motion | [Support anchors](19-full-body-ik/contacts.md) → [foot roll and lock](21-locomotion/foot-roll-and-lock.md) |
| Numbers disagree between two anthropometric sources | [14.1](14-human-construction/measurements.md) §Conflicts — three worked cases with the numerical consequence |

## What is not in this package

Face modelling, speech, hair, clothing, full-body IK and gait generation are excluded by the brief. Head, neck, hands and feet appear only as the geometry and interfaces a body needs, not as expression systems. Continue with [Guides 19–21](index-human-19-21.md) for balance, reach and locomotion.

## Original v1 study results

The original author reported these conditions for the v1 study — Node v24.15.0, `three@0.187.0` installed from npm and read from `node_modules/three`. The construction, binding, skinning and acceptance scripts ran on the CPU.

- Geometry gates V1.1, V1.2, V1.3, V2.1, V2.2, V1.5, V2.3, V2.4: **pass** on both characters.
- Foldovers and self-intersection: **fail with measurements** (89 faces; 1907 / 1892 pairs). Documented, not hidden — see [14 · audit](14-human-construction/audit.md).
- Binding, deformation sweep, proportion transfer: **executed**; numbers quoted in [18 · rig-study](18-rigging-deformation/rig-study.md).
- **No image was inspected.** Every statement about how something *looks* in this package is either a measured geometry quantity or is labelled as an expectation. Level 5 visual acceptance is **not** claimed. See [coverage](coverage-human-14-18.md) §Unresolved.
