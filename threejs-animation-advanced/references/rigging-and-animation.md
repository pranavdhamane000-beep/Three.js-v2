# Rigging and animation

For endpoint constraints and movement staging, see [Motion and contact](motion.md). This guide covers skeletal bindings, track authoring and compatibility with the shared timeline.

## Choose a rig representation

| Representation | Use when | Preserve |
|---|---|---|
| Grouped rigid segments | Hinge mechanisms, low-poly robots or rigid stylization | Parent spaces, joint axes, segment length and contact offset |
| SkinnedMesh and Skeleton | A continuous surface must bend with a hierarchy | Bone order and inverses, mesh bind transform, skin indices/weights and pose axes |
| Morph attributes | Face poses, squash or controlled shape changes share topology | Stable vertex order, relative/absolute mode, matching layout and tested bounds |

For a procedural skeleton, define bone IDs and rest hierarchy before binding. Update world matrices and capture the correct bind state for the chosen mesh/skeleton spaces. Use bounded nonnegative weights for each vertex. Normalize to one and handle an unweighted region explicitly. Distance-based weights are a starting heuristic for simple isolated limbs. Test adversarial vertices near adjacent joints and replace weights with authored regions or a better method where needed. Write solved bone transforms in parent space using the bind axis rather than treating world quaternions as locals.

For morphs, build position morph data before first render. Relative morph targets store deltas and absolute targets store the target values in mesh space. Preserve vertex correspondence and matching counts. Add normal morphs where needed and verify bounds, surface shading and the intended influence values. Find B's complete build/bind and morph examples with both layout and interpolation tests on the linked pages.

Sources: [A pp. 40–42, 54–56](sources/framework.pdf#page=54); [B pp. 35–38](sources/supplement.pdf#page=35).

## Tracks, blends and inverse kinematics

- Use typed Three.js keyframe tracks and explicit bindings. Keep time in seconds, monotonic and finite. Match stride and key value lengths and ensure nonzero finite quaternion keys. Choose interpolation by type, and handle quaternion continuity by equivalent hemisphere alignment when needed. Verify every track path on the target hierarchy.
- For seekable authored transitions, sample absolute track poses and explicit blend weights. For native actions with scheduled transitions, restore/recreate the mixer and replay fixed scheduled ticks from a known state or checkpoint. Setting mixer time alone does not recreate fades, action flags and blend state. For an initialized single action at its expected scale, set `mixer.timeScale = 1` before `mixer.setTime(frame / fps)`.
- Assign ownership per channel. Drive root, support and base animation, resolve transforms, solve chains and apply the endpoint orientations, then add only secondary motions that preserve constrained panels or limbs. Apply a fresh solve when an additive layer moves the shoulder or pelvis that serves a locked endpoint.
- Start with analytic two-bone IK where appropriate. Use official CCDIKSolver when its tested input/output contract matches the bone hierarchy. For a longer chain, use an explicit solver such as FABRIK only if needed and enforce stable reach limits, minimum/maximum distance, and a deterministic pole/twist policy. Record unclamped, clamped and infeasible outcomes and preserve chain lengths.
- For retargeting, map semantic IDs and bind-relative rotations between source and target frames. Recompute dimensions, axes, end offsets and leg reach. Scale unconstrained authored motion only as appropriate for the target rig; fixed world contacts stay in world. After the transfer, re-solve and validate. Changes in limb topology call for a new contact plan.

Sources: [A pp. 54–57](sources/framework.pdf#page=54); [B pp. 35–38 and 55](sources/supplement.pdf#page=35); [M §§3–10](sources/movement.md).

## Acceptance

Test a rest pose, one changed bone, a two-bone stretch/reach boundary, and a morph midpoint. Compare tracked properties over forward, reverse, repeated and shuffled seeks. Verify skin weight sum, bone index range, joint lengths, valid matrices, frame-boundary and loop continuity, and end-effector error. Test a single clip separately from a crossfade. Retarget a second rig with different proportions before treating a rig adapter as generalized.

Sources: [A pp. 68–75](sources/framework.pdf#page=68); [B pp. 38 and 53–57](sources/supplement.pdf#page=53); [M §§11–12 and Appendix B](sources/movement.md#11-numeric-and-visual-acceptance).
