# Visual production recipes

Use [Rendering and capture](rendering-and-capture.md) to establish the backend, camera, color pipeline and output. The original visual guide includes version- and backend-specific examples. Adapt the relevant recipe to the same animation evaluator and resource owner.

## Art direction and production settings

- Start with readable values and a warm key or cool fill as the shot calls for. Use a procedural environment and prefiltering for PBR. Keep the prefiltered output alive while materials share it. Fit a directional shadow camera to camera-visible casters and receivers before raising map resolution. Estimate shadow texel width from world-space span divided by map width; tune depth and normal bias separately.
- Compare tone curves on saturated highlights and dark detail. Neutral can retain product colors; ACES can desaturate bright colors. AgX is another option for mixed high-range material. Use the project's renderer support and grade with an actual test frame. Choose one final tone/output owner.
- Apply AO to contact scale, with optional discrete bands for toon shading. Disable temporal accumulation for independently seekable frames unless it is explicitly reset and replayed. Use restrained bloom, lens depth of field where focus is planned, and a compatible AA pass. A full-resolution AO pass or supersampled frame needs a measured budget. C includes third-party composers and frame settings as optional source comparisons.

Sources: [C pp. 3–5 and 13–16](sources/visual-gpu.pdf#page=3); [A pp. 51–53](sources/framework.pdf#page=51).

## Outlines, normal/depth edges and hatching

| Technique | Implementation contract | Acceptance |
|---|---|---|
| Crease lines | Extract edges from supported geometry; attach to the correct transform and keep selections stable | Distinguish modeled edges and camera silhouettes |
| Clip-space hull | Extrude back-facing geometry in projected normal direction. Use drawing-buffer dimensions, requested pixel width and clip W to convert to an offset | Check near/far distance, portrait/landscape, occlusion, hard edges and resize |
| Deforming hull | Share geometry ownership, copy the necessary skin, morph and instance state, and sample both in the same frame. Set per-draw uniforms where required | Test rigid, bones, morph normals and instances independently |
| Screen-space edge | Render registered depth/normal buffers using matching camera, geometry and pose. Apply an edge threshold after correct depth reconstruction and normal comparison | Check foreground occlusion, depth units, background masking, DPR, resize and AA |
| Hatching and rim | Filter lines analytically with derivatives (e.g. smoothstep around phase width); choose screen- or surface-space deliberately. Build controlled bands from configured light or luminance. | Check temporal shimmer, pattern sliding, dark-material false positives and back-face handling |

Specify whether the outline pass is part of legacy WebGL or a verified node adapter. Check prepass materials for alpha-tested, transparent and deformed objects, and dispose target/pass-owned resources. Full GLSL and integration examples are in [C pp. 6–9 and 19–23](sources/visual-gpu.pdf#page=19) and [the visual recipe attachment](sources/embedded/visual-gpu/visual-recipes.mjs.txt). Use [C p. 30](sources/visual-gpu.pdf#page=30) for the implementation/backend boundaries.

## GPU verification and recovery

1. Record browser/build, actual renderer/backend and adapter, OS/driver, laptop GPU preference, output size/DPR and flags. Treat an adapter probe on a temporary canvas as a capability check. Confirm the actual scene renderer and draw a known frame. Distinguish software, hardware and unknown.
2. Reduce render target size, samples, shadow maps or pass count when a memory budget is exceeded. At 2× output scale, pixel cost is four times 1×. An RGBA16F attachment uses 8 bytes/pixel and a depth32 attachment uses 4 bytes/pixel before alignment and implementation overhead. Add buffers for AA, resolves, ping-pong, shadows and driver staging.
3. For black frames, inspect pass ordering, target ownership, alpha, drawing-buffer lifetime, context state and completion. If a context or device is lost, stop the affected output and rebuild from scene data or a verified checkpoint. Label software-only diagnostics separately from real hardware acceptance.

Sources: [C pp. 11–14 and 30–31](sources/visual-gpu.pdf#page=11); [A pp. 62–67](sources/framework.pdf#page=62).

## PNG capture, queue and finishing

- Pin fps, frame count, camera/output dimensions, backend, seeds, exact dependencies, alpha and color output. Disable UI in offline capture. Use one integer-frame evaluator. Await final rendering/readback and serialize that frame before changing shared scene state.
- For canvas capture, verify drawing-buffer lifetime around `toBlob`. For a dedicated legacy final target, verify known LDR encoding and RGBA layout, restore renderer target/state, and flip rows if the backend supplies bottom-up pixels. Keep straight versus premultiplied alpha explicit. For the node renderer use supported completion and async readback, with a known target contract.
- Test output using four distinct corner colors and known alpha. Read the finished image after exactly one display transform. Compare decoded pixel buffers where image metadata or encoding may vary.
- For video workloads where encoding is authorized, overlap bounded transfer and encode with immutable frame copies, ascending order, backpressure and timeout/recovery. Verify count, resolution, fps, intended color, and duration after successful encoding. A video encoder is a delivery step. Three.js remains the scene and motion implementation.
- Inspect encoded output for line flicker, artifacts, edits, intentional fades and correct portrait/landscape framing. Preserve lossless masters where useful.

Sources: [C pp. 14–16 and 27–31](sources/visual-gpu.pdf#page=14); [A pp. 52–53 and 67](sources/framework.pdf#page=52). Inspect the original [capture functions](sources/embedded/visual-gpu/visual-recipes.mjs.txt), [frame queue and encoder](sources/embedded/visual-gpu/frame-queue.mjs.txt), and [reference test results](sources/embedded/visual-gpu/test-results.txt).
