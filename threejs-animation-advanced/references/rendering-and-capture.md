# Rendering and capture

See the [source index](architecture-and-validation.md#source-index) for A and C. Page numbers refer to physical PDF pages.

## Camera and lighting

Frame the action before polishing. For a symmetric perspective camera, fit the subject bound using the narrower half-FOV at the delivery aspect ratio. For a sphere of radius `r` and effective half-angle `theta`, start at distance `r / sin(theta)` plus margin. Project all eight box corners and verify positive depth and clipping. For off-axis or orthographic views, fit projected corners directly. Check wide poses and intended aspect ratios. Update projection and world matrices on resize and sample camera motion from the same timeline.

Use key, fill and separation with readable silhouettes. Pick shadows and material lighting for the shot. Work in linear color, tag color texture inputs, and perform tone mapping and display conversion once.

Sources: A pp. 51–52, 57; C pp. 3–5, 16.

## Renderer and visual style

- Choose one profile. Use `WebGLRenderer` for a WebGL 2 baseline. With `WebGPURenderer`, check actual backend, await initialization, and use compatible node materials and TSL passes. Its WebGL fallback still uses the node renderer's contract.
- Use the official WebGL `EffectComposer` and `OutputPass` where needed. Respect the pass ordering required by depth and color space. For the node renderer use `RenderPipeline` and compatible effect nodes. Validate the pipeline on its actual target backend.
- Use `EdgesGeometry` for creases, hulls for silhouettes, and screen-space depth/normal edges when interior boundaries matter. Synchronize outline and shadow deformation. For pixel widths, account for drawing buffer size, DPR, and resizing.
- Budget DPR, shadow maps and render targets. Estimate attachment bytes as width × height × bytes per pixel × samples, including depth, resolve and ping-pong buffers. Measure on the actual target device.

Sources: A pp. 12–13, 51–53; C pp. 3–13, 19–23, 30–31. API references: [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html), [OutputPass](https://threejs.org/docs/pages/OutputPass.html), [RenderPipeline](https://threejs.org/docs/pages/RenderPipeline.html).

## Capture and review

Wait for initialization, evaluate one explicit frame, render, and finish serialization or readback before advancing. Record fps, size, backend, alpha, color space and frame indices. Handle row order and channel layout for GPU readback. Use ordered frames or browser-supported video if requested. If external encoding is permitted, keep its queue bounded and propagate errors. Capture and encoding are separate from scene generation.

Review planned beats, silhouettes, outline stability, shadows and readability. Check same-device frame repeatability. Use tolerances and visual review across renderer, device or driver changes.

Sources: A pp. 53, 67–69, 73–75; C pp. 14–16, 27–31.

## Frame a subject and author shots

For a perspective camera, compute `tanY = tan(effectiveVerticalFov / 2)` and `tanX = aspect * tanY`. With a requested fill `f` in `(0, 1]`, use `theta = atan(f * min(tanX, tanY))`. Place the camera in an explicitly chosen direction from the bounds center and start with distance `radius / sin(theta)` plus margin. Set near and far to include the bounds, update projection and world matrices, and check all eight corners. Verify positive camera depth and `abs(ndc.x), abs(ndc.y) <= f` with `-1 <= ndc.z <= 1`. Test portrait as well as landscape. Off-axis and orthographic cases require direct fitting by projected corners.

Define shot intervals and capture aspect before moving cameras. Use consistent position, orientation/target and FOV channels, then check framing throughout each move. Evaluate camera shake or sway from frame time and stable seeds. Distinguish a cut from a move or a two-shot compositing transition. Choose the active camera deterministically at the frame boundary and test first/last frame and reverse seek.

For rendering environments and passes, verify the required interfaces with a minimal proof scene. Check an opaque object, a transparent object, an animated mesh and the actual effect stack. Test each enabled backend and fallback as a separate profile. Keep visible render, effects and offscreen capture on the same frame and color convention.

Sources: [A pp. 12–13, 51–53](sources/framework.pdf#page=12), [A §17.2, p. 57](sources/framework.pdf#page=57), [C pp. 3–5 and 14–16](sources/visual-gpu.pdf#page=3).
