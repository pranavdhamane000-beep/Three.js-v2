[Construction interface](interface-human-14-18.md) · [Shared v2 schema](interface-human-19-21.md) · [Example builder](motion-integration.md#example-builder)

# Importing legacy construction data

The [v1 interface](legacy-interface-v1.md) records the original construction format. It names −X as L. In a right-handed world with up +Y and forward +Z, up × forward gives +X for anatomical left. Inspect rest landmarks and **choose the map once**. For the documented older build relabel L ↔ R consistently on import, including parents, landmarks, marker names, anatomical limits and effector references. Invert the same ID map on export to the unchanged rig. Do not mirror positions, swap skin indices, reorder bind matrices or use negative bone scales. Already-corrected rigs use identity. For asymmetrical rigs preserve physical side-specific data with each bone and review the intended handed action separately.

| Older field | Motion field | Conversion |
|---|---|---|
| version 1, height, measurements[name].value | specVersion, measurements.heightM and named scalars | Check units, retain original metadata and source IDs. Use joint-centre distances for segment lengths. If supplied, map top-level massKg to measurements.massKg. The minimal v1 excerpt omits mass. Obtain it before computing forces. |
| joints[id] | joints array | Traverse parents first. Copy localTranslation and localRotation into restTranslation and restQuaternion. Preserve the original basis. |
| contacts[id].parentJoint, anchor | markers[id].joint, offset | Already carrier-local. Do not treat as a design-space vector. If the toe is rigidly carried by foot, keep that parent or explicitly rebind at rest. |
| joint limits | limitsRad | Keep the old elliptical swing cone and twist restriction as an additional feasibility check. Independent axis intervals cannot exactly encode it. |
| rootWorld.translation, rotation, scale | rootWorld.position, quaternion | Copy xyzw, normalize, require unit scale. |
| joints[id].rotation | jointRotations[id] | Both use rest deltas, identity if missing. Only transfer directly on the same rig with the same axes. |
| joints[id].translation | jointTranslations[id] | Motion stores offsets from rest. Subtract rest on import only if the source uses absolute local translations. |
| activeContacts | contacts | Legacy effector names the marker, use its parent as carrier. Map support, anchorInSupportSpace and orientationOffset. Preserve the half-open interval. |
| time, residuals | timeSec, residuals | Keep drift, reach and limit errors separate, with units. Missing errors are unknown, never assumed zero. |

A motion delta authored in a different local basis needs retargeting. For a basis-only change with source and destination world bind orientations A and B use C = B⁻¹A, then deltaDestination = C deltaSource C⁻¹. With different lengths or joint centers, solve the targets again. A three-joint excerpt is not a full rig. The 78 kg and 58 kg construction examples and the 70 kg and 55 kg examples here are different subjects. Never replace a supplied body with one of these illustrations. The [construction revisions](construction-revisions.md) cover distal geometry and surface markers. Original build diagnostics do not describe the revised design.

## Interchange rules for both packages

Identify a character by id and bind data. The shared examples are alex (70 kg, seed 19427) and bri (55 kg, seed 77130). Keep the two historical subjects under separate IDs such as construction-a and construction-b. Matching stature alone cannot identify a skeleton.

1. Expand the example input once. Pass the resulting CharacterSpec to construction and motion unchanged. Index joints by id for lookup and preserve the ordered list for binding. For imported rigs keep the actual rest transforms and a separate mapping to skin indices. Supply missing limits and measurements explicitly before solving. The example evaluator assumes the documented bind axes and hinges.
2. For legacy data whose physical left has the suffix R, exchange the final .L and .R simultaneously in every keyed table and reference. For example, heel.R on foot.R becomes heel.L on foot.L. Maintain an inverse lookup for export. A v2 object already uses +X for left. Reject an ambiguous label map.
3. Require a declared frame rate and sample origin. At a zero origin a frame sample has timeSec = frame / fps. Preserve fractional sample time separately from its containing frame. Apply rootWorld once. Set local translation to rest plus the declared delta and local rotation to normalized rest times delta. On return to v1 restore time, unit scale, the original translation convention and source IDs. Preserve any extra metadata outside the pose.
4. For a rigid support S and carrier J, capture anchor = inverse(S) × J × offset using homogeneous points, and orientationOffset = inverse(qS) × qJ for a locked orientation. During stance target S(t) × anchor. On export use marker as the v1 effector and restore support and anchorInSupportSpace. Keep startFrame inclusive and endFrame exclusive. A change of carrier requires a fresh orientation offset and a new contact interval.
5. A legacy toe on the foot stays rigid unless explicitly converted. To attach it to an articulated toe, transform the old offset by inverse(toeBindWorld) × footBindWorld, set the new carrier to toe and retain the old binding for export. The hinge and tip are distinct points. This preserves rest placement only. Recompute contact targets for articulated motion.
