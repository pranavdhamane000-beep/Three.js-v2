[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Coverage and implementation limits

**Guide 06** · Corrected PDF 48–50 · Original pages 58–60 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

#### Original Guide Page 58

## 18   Coverage Ledger

Every assigned source topic is accounted for below with its destination in this volume and its treatment status. Page citations give the original guide page and this volume's attachment page (att.). Status legend: integrated = substance carried into a chapter; corrected = carried AND fixed against primary sources; replaced = superseded by a later contract in the sources themselves or by verified research; historical = kept as context/evidence, not as the working method; unresolved = could not be completed with available evidence.

| Source topic | Orig. pages | Att. pages | Status | Destination and notes |
| --- | --- | --- | --- | --- |
| 01 Revised contract 4.2a (migration table, capture sketch, render-loop) | 19 | 2 | integrated | C2.2 (versions), C2.6 (capture framing); mediabunny/WebCodecs sketch cited, exact encoder options deferred to implementation \[25\] |
| 01 Ch. 16 timeline + 16.1a seeking correction | 53-54 | 3-4 | corrected | C3.1-C3.2; timeScale = 1 re-verified against r187 AnimationMixer source \[3\]; sample contracts and A1-A4 carried |
| 01 16.2-16.7 (keyframe API, drivers, rigging, morphs, IK, blending) | 55-57 | 5-7 | integrated | C4.2, C3.1, C5.2, C5.4, C7, C6.2; FABRIK pseudocode carried verbatim with attribution \[10\] |
| 01 Ch. 17 camera (tracks, auto-framing correction, shake) | 56-57 | 6-7 | integrated | C4.5 (roll note), C15.3 (inspection framing); auto-framing corrected contract summarized in C16.1 last row context; full framing math belongs to Guide 07 (shot direction) |
| 01 Ch. 18 particles (emitter schema, closed-form vs replay) | 57-58 | 7-8 | integrated | C2.6 (evaluation strategies), C8.6 (checkpoints); emitter schema deferred to Guide 04/08 scope, recipes referenced |
| 01 Ch. 19 physics (engine table, createSimulation, colliders, kinematics) | 58-60 | 8-10 | corrected | C8.1-C8.5; determinism re-verified against Rapier docs \[8\]\[9\]; version pins kept 0.21.0/0.20.0 as stated |
| 01 Ch. 25 validation harness V1-V6 + repairs | 68-70 | 11-13 | integrated | C16.2 (V5-focused table), C2.6; V1-V4/V6 summarized; full harness is Guide 04 territory |
| 01 A.3-A.4 GSAP adapter + seek boundaries | 85-86 | 14-15 | integrated | C3.E; totalTime suppression verified \[24\]; adapter treated optional, pure sampler preferred |
| 02 D5 Ch. 7 skinning/morphs/blending + AT-A tests | 31-35 | 16-20 | corrected | C5.2-C5.4, C6.2-C6.3; r151 renames re-verified \[4\]; pp. 36-37 mismatch resolved against r187 PropertyBinding \[2\]; buildClip corrected |
| 02 D7 Ch. 9 physics + Rapier + Verlet + AT-PH tests | 40-44 | 21-25 | integrated | C8.1-C8.6, C9.2; decision matrix marked superseded-by-A in the source itself; AT-PH evidence recorded |
| 02 Ch. 11 validation module (validateClip, soakMixer, render hash, golden) | 55-57 | 26-28 | corrected | C6.3 (clip/mixer) with the corrected soak contract; golden-image/hash checks kept as adapters under the Ch. 25 harness |
| 02 B.5-B.7 GSAP lanes + shot choreography | 74-76 | 29-31 | integrated | C3.E (lanes, oracle 2e-5), C4.3 (ease whitelist), C13.4 (predicates vs callbacks) |
| 03 C.6 single-clock camera/hinge/light choreography | 38 | 32 | integrated | C13.4 + C14 stage wiring; channel ownership table C2.4 |
| 03 C.8 photoreal fixture (materials, lights, camera numbers) | 40 | 33 | historical | referenced for inspection-setup style (C15.3); full photoreal material rules belong to the visual guide; not needed for motion volume |

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 53 -->

#### Original Guide Page 59

| Source topic | Orig. pages | Att. pages | Status | Destination and notes |
| --- | --- | --- | --- | --- |
| 01 core.mjs (registry, pool, field compile, sampleClipAtFrame, adapters) | 217-219 | 34-36 | integrated | C2.3 (hash/noise), C3.3 (sampleClipAtFrame quoted), C2.2 (ResourcePool ownership); makeMeshAdapters referenced, not needed locally |
| 02 advanced-gsap.mjs (validateLanes, compileEaseLanes, compileGsapTimeline, applyShot, slerpPose) | 229-230 | 37-38 | integrated | C3.E and C4.3; behaviour and test record described; GSAP optional |
| 02 advanced-shot.mjs (lane descriptor) | 240 | 39 | historical | C3.4 example values quoted (120-frame gate shot); superseded by native lanes in C4 |
| 02 gsap-real-test.mjs (oracle) | 243 | 40 | historical | C3.4: test record retained with its environment caveat (GSAP not loaded there) |

Table 18-1. Coverage ledger (part 1: guide excerpts).

| Research area | Status | Extension and remaining limits |
| --- | --- | --- |
| Gait phases and timing (Perry/RLA) | integrated | C11.1 from \[12\]; percentages are population-typical; individual variation not modelled |
| Gait determinants / COM excursion | integrated | C11.3 from \[16\] (4-5 cm peak-to-peak); rotation/list treated as detail, per \[16\]-adjacent literature |
| Speed/cadence/step-length | integrated | C11.2 from \[14\]; presets rounded; load/age effects omitted |
| Walk-run transition | integrated | C11.2, C11.5 from \[15\]; running gait engine itself out of scope (noted) |
| Segment anthropometry | integrated | C10.2 from \[11\]; measured on adult men; children/female proportions labelled as assumptions when scaled |
| Joint ROM norms | integrated | C10.3 from \[13\]; conventional reference angles, adapted limits labelled |
| FABRIK algorithm | integrated | C7.3 from \[10\] plus source pseudocode; limit cones simplified to swing clamps |
| Fiedler fixed timestep | integrated | C8.3 from \[23\]; alpha interpolation restricted to preview per source contract |
| Rapier determinism/snapshot | corrected | C8.2/C8.6 verified against \[8\]\[9\]; cross-machine replay limits stated |
| Verlet/PBD lineage | integrated | C9.2 from \[22\] plus source code; no self-collision, no bending model |
| Animation principles | integrated | C4.3, C9.3, C14 from \[21\]; numeric spacing example author-derived |
| Blink kinematics | integrated | C12.3 from \[17\]\[29\]; gaze-evoked eyelid follow labelled assumption |
| Saccades and eye-head coordination | integrated | C12.2 from \[18\]\[19\]; frame splits at 30 fps are staged assumptions |
| FACS action units | integrated | C12.4 from \[20\]; AU subset only; gains are author-chosen |
| Three.js r187 API facts | corrected | C3.2, C5.2, C5.4, C6.2, C4.3 verified against versioned source \[2\]\[3\]\[4\]\[5\]\[30\] |
| Door inertia example values | integrated | C8.4, C13.2 from \[27\]; door masses/damping labelled assumptions |
| Guide 04 (geometry generation), 07 (shot direction), 09 (shutter) | unresolved by design | deferred by the shared contract: geometry detail, camera composition depth and shutter integration live in those volumes; this guide supplies only the local minimum (C15.4) |

Table 18-2. Coverage ledger (part 2: research extensions and limits).

Evidence limits. The r160 ZIP, vendor helpers and the full original guides were not available in this session; where the excerpts reference them (human-motion.mjs, shot-motion.mjs, B §9.2-9.3), the required interfaces are reconstructed locally from the contracts and from primary research, and the ledger marks the consequence:

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 54 -->

#### Original Guide Page 60

no behaviour of those files is assumed beyond what the excerpts state. Test records carried from the sources (A1-A4, AT-A, AT-PH, AT-V, the GSAP oracle) are reported as source-published results, not re-executed here; the implementation phase must run them under the C16.2 harness. Unverified proposals in this guide (artist timing presets, morph gains, asymmetry biases, door closer constants) are labelled "assumption" at point of use and are safe starting points, not measurements.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 55 -->
