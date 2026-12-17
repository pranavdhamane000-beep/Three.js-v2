[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# Guide 21 — Diagnosis: locomotion failures and their fixes

**Guide 21 · File `diagnosis.md`**

General troubleshooting guidance for procedural locomotion. Each row names the symptom, the
most likely cause in this package's architecture, the recommended correction, and what else to
check before moving on. Corrected advice also lives at the point of use in the topic files;
this table is the lookup index. Approaches explicitly rejected by this guide are listed at the
end and marked as such wherever the topics touch them.

## Symptom table

| Symptom | Likely cause | Recommended correction | Also check |
| --- | --- | --- | --- |
| Feet slide during turns | Root yaw advanced per frame while footfall headings use arc positions; or turn step length measured with arcs while validating with chords ([S10.1]) | Re-sample the arc at ≤0.10·R steps and derive both footfall position and heading from the same sample ([21.2](trajectory-and-footsteps.md)) | Stride warping gain; yaw easing between footfalls |
| Moonwalk / backward sliding of stance feet | Balance or transition stage nudging `rootWorld` after the planner wrote it (two writers on one channel) | Enforce the one-writer table ([21.5](whole-body-gait.md)); root motion only from the planner | Inertialization offsets applied to contact channels ([21.6](transitions.md)) |
| Foot pops on a moving platform | Anchor stored in world space instead of support-local space, or support transform evaluated at the wrong tick | Store anchors support-locally and re-project per tick ([21.3](foot-roll-and-lock.md), [S7.1]) | Platform velocity bookkeeping in step length ([S18]) |
| Knee snaps at toe-off | Foot roll missing: ankle gains height only from IK stretch, not from the heel-rise geometry | Drive heel rise `L_hb·sin α` with the [S8] values (0.0496/0.0958/0.1467 m) via the transverse ball hinge pivot ([21.3](foot-roll-and-lock.md)) | Stance knee curve depth; pelvis band clamp |
| Character walks through stair nose | Clearance tested with a foot point instead of the shoe volume, or swing samples too sparse | Bound each swept interval and refine overlap candidates and enforce c_nose ≥ 0.02 m ([21.4](terrain-and-stairs.md)) | Discrete-tread rule (no normal blending); landing target on tread centre |
| Double-support collapse (pelvis dips hard) | Straight-leg pelvis geometry used unclamped: the 0.0751 m geometric drop instead of the determinants band | Clamp the pelvis profile to the 0.020–0.035 m excursion ([S20.1], [21.5](whole-body-gait.md)) | Stance knee 15° loading response; DS window widths |
| Turn radius ignored (corner cut) | Root waypoints too sparse; feet chase chords | Dense arc sampling + footfalls from sampled root ([21.2](trajectory-and-footsteps.md)) | Inner/outer track radii (0.455/0.645 m [S10.1]); crossover check |
| Run feels like fast walk | Only cadence changed: duty factor and flight never appeared | Re-derive run cycle (duty 33.3%, flight 0.1200 s per transition [S9.4]) and extend contact-force cues [Weyand2000](sources.md#weyand2000) | Phase-map single clock; blend at IC ([21.6](transitions.md)) |
| Blend pops at walk→run | Cross-fading poses or blending at a non-contact frame | Seam at IC, inertialize with exp(−t/τ), exempt locked-contact channels ([21.6](transitions.md)) | Contact records contiguous, half-open ([S17.1] window boundaries) |
| Random-access scrub diverges | Hidden accumulators: last displayed pose, elapsed-time integrators, RNG consumed in call order | Plan-once/evaluate-many with the state ledger; context-keyed variation ([21.8](deterministic-evaluation.md)) | `poseAtTime(t)` exactness at t = frame/fps |
| Non-reproducible replay (two machines differ) | Float-sensitive search/inference or unordered constraint solving; checkpoints silently stale | Fixed iteration order (two passes max), hash-checked checkpoints, fixed-precision inference if learned components exist ([21.8](deterministic-evaluation.md)) | Seed agreement against [S19] samples |
| Feet tie / crossover in tight turns | Inner arc step exceeds lateral clearance; Δφ too large | Clamp Δφ ≤ 45° and enforce d_clear ≥ foot widths + margin ([21.2](trajectory-and-footsteps.md)) | Hip adduction range (interface §8); turn radius vs speed |
| Skating during heel-toe roll | Sole treated as a point; pivot migration not modeled | Use heel→transverse ball hinge→toe pivot table ([21.3](foot-roll-and-lock.md)); re-pivot corrections, do not freeze | soleThicknessM placement; slide threshold 0.005 m |
| Leg overextension pop on slopes/stairs | Footfall placed beyond leg reach; no pelvis correction | Pelvis-height correction capped 0.06 m, then shorten step ([21.4](terrain-and-stairs.md)) | 0.999·L_leg guard ([S4.2] clamp behaviour) |
| Idle/settle never looks settled | Gait clock kept running or arm swing not decayed | Switch channels to the settle profile with inertialization ([21.6](transitions.md)); bouts-and-rests rhythm [Orendurff2008](sources.md#orendurff2008) | Breath/settle curves ([20.5](../20-biomechanics/movement-quality.md)) |
| Contact ghosting at loop seam | Integer-frame contact set meets exact-T phase at wrap; event double-fires at φ = 1 | Choose one seam policy (quantized cycle or fractional-time queries) and half-open φ comparisons ([21.8](deterministic-evaluation.md)) | Loop-paired contact records ([S9.1] cycle 32.43 f issue) |

## Rejected and outdated approaches (do not re-introduce)

- **Freezing the whole foot to kill skating**: stops the natural roll, breaks terminal-stance
  heel rise ([S8]), reads as stuck tape. Repair by re-pivoting or borrowing from swing
  ([21.3](foot-roll-and-lock.md)).
- **Blending normals across a stair edge as if it were a ramp**: tilts soles, sinks toes into
  risers, corrupts contact anchors on both sides of the edge; the stair is discrete
  ([21.4](terrain-and-stairs.md), [S11.1]).
- **Blending contact anchors or contact sets**: anchors are stored in support space and
  records are half-open; cross-fading them produces skating and ghosting
  ([19.5](../19-full-body-ik/contacts.md), [21.8](deterministic-evaluation.md)).
- **Cross-fading two independent gait clocks** for walk↔run: double-strikes or drops
  contacts; keep one master phase clock with per-gait window tables
  ([21.1](gait-and-phase.md), [21.6](transitions.md)).
- **Deriving state from the most recently displayed pose**: prohibited by the interface (§9);
  it makes scrubbing and replay diverge ([21.8](deterministic-evaluation.md)).
- **Treating group-average literature values as per-character laws**: the *typical*/*illustrative*
  rows ([S8] roll sweep, [S16] GRF/arm rows) are ranges attributed in
  [sources.md](sources.md); re-derive per `CharacterSpec` everywhere else.
- **Assuming a research method is a native Three.js feature**: locomotion control (LIPM, CPG,
  motion matching, PFNN, optimization) is custom code; Three.js core provides scene, math and
  `Raycaster` only ([ThreejsDocs](sources.md#threejsdocs), [21.7](control-methods.md)).

## How to use this table

Work from the visible symptom, apply the correction at its owning stage, and re-run the
replay checks of [21.8](deterministic-evaluation.md) before judging the fix. If two symptoms
appear together (e.g. moonwalk + scrub divergence), fix the writer/ledger problems first:
timing errors downstream of a state bug will not survive the repair.
