# How the canal lock 3D fact video was made

This guide records the workflow behind the **10-second canal lock demo**. The finished video is a silent vertical MP4 at **1080 × 1920, 30 fps**, with 300 frames. The scene was built from 3D geometry in Three.js. It uses the kit’s texture helpers and the supplied Three.js module, with a new scene, character, animation timeline, and frame renderer.

## 1. Analyze the reference videos

I extracted frames with FFmpeg and reviewed them as contact sheets. A contact sheet puts frames from different moments side by side so you can compare framing, shot changes, labels, and visual explanations.

| Reference | What I used as a style cue |
| --- | --- |
| Waterfall and hidden cave | Establish the location first, then use a cutaway to reveal what the landscape conceals. |
| Cargo ship and dry dock | Show machinery, changing water levels, and a small operator from angles that make their scale and roles clear. |
| Flooded houses | Use a simple, articulated 3D character and remove a foreground surface to show what is happening inside a structure. |
| Bullet train and earthquake warning | Give each shot a specific fact to explain. Use diagrams or callouts when a camera view alone cannot show the mechanism. |

The demo uses an original canal lock scene. I chose it because the cause and effect is easy to see in 10 seconds. A person opens a valve, water flows, and a floating boat rises.

## 2. Verify the fact and plan four shots

