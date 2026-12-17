# Motion and contact

Letters A, B, and M identify the [supplied sources](architecture-and-validation.md#source-index). Page numbers refer to physical PDF pages.

## Timeline and channel ownership

- Plan anticipation, motion, contact, response, and settle. Give each beat an integer interval `[start, end)`. Use a sample at the loop duration for a seam check and exclude that duplicate endpoint from normal playback.
- Use `t = frame / fps`. Convert browser timestamps from milliseconds to seconds. Overwrite the affected channels from baseline state for each evaluation. Use a seeded function of frame, index, or stable IDs for variation.
- Stage supports, props and root pose, update world matrices, sample FK and blends, apply IK to the declared chains, orient locked endpoints, then update dependent effects and the camera. A later transform of a contact's parent chain invalidates the solve.
- For a simple Three.js clip, initialize the action, set a known loop and clamp policy, restore baseline, set `mixer.timeScale = 1`, and call `mixer.setTime(t)`. Scheduled starts, fades, warps, and loop counts carry state. Sample explicit blend weights at absolute time, or reconstruct state using fixed ticks. Verify backwards and shuffled seeks.
- Use rigid groups for mechanical linkages and stylized segments. Use `SkinnedMesh` for continuous deformation. Verify joint order, inverse bind pose, skin index bounds and normalized nonnegative weights. Use quaternion rotation tracks. Initialize morph attributes before first rendering and sample weights explicitly.

Sources: A pp. 54–56; B pp. 35–38, 55; M §§1–3, 9–10.

## Contacts and swing

Store the support ID, support-local point, attach/detach frames and orientation offset if needed. During a hold, compute `worldPoint = supportWorldMatrix(frame) * anchorLocal`. For a rigid support compose the support's world quaternion with the local offset. Convert the target into the solver space once. Apply support motion once if the root rides the same support. Keep support samplers independent of the last displayed frame.

For a swing between supports, sample position and velocity at lift and landing. Use cubic Hermite with duration `D` and phase `u`. The position weights are `2u³-3u²+1` and `-2u³+3u²`. The velocity weights are `(u³-2u²+u)D` and `(u³-u²)D`. Add lift `16H u²(1-u)²` along the up axis. Use analytic velocities or centered differences from a sampler valid on both sides of the boundary. Inspect the entire arc for clearance and overshoot.

Align a planted sole to terrain normal, projected heading, model bind axes and ankle-to-sole offset. Use an explicit prop-to-palm offset for a grip. A wheel requires a rolling relation. Inspect position and angle in support space during each active contact interval and express tolerances in scene units and radians.

Sources: M §§4, 7–8, 11.2 and Appendix A.

## Reach and movement

- For segment lengths `a,b`, target distance `d`, unit target direction `e` and projected pole `p`, the joint is `start + e*x + p*sqrt(max(0, a²-x²))` with `x = (a²-b²+d²)/(2d)`. Clamp distance to configured bend limits with a margin from singularity and report the clamp. Choose a bend pole that stays well conditioned throughout the shot.
- For two planted feet, intersect feasible pelvis heights before IK. If no interval exists, adjust body position, step timing or staging. Preserve limb lengths and planted anchors. For a longer chain, choose a verified solver appropriate to the rig.
- Drive gait phase by traveled distance. Stage explicit foot plants and weight transfer. Blend on compatible contacts. Add secondary motion only on channels that preserve locked endpoints.
- Review approach, first contact, hold, release and settle from side and front views and the intended camera. Check measured limb lengths, clamp flags, contact residuals and clearance, then judge weight and timing at playback speed.

M documents a legacy rigid rig tested against r160. Its imports name a separate package. Confirm actual local modules before using those APIs. Multi-contact, collision and skeletal extensions need independent implementation and testing.

Sources: M §§2, 5–6, 8–12 and Appendices A–B; A pp. 54–56.

## Author locomotion on real supports

1. Sample root trajectory and build a monotonic distance table in the locomotion plane. Derive gait phase from traveled distance divided by stride length. Shorten steps for sharp turns, starts and stops. Author lift/land frames explicitly and shift body weight toward the supporting leg before lifting the other.
2. Query the support at the proposed touchdown position and time. Record ID, transform, local anchor, normal and patch. Test heel, toe and sides of the sole against patch extents and allowed slope. Reject narrow or back-facing terrain. Check the swing volume for clearance and plan a different step if the ground, rig or choreography make the proposed shot infeasible.
3. In root-local solver space, estimate pelvis height from both legs' bend intervals. For each leg, let `r` be the horizontal separation between hip and ankle. Subtract `r²` from squared min/max reachable distances to form the vertical reach interval. Apply hip offsets and intersect all support constraints. If the interval is empty, restage the root, adjust timing, or move the proposed landing.
4. Use a stable pole throughout the movement. Aim local up along the normal and project heading onto the tangent plane, then apply the model's bind correction. Freeze support-local orientation during plant. Blend through heel strike and toe-off only according to the authored contact phase.
5. For hand grips, project the prop's local bind offset into world and then solving space after staging the prop. Hold the locked target at full weight, release deliberately, and preserve existing FK/leg data when driving a rig whose pose method resets channels. For multiple contacts, make priorities and infeasible combinations explicit.
6. Use the COM projection and support hull as a quasi-static diagnostic. Inspect dynamic or airborne motion with suitable physical assumptions and data. Time gaze, shoulders, settling, and secondary motion around clear action beats. Preserve joint/endpoint ownership when layering it.

The original guide includes surfaces moving beneath a foot, stationary planting, reach scheduling, a Y-up legacy rig with exact argument spaces, tested support-track helpers, and shot regression frame ranges. The optional helpers cover distance, contact orientation, support error and pelvis feasibility. Their harness references the legacy r160 rig and test workspace. Treat `querySupport`, skeletal adaptation and multi-contact proposals as integration designs.

Sources: [M §§2, 4–12 and Appendices A–B](sources/movement.md), [A pp. 54–57](sources/framework.pdf#page=54).

## Motion diagnostics that catch sliding

Capture endpoint, support/anchor IDs, phase, weight, target and actual endpoint, local anchor, support world matrix, and relevant orientations at every sampled frame. Compare cloned values. For a rigid support, compute `localResidual = inverse(supportWorldMatrix) * actualWorld − anchorLocal`. Check the absolute error and separately compute change in residual divided by elapsed time on consecutive planted frames for the same anchor. A fixed but incorrect offset gives near-zero slip and still fails the position check. Compute orientation error from `2 * acos(clamp(abs(qActual · qDesired), 0, 1))` for unit quaternions. Compare the visual sole/palm patch in addition to the mathematical joint point.

Check all frames numerically. Inspect critical transitions at higher sampling rates. As metre-scale starting points the guide uses 5 mm for hard-contact position, 2 cm/s for support-relative slip and 5° for orientation; tune these to the scene scale, rig and camera. Record max errors, range, axis and phase. Include unreachable inputs, overlapping contact events, singular support transforms and wrong anchors as failure fixtures. A numerical pass establishes measurable pose/contact properties. Review rendered timing, weight and silhouette from the actual shot camera as well as alternative views.

Sources: [M §11 and Appendix B](sources/movement.md#11-numeric-and-visual-acceptance), [A pp. 68–75](sources/framework.pdf#page=68).
