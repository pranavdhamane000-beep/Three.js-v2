[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Preview isolation, raycasting, labels and contact sheets

**Guide 07** · Corrected PDF 25–28 · Original pages 29–33 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Original diagrams**  
[Figure 6.1 on p. 32](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=32)

**Related topics**  
[04 · shape design](../04-geometry/shape-design.md) · [04 · validation](../04-geometry/validation.md) · [07 · framing](framing.md)

---

## Chapter 6 Preview Tools, Annotation and Review

Interactive preview and annotation are production conveniences that must never contaminate the reproducible offline shot. This chapter builds the isolation boundary (6.1), the selection and manipulation primitives with their version-sensitive corrections (6.2-6.3), code-generated text (6.4), and the review instruments - contact sheets and gates - that catch visual errors before a 360-frame capture burns an afternoon (6.5).

### 6.1 The preview isolation contract

The contract from G01 §21 (att. p.6) is one sentence long and load-bearing: interaction is event-driven and consumes user input; the evaluation path never reads interaction state, so an offline capture with zero pointers produces byte-identical output. Mechanically: interaction is registered behind a descriptor API -

registerInteraction(target, { selectable, draggable, hoverable, dragPlane: "view"|"xz"|"xy"|"custom", constrainToBounds, onHover, onSelect, onDrag, onDrop }) - is disabled entirely in capture mode, and the

rendering validator asserts that no enabled interaction listener exists during capture runs. Preview-time camera or light tweaks live in a separate layer: a preview override store that evaluateAtFrame never consults. If a preview tweak is worth keeping, it graduates into the shot descriptor as authored data; otherwise it dies with the session. This is how the volume keeps "what I fiddled with" out of "what the video shows".

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 27 -->

#### Original Guide Page 30

### 6.2 Selection, raycasting and constrained dragging

Picking uses Raycaster.setFromCamera(ndcCoords, camera) (coordinates in \[-1, 1\]) followed by intersectObjects, returning hits sorted nearest-first; the Intersection record carries distance, point, face, object, uv, and - for instanced and batched rendering - instanceId for InstancedMesh and batchId for BatchedMesh

\[22\]\[12\]. For dense procedural geometry, three-mesh-bvh (0.10.0 per the audit table) accelerates raycasts via computeBoundsTree() on target geometries plus the acceleratedRaycast patch, with firstHitOnly for early-out (G02 Table 14 | att. p.12) - the library is optional and must be treated as a versioned dependency. Dragging intersects the pointer ray with a declared plane (view-facing, xz, xy or custom) rather than projecting depth guesses; surface drags use the BVH surface hit. Constrain drags with a Box3 clamp and snap targets where meaningful; hover feedback clones the material or adds an emissive tint through the surface compiler rather than mutating shared materials; drop handlers resolve the final transform and write it back as authored data if it should persist. TransformControls attaches a move/rotate/scale gizmo to a selected object - with the corrected API: since r169 add controls.getHelper() to the scene, not the controls object itself (G02 Table 14 correction; Migration Guide r168 -&gt; r169) \[11\]\[49\].

### 6.3 Version-sensitive APIs and cleanup

The audit table (G02 13.5 | att. pp.12-13) records version-sensitive corrections that bite migration; the r187-verified state of each: TransformControls via getHelper() (r169, above); BatchedMesh lives in core since r159 and requires addInstance() per geometry since the r165 -&gt; r166 migration, with maxIndexCount defaulting to maxVertexCount · 2 \[12\]; SimplifyModifier.modify() is async since r186 (meshoptimizer-based; returns a Promise, count = vertices removed) \[11\]; GLTFExporter uses parseAsync in Node contexts; Object3D.dispose() exists since r186 and releases GPU resources of the node - note its JSDoc caveat that geometries, materials and textures are potentially shared and must be disposed separately \[11\]; PMREMGenerator.dispose() is mandatory after baking, and the PMREMs it returned belong to the caller \[5\]. Resource ownership therefore has three tiers - renderer-owned caches (managed), scene graph nodes (Object3D.dispose, r186+), and shared assets (explicit owner module disposes exactly once).

Camera control conflicts are the second classic preview bug: OrbitControls and the shot system both writing camera transform. The ownership rule is absolute - in capture mode controls are disabled (and their listeners removed, not merely flagged); in preview mode the shot system owns the camera during evaluateAtFrame, and controls may own it between frames only if the shot is paused. The pragmatic pattern: a preview "scrub" mode that seeks to a frame, applies the shot pose, then hands the camera to controls for inspection, with an explicit button that restores the shot pose before capture resumes. Never blend the two writers in one frame.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 28 -->

#### Original Guide Page 31

### 6.4 Text, labels and callouts

Text is the one asset-shaped exception to the code-only rule, and the framework policy (G01 §23.4 | att. p.8) is explicit: the default is Canvas 2D text on a CanvasTexture - glyphs come from the browser's system fonts, no files are fetched, and labels/signs/UI render as textured quads or sprites; troika-three-text (verified, MIT) is the optional high-quality route for 3D text with SDF glyphs but requires a font file, which conflicts with the strict asset-free rule unless the font binary is embedded in code and flagged as a policy exception; TextGeometry with typeface JSON fonts is rejected (font asset files, heavier pipeline). System font variability is a real reproducibility cost: the same string renders with different metrics on different machines, so measure text with ctx.measureText at runtime, never hardcode widths, and pin a font-family stack with graceful fallbacks. Callout conventions: draw text at 2x resolution for crispness, set texture.colorSpace =

THREE.SRGBColorSpace for authored colors, size sprites in world units with sizeAttenuation choices explicit,

and keep callouts as discrete-state objects evaluated by frame predicates (Section 4.7) so they appear and disappear exactly. Screen placement for UI-like labels uses projected NDC anchors (Section 3.1) re-evaluated per frame; keep labels outside the beauty render unless the brief asks for them (the source note about callouts vs path-traced beauty scenes applies - G02 B.7 | att. p.16).

make-label.mjs (CanvasTexture label; author-written, unexecuted)

````js
import * as THREE from 'three';
// Renders a text label to a CanvasTexture quad. System fonts: measure, never
// assume width. Returns mesh + dispose(); caller owns scene lifetime.
export function makeLabel(text, { font = '600 64px system-ui, sans-serif',
    pad = 32, bg = 'rgba(20,22,26,0.78)', fg = '#f2f0ea', worldH = 0.35 } = {}) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + pad * 2;
  const h = 96 + pad;                       // fixed line height for one-line UI
  c.width = w; c.height = h;                // resizing clears state; re-set font
  ctx.font = font;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 14); ctx.fill();
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, pad, h / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;    // authored colors are sRGB
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true,
    depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w / h * worldH, worldH),
    mat);
  mesh.renderOrder = 10;                    // UI-like: draw late, no depth write
  return { mesh,
    dispose() { mesh.geometry.dispose(); mat.map.dispose(); mat.dispose(); } };
}
````

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 29 -->

