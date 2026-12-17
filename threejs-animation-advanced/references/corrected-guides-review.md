# Review of the corrected Three.js guides

**Decision** — Use these guides for subject research and skill design. Resolve the remaining forest and example-code conflicts before adopting the helpers as defaults for video generation.

Reviewed `corrected-research-guides.zip` from Downloads. Its SHA-256 matches the workspace copy. All 13 files passed the archive integrity check. The archive contains six PDFs totaling 450 pages, six JavaScript modules and a correction report. Page numbers below refer to the corrected PDFs in viewer order.

## Independent checks

All six source modules passed Node 24.15.0 syntax checks. I inspected the PDF text and selected rendered pages, compared the previous issues with the supplied modules, and ran focused CPU checks. Browser rendering, encoding, physical GPU performance and the complete source bibliography were outside this review.

| Guide | Pages | What I found |
|---|---:|---|
| 04 · Modeling | 95 | The module includes sweep, loft, deformation, UV and validation helpers. I checked syntax. The supplied report describes selected Three.js geometry tests. |
| 05 · Materials | 62 | The previously missing calculations now have a JavaScript helper. It returned 25 and 6.25 lux for a 100 cd source at 2 and 4 m, and 0.04 for dielectric normal incidence at IOR 1.5. |
| 06 · Motion | 68 | The door helper evaluates historical input at each tick. Frames 140, 152, 180, 188 and 200 agreed with fresh replay when sampled out of order. The door retained about 73.91° at frame 200 after release. |
| 07 · Cinematography | 66 | The supplied math suite passed, including shot boundaries, repeat sampling, projection and screen direction. This checks the evaluator, not the complete rendered sequence. |
| 08 · Environments | 91 | Improved scene attachment, rain curve, separate byte upload, shader coordinates and wetness replay. Three issues remain in the forest shot, detailed below. |
| 09 · Rendering | 68 | For the 1920 × 1080 horizontal-fit example, the optics helper returned 2666.67 px focal length and 22.89519° vertical FOV. The corrected tracking target and hub both use 0.55 m. |

## Guide 08 findings

File references below are one-based lines in `src/guide_08_forest_stream.mjs`. The associated PDF lists the camera configuration around p. 89 and update logic around pp. 90–91.

1. **Camera gaps at frames 330 and 660.** Lines 1606–1609 and 1701–1708 use end-exclusive intervals. Scanning all 900 indices found two gaps. The fallback chooses the last camera for either gap. Frame 330 therefore jumps to the final camera before returning to the second one at 331. Use contiguous intervals, for example [0,330), [330,660), [660,900), and reject an uncovered valid frame. Check 329–331 and 659–661.
2. **Vegetation detail depends on request history.** Lines 1088–1124 and 1700–1722 rebuild detail groups when the shot changes, using the camera position at the first requested frame and a retained high/low state. In a CPU reproduction using the supplied terrain, seeded placement, tree random draws and simplified graphics objects, the first camera position selected 9 high-detail alders and 34 oaks. Entering the same shot directly at frame 300 selected 17 and 95. Starting at frame 0 retains the initial groups through frame 300. For fixed detail per shot, precompute membership from a canonical camera path or fixed shot anchor, using a fresh baseline per shot. For dynamic detail, replay transitions from a known state or use a frame-deterministic rule. Compare instance IDs as well as counts in sequential and shuffled requests.
3. **Wind phase can detach from tree identity.** Around lines 1082–1124 and 1183 the high-detail working array aliases the original phase data. Repacking can overwrite the source. The shader attribute is a separate copy, and setting its dirty flag does not copy new values. Give each plant an immutable source phase and write compacted values into the actual high/low attribute arrays. Confirm each tree retains its phase across regrouping.

With simulated texture and mesh objects, the new weather code generated rain intensities 0, 0.45, 0.9 and 0 at frames 0, 90, 180 and 660. The full 129 × 129 byte buffers matched at repeated frames 180, 0, 899 and 90. The supplied report independently records a failed pixel-equality check on forest replay. The detail-selection problem is a plausible contributor. A rendered comparison is needed to establish the full cause.

## Which code should the agent use?

The PDFs retain earlier listings alongside corrections. Direct retrieval of those pages can return obsolete instructions. Use the corresponding corrected module for each function it implements and update its callers before merging examples.

| Corrected PDF | Conflicting material | Action |
|---|---|---|
| 06 pp. 40–43, 52–53 | The example still calls `door.setHandTorque()`. The replacement exports `seekToFrame()` and a different handle-position interface. | Use the replacement's timed input and frame seek. Adapt the caller to its world-coordinate convention. |
| 08 pp. 41–45, 53–57, 65–91 | Earlier weather code reuses float storage, and the earlier shader reads raw world coordinates. | Start from the supplied forest module and apply the fixes above. |
| 09 pp. 25, 34, 50–51, 61 | Earlier listings retain 26.99° and a 0.9 m target. | Derive the camera from the corrected shot and lens values. |

The PDFs have bookmarks. Some sampled pages show raw mathematical markup and flattened tables, especially Guide 09 p. 51. Preserve the originals for reference. For skill retrieval, extract corrected equations and code into separate sections and explicitly label superseded examples.

## Remaining source coverage

The report says the original framework was missing from the author's input package. It is present in this workspace. Use the original framework pp. 63–78 and the embedded core, geometry and test modules to reconcile the generator registry, lifecycle, V6 checks and 15-principle table. The report describes Chromium/SwiftShader and FFmpeg checks, including a 120-frame room clip. The supplied ZIP contains no rendered clip or raw capture logs for independent playback review.

For the illustrated cycling reference, the corrected set retains outlines, toon shading, procedural landscapes, IK and camera math. Searches found no dedicated bicycle, pedaling or painterly workflow. A cycling example still needs pedal-to-foot constraints, handlebar contact, wheel travel, rider balance and a cohesive illustrated vegetation and surface treatment.
