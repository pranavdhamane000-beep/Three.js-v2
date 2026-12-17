[Package index](index-human-19-21.md) · Coverage ledger

# Coverage — human-motion-19-21

**File `coverage-human-19-21.md`**

All 23 topic files are retained. This map records coverage by subject, not a claim that every implementation is complete or every citation has been independently checked.

## 1. Source material supplied

The original author worked without the construction package. The revision compares the repository's v1 interface and construction-side convention with this independent draft. See [conversion notes](construction-integration.md) for field mapping, side names, rest frames, specimen differences and open limitations. No earlier guide is reproduced here. This is not a page-by-page synthesis of the entire previous skill.

The three bibliographies collect sources and methodological context. See [19-full-body-ik/sources.md](19-full-body-ik/sources.md),
[20-biomechanics/sources.md](20-biomechanics/sources.md) and
[21-locomotion/sources.md](21-locomotion/sources.md).

## 2. Interface contract topics → file and headings

The brief's "Shared interface" requirements map to
[interface-human-19-21.md](interface-human-19-21.md):

| Contract item | Interface section |
| --- | --- |
| Right-handed world, +Y up, faces +Z, camera −Z, units, gravity, degree APIs | §1 |
| Bone local +Y toward child; secondary axes, mirrored sides, exceptions | §1, §3 |
| Stable joint IDs incl. bilateral set; sides anatomical; trajectory root vs pelvis | §2, §4 |
| JSON-safe `CharacterSpec` (version, seed, measurements, joints, parents, rest transforms, axes, limits, contact offsets, units, quaternion order) with both sides | §5, §8 |
| `PoseSample` (root transform, local rotations, optional translations, contacts, residuals) | §6 |
| Contact fields (effector, support, anchor, orientation offset, weight, half-open frames) | §6, §7 |
| How the other package consumes these fields; what each guide owns | §6 table, §11, plus each guide index's "Interfaces" section |
| Integration example: 1.75 m adult at 30 fps; second character with different limb-to-torso ratios; no hard-coded measurements | §5, §10 |
| Frame indices in [0, N); time = frame/fps; fractional-time evaluator; 1/120 s ticks; convergence/replay/boundary semantics | §9 |
| Level 5 definition; scope boundaries | §11 |
| Number discipline ([Sn.k] worked example) | §12 |

## 3. Guide 19 — Full-body inverse kinematics and balance

Folder: [19-full-body-ik/](19-full-body-ik/index.md) · support files:
[index](19-full-body-ik/index.md) · [sources](19-full-body-ik/sources.md) ·
[diagnosis](19-full-body-ik/diagnosis.md)

| Topic | File | Headings covering the brief's requirements |
| --- | --- | --- |
| 19.1 FK, local vs world targets, end-effector offsets, quaternion composition, orientation error, joint axes, DoF, pose representation, moving-support conversion | [kinematic-chain.md](19-full-body-ik/kinematic-chain.md) | Forward kinematics by quaternion composition · Local versus world targets and end-effector offsets · Orientation error and swing–twist decomposition · Joint axes, degrees of freedom and pose representation · Worked example: moving support to local joint target [S7] |
| 19.2 analytic two-bone IK, pole vectors, reach cones, min/max reach, near-straight, coincident targets, pole degeneracy, knee/elbow flips, twist continuity, soft reach, deterministic fallbacks, CCD vs FABRIK | [limb-solvers.md](19-full-body-ik/limb-solvers.md) | Two-bone geometry and the law of cosines · Pole vectors: where the elbow and knee go · Reach limits, reach cones and soft reach · Flips, twist continuity and deterministic fallbacks · Worked examples [S4] · CCD and FABRIK for longer chains |
| 19.3 positional/rotational Jacobians, transpose, pseudoinverse, DLS, adaptive damping, singular values, step limits, convergence, finite differences, numerically stable JS | [jacobian-solvers.md](19-full-body-ik/jacobian-solvers.md) | The Jacobian and its columns · Transpose, pseudoinverse and damped least squares · Singular values, adaptive damping, step limits, convergence · Finite-difference Jacobians · Worked numerical example [S5] |
| 19.4 coupled hands/feet/pelvis/spine/head; weighted vs priorities, null-space projection, constrained optimization; radians vs metres; regularization; limits; unreachable; conflicts; planted feet; footstep replan | [multi-effector-ik.md](19-full-body-ik/multi-effector-ik.md) | Tasks, weights and the unit problem · Weighted objectives versus strict priorities · Null-space projection [S6] · Pose regularization, joint limits, unreachable and conflicting targets · Preserving planted feet while reaching · When to replan a footstep |
| 19.5 contact acquisition/hold/rolling pivot/release/reacquisition; support-local anchors; moving/rotating platforms; inclines; heel-ball-toe pivots; double motion; multi-contact changes; stable attachment | [contacts.md](19-full-body-ik/contacts.md) | The contact lifecycle · Anchors and orientation offsets in support-local space · Worked example: heel anchor on a moving platform [S7.1] · Rolling pivots: heel, ball and toe · Moving and rotating platforms; the double-motion rule · Inclined surfaces and multi-contact changes · Stable attachment without popping |
| 19.6 COM, support regions, GRF, CoP, ZMP, inverted-pendulum, capture point; regimes; when the static polygon is inappropriate; pelvis/torso correction; ankle/hip strategies; compensating steps; infeasible recovery | [balance-control.md](19-full-body-ik/balance-control.md) | Quantities and derivations · Regimes: static, dynamic, flight · Worked numbers: Alex's balance windows [S3] · Pelvis and torso correction laws · The strategy ladder and infeasible recovery |
| 19.7 worked full-body study: feet hold, hand reaches moving target, torso compensates, step on infeasibility; residual diagnostics; proportions sensitivity | [solver-study.md](19-full-body-ik/solver-study.md) | Scenario and setup · The task stack for this shot · Frame-by-frame walkthrough [S15] · Residual diagnostics · How the solution changes with proportions (Alex vs Bri) |

