[Index](index-human-14-18.md) · [Shared inputs](interface-human-14-18.md) · [Example builder](motion-integration.md#example-builder) · [Rig conversion](construction-integration.md)

# Building the revised body

These instructions replace the corresponding v1 steps. The changes are design corrections. The audit describes the old geometry only.

## Dimensions and joints

Use the expanded joint hierarchy for centres. For each side the ankle height equals ankleToSoleM, the knee adds shankM and the hip adds thighM. Fit torso stations between the resulting pelvis and shoulderHeightM. Place the crown at heightM and fit the skull profile to the available span above the head joint. A nominal head length may disagree with that span. Record the discrepancy. For a custom proportion edit, scale the intended segment lengths before deriving centres, then recompute all dependent offsets and binds. If fixed height and requested lengths leave no torso space, return the conflict. Preserve girths and shape assumptions as separate inputs. Neither example determines a complete skin from mass and stature alone.

## Hand direction and digit openings

Use the hand's world bind rotation to transform local +Y into a unit distal vector d. The example rest pose gives world −Y on both sides. The palm normal is local +X on L and −X on R. Project the thumb-side landmark onto the plane perpendicular to d to establish the radial edge. In the example pose the thumbs point forward. Reuse the wrist rim as station zero. Avoid a duplicate ring at the wrist.

For a chosen wrist-to-knuckle distance K, place each palm section at wrist + t K d for increasing t in (0,1]. Use the measured knuckle position when available. As an illustrative fallback take K = 0.55 handLengthM. The middle ray then has 0.45 handLengthM left, including its cap. The palm contact fraction defines a separate point. For a digit of length L with a cap depth c in (0,L), use the following replacement for the old tube and pole distances.

```js
const axis = vnorm(distal);
const section = t => vadd(base, vscale(axis, t * (L - c)));
const centres = [0.34, 0.66, 1].map(section);
const tip = vadd(base, vscale(axis, L));
```

Use a separate thumb socket on the radial wall below the ridge. Direct its axis toward the thumb-tip landmark. Do not reuse the index ray's tag or length. A rigid hand still cannot form a fist.

Replace the terminal pole and circumferential window loop with a gridded distal cap. For N rays, use 4N+1 cells across and three cells deep. Match the outer perimeter to the terminal ring by resampling before stitching. In the middle row omit cells 1+4i through 3+4i inclusive for i from 0 to N−1. Each opening has eight boundary edges with one intact cell between openings. Bridge each ordered boundary to an eight-vertex tube, with opposite edge traversal on shared edges. Keep the web faces. Fit radii to the opening and adjacent spacing. Use four openings in thumb-to-little order for fingers and five in medial-to-lateral order for toes. The toe box faces +Z, with the big toe toward the midline. Use footHalfWidthM as a radius. Set the sole at y = 0 and constrain each section's downward extent to its height above the sole. Place the longest toe tip at footLengthM − heelBackM forward of the ankle.

## Contact placement

The shared builder provides planning points. For a fitted skin, tag heel pad, metatarsal pad, toe tip and palmar patch separately. Select a point on a triangle within the intended patch using the closest surface point to the design target. Keep the triangle indices and barycentric weights for skin tracking. Missing patches require explicit authoring. A nearest vertex anywhere on the mesh can select the wrong digit.

For rest vertices a,b,c in world coordinates and nonnegative weights summing to one, set p = u a + v b + w c. Store offset = inverse(carrierBindWorld) × p as a point. Transform the outward normal by the inverse bind rotation and normalize. Heel and ball use foot, toe tip uses toe, palm uses hand. Keep the planning markers intact for the shared examples. For a fitted variant give the spec a distinct id and supply the revised markers to all consumers. A planner that assumes a flat sole must use the fitted sole plane and hinge distances. Capture the support anchor only when contact begins.

At runtime the same weights on deformed triangle vertices describe the skin point. Its distance from the rigid marker measures skin displacement. The distance from the rigid marker to the support target measures solver error. Report these separately. Historical nearest-vertex gaps cannot establish either quantity.

## Deformation and evidence

Restrict initial influences by region and adjacency. Across the hip blend pelvis and the same-side thigh using smoothstep over signed distance along the thigh, with the transition spanning the joint. At the knee blend thigh and shin similarly. Preserve a rigid interior away from each transition. Prune to four nonnegative influences and renormalize. Resolve zero totals from the assigned region's carrier. Use separate left and right hip-flexion correctives for crease compression and lost buttock volume, with an additional bilateral corrective only for residual error. Apply bind-space deltas before skinning. A single rigid shin ring cannot measure knee deformation. Use a band spanning both sides of the bend.

The earlier foldovers, intersections, volume loss and contact gaps remain historical findings. No revised mesh, new measurements or visual acceptance results accompany this edition.
