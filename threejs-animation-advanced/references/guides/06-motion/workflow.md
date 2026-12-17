[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Task selection and motion planning

**Guide 06** · Corrected PDF 3–5 · Original pages 6–7 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

#### Original Guide Page 6

## How to Use This Guide

This volume is one of six new subject guides (06 of the numbered set 04-09) written for an LLM agent that produces realistic 3D animation with JavaScript and Three.js, entirely from code. It is self-contained: every technique needed for motion design, physics, biomechanics and character animation is defined and implemented locally, so a future agent holding only this PDF can take a brief, choose an approach, implement the reference example, recognise visual errors and apply the corrections. Guides 01-03 were used as research sources; completing them is never a prerequisite. Where a claim originates in those guides, the citation names the guide, the original page and this volume's attachment page (for example 01 p. 55 / att. 5).

Three evidence labels are used throughout. Verified marks claims checked against primary sources during the writing of this guide (for example, r187 API behaviour confirmed in the versioned Three.js source). Author-written, unexecuted marks reference code supplied for the implementation phase; it is complete and reviewed, but it was not run while this manuscript was prepared, and no render or benchmark was produced here. Assumption marks starting points that are artistic judgement or unverified estimates, always labelled at the point of use. No test outcome is claimed that was not actually observed in the cited source.

Each major technique is presented as a retrievable unit with the same six facets: A - when to choose it (intent, alternatives, limits, decision criteria, and how to handle an underspecified brief); B - what it needs and returns (types, units, ranges, ownership); C - why it works (the physical, mathematical or anatomical principle, with at least one numerical example); D - how to build it (ordered steps, parameters, code); E - how to recognise errors (symptoms, causes, diagnostics, corrections); F - what to extract for a skill (conditional rules, signatures, references). Minor subtopics do not repeat the generic facets; they carry only what is specific.

Suggested reading order for a first pass, following the attachment's own guide order: the implementation material from Guide 02 (skinning, morphs, physics, clip checks - Chapters 5, 6, 8, 9 here), then the framework contracts from Guide 01 (timeline, seeking, validation - Chapters 3, 4, 16), then the visual production notes from Guide 03 (single-clock choreography - Chapter 13). The task index in Chapter 1 is the fastest route when the agent already knows what it needs.

## 1   Task Index and Minimum Workflow

### 1.1  Task index (realistic requests)

Entries are phrased as the requests an authoring agent actually receives. Each maps to stable section IDs in this guide. "Inputs" are the minimum facts required; "prereq" lists sections to load first. Keep requests underspecified-by-default: every entry states what to assume when the brief is silent.

| Request (trigger) | Section | Inputs | Prereq | Deliverable |
| --- | --- | --- | --- | --- |
| "Animate a figure that walks, stops and interacts with a prop" | C11, C13, C14 | prop geometry, timing constraints | C2, C7, C10 | Per-frame pose function + contact table + camera-ready scene |
| "Make the character walk convincingly / fix foot sliding" | C11.4, C11.5 | speed, distance, fps | C2, C7, C10 | Gait parameter set, planted-foot lock code, contact table |

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 1 -->

#### Original Guide Page 7

| Request (trigger) | Section | Inputs | Prereq | Deliverable |
| --- | --- | --- | --- | --- |
| "Give it a face: blinks, gaze toward an object, expression" | C12 | gaze target, expression intent | C5.4 (morphs) | Facial action track code + morph set |
| "Reach for and grasp the handle, open a resistant door" | C13, C14.7 | door mass/width, open target | C7, C8 | Hinge dynamics code, grasp coupling, light vs heavy timing |
| "Add cloth / rope / cape secondary motion" | C9.2 | pin regions, resolution budget | C8.3 (fixed steps) | Verlet rope/cloth module with seek policy |
| "Add follow-through, overlap, settling to fast motion" | C4.4, C9.3 | which nodes, stiffness feel | C4 | Spring ladder parameters + overshoot decision |
| "Make everything seekable and deterministic" | C2.3, C2.6, C3, C8.6 | fps, shot length, seed | none | evaluateAtFrame(frame) wiring + replay policy |
| "Skin a code-built mesh to a code-built skeleton" | C5 | segment list, falloff | C10.1 (proportions) | skinIndex/skinWeight attributes + bound SkinnedMesh |
| "Animate blinks and mouth shapes as morph targets" | C5.4, C12.4 | target names, timings | C5 | addMorphTarget + indexed influence tracks |
| "Blend idle and walk clips / add breathing layer" | C6 | clips, blend windows | C3, C5 | crossFade/warp or additive layer wiring + checks |
| "Two-bone limb must point at a target (arm/leg)" | C7.2 | bone lengths, pole vector | C5.2 (skeleton) | Analytic solve with degeneracy handling |
| "Check the shot before delivery" | C16 | frames to inspect | C14 | Acceptance check results + troubleshooting verdicts |

Table 1-1. Task index: user request to section map.

### 1.2  Minimum complete workflow (brief to inspectable result)

1.  Pin the contract. Fix fps, frameCount, seed, output size (C2.1). Create the deterministic clock: evaluateAtFrame(frame) is the only entry point (C3.1).

2.  Build the figure from dimensions. Convert proportions to a bone table (C10.2), construct bones, skeleton and skinned mesh from code (C5.2), add face morphs (C5.4).

3.  Author the action as phases. Convert the brief into timed poses, contact intervals and facial cues: a phase table like Table 14-2, with foot targets, hand targets and gaze cues (C14.2-C14.4).

4.  Choose the motion sources. Poses from clips or from procedural curves (C4, C6); limbs driven by IK inside declared contact intervals (C7); interaction props by native hinge dynamics (C13); secondary motion by springs or Verlet (C9).

5.  Wire the ownership stages. Each animated channel has exactly one writer (Table 2-1); stage order is fixed (Fig. 2-1). Physics and springs own their channels and re-simulate on seek (C8.6, C9.4).

6.  Inspect, do not assume. Render probe frames: a contact frame, mid-swing, grasp, door mid-open (C15.3). Check contacts numerically (foot world Y at contact, handle-hand distance) using the C16 checklist.

7.  Run the error pass. Walk the troubleshooting table (C16.1) for sliding, knee pop, drift after seek, snap-back on one-shots, quaternion flips, skin shrinkage.

8.  Deliver a reproducible set. Record the parameter table (seed, fps, gait numbers, door masses) with the render; the same table must regenerate the shot identically.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 2 -->