## 4. Guide 20 — Human biomechanics and natural movement

Folder: [20-biomechanics/](20-biomechanics/index.md) · support files:
[index](20-biomechanics/index.md) · [sources](20-biomechanics/sources.md) ·
[diagnosis](20-biomechanics/diagnosis.md)

| Topic | File | Headings covering the brief's requirements |
| --- | --- | --- |
| 20.1 segment mass fractions, local COMs, moments of inertia, whole-body COM, momentum, angular momentum; estimating from measurements; numerical mass-weighted calculation; uncertainty | [segment-mechanics.md](20-biomechanics/segment-mechanics.md) | Segment mass fractions · Local centres of mass · Whole-body COM — full mass-weighted calculation for both characters · Moments of inertia · Linear and angular momentum · Estimating parameters from measurements · de Leva versus Dempster/Winter · Uncertainty bounds |
| 20.2 ground reactions, impulse, friction, gravity, joint moments, work, inertia, load transfer; kinematic vs force-based; cannot-infer list; plausible-weight approximations | [forces-and-weight.md](20-biomechanics/forces-and-weight.md) | Ground reactions, centre of pressure and the GRF shape · Gravity, impulse and the load-transfer loop · Friction · Joint moments, work and inertia · Kinematic animation versus force-based simulation · What a pose or trajectory CANNOT uniquely tell you · Practical approximations for plausible weight · Algorithm — auditing an authored move |
| 20.3 foot-to-pelvis coupling, loading response, hip/knee coordination, spine curvature, pelvic tilt/rotation, trunk counter-rotation, arm swing, head stabilization; phase dependencies, amplitudes, asymmetry, speed dependence; avoiding per-bone oscillation | [kinetic-chains.md](20-biomechanics/kinetic-chains.md) | The chain and its dependency graph · Phase dependency · Foot-to-pelvis coupling and the loading response · Hip and knee coordination · Spine curvature, pelvic tilt and pelvic rotation · Trunk counter-rotation and arm swing · Head stabilization · Amplitudes, speed dependence and left/right asymmetry · Drive from phase, not per-bone oscillators · Worked example — chain outputs at two cycle fractions |
| 20.4 min-jerk position/velocity/acceleration/jerk, Hermite, splines, acceleration-limited transitions, damped systems; timing for reach/weight shift/foot swing/stop/landing; endpoint conditions, overshoot, derivative continuity | [trajectory-design.md](20-biomechanics/trajectory-design.md) | Why minimum jerk · Deriving the minimum-jerk quintic · Position, velocity, acceleration and jerk of the quintic · Worked example — the full profile table · Endpoint conditions and derivative continuity · Hermite curves and the overshoot trap · Splines · Acceleration-limited transitions · Damped systems and settling · Timing for the five standard transitions |
| 20.5 anticipation, action, follow-through, overlap, controlled asymmetry, passive lag, breathing, settling, fatigue; timing/stride/posture/effort co-variation; restful standing vs purposeful walking vs cautious movement; seeded bounded variation with locked contacts | [movement-quality.md](20-biomechanics/movement-quality.md) | The quality vocabulary · How timing, stride, posture and effort change together · Anticipation, action and follow-through · Overlapping movement and passive lag · Breathing without breaking contacts · Settling and restful states · Fatigue · Three movement modes compared · Seeded bounded variation compatible with locked contacts · Worked example — reproducing the seeded samples |
| 20.6 start, stop, sudden turn, perturbation, stumble recovery, impact absorption; velocity/momentum ↔ placement/support/stabilization; LIPM and spring-mass limits; when a recovery step / when simulation | [dynamic-recovery.md](20-biomechanics/dynamic-recovery.md) | The linear inverted pendulum and the XCoM condition · Strategy windows · The recovery decision ladder · Start · Stop · Sudden turn · Perturbation and stumble recovery · Impact absorption · Limitations of the inverted-pendulum and spring-mass models · When a recovery step is necessary — and when simulation is warranted |
| 20.7 same character at two speeds/loads: first step, stop, disturbance; curves, phase relationships, weight cues, robotic baseline | [biomechanics-study.md](20-biomechanics/biomechanics-study.md) | Study design · Timing and phase comparison at 1.00 and 1.40 m/s · Frame-indexed schedules at 30 fps (both speeds) · Motion curves · Expected phase relationships · First step, stop and recovery · Observable weight cues · The robotic baseline — definition and numerical comparison |