#### Original Guide Page 32

### 6.5 Contact sheets and the review gates

Review is procedural, not vibes. The core instrument is the contact sheet: render fixed camera poses with the shared framing helper, one tile per output, same declared style and light, labeled with frame/time, seed, camera and profile identifiers (G03 p.16 | att. p.19). Two sheets cover the volume's needs: the six-angle sheet for hero assets and sets - front, three-quarter, side, back, top, close detail - which exposes silhouette, debris, texture seams and proportions that any single hero angle hides; and the shot-specific sheet for a sequence - one representative frame per shot (the source uses a six-angle set at declared frames), plus a continuity strip: the last frame of shot k beside the first frame of shot k+1, reviewed as a pair for screen direction, size steps and light jumps (Section 7.1). If the renderer cannot honor viewport/scissor inside a post pipeline, render tiles separately and compose the sheet afterwards. Reference images are generated by code, and a builder or scene is approved only after inspecting actual frames.

Figure 6.1 - Six-angle contact sheet layout (schematic). Every tile carries the same style and light; labels include frame, seed, camera and

profile identifiers so the sheet is reproducible evidence, not decoration (G03 p.16 | att. p.19).

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 30 -->

#### Original Guide Page 33

| Gate | Acceptance criterion (source) | Volume-specific check |
| --- | --- | --- |
| VQ1 color &amp; lighting | No accidental double tone mapping; contact shadows grounded; sky/fog consistent; no obvious clipping except intentional style | One tone-mapping owner (5.4); exposure lock per shot (5.3); fog/sky hue continuity |
| VQ2 shader &amp; ink | No compile errors; stable outlines at near/far; silhouettes stable under motion and deformation | Silhouette readable in all six angles; rim separates subject at the darkest frame |
| VQ3 GPU &amp; budgets | Approved renderer/backend; no context loss; peak memory and frame time within budget | renderer.info.render.calls/triangles logged per shot; fits the declared capture budget |
| VQ4 deterministic capture | Re-render first/middle/last frames before and after batch; decoded pixel hashes or documented tolerance pass on pinned environment | Section 9.2 hash log; lanes sampled at 0, mid, last, plus every key frame |
| VQ5 delivery | All frames present in order; dimensions/FPS/count correct; visual review of reported black/freeze intervals | frameCount files, indices \[0, frameCount); shot-range audit vs manifest |
| VQ6 lifecycle | Dispose owned passes, targets and captures; no unexplained resource growth across repeated jobs | Owner-module dispose() coverage (6.3); memory before/after two full runs |

Table 6.1 - Acceptance gates VQ1-VQ6 (G03 p.16 | att. p.19), with this volume's checks

INTEGRATION ORDER The source recommends an order that this volume adopts for any new scene: profile and GPU probe, then color/lighting and capture baseline, then AO and effects, then outline and surface variants, then memory profiling, then final encode and visual regression - each optional feature accepted only after a backend-specific test (G03 p.16 | att. p.19).
