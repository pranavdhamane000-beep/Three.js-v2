[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Display transforms, readback, video encoding, memory and reset

**Guide 09** · Corrected PDF 6–11 · Original pages 9–13 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Stratified exposure and shutter timing](study-shutter.md)

**Related topics**  
[05 · color](../05-materials/color.md) · [05 · lighting](../05-materials/lighting.md) · [07 · atmosphere](../07-cinematography/atmosphere.md) · [09 · accumulation](accumulation.md) · [09 · optics](optics.md) · [09 · path tracing](path-tracing.md)

---

#### Original Guide Page 9

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 8 -->

### 2.3 Color pipeline and exactly one display transform

1. Author and compute in scene-linear sRGB. Colors parsed from hex are converted once; texture generators tag

data maps NoColorSpace and color maps SRGBColorSpace (Guide 01 §12.1, V4.1).

2. Accumulate in a floating-point target: HalfFloatType is the working default (8 bytes per pixel per RGBA), FloatType for accumulation sums that exceed half-precision range.

3. Apply exposure, tone curve and sRGB conversion exactly once. In the legacy chain that is OutputPass (it

applies the renderer’s tone mapping plus the output color-space conversion together, and must be the last tone-mapping stage); in the node pipeline the RenderPipeline owns the conversion; pmndrs recommends

NoToneMapping on the renderer with tone mapping inside the composer (Guide 03 p. 5).

4. Ordering rule: HDR effects (AO, bloom, DOF, temporal accumulation) precede the output conversion;

effects that require display-space input (FXAA/SMAA in their common implementations) follow it. Verify the pinned pass’s documented input space rather than forcing every AA pass into the same position (Guide 01 §2.3a).

5. A critical trap for the accumulation route: three.js applies the renderer’s tone mapping inside material shaders

during scene rendering. While accumulating subframes, set renderer.toneMapping = NoToneMapping; set the intended curve only for the final OutputPass render, or the image is tone-mapped K+1 times.

Camera aspect must equal width/height of the output at every capture; after any change to fov, near, far, aspect or zoom call updateProjectionMatrix() before rendering, and update cascade frustums if CSM is active (Guide 03 C.6).

### 2.4 Readback, alpha, row orientation, bytes versus data URLs

The default capture route is lossless PNG, one frame at a time, written as bytes after the single display transform. Two proven paths from Guide 03 (pp. 14, 27) cover the two renderer families:

````js
capture.mjs - PNG bytes from canvas or readback target (legacy profile)
export function pngBlob(canvas) {
return new Promise((resolve, reject) =>
canvas.toBlob(b => b ? resolve(b) : reject(Error('PNG capture failed')), 'image/png'));
}
// GL readback starts at the bottom row; ImageData expects top-down order.
export function flipRGBA(src, w, h) {
if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1
|| src.length !== w * h * 4) throw new Error('RGBA dimensions');
const out = new Uint8ClampedArray(src.length), stride = w * 4;
for (let y = 0; y < h; y++)
out.set(src.subarray(y * stride, (y + 1) * stride), (h - 1 - y) * stride);
return out;
}
export async function rgbaPNG(bytes, w, h, { bottomUp = false } = {}) {
const rgba = bottomUp ? flipRGBA(bytes, w, h) : new Uint8ClampedArray(bytes);
const canvas = document.createElement('canvas');
canvas.width = w; canvas.height = h;
canvas.getContext('2d').putImageData(new ImageData(rgba, w, h), 0, 0);
return new Uint8Array(await (await pngBlob(canvas)).arrayBuffer());
}
export async function readLegacyTarget(renderer, target) {
// Caller supplies a resolved final RGBA8 display-encoded opaque target.
const { width: w, height: h } = target;
const bytes = new Uint8Array(w * h * 4);
renderer.readRenderTargetPixels(target, 0, 0, w, h, bytes);
return rgbaPNG(bytes, w, h, { bottomUp: true });
````

#### Original Guide Page 10

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 9 -->

````js
}
export async function captureCanvas(canvas, render) {
// render() must fulfill the selected profile's final-output completion contract.
await render();
return new Uint8Array(await (await pngBlob(canvas)).arrayBuffer());
}
````

• Bytes versus data URLs. canvas.toDataURL('image/png') returns a base64 string; decode it to bytes

before hashing or piping to FFmpeg. The smoke fixture of Guide 02 returns data URLs through a FileReader; the capture queue of this guide works on bytes so that decoded RGBA hashes distinguish pixel drift from encoder metadata (Guide 03 p. 14).

