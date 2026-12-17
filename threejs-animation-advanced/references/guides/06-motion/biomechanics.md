[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Body proportions, joint ranges and balance

**Guide 06** · Corrected PDF 24–25 · Original pages 30–32 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[06 · locomotion](locomotion.md) · [06 · IK](ik.md) · [06 · door](door.md) · [06 · skinning](skinning.md)

---

## 10   Biomechanics of the Human Figure

### 10.1  A. Purpose and honesty of the approximation

Animation does not need anatomy to be exact; it needs anatomy to be consistent and readable. This chapter fixes segment proportions, joint axes and range-of-motion limits that the locomotion engine (C11), the reach/grasp example (C13-C14) and the facial system (C12) all share. Every number here is a population average from anthropometry or clinical norms, expressed as a fraction of standing height H where possible, and every constraint is an animation approximation of a far more complex joint - the simplifications are listed in D so no one mistakes them for physiology.

### 10.2  B. Segment proportions (Drillis and Contini)

The classic segment-length table \[11\] expresses each segment as a fraction of standing height H. It was measured on adult men; women and children shift fractions a few percent (labelled assumption when reused blindly). Worked at H = 1.75 m:

| Segment / landmark | Fraction | Metres | Note |
| --- | --- | --- | --- |
| Standing height H | 1.000 | 1.750 | reference |
| Eye height | 0.936 | 1.638 | gaze channel origin (C12) |
| Shoulder height | 0.818 | 1.4315 | shoulder joint row |
| Hip (greater trochanter) | 0.530 | 0.9275 | root motion origin |
| Knee height (joint line) | 0.285 | 0.4988 |  |
| Ankle height | 0.039 | 0.0683 | foot clearance base |
| Thigh length (hip-knee) | 0.245 | 0.4287 | L1 for leg IK |
| Shank length (knee-ankle) | 0.246 | 0.4305 | L2 for leg IK |
| Foot length | 0.152 | 0.2660 | heel-toe span |
| Upper arm length | 0.186 | 0.3255 | L1 for arm IK |
| Forearm length | 0.146 | 0.2555 | L2 for arm IK |
| Hand length | 0.108 | 0.1890 | wrist to fingertip |
| Head height | 0.130 | 0.2275 | proportional skull box |

Table 10-1. Body segment lengths as fractions of height H \[11\], worked at H = 1.75 m.

Derived reach: overhead fingertip reach = shoulder + upper arm + forearm + hand = (0.818 + 0.186 + 0.146 + 0.108) H = 1.258H = 2.20 m at H = 1.75 - useful as an upper bound; comfortable functional reach is roughly 60

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 25 -->

#### Original Guide Page 31

percent of the radial envelope from the shoulder, and comfortable one-hand handle height for pulling is near elbow height 0.630H = 1.10 m (the door handle in C14 sits at 1.02-1.05 m, within arm's easy reach of the standing figure). Mass fractions (for momentum feel, not simulation): trunk about half of body mass, thigh about 10 percent each - the reason pelvis motion dominates the visual read of gait.

### 10.3  C. Joint axes and functional ranges

Functional joint classes: hinge (elbow flexion, knee, ankle, finger IP joints) - one axis, one candidate for the analytic solver; ball (shoulder, hip) - three-axis, limited by a swing cone around a neutral direction; pivot (forearm pronation-supination about its long axis, neck yaw) - twist channels. Clinical normative values (conventional reference angles, not population averages \[13\]):

| Joint motion | Clinical norm | Animation limit (this volume) | Rationale |
| --- | --- | --- | --- |
| Shoulder flexion | 0-180 deg | stop at 170 deg | full elevation reads hypermobile on stylized rigs |
| Shoulder abduction | 0-180 deg | 160-170 deg | scapular contribution simplified away |
| Elbow flexion | 0-140/150 deg | 145 deg | avoid bone-crush at full flexion |
| Hip flexion | 0-120 deg | 110 deg | keeps pelvis corrections plausible |
| Knee flexion | 0-135 deg | 130 deg | heel-to-buttock contact never shown |
| Ankle dorsi / plantar | about 20 / 50 deg | plus/minus 25 deg | exaggerated plantar flexion reads broken |
| Forearm pron/sup | about 80 deg each | 70 deg each | twist spread across elbow + wrist |
| Lumbar flexion | about 40-60 deg | 30 deg bend | spine = 3 bend nodes, not 5 vertebrae |

Table 10-2. Range-of-motion norms \[13\] and the animation limit actually enforced.

Coordination notes that matter visually. The spine does not bend alone: lumbar bend is accompanied by pelvis tilt (anterior/posterior), and cervical extension participates in look-up. The scapula glides on the rib cage - rotating the arm above 90 deg without a scapula/shoulder-girdle nudge is the classic "arm from the socket" error; the cheap fix is clavicle/shoulder-girdle elevation of 5-10 deg per 30 deg of arm elevation above horizontal (assumption: staged approximation of scapulohumeral rhythm). Wrist articulation: flexion/extension about 70/70 deg, deviation 25/35 deg - enough to sell "grasp" with a simple two-joint hand. Fingers curl in a fixed metacarpal-to-fingertip ratio (roughly 0.5 / 0.35 / 0.2 of total curl per joint, assumption) which makes procedural grasps trivial (C13.3).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 26 -->

#### Original Guide Page 32

### 10.4  D. Balance and the listed simplifications

Standing and walking balance reads correctly when the whole-body centre of mass stays within the base of support; during reaches, the cheapest correct cue is counter-motion: pelvis and trunk shift opposite the reaching arm, and one foot may step (C14.7 does exactly this for the heavy door). Simplifications to keep in mind: joint axes are fixed (real axes migrate with pose); segments are rigid capsules (no muscle bulge); ROM is symmetric left/right (real bodies are not); limits are hard clamps (real limits are soft, tissue-braked); the foot is one rigid segment plus a toe hinge (no arch dynamics); variability across humans is several percent on every fraction in Table 10-1, so stylized characters may scale whole tables uniformly (child = 0.7H with larger head fraction 0.16H, assumption).

### 10.5  E-F. Checks and extraction

Checks: every bone length in the rig table traces to Table 10-1 (V5.4 bind sanity extends to proportions); solved poses clamp to Table 10-2's animation column; reach targets beyond 1.25H are rejected at authoring time. Signatures: proportions(H) -&gt; segment table; clampPose(pose, limits) -&gt; pose. Sources: \[11\], \[13\], C10 cross-references to C11-C14.