## 5. Guide 21 — Advanced procedural locomotion

Folder: [21-locomotion/](21-locomotion/index.md) · support files:
[index](21-locomotion/index.md) · [sources](21-locomotion/sources.md) ·
[diagnosis](21-locomotion/diagnosis.md)

| Topic | File | Headings covering the brief's requirements |
| --- | --- | --- |
| 21.1 walking/running phases, double support, flight, stance, swing, cadence, step vs stride, velocity, leg length, speed transitions; phase advancement and step length derivations; unit conversions; contact schedules; 24/30/60 fps tables | [gait-and-phase.md](21-locomotion/gait-and-phase.md) | The walking cycle as a clock · Deriving cadence, stride and cycle time from speed · Phase advancement per frame and frame quantization · Left and right contact schedules and event timing · Timing tables at 24, 30 and 60 fps for both characters · Running phases: contact, flight and duty factor · Speed transitions |
| 21.2 path+facing → root poses and foot placements; arc length, curvature, heading, turn radius, stride bounds, foot spacing, crossover prevention, root motion, predictive planning, stride warping, infeasible recovery; worked 90° turn | [trajectory-and-footsteps.md](21-locomotion/trajectory-and-footsteps.md) | What "feasible" means for a footstep plan · Path representation: arc length, curvature, heading, turn radius · Footfall scheduling on straight paths · The worked 90-degree right turn ([S10] coordinates) · Crossover prevention and turn-rate limits · Root motion, predictive planning and stride warping · Recovery from infeasible plans |
| 21.3 heel strike, controlled lowering, flat stance, heel lift, toe pivot, toe-off, swing; heel/ball/toe markers with sole thickness; planting on stationary and moving supports; pinned marker per phase; footskate cleanup | [foot-roll-and-lock.md](21-locomotion/foot-roll-and-lock.md) | Foot landmarks and the three pivots · The pinned-marker table: what stays fixed in each phase · Deriving heel rise during push-off ([S8]) · The toe pivot and toe-off · Planting on stationary supports · Planting on moving supports: worked example · Footskate cleanup without freezing the foot |
| 21.4 height queries, raycasts, normals, treads/risers, slopes, irregular ground, narrow supports, clearance volumes, obstacle avoidance, reactive replanting, overextension, pelvis-height correction; shoe volume in swing; no normal blending across stair edges | [terrain-and-stairs.md](21-locomotion/terrain-and-stairs.md) | Height and normal queries: analytic fields vs raycasts · Stair geometry and the discrete-tread rule · Worked example: the leg on a stair step ([S11]) · Timing, climb speed and pelvis rise · Slopes: project, do not flatten · Irregular ground and narrow supports · Clearance volumes: the shoe through the swing · Reactive replanting, overextension and pelvis-height correction |
| 21.5 pelvis translation/rotation, COM shift, stance knee response, arm/shoulder phase, torso stabilization, gaze alignment, hand constraints; evaluation order across guides; one writer per channel | [whole-body-gait.md](21-locomotion/whole-body-gait.md) | The evaluation order: who writes what, when · Pelvis translation: forward, vertical, lateral · Why the determinants flatten the 0.0751 m drop ([S20]) · Pelvis rotation · Stance knee response · Arm and shoulder phase · Torso stabilization and gaze alignment · Hand constraints · Worked example: Alex pelvis through one cycle |
| 21.6 stand→walk, walk↔run, sprint acceleration, braking, pivots, curved paths, side steps, backward walking, incline changes, step recovery; phase alignment, event-aware blending, inertialization, trajectory correction, contact-anchor continuity; short/long and mid-step transitions | [transitions.md](21-locomotion/transitions.md) | Transition taxonomy: short, long, and mid-step · Standing to walking · Walking to running and back · Sprint acceleration · Braking and the balanced stop ([S13]) · Pivots, curved paths and side steps · Backward walking and incline changes · Step recovery after a push · Event-aware blending and inertialization · Mid-step changes |
| 21.7 procedural phase curves, CPGs, LIPM, SLIP, motion matching, PFNN, trajectory optimization: applicability, inputs, data, runtime cost, limits; fully procedural reference route; what needs data | [control-methods.md](21-locomotion/control-methods.md) | What the control method must produce · Method profiles · Comparison table · The reference route: phase curves + LIPM stepping + IK constraints · What cannot be reproduced without motion or training data |
| 21.8 integrated evaluator: path/terrain/body/supports/frame-time → pose + diagnostics; persistent state, step scheduling, checkpoints, seeded variation, constraint order, fractional time, cuts, loop endpoints, replay; never the last displayed pose | [deterministic-evaluation.md](21-locomotion/deterministic-evaluation.md) | Evaluator contract: inputs and outputs · Plan once, evaluate many: the state ledger · Step scheduling as a precomputed pure function · Fixed dynamics ticks and checkpoints · Seeded variation with frozen contacts ([S19]) · Fractional-time queries: poseAtTime · Cut handling and loop endpoints · Constraint iteration order per frame · Replay verification and diagnostics |
| 21.9 end-to-end idle→first step→walk→turn→stairs→run→decel→stop; timing/distances for both characters; frame tables, contact IDs, root/pelvis trajectories; moving-platform foot placement; adaptation to a new actor/route | [locomotion-study.md](21-locomotion/locomotion-study.md) | Route definition and the master schedule ([S17]) · Phase-by-phase derivations · Frame-indexed schedule with contact IDs · Root trajectory · Pelvis trajectory · The turn inside frames 180–240 ([S10]) · The stairs inside frames 240–321 ([S11]) · Run and stop inside frames 321–477 ([S13]) · Worked example: footfall on a moving platform ([S18]) · Adaptation: the same route for Bri |

