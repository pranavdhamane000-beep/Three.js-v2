[Package index](../index-human-14-18.md) · [Coverage](../coverage-human-14-18.md) · [Archived v1](../legacy-interface-v1.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# 14 · Human anatomy and procedural body construction

**Guide 14** · 9 topics · three@0.187.0 · builds a connected, animatable human from measurements

> **Correction check.** The legacy teaching route in the existing skill (Guide 06, one `CapsuleGeometry` per segment merged with `mergeGeometries`, weighted by `autoSkin` inverse-distance falloff) is kept here as a diagnostic baseline only. It fails this subject's Level 5 target: an assembled capsule figure has no designed silhouette, no junction topology and no deformation flow. See [audit](audit.md) §Supersessions and [18 · weight-generation](../18-rigging-deformation/weight-generation.md).

The selected route is **measurement-driven asymmetric profile lofts joined by cut-and-stitch openings** — no imported mesh, no implicit surface, no learned body model. Why that route and not the others is argued in [parametric-shape](parametric-shape.md).

## Topics

| Topic | Read when | Prerequisites | Key equations / algorithms | Related | Worked example | Validation |
| --- | --- | --- | --- | --- | --- | --- |
| [14.1 measurements](measurements.md) | you have a height, a sex and a build and need every other number; two sources disagree | none | ANSUR II fraction table; Ramanujan II ellipse perimeter inversion; allometric fitting; seeded variation within measured SD | [v1 interface](../legacy-interface-v1.md), [18.1](../18-rigging-deformation/skeleton-and-spaces.md) | Thigh 62.4 cm and waist 93.4 cm circumferences solved to semi-axes, with intermediates | Round-trip the perimeter formula; check every fraction against its source tag |
| [14.2 anatomical-forms](anatomical-forms.md) | the silhouette reads as a tube; you need to know which landmark produces which contour | 14.1 | Landmark → `bumps()` control map; thorax AP:transverse 0.46→0.69 trend; spinal bow from curvature angle | [14.6](limbs.md), [14.5](torso-and-junctions.md) | Front, side and cross-section ASCII maps for trunk, arm, leg | Each control has a named landmark or is marked DEFAULT |
| [14.3 parametric-shape](parametric-shape.md) | you are choosing a construction method, or someone proposed SMPL | 14.1 | SCAPE per-triangle 3×3 maps; SMPL `M(β,θ)=W(T_P(β,θ),J(β),θ,W)`; superquadric exponent behaviour | [14.4](profiles-and-lofts.md) | Route comparison table with data/licence requirements per row | Licence status stated per model; no gated asset on the principal route |
| [14.4 profiles-and-lofts](profiles-and-lofts.md) | you are writing the loft, or the skin twists/pinches between sections | 14.1, 14.3 | Double-reflection rotation-minimising frames; centripetal Catmull-Rom + equal-arc resample; chordal error `e = r(1-cos(π/N))`; bridge identity `2F_quad + F_tri = m_A + m_B` | [14.5](torso-and-junctions.md), [14.8](topology-and-surface.md) | Triangle construction between two unequal rings (24→20), with the real face list and edge-incidence counts | Executed: 24→12 bridge gives 28 triangles, 28 boundary edges, χ=0 |
| [14.5 torso-and-junctions](torso-and-junctions.md) | a limb detaches, leaks, or leaves a hole at the armpit or groin | 14.4 | Window boundary `2(h+w)`; multi-band window orphaning; pole placement; curvature continuity across a bridge | [14.4](profiles-and-lofts.md), [18.4](../18-rigging-deformation/weight-generation.md) | One complete shoulder junction: 24-column wall, 1×10 window, 20-vertex rim, stitched, validated | Executed: manifold edges, χ=2, genus 0, 0 orphan vertices |
| [14.6 limbs](limbs.md) | arms and legs need taper, twist and joint-support loops | 14.1, 14.2, 14.4 | Section stations; directional radii from circumference + AP:ML; joint-line offset 24.4 mm at the knee | [14.2](anatomical-forms.md), [18.2](../18-rigging-deformation/joint-mechanics.md) | Elbow and knee station tables with which girths are measured and which are defaults | Every section radius traceable to a tagged source |
| [14.7 hands-feet](hands-feet.md) | close-ups of a hand or a foot, or a grip that misses | 14.4, 14.5 | Metacarpal/pedal length tables; finger tube stitching; sole plane and contact anchors | [18.7](../18-rigging-deformation/retargeting.md), [v1 interface](../legacy-interface-v1.md) | Heel/ball/toe/palm marker placement with measured distance to surface (1.8–31.9 mm) | Executed A4 on both characters |
| [14.8 topology-and-surface](topology-and-surface.md) | something is broken after an edit; UVs, normals, seams, winding | 14.4 | Welded vs render vertex counts; edge-incidence and Euler/genus tests; foldover and self-intersection scans; invalidation propagation | [18.3](../18-rigging-deformation/threejs-binding.md), [14.5](torso-and-junctions.md) | Executed validator output for both bodies, plus the 1570→1681 seam split | All gate results printed with measured values, including the two that fail |
| [14.9 construction-study](construction-study.md) | you want the whole thing wired: two adults from raw dimensions to `BufferGeometry` | all of the above | Extraction order; parameter tables; deterministic variation | [18.8](../18-rigging-deformation/rig-study.md) | Character A (1.75 m) and B (1.60 m, long-limb) end to end, with the geometry diff | Executed: side-by-side acceptance output |

## Supporting files

| File | Contents |
| --- | --- |
| [sources.md](sources.md) | Bibliography with author, year, DOI/URL, section, and the claim each source supports; Three.js version inspected; licence notes; the NOT-FOUND list. |
| [audit.md](audit.md) | Corrections and verification limits: which claims were checked how, the executed commands, the defects found and fixed during construction, and what remains unverified. |
| [diagnosis.md](diagnosis.md) | Symptom → likely cause → diagnostic → repair → retest, for construction faults. |

## Lookup terms

Ordinary language, technical names and identifiers all reach this subject:

body, human, person, figure, character, mannequin, anatomy, proportions, tall, short, thin, fat, muscular, child, elderly, male, female, body type, silhouette, girth, circumference, breadth, depth, shoulder width, hip width, waist, height, stature, anthropometry, ANSUR, CAESAR, ISO 8559, ISO 7250, landmark, acromion, iliac crest, greater trochanter, epicondyle, malleolus, joint centre, SMPL, SCAPE, BSDF, superellipse, superquadric, generalized cylinder, loft, sweep, cross-section, profile, ring, seam, pole, cap, winding, manifold, watertight, Euler characteristic, genus, foldover, self-intersection, degenerate triangle, UV, UV seam, normal, tangent, MikkTSpace, smoothing group, subdivision, `BufferGeometry`, `Float32BufferAttribute`, `Uint16BufferAttribute`, `setAttribute`, `computeVertexNormals`, `rotateOnWorldAxis`, `mergeGeometries`, `LoftGeometry`, `LatheGeometry`, `CapsuleGeometry`.

## Reading notes

- Every number carries a provenance tag (`VERIFIED`, `DERIVED`, `DEFAULT`, `UNVERIFIED`). A `DEFAULT` is an engineering choice this package made; it is not a measurement, and chapters say what would replace it.
- Sections marked **NOT-FOUND** name a gap that survived the research pass. The most consequential: peer-reviewed limb anteroposterior:mediolateral cross-section ratios, upper-arm and forearm girths from an open ANSUR table, palm-to-hand ratio, and toe-box cross-section. Do not treat the defaults in 14.6 as anatomy.
- The old `corrected-research-guides` PDFs supplied with the existing skill contain the capsule route and a Drillis–Contini fraction table. This package re-derived the fraction table from ANSUR II medians and reports the disagreement; see [14.1](measurements.md) §Conflicts and [audit](audit.md) §Supersessions.
