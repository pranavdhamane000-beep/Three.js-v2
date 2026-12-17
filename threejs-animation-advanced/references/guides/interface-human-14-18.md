[Construction index](index-human-14-18.md) · [Motion index](index-human-19-21.md) · [Archived v1](legacy-interface-v1.md)

# Construction interface for Guides 14 and 18

Use the [shared v2 specification](interface-human-19-21.md) for all five human guides. Both the mesh and the solver need the same joint centres, parent order, bind transforms and marker offsets.

| Stage | Read | Hand off |
| --- | --- | --- |
| Choose a body | [CharacterSpec inputs](interface-human-19-21.md#5-characterspec-json-safe) and [example builder](motion-integration.md#example-builder) | One expanded spec per body. Alex and Bri illustrate two proportions. Supply actual measurements for a custom character. |
| Construct the surface | [Dimensions and joints](construction-revisions.md#dimensions-and-joints) and [hand and foot geometry](construction-revisions.md#hand-direction-and-digit-openings) | Mesh in bind space, region tags and the correspondence between logical and render vertices. |
| Bind the mesh | [Local frames](interface-human-19-21.md#3-bone-local-frames) and [binding](18-rigging-deformation/threejs-binding.md) | Ordered bones, inverse binds and normalized weights indexed against that order. Preserve the id-to-index map. |
| Place contacts | [Surface markers](construction-revisions.md#contact-placement) and [support records](interface-human-19-21.md#7-contacts-and-supports) | Carrier-local heel, ball, toe and palm markers. The motion stage records support-local anchors at acquisition. |
| Apply a pose | [PoseSample](interface-human-19-21.md#6-posesample-json-safe) and [deformation](construction-revisions.md#deformation-and-evidence) | Apply rootWorld once, compose each rest rotation with its delta and add permitted translation offsets to rest. Derive corrective weights from this pose. |

## Using the original studies

The v1 listings use keyed joints and measurement objects. Follow the [field mapping](construction-integration.md) to interpret them. The old A and B bodies have different masses and geometry from Alex and Bri. Their [recorded defects](coverage-human-14-18.md#7-unresolved-items) remain relevant when adapting the old mesh.
