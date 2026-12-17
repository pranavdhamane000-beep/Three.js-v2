[Package index](../index-human-19-21.md) · [Guide 20: Biomechanics](index.md)

# Guide 20 — Diagnosis: biomechanics-looking failures and their fixes

**Guide 20 · File `diagnosis.md`**

General troubleshooting guidance for movement that is *kinematically* valid but reads wrong
physically. Each row names the symptom, the most likely cause in this package's architecture,
the recommended correction, and what else to check before moving on. Corrected advice also
lives at the point of use in the topic files; this table is the lookup index. Approaches
explicitly rejected by this guide are listed at the end and marked as such wherever the topics
touch them.

## Symptom table

| Symptom | Likely cause | Recommended correction | Also check |
| --- | --- | --- | --- |
| Motion starts or stops abruptly | C0-only seams: curves butted together without endpoint velocity/acceleration conditions | Use the min-jerk quintic for rest-to-rest, or carry velocity/acceleration across seams with quintic Hermite ([trajectory-design.md](trajectory-design.md)) | Transition durations too short (peaks scale `1/T³`); contact window boundaries |
| Character floats / weightless idle | COM never moves: no sway, no breathing, no micro weight shifts; sometimes COM height computed but never *used* | Add the idle channel set of [movement-quality.md](movement-quality.md) (sway 0.010 m, breath 4 s/6 mm, shifts every 20–30 s) | Standing COM fraction outside 0.55–0.58 ([S2.1]/[S2.2]) — fix the mass table first |
| Ice-skatey stop or turn | Authored deceleration exceeds available friction, or CoP never migrates | Recompute `μ_req = a/g` and compare with the floor's `μ` ([S13.1]); lengthen the braking window or schedule recovery steps ([dynamic-recovery.md](dynamic-recovery.md)) | Turn footfall geometry vs yaw rate ([S10.1]); sole material data |
| Arms look dead | Arm swing amplitude zero, or arm channels were per-bone oscillators that got deleted without a replacement | Drive `armPitch = ±A_a·sin 2πφ` from the one phase clock with the [S16.1]/[S16.2] amplitudes ([kinetic-chains.md](kinetic-chains.md)) | ±15% seeded `armswing` scale ([S19.2]) present; chest counter-rotation alive (arms amplify it) |
| Head glued or bobbing | `headGain` at 0 (locked) or 1.0 (perfect cancellation = dead); or neck omitted from the chain evaluation | Use the 0.8 partial-compensation default so a ±1.6–2.4° residual remains ([kinetic-chains.md](kinetic-chains.md), [Pozzo1990](sources.md#pozzo1990)) | Pelvis bob routed through the neck unfiltered; gaze target validity |
| Marching / stomping walk | Raw geometric double-support drop (0.0751 m, [S20.1]) authored as the pelvis bob | Author the smoothed 0.020–0.035 m excursion ([S20.4], [S16]) and let yaw/list/knee "determinants" absorb the rest ([kinetic-chains.md](kinetic-chains.md)) | Stance knee loading response present ([S20.2]); pelvis two-bob clock (one bob per *step*, not per cycle) |
| Moonwalk / gliding | Cadence scaled alone, or root advanced while stance feet are not locked to the contact anchors | Grow step *and* cadence together ([S16] rows); enforce contact anchors from the contact manager ([../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md)) | One-writer channel ownership ([../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md)) |
| Settling never stops (jitter) | Explicit-Euler follower unstable (`ω·dt ≳ 0.3`), or damping integrated per render frame instead of fixed ticks | Integrate at the 1/120 s tick convention (interface §9); keep ζ ≥ 0.9 for posture channels ([trajectory-design.md](trajectory-design.md)) | Overshoot formula `exp(−ζπ/√(1−ζ²))` for the current ζ; per-channel settle order |
| Variation breaks a locked contact | Variation sampled per frame, or the channel→effector freeze rule missing | Sample per step/cycle index and freeze `stride` under `foot.*` contacts and `armswing` under `hand.*` contacts ([S19]; [movement-quality.md](movement-quality.md)) | Re-seed on the next step index after release (no retroactive motion); bounds clamp ±3%/±15% |
| Landing hits like a rock | Absorption window too short; quoted force peaks without the COM travel | Enforce the `v·T/2` COM drop inside the pose plan ([S12.5]: 0.1820 m in 0.15 s); lengthen `T` — peaks fall with `1/T` | Knee flexion reserve actually available (interface §8 limits); [S4.3] soft-reach rows |
| First step looks like a fall — or like a glide | Weight-shift anticipation missing (character accelerates with no CoM shift), or shift exaggerated into a lurch | Schedule the 0.10 m / 0.50 s weight shift ([S12.2]) before swing travel, inside the [S17.1] frames 36–60 window | XCoM at 0.40 m/s = 0.1273 m stays inside the ankle window ([S3.1], [S3.3]) |
| COM/balance thresholds misfire per character | ω₀ or capture rows borrowed from the other character (or from a default 1.0 m leg) | Re-derive `ω₀ = √(g/z_com)` from the moving character's spec ([S3.1] vs [S3.2]: 3.1421 vs 3.2758 rad/s) | Segment table locked to one system ([segment-mechanics.md](segment-mechanics.md)) |
| Everything at the right timing but still mechanical | Channel amplitudes fetched without their clock, or the robotic baseline's five choices still active | Run the baseline audit table ([biomechanics-study.md](biomechanics-study.md)) and restore the [S16] amplitude set with its own cycle timing | Arm/leg antiphase; DS fraction scaled with speed (28% → 20%) |
| Double support reads 50/50 forever | Load-transfer ramp missing: CoP/weight split never authored | Ramp the split with the weight-shift curve ([trajectory-design.md](trajectory-design.md)); CoP migrates heel→ball→toe per [S8.1] | Cycle impulse closure `∫Fz dt = M g T_c` ([S20.3]) still satisfied |
| Recovery step placed but body keeps drifting | Capture margin omitted, or residual braking after the step skipped | Place at `v/ω₀ + 0.05` and brake the remainder at 0.7 g ([S14.2]: 0.0728 m after a dv = 1.0 push) | Slack test measured from the stance foot, not the swing foot ([biomechanics-study.md](biomechanics-study.md)) |
| Knees snap straight at reach/land/step end | Endpoints authored at full extension with no soft-limit margin | Keep the soft-reach margin ([S4.3] rows) and a knee-flexion reserve during weight acceptance | Joint limits of interface §8; pelvis-height correction instead of leg stretch |

## Rejected and outdated approaches (do not re-introduce)

- **Per-bone oscillators** (each bone `A·sin(ωt + φ)` with hand-tuned frequencies): channels
  drift out of phase after any speed change and double support never repeats — unfixable by
  tuning because the channels are independent by construction ([kinetic-chains.md](kinetic-chains.md)
  marks this rejected; drive everything from one phase clock).
- **Flat vertical reaction**. With 62% duty per side the symmetric stance mean is 0.8065 BW. A flat 1 BW per foot over stance oversupplies impulse by 24%.

- **Deriving forces, CoP, muscle effort or load split from a pose/trajectory**: statically
  indeterminate — the nine-item cannot-infer list of [forces-and-weight.md](forces-and-weight.md)
  is the standing answer; author the force side explicitly when needed.
- **Freezing feet (or any contact) to hide jitter**: kills natural roll and reads as stuck
  tape; fix the variation freeze rule or the solver residuals instead
  ([../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md)).
- **Treating min-jerk acceleration as a muscular capability**: it is a curve family
  [FlashHogan1985](sources.md#flashhogan1985); audit its peaks against friction/strength via
  [forces-and-weight.md](forces-and-weight.md) before animating.
- **Treating group-average literature values as per-character laws**: the *typical* rows
  ([S16] arm swing/excursion/GRF, [S20.4]) are ranges attributed in
  [sources.md](sources.md); re-derive per `CharacterSpec` everywhere else.
- **Using the raw geometric pelvis drop or straight-leg double support as a pose target**:
  produces the march artifact (row above); the determinants exist to remove it ([Winter2009](sources.md#winter2009)).

## Failure families and where they originate

Most biomechanics-looking failures fall into four families, and the family determines where
to fix them — fixing downstream symptoms while the upstream number is wrong wastes tuning
effort:

| Family | Owning file | First check | Typical downstream victims |
| --- | --- | --- | --- |
| mass/COM parameters | [segment-mechanics.md](segment-mechanics.md) | COM fraction in 0.55–0.58? ([S2.1]/[S2.2]) | every threshold in [dynamic-recovery.md](dynamic-recovery.md); all weight cues |
| force plausibility | [forces-and-weight.md](forces-and-weight.md) | impulse closure and `μ_req` satisfied? | stops, landings, load transfer; baseline audit numbers |
| chain coupling | [kinetic-chains.md](kinetic-chains.md) | one phase clock driving all channels? | arms, head, pelvis, speed cues |
| quality/variation | [movement-quality.md](movement-quality.md) | seeded, bounded, frozen under contacts? | idle life, settle, fatigue; contact stability |

## Worked diagnosis examples

Two short examples showing the table in use with real numbers, since most rows above are
verifiable in seconds:

**"The stop looks like a brake press."** Audit the authored deceleration: Alex from 1.40 m/s
stopping in 2 frames implies `a = 1.40/(2/30) = 21.0 m/s² = 2.14 g`, i.e. `μ_req = 2.14` —
far past the 0.5–0.7 g stops the package treats as standard ([S13.1]). Correction: lengthen
the window to 0.2854 s (0.1998 m at 0.5 g, computed) or split brake-then-step
([dynamic-recovery.md](dynamic-recovery.md)). Re-check by re-running the audit; the symptom
row is "ice-skatey stop or turn".

**"The idle floats."** First check the mass table (family 1): standing COM must come out at
0.9936 m / 0.5678 of stature for Alex ([S2.1]). If it does, the failure is family 4: the idle
channel set (sway, breathing, micro shifts) is missing — the COM is *correct but static*,
which no mass-table fix will cure ([movement-quality.md](movement-quality.md), row "character
floats / weightless idle").

## How to use this table

Work from the visible symptom, apply the correction at its owning stage, and re-derive the
affected numbers with the formulas in the [linked topics](../coverage-human-19-21.md). If two symptoms co-occur,

fix the mass/COM table first ([segment-mechanics.md](segment-mechanics.md)), then the channel
drivers ([kinetic-chains.md](kinetic-chains.md)), then quality layers
([movement-quality.md](movement-quality.md)) — in that order, because every later stage
consumes the earlier ones' numbers. Solver-side failures that survive this table belong to
[../19-full-body-ik/diagnosis.md](../19-full-body-ik/diagnosis.md); planner-side failures to
[../21-locomotion/diagnosis.md](../21-locomotion/diagnosis.md).
