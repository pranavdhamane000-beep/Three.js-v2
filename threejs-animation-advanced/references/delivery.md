# Capture, review and delivery

[Workflow](../SKILL.md) · [Level 5 checks](quality.md) · [Temporal techniques](guides/09-rendering/index.md)

## Set up a project-local render

Preserve the project's own working pipeline. For a standalone scene, resolve Three.js and any add-ons locally at one compatible version. Inspect [kit dependencies](../assets/kit/package.json). Put project-specific code and its dependencies under the project root. Use relative imports or a local import map. Keep the skill folder out of the served root. The bundled browser tools route files locally and block remote URLs. A CDN import will fail.

Both browser tools expect an `index.html` that reads the capture query, uses a canvas with id `output`, and defines a synchronous `window.renderFrame(index)` only after the scene, assets and shaders are ready. Use the query's width, height, fps, frames and quality. Disable autonomous playback and resize during capture. Set pixel ratio 1 and confirm the actual drawing buffer. Render a complete frame in the call including overlays. The supplied IK demo is interactive and needs an export adapter to meet this contract.

Keep the playable range [0, N) at fps F. Time is frame/F. A normalized animation parameter that should finish at the last sample may use frame/(N−1) for N > 1. Keep an explicit loop endpoint test outside the exported range. Derive random streams from stable identities. When integrating physics, evaluate historical input at fixed ticks and restore a checkpoint for backward requests. Shutter samples require a fractional-time evaluator. Avoid clamping them to whole frames through the timeline helper.

## Review beats and seeks

Run commands from the skill directory, substituting the actual project path and shot values. Python 3.10+ is appropriate for these scripts. The schedule can be checked without a browser. Rendering requires Python Playwright and local Chromium, Chrome or Edge. Set `CHROME_PATH` when needed.

```powershell
python -B scripts/review.py --root "D:/project" --name pass01 --width 1280 --height 720 --fps 24 --frames 192 --cuts 48,132 --events 35,71,159 --radius 2 --plan
```

Remove `--plan` to capture. The cuts are interior shot starts. Events are frame indices for contact, reveal, focus or peak velocity. Omit either argument when empty. Use a fresh name for every iteration. The [review tool](../scripts/review.py) samples the first, middle and last frame of every shot and a window around each cut and event. It saves ordered PNGs, compares a reverse pass by exact PNG hash, and records browser errors and mismatches under the project's `preview/<name>/`. It tests selected seeks only. A matching hash says nothing about the quality of the design or unsampled frames.

For example, an eight-second vertical lock explainer at 24 fps has 192 frames. With cuts at 48 and 120 and equalization at 156, inspect the waterline and gate timing with this schedule.

```powershell
python -B scripts/review.py --root "D:/project" --name lock01 --width 1080 --height 1920 --fps 24 --frames 192 --cuts 48,120 --events 156 --radius 2
```

Open the images, inspect the indicated defects, make repairs and revisit the same frames. Review actual playback to catch interpolation, vibration and continuity failures. Verify at least the demanding frames at final settings. Use `--software` explicitly for a software preview when needed. Record the renderer observed and keep hardware performance unverified unless measured. For an asynchronous pipeline, WebGPU, noninteger rate, or composited DOM content, adapt capture to wait for the finished image and check the real output.

## Encode and inspect

The [supplied encoder](../assets/kit/render.py) needs FFmpeg and ffprobe on PATH. Its built-in review samples fixed fractions of the timeline. Use shot-aware review above when checking edits and interactions. Choose even dimensions for yuv420p, an integer fps and an unused output name. The encoder replaces a matching final filename.

```powershell
python -B assets/kit/render.py video --root "D:/project" --name final01 --width 1920 --height 1080 --fps 24 --frames 192 --quality high
ffprobe -v error -count_frames -show_entries stream=codec_type,width,height,pix_fmt,avg_frame_rate,nb_read_frames,duration,color_space,color_transfer,color_primaries -of json "D:/project/clips/final01.mp4"
```

For narration, add `--audio "D:/project/voiceover.wav"` to the encoding command after reconciling track lengths. The encoder uses AAC and `-shortest`, which can truncate video with short audio. Decide how to handle lead-in, intended silence, tails and sample padding before encoding. Verify the resulting audio stream separately. Confirm the first and last spoken words and the visual event at each important cue.

Check dimensions, actual decoded frame count, rate, expected N/F duration, display transform, orientation and requested tracks. Play or decode the delivered MP4 and inspect critical frames again. Look for unexpected frozen or black spans, dropped endings, excessive banding, color changes and missing overlays. Report file locations, specific observed checks and any limitations. If encoding is unavailable, retain useful source, frames and reproducible settings and state exactly which deliverable remains incomplete.
