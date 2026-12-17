[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Edition notes and original contents

**Guide 04** · Corrected PDF 1–3 · Original pages 1–4 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

This transcription keeps the printed contents and cover text, including repeated title layers. The subject index uses corrected PDF page numbers.

---

CORRECTED RESEARCH GUIDE · THREE@0.187.0 VERIFIED Guide 04 — Procedural Object Construction, Topology &amp; Geometry Advanced Procedural Three.js Animation LLM Skill · Static, Mathematical &amp; API-Verified Edition (2026-12-16) How to Read This Corrected Edition: All original chapters, derivations, tables, and reference listings are preserved below. Where defects, broken code, or API mismatches were identified, Verified Correction callout boxes appear directly in-place at the affected page/section, and the complete syntax-checked replacement module is provided in src/guide_04_helpers.mjs  and in Appendix A below.

#### Original Guide Page 1

T H R E E . J S  R E S E A R C H  S E R I E S  ·  G U I D E  0 4

## Procedural Object Procedural Object Construction &amp; Construction &amp; Geometric Realism Geometric Realism

### A self-contained agent guide for building convincing 3D objects in

### code: constructors, transported frames, seeded randomness,

### screen-space tolerances, validation and export — with a

### dimensioned desk-lamp worked example and a full coverage

### ledger.

### Z.ai Agent Research

Target: three@0.187.0 (r187) · WebGLRenderer with GLSL

Sources: Guides 01–03 excerpts · primary internet research

Deliverable: 04-procedural-object-construction-complete.pdf

D E C E M B E R  2 0 2 6

#### Original Guide Page 2

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism i -->

## Contents

1 1  The Contract: Units, Shots, Seeds and Ownership

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 1 1.1 World, units and axes

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 1 1.2 Shot definition and time

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 2 1.3 Determinism and seeded streams

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 2 1.4 Color and the renderer split

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 2 1.5 Version pin and verification policy

3 2  Task Index and the Minimum Workflow

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 3 2.1 Task index

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 4 2.2 Prerequisites this volume assumes

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 4 2.3 The minimum workflow: brief to inspectable result

5 3  Geometry Foundations: BufferGeometry, Attributes and Invalidation

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 5 3.1 Render vertices versus geometric vertices

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 5 3.2 Attribute lifecycle, interleaving and normalization (A: when/what)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 6 3.3 Groups, draw ranges, custom channels, rigs and morphs

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 7 3.4 Normals, creases and tangents (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 8 3.5 Winding, orientation and signed volume

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 8 3.6 Bounds, finalization and the invalidation contract (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 9 3.7 Memory budget

9 4  The Mathematical Kit: Curves, Frames, Seeds and Fields

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 9 4.1 Curves: reuse three.js, add only frames

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 10 4.2 Deterministic randomness (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 11 4.3 Noise and spatial fields

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 12 4.4 State, replay and the GPU boundary

12 5  The Constructor Catalog: Profiles to Solids

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 14 5.1 Choosing by curvature, topology and downstream use

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 14 5.2 Profiles, validation and degeneracy

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 14 5.3 The generalized sweep (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 16 5.4 The generalized loft (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 17 5.5 Revolution and extrusion (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 17 5.6 Parametric surfaces and patches (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 18 5.7 Polygonal construction, heightfields and grids

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 19 5.8 Implicit surfaces: SDF fields and Surface Nets (A-F)

#### Original Guide Page 3

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 1 -->

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 20 5.9 Composite construction

20 6  Operators, Region Selection, Booleans and Bevels

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 20 6.1 The pipeline contract

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 21 6.2 Region selectors and weighted combinations

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 21 6.3 The essential operator catalog

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 22 6.4 Bevel: the honest contract (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 23 6.5 Boolean operations: the library decision (A-F)

24 7  Deformation, Subdivision, Smoothing and LOD

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 24 7.1 Twist, taper and arc-length-corrected bend (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 25 7.2 Displacement and free-form deformation (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 27 7.3 Subdivision: schemes and practical limits (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 27 7.4 Smoothing: Laplacian and Taubin (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 27 7.5 Simplification and LOD chains (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 28 7.6 Mirroring and winding

28 8  UVs, Texel Density and Seams

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 28 8.1 Level 1: projections

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 29 8.2 Level 2: generator-aware UVs and seam handling

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 29 8.3 Texel density as a first-class parameter (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 30 8.4 Islands, stretch and overlap (validation support)

30 9  From Brief to Object: Specification and Design Doctrine

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 30 9.1 Deriving an object specification from a verbal brief

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 31 9.2 Professional shape construction: silhouette first

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 31 9.3 Screen-space tolerance: from projected size to segment counts (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 32 9.4 Manufactured details: radii, walls, threads, fasteners, clearances (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 33 9.5 Organic construction: landmarks, asymmetry and pose-ready topology (A-F)

.  .  .  .  .  .  .  .  .  .  .  .  .  .  . 34 9.6 Dents, warp and manufacturing variation: geometry vs displacement vs shading

34 10  Worked Example: The Adjustable Desk Lamp

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 34 10.1 The specification

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 35 10.2 File map

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 35 10.3 Parameters, hierarchy and local joint axes

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 36 10.4 One curved profile, derived numerically

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 37 10.5 Parts, pivots, cable and the scene

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 41 10.6 What an arm-length change propagates

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 41 10.7 What the close-up and the side view reveal

41 11  Transfer Example: The Pear

#### Original Guide Page 4

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 2 -->

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 43 11.1 Decision trace for the pear

43 12  Validation, Inspection and Export

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 43 12.1 The validator families V1-V3

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 45 12.2 validateMesh v2: tolerance, welded topology and render vertices

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 46 12.3 Multi-angle inspection and the acceptance gates

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 47 12.4 Model construction, interchange and export readiness

48 13  Troubleshooting: Symptom to Cause to Remedy

49 14  Skill Extraction Index and a Sample Task

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 49 14.1 Intent-to-asset index

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 50 14.2 Chapter accessibility

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 51 14.3 Sample task with the expected decision sequence

52 15  Coverage Ledger

.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 54 15.1 Unavailable evidence and remaining limits

54 References