## 6. Exclusions (per the brief) and deliberate non-goals

Excluded subjects — mentioned only where they define an interface or dependency:

- Detailed body mesh construction and deformation (interface to the 14–18 package; see
  interface §11).
- Face, speech, clothing, acting systems, broad action libraries.
- Props and hand contacts: covered only as full-body constraints (hand contact in
  [19 contacts](19-full-body-ik/contacts.md), palm offsets in the interface §5, hand channel
  in [21 whole-body-gait](21-locomotion/whole-body-gait.md)).

The original package supplied Markdown only. The [combined index](index.md) now links these chapters with [construction and rigging](index-human-14-18.md).

## 7. Worked-example ledger

[Sn.k] is an internal example label. Formulas and example inputs are in the linked topics. Where the earlier draft referenced an unavailable numerical file, this edition treats the numbers as illustrative. No separate numerical output is required to read the package.

| File | Example | Numbers |
| --- | --- | --- |
| [19 kinematic-chain](19-full-body-ik/kinematic-chain.md) | moving platform → local target, 1-frame prediction | [S7], [S7.1] |
| [19 limb-solvers](19-full-body-ik/limb-solvers.md) | arm two-bone (0.45 m), near-straight, soft-reach sweep, leg 0.80 m | [S4.1]–[S4.3] |
| [19 jacobian-solvers](19-full-body-ik/jacobian-solvers.md) | planar leg Jacobian, transpose vs DLS, σ analysis, straight leg | [S5] |
| [19 multi-effector-ik](19-full-body-ik/multi-effector-ik.md) | 3-coordinate null-space projection | [S6] |
| [19 contacts](19-full-body-ik/contacts.md) | heel anchor carried on the platform | [S7.1], [S8] |
| [19 balance-control](19-full-body-ik/balance-control.md) | ω₀, XCoM offsets, ankle/hip/step windows, capture steps | [S3] |
| [19 solver-study](19-full-body-ik/solver-study.md) | reach feasibility chain and escalation, Alex vs Bri | [S15.1], [S15.2] |
| [20 segment-mechanics](20-biomechanics/segment-mechanics.md) | mass-weighted COM tables for both characters; table swap | [S2], [S1] |
| [20 forces-and-weight](20-biomechanics/forces-and-weight.md) | impulse closure, friction demand, three stop routes | [S20], [S13] |
| [20 kinetic-chains](20-biomechanics/kinetic-chains.md) | chain channels at two cycle fractions, both speeds | [S9], [S16], [S19] |
| [20 trajectory-design](20-biomechanics/trajectory-design.md) | min-jerk profile tables; Hermite overshoot demo | [S12] |
| [20 movement-quality](20-biomechanics/movement-quality.md) | seeded variation reproduction | [S19] |
| [20 dynamic-recovery](20-biomechanics/dynamic-recovery.md) | push recovery, stop cascades, landing absorption | [S14], [S13], [S12] |
| [20 biomechanics-study](20-biomechanics/biomechanics-study.md) | two-speed comparison, frame tables, robotic baseline | [S16], [S13], [S14] |
| [21 gait-and-phase](21-locomotion/gait-and-phase.md) | walk/run timing at 24/30/60 fps for both characters, event ladders | [S9] |
| [21 trajectory-and-footsteps](21-locomotion/trajectory-and-footsteps.md) | 90° turn footfalls with headings | [S10] |
| [21 foot-roll-and-lock](21-locomotion/foot-roll-and-lock.md) | heel rise at 15°/30°/50°; platform planting | [S8], [S7.1] |
| [21 terrain-and-stairs](21-locomotion/terrain-and-stairs.md) | stair leg geometry, climb speed | [S11] |
| [21 whole-body-gait](21-locomotion/whole-body-gait.md) | pelvis profile, geometric drop vs excursion band | [S20], [S9] |
| [21 transitions](21-locomotion/transitions.md) | braking distances, walk↔run thresholds | [S13], [S12] |
| [21 control-methods](21-locomotion/control-methods.md) | LIPM stepping reference route | [S9], [S3] |
| [21 deterministic-evaluation](21-locomotion/deterministic-evaluation.md) | seeded variation samples, tick/replay semantics | [S19] |
| [21 locomotion-study](21-locomotion/locomotion-study.md) | end-to-end schedule both characters; platform footfall | [S17], [S18] |

