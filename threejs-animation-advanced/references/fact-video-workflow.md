# Three.js fact-video workflow

Use this workflow for a short 3D fact video or animated explainer. Build the scene and motion in Three.js. Choose the duration, aspect ratio, frame rate, and audio approach from the brief. Use the [motion](motion.md), [rigging](rigging-and-animation.md), and [rendering](rendering-and-capture.md) references for the scene implementation.

## 1. Verify the fact and study the references

- Write the central fact in one sentence. Verify the mechanism and its sequence against an authoritative source, and retain that source with the production notes.
- If reference videos are supplied, sample their frames into contact sheets. Study how the clips establish a place, show scale, cut between shots, and reveal hidden actions with cutaways or labels.
- Decide what the viewer must see for the fact to make sense. Record any time compression or schematic simplification that should be identified on screen.

**Output** — A sourced fact, the essential cause-and-effect sequence, and relevant visual cues.

## 2. Plan shots and timing before building

Assign each shot a single teaching purpose. Establish the location or starting state, show the action that causes the change, reveal the mechanism where needed, and show the result. Combine or extend beats as the story requires. Use a cutaway when geometry hides the mechanism and a label when a shot needs a specific point of reference.

| Record for each shot | What it establishes |
|---|---|
| Frame range `[start, end)` | Exact edit boundaries and duration |
| Viewer takeaway | What this shot should explain |
| Action and result | What changes on screen and in what order |
| Camera and reveal | Framing, camera motion, cutaway, or anchored label |
| Preview frames | The moments to render for early review |

For a narrated video, extract exact audio duration with `ffprobe` (`ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 voiceover.mp3`) and align every shot and action beat to exact timestamps `[startSec, endSec]` from the voiceover before writing scene code (drive each action with `beatProgress(time, startSec, endSec)` from [timeline.mjs](../assets/kit/timeline.mjs)). For a silent video, time the shots around readable action beats.

**Output** — A shot table and audio-timed action beats.

## 3. Build the stage from `assets/kit/` and hero action around it

- Set scene units, aspect (`1080×1920` portrait or `1920×1080` landscape), and axes. Start from the reusable environment modules in [assets/kit/](../assets/kit/README.md):
  - Atmosphere, volumetric HDR clouds, PMREM IBL, sun, and fog via `lightLandscape` in [sky.mjs](../assets/kit/sky.mjs).
  - Turf fields with `excavate(heightAt)` soil-wall cutting via `addField` in [ground.mjs](../assets/kit/ground.mjs). Use [terrain.mjs](../assets/kit/terrain.mjs) for sculpted heightfields and strata rocks and `addMeadowEnvironment()` in [meadow-environment.mjs](../assets/kit/meadow-environment.mjs) for wind-animated grass.
  - Multi-species procedural trees and camera-corridor clearance via `addTrees`, `woodland`, and `clearCorridor` in [vegetation.mjs](../assets/kit/vegetation.mjs).
  - Live oblique planar-reflective, depth-aware water (`pool`, `lake`, `river`, `sea`, plus `setLevel(y)`) via `addWater` in [water.mjs](../assets/kit/water.mjs).
- Build custom hero subjects, mechanisms, vehicles, and props with procedural `CanvasTexture`/`DataTexture` detail and bevels—never leave major scene objects as flat untextured primitives. Group any foreground wall or panel that needs to disappear for a cutaway.
- Give the setting depth and scale: keep stronger construction and material detail near the camera, scatter instanced foliage/rocks around clearings, and verify camera paths stay clear of tree crowns (`clearCorridor`).

**Output** — A staged Three.js scene using the kit environment, dynamic reflections/lighting, custom hero geometry, and any cutaway visible.

## 4. Animate the cause and effect on a shared timeline

- Make one frame evaluator set the entire scene from an integer frame. Derive time from `frame / fps` so selected frames can be rendered in any order. Use the same function for preview and final capture.
- Stage causes before results. When two objects share a physical dependency, use the same sampled driver. For example, use the chamber water height to position both the water surface and the floating boat.
- For a person, use a reusable rig with root, pelvis, spine, head, and limb controls. Match root motion to the steps. Stage anticipation, weight transfer, gaze, and follow-through where the shot needs them.
- For hand or foot contact, place the target relative to the ground or prop, solve the limb, hold the target through the contact interval, and release it deliberately. Review from the side and the intended camera.
- Sample camera positions, aim points, and cutaway visibility on the same timeline. Project scene-anchored callouts after updating the active camera and its transforms.

**Output** — A frame-seekable scene with timed actions, camera cuts, and graphics.

## 5. Render and visually inspect a preview

Render key frames across every shot beat before rendering the full sequence using [render.py](../assets/kit/render.py) (`python render.py review --root <dir> --width 1080 --height 1920 --frames <N>`). Open and **visually inspect every rendered preview PNG**—never rely on numerical checks alone.

- Check that the subject stays well-framed, foreground objects reveal or conceal intended details, and camera motion never clips terrain or tree crowns.
- Check sky/lighting contrast, water reflections, shadows, texture detail, and scale across wide and close shots.
- Inspect hands, feet, and mechanisms for sliding, reach, sudden transitions, weight transfer, and intersections with props.
- Check that the action sequence aligns with voiceover beats and that cutaways and labels explain the mechanism clearly.
- Revise timing, camera, motion, lighting, or geometry and re-inspect affected preview PNGs before full-resolution encoding.

**Output** — Visually inspected key frames and any corrections applied to the scene.

## 6. Render, mux audio, and verify

1. Render and encode the full sequence at delivery dimensions and fps using [render.py](../assets/kit/render.py) (`python render.py video --root <dir> --width <W> --height <H> --fps 30 --frames <N> --quality high --audio <voiceover.mp3>`). It captures PNGs via hardware WebGL in bounded batches, encodes BT.709 H.264 MP4 (`CRF 14`), muxes AAC audio when `--audio` is supplied, and verifies dimensions, frame count, pixel format, and rate via `ffprobe`.
2. Verify the encoded file with `ffprobe` (confirming audio + video stream durations match) and scan for unexpected black or frozen spans, then inspect key moments in the finished MP4.

**Output** — A video and its verification results.

## Worked example from the source

The silent canal-lock demo is 10 seconds at 1080 × 1920 and 30 fps. It uses 300 frames. These frame intervals are derived from the shot times shown in the original guide.

| Frames | Beat | What the viewer sees |
|---|---|---|
| 0–63 | Establish | The boat enters at the lower water level and the lower gate closes. |
| 64–122 | Cause | A close shot shows the operator reaching for and moving the filling control. |
| 123–254 | Reveal | A cutaway exposes the filling passage and shows the water and boat rise together. |
| 255–299 | Result | The upper gate opens once the water levels match and the boat starts to exit. |

Source — [3D Fact Video Workflow(1).md](sources/fact-video-workflow.md), including its canal-lock case study, visual-quality notes, and reusable human-animation guidance.