• Drawing-buffer lifetime. Without preserveDrawingBuffer, capture in the same task after the render completes; otherwise enable the flag on the WebGLRenderer constructor and accept the cost (Guide 03 p. 14).

• Alpha. Keep the output opaque, or explicitly define unpremultiplied alpha before encoding; flatten transparency against the intended background before any YUV-based video encode (Guide 03 pp. 15, 29).

• Node renderer targets. Async readback APIs differ between families and releases; implement an adapter

only after checking the exact signature, format, row order and completion, and test a four-corner asymmetric color chart on every enabled profile (Guide 03 p. 27).

• Square and portrait jobs. Portrait 1080×1920 and square 1080×1080 must set camera aspect accordingly

and pass even dimensions to encoders (yuv420p requires even width and height; the queue contract in Section 2.5 rejects odd values).

### 2.5 From frames to video: two browser-side routes

The deterministic requirement rules out MediaRecorder: it captures in real time and drops frames under load. Two routes remain, both code-only.

Route A - WebCodecs with mediabunny (no external encoder)

mediabunny (MPL-2.0, active; successor of mp4-muxer; verified against its documentation) wraps WebCodecs encoding and MP4/WebM muxing. Frames are presented explicitly with exact timestamps in seconds that the library snaps to the declared frame rate; nothing is captured in real time.

````js
encode.mjs - WebCodecs MP4 via mediabunny (browser-side, verified API sketch)
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, Quality } from 'mediabunny';
 
export async function encodeCanvas({ canvas, count, fps, bitrate = 12e6 }) {
const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
const source = new CanvasSource(canvas, { codec: 'avc', quality: new Quality({ bitrate })
});
output.addVideoTrack(source, { frameRate: fps });
for (let frame = 0; frame < count; frame++) {
await renderFrame(frame); // evaluate + render + wait for completion
source.add(frame / fps, (frame + 1) / fps); // timestamp, duration, in seconds
}
await output.finalize();
return output.target.buffer; // Uint8Array MP4
}
// Fractional rates use exact fractions, e.g. 23.976 fps -> 24000/1001.
````

The native VideoEncoder beneath this takes VideoFrame objects whose timestamps are microseconds, exposes

encodeQueueSize and a dequeue event for backpressure, and supports static isConfigSupported() queries for

codec strings such as avc1.42E01E or vp09.00.10.08 (MDN WebCodecs documentation). Prefer mediabunny

#### Original Guide Page 11

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 10 -->

unless muxing must be hand-rolled; its timestamp snapping removes the classic off-by-one-frame bug.

Route B - ordered PNG bytes through FFmpeg (Node side)

The queue contract from Guide 03 (pp. 28-29) is retained here with attribution; it is the production-grade route for lossless masters and works with every renderer profile because it only consumes PNG bytes:

````js
frame-queue.mjs - bounded producer/consumer + FFmpeg streaming (Guide 03, retained)
import { spawn } from 'node:child_process';
import { rename, rm } from 'node:fs/promises';
// Single producer + ordered consumer; each enqueue reserves one slot until write finishes.
export async function runBounded({ count, capacity = 3, produce, consume }) {
if (!Number.isInteger(count) || count < 0 || !Number.isInteger(capacity) || capacity < 1)
throw Error('queue contract');
let tail = Promise.resolve(), pending = [], failure = null;
try {
for (let i = 0; i < count; i++) {
if (pending.length === capacity) await pending.shift();
if (failure) throw failure;
const frame = await produce(i);
if (failure) throw failure;
const copy = Uint8Array.from(frame); // immutable copy per frame
tail = tail.then(() => { if (failure) throw failure; return consume(i, copy); });
const settled = tail.catch(e => { failure ??= e; });
pending.push(settled); // settle immediately: no unhandled
rejections
}
} catch (e) { failure ??= e; }
await Promise.all(pending); if (failure) throw failure;
}
export async function streamPNG({ count, fps, output, produce, width = 1080,
height = 1920, capacity = 3, ffmpeg = 'ffmpeg' }) {
if (!Number.isInteger(count) || count < 1 || !Number.isFinite(fps) || fps <= 0 ||
!Number.isInteger(width) || !Number.isInteger(height) ||
width % 2 || height % 2 || width < 2 || height < 2) throw Error('video contract');
const partial = output + '.partial.mp4';
const p = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y',
'-f', 'image2pipe', '-framerate', String(fps), '-vcodec', 'png', '-i', 'pipe:0',
'-frames:v', String(count), '-vf', `scale=${width}:${height}:flags=lanczos`,
'-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p',
'-movflags', '+faststart', '-an', partial], { stdio: ['pipe', 'ignore', 'pipe'] });
let stderr = '', pipeError = null, childError = null;
p.stderr.on('data', b => { stderr = (stderr + b).slice(-16000); });
p.stdin.on('error', e => { pipeError = e; });
p.on('error', e => { childError = e; });
const closed = new Promise(res => p.once('close', (code, signal) => res({ code, signal })));
try {
await runBounded({ count, capacity, produce, consume: async (i, bytes) => {
if (pipeError || childError || p.exitCode !== null || p.signalCode)
throw pipeError || childError || Error('encoder exited');
await new Promise((resolve, reject) =>
p.stdin.write(bytes, e => e ? reject(e) : resolve())); // callback = backpressure
barrier
}});
p.stdin.end(); const status = await closed;
if (status.code !== 0 || pipeError || childError) throw Error(`encoder failed:
${stderr}`);
await rename(partial, output); // accept only after ffprobe gate
} catch (e) {
p.stdin.destroy(); p.kill(); await closed; await rm(partial, { force: true }); throw e;
}
}
````