## 8. Additions beyond the minimum plan

- `interface-human-19-21.md` §8 (joint-limit table) and §12 (number discipline) — required to
  make the two-skeleton promise enforceable without hard-coded values.
- Each guide's `index.md` includes an aliases/lookup table and minimal reading paths (brief
  item 2 requires lookup terms; the paths are additive).
- `diagnosis.md` files include a rejected-approaches table (brief item 4 asks that rejected or
  outdated approaches be marked clearly; the table concentrates them).
- The coverage file itself includes the worked-example ledger (§7) so reviewers can audit the
  numeric claims without opening every chapter.

## 9. Known limitations

1. Conversion from construction v1 is specified, not applied to those separate files. Actual axis conventions and marker placement must follow the available bind rig.
2. The §21.8–9 route implements a scoped flat-foot kinematic model, with optional support motion. Terrain sampling, articulated roll and strict task priorities are separate extensions. Continuous collision-free motion, dynamic balance and anatomical joint feasibility are not established.
3. Bibliographies provide leads. Body dimensions, thresholds, timing curves and amplitudes are examples. No population dataset, executable output, runtime measurement or external literature audit is bundled.
4. The mathematical revisions cover parent-relative transforms, current-error IK, priority projection, force sharing, inertia, heel articulation, leg reach, stance release, frame sampling and root speed integration.