The sequence is based on the lock operation described by the U.S. Army Corps of Engineers. A boat enters the chamber at the lower level. With the gates closed, water flows in from the upper pool through a filling passage. The boat floats up with the water. The upper gate opens once the levels match. The video compresses that process into a schematic demonstration. [USACE guide to lock operation](https://www.swt.usace.army.mil/Missions/Navigation/Locking.aspx)

| Time | Camera | Action | What the viewer learns |
| --- | --- | --- | --- |
| 0.00–2.13 s | High, moving view looking along the lock | The boat enters through the lower gate. The gate closes behind it. | The boat starts at the lower water level. |
| 2.13–4.10 s | Close view beside the operator and cabinet | The operator finishes walking up, reaches for the lever, moves it, and the indicator changes color. | The control opens the filling valve while the lock gates are closed. |
| 4.10–8.50 s | Side cutaway with a slight camera move | The near wall disappears from view. Flow markers trace the culvert while the chamber water and boat rise together. | Gravity brings the chamber up to the level of the upper pool. |
| 8.50–10.00 s | High view from the exit end | The upper gate swings open and the boat begins to go through. | The boat can continue once the two water levels match. |

The story beats set the timing because the demo was intentionally silent. The opening and closing shots show the exterior action. The cutaway answers the question those shots raise.

## 3. Set up the project and rendering tools

The editable project lives in `D:\animatin toon\reference_test`. These are its main files. Paths in this table are relative to the workspace.

| File | Role |
| --- | --- |
| `reference_test/web/lib/three.module.js` | Supplied Three.js module. |
| `reference_test/web/paint.js` | Kit functions for painted textures such as stone, planks, roof, and grass. |
| `reference_test/web/index.html` | Loads the scene and provides the canvases for the render and labels. |
| `reference_test/web/lock.js` | Geometry, materials, lights, animation, cameras, and text overlays. |
| `reference_test/render.cjs` | Opens Chrome headlessly, renders selected frames or all 300, and saves JPEGs. |
| `reference_test/frames/` | Frame sequence used to encode the video. |
| `canal_lock_3d_demo.mp4` | Verified final export. |

The Windows setup used Node.js 24, Chrome, a locally installed Playwright package, and FFmpeg with ffprobe. Python and Pillow made contact sheets. Blender was unnecessary for this build because the models were constructed in code. The worker is a 3D articulated figure made from meshes. The kit’s original 2D character drawing code was not used for this figure.

The renderer uses Playwright’s bundled Node package from the Python installation at `%APPDATA%\Python\Python314\site-packages\playwright\driver\package` and Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe`. On another machine, update those two paths in `render.cjs`. The script intercepts the browser’s module requests and serves the project files locally. Chrome uses SwiftShader for WebGL rendering on the CPU.

## 4. Build the 3D scene

I built the scene around the lock’s length. The boat travels along the X axis. Y controls height, and Z runs across the channel. This makes it easy to move the boat through the lock while controlling water height separately.

- **Lock and gates.** Boxes form the concrete walls, walkways, railings, and foundation. Each gate leaf has its own hinge pivot so it swings from the sidewall. The wood gate faces use the kit’s plank texture.
- **Boat.** I drew a tapered hull outline and extruded it into 3D. Separate meshes form the deck, wheelhouse, windows, rails, and fenders.
- **Operator and control.** The worker has rounded body parts, a helmet, boots, and jointed arms and legs. The cabinet has a movable lever and an indicator light.
- **Environment.** I added a lock house, grass, trees, layered hills, a sky, daylight, shadows, and distance fog. The scene uses textured surfaces and simple geometry to keep the lock easy to read.
- **Cutaway.** The foreground wall, railing, and walkway are grouped so they can be hidden for the side view. The cutaway adds a transparent section of water and a curved filling passage. Flow markers traveling through the passage show where the water comes from.

## 5. Animate the action frame by frame

Three.js renders a fresh image for each frame. The function `window.drawDemo(frame)` converts the frame number to seconds with `frame / 30`. It sets the geometry, motion, camera, and labels for that moment. Any single frame can be regenerated without replaying the preceding frames.

- **Worker.** `animateOperator(t)` changes the positions of the hips, knees, feet, shoulders, elbows, and hands. The feet alternate between planted and lifted poses, the arms swing, and the torso bobs. The head turns separately. At the cabinet, the reaching hand moves toward the lever knob’s position and follows it as the lever swings. The indicator changes from amber to green at the end of the lever movement.
- **Boat and gates.** The lower gate closes after the boat enters. Both gates are closed during filling. The upper gate starts opening after the chamber reaches the upper level, and the boat begins moving out after the opening is underway.
- **Water.** A timed height value controls both the water surface and the boat’s vertical position. Small, separate rocking motions keep the boat afloat visually. A shader animates ripples and highlights. The fill is keyframed and time-compressed as a schematic.
- **Cameras.** Each shot uses its own viewing angle and field of view. I eased the camera positions and aim points so they move smoothly within each shot. Hard cuts switch to a closer view or reveal a different part of the system.
- **Graphics.** A second canvas adds headings and diagram labels over the 3D image. The culvert and upper pool callouts are anchored to points in the scene, so they stay aligned as the camera moves. The schematic note marks the compressed timing.

## 6. Render and inspect key frames

I rendered selected frames before rendering the entire clip. The first review showed that the near wall hid too much of the boat at the start, and the boat drifted toward the edge of the frame at the end. I raised and repositioned the opening camera, adjusted the entry path and lower gate timing, and made the exit camera follow farther along the lock. Then I checked the revised poses, framing, and cutaway.

Run this from PowerShell to render a few sample frames. The JPEGs go into `reference_test\frames`.

```powershell
Set-Location -LiteralPath 'D:\animatin toon'
$env:LOCK_RENDER_WIDTH = '720'
node .\reference_test\render.cjs 15 88 114 157 214 272 299
```

Compare the approach, the hand at the lever, the water at several heights, and the boat’s exit. The existing key-frame and walk-check sheets in the project are previews made during production. The MP4 and the final cutaway still reflect the final render.

## 7. Render all 300 frames and encode the MP4

Use 1080 for the final width. The render script derives the 1920-pixel height and, with no frame arguments, writes frames 0 through 299. It takes about three minutes to render the frames on this computer, plus encoding time. The commands below write a separate rebuilt MP4 and leave the delivered file in place.

```powershell
Set-Location -LiteralPath 'D:\animatin toon'
$env:LOCK_RENDER_WIDTH = '1080'

node .\reference_test\render.cjs
if ($LASTEXITCODE -ne 0) { throw 'Frame render failed' }

ffmpeg -hide_banner -loglevel error -y -framerate 30 `
  -i '.\reference_test\frames\frame%04d.jpg' -frames:v 300 `
  -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p `
  -movflags +faststart -an '.\canal_lock_3d_demo_rebuild.mp4'
if ($LASTEXITCODE -ne 0) { throw 'MP4 encoding failed' }
```

FFmpeg reads the numbered JPEGs at 30 fps and encodes H.264. The pixel format and fast-start options are for broad playback compatibility. The `-an` flag produces the silent file used for this demo.

## 8. Verify the finished video

I used ffprobe to verify the delivered MP4. It reported **H.264, 1080 × 1920, 30 fps, 300 frames, and 10.000 seconds**. I also scanned the encoded video for black or frozen spans and visually inspected an extracted frame from the final cutaway. The scan returned no matches at the thresholds below.

```powershell
$video = '.\canal_lock_3d_demo.mp4'

ffprobe -v error -show_entries 'format=duration:stream=codec_name,width,height,avg_frame_rate,nb_frames' `
  -of default=noprint_wrappers=1 $video

ffmpeg -hide_banner -nostats -i $video `
  -vf 'blackdetect=d=0.10:pix_th=0.10,freezedetect=n=-50dB:d=0.4' -an -f null NUL 2>&1 |
  Select-String 'black_start|freeze_start|error|corrupt'
```

For a rebuild, set `$video` to `'.\canal_lock_3d_demo_rebuild.mp4'` before running the checks.

## Reuse the workflow for another fact video

Keep the order of work. Verify one central fact, identify the moment the viewer needs to see, and decide which camera angle or cutaway makes it clear. Build the scene around that action, animate the cause and effect, and revise the key frames before rendering the full video. For a narrated version, use the final voiceover to time the shot changes and actions before committing to the full render. The demo uses fixed timings because the voiceover comes later.


## Visual reference for future videos

The viewer chose the canal-lock demo as a benchmark for the care put into the environment, colors, and details. Each video should choose a setting, palette, materials, and lighting that fit its own subject and mood.

- **Give every environment a sense of place.** Build enough of the surroundings to make the action feel grounded. Use depth and scale in ways that fit the shot, whether it's a wide street, a dark room, or a close-up inside a machine.
- **Use color and lighting to support the scene.** Choose a palette that suits the story. Use contrast to help the viewer read the subject, even when the scene calls for dim light or muted colors.
- **Make materials and objects feel specific.** Add surface texture and purposeful details where the camera can see them. Details should help sell the setting, show scale, or explain how something works.
- **Check the finish in preview.** Inspect a wide view when the scene has one, the main action, and the closest detail shot. Use the canal-lock demo as a reference for polish and clarity. Judge each preview within its own visual style.

### General 3D human animation

Use a character rig so the same animation system can handle different people, actions, and environments. A rig is a skeleton with controls for the pelvis, spine, head, arms, hands, legs, and feet. Attach the visible body to that skeleton. A stylized character can use rigid pieces attached to bones. A smooth character can use a weighted mesh that bends across joints.

1. **Start with a pose or motion.** Use keyframes, a motion clip, or a procedural motion to define what the body does over time. Animate the part doing the work and the rest of the body that supports it. The hips carry the body, the spine and shoulders respond, and the head turns toward what the person is looking at.
2. **Move and turn the whole person.** Use a root control for the character's position and facing. Match its speed and direction to the motion so the person covers the distance that the steps suggest. Blend between poses or clips when the action changes so the body carries its motion through the transition.
3. **Solve contact with the scene.** Define a target for a hand or foot while it needs to hold a surface or grab an object. Inverse kinematics uses that target to work out how the joints should bend. Follow the ground or moving prop during contact, then release the target when the limb leaves it. The rest of the rig should respond to the contact.
4. **Add reactions where they help.** Adjust balance, gaze, and follow-through for the character's intent. Use physics when momentum, collisions, or loss of balance matter to the shot. Return to a controlled pose when the next action needs precise timing.
5. **Review the motion in playback.** Check the full body from the intended camera and from the side. Look for weight transfer, limb contact, foot sliding, body parts passing through objects, and abrupt starts or stops. Review costume and facial details under the final lighting.

The existing cabin character uses simple mesh parts and calculated limb positions. A general system would share one rig and a consistent set of controls across different characters. A scene could specify who moves, where they go or look, what they interact with, and when, while the animation system handles the joints and transitions.

### Visual detail from the treehouse reference

Use the treehouse as a quality reference for how materials and construction hold up across shot sizes. The bark, plank grain, joists, rails, window trim, foliage, and useful props tell the viewer what the place is made of and how people use it. Keep the strongest surface and construction detail near the camera. Use larger shapes and lower contrast at a distance so the background gives the scene depth. The clip uses wide shots for layout, low views for height, and close views for hands and props. Choose the setting, lighting, and materials that fit each new story.