#### Original Guide Page 12

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 11 -->

Delivery acceptance uses ffprobe with a frame count, then the black/freeze detectors as review flags, not automatic defects (Guide 03 p. 15): ffprobe -v error -select_streams v:0 -count_frames

-show_entries stream=width,height,r_frame_rate,nb_read_frames,codec_name -of json

out.mp4. Keep PNG masters and encode variants from the same source. The precise deliverable when only

FFmpeg exists: an ordered PNG sequence plus a command sheet reproducing the MP4.

Capacity and cleanup. Start with capacity 2-4 and measure peak bytes and encode latency. A consumer failure propagates and stops production; the partial output is removed; a retry restarts from a known deterministic state and never drops a frame (Guide 03 p. 28). produce(i) must either complete or fail; enforce timeouts in the browser bridge with a job-level watchdog.

### 2.6 Memory, failure and cleanup

| Budget item | Formula | 1920×1080 | Notes |
| --- | --- | --- | --- |
| RGBA8 byte target | W·H·4 | 7.91 MiB | PNG staging |
| RGBA16F target | W·H·8 | 15.82 MiB | scene/accumulation default |
| RGBA32F accumulation | W·H·16 | 31.64 MiB | long sum chains, HDR &gt; 65504 |
| Depth32 attachment | W·H·4 | 7.91 MiB | per scene pass |
| Velocity RG16F (node MRT) | W·H·8 | 15.82 MiB | Ch. 5 |
| Full accumulation set | scene16F + depth + velocity + accum16F | 39.5 MiB | before geometry, textures, driver |

Sizes are attachment counts only; actual allocation depends on formats, driver, alignment, transient targets and MSAA (Guide 03 p. 13). Supersampling multiplies pixels by the scale squared.

Failure handling follows Guide 03 (p. 12) and Guide 02 B.10: a device loss or OOM aborts the affected batch; resources are rebuilt from descriptors, a verified checkpoint is restored and hashes are rechecked; a stalled renderer, scene build or readback is killed by a host watchdog because a deadline is a failure condition, not an alternate sample budget. Cleanup disposes the tracer before the renderer, then owned texture data and geometry; render targets and PMREM outputs are disposed by their owners, never by generic scene traversal; wait for outstanding GPU work before tearing down (Guide 01 §23.2b, Guide 03 C.10).

### 2.7 Convergence, invalidation and reset without a library

These three words appear in every temporal system; they are defined here independently of any package so the same reasoning transfers to future APIs.

• Convergence is a measured property: an estimator’s remaining error shrinks toward a target as samples accumulate. For independent samples the standard error of the mean falls as 1/√N (Ch. 3.4); verify convergence from reported sample counts or repeated renders, never from dispatch call counts (Guide 02 B.9).

• Invalidation is the rule that any change to scene, camera, lights, materials, environment or transforms makes accumulated samples stale. Systems publish dirty flags (\['scene','transform','camera','material','lights','env'\] in Guide 02 B.10); when provenance is uncertain choose the conservative full rebuild.

#### Original Guide Page 13

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 12 -->

• Reset discards accumulated state so the next sample starts clean. A fixed-sample job resets once per output

frame and lets no samples survive across frames; an interactive progressive renderer resets on invalidation; a temporal history resets on seek, cut or any arbitrary frame request that breaks the frame sequence (Guide 03 C.10; Ch. 6).
