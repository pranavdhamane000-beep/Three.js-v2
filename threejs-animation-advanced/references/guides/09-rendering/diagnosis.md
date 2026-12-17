[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Motion checks, artifacts and production gates

**Guide 09** · Corrected PDF 40–41 · Original pages 45–47 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[04 · diagnosis](../04-geometry/diagnosis.md) · [05 · diagnosis](../05-materials/diagnosis.md) · [06 · diagnosis](../06-motion/diagnosis.md) · [07 · diagnosis](../07-cinematography/diagnosis.md) · [08 · diagnosis](../08-environments/diagnosis.md)

---

## Chapter 11. Troubleshooting and Visual QA

This chapter is the production-facing error catalog for temporal work, extending Guide 03’s VQ1-VQ6 gates and Guide 02’s validators with temporal-specific checks. Several artifacts are only visible in motion - a static frame passes every test - so the review protocol names them explicitly.

### 11.1 Symptom table

| Visible symptom | Likely causes | How to distinguish | Remedy |
| --- | --- | --- | --- |
| Strobing / judder on motion | shutter too short; no temporal sampling; output at wrong fps | step through captured frames: hard displacement, no trail; check ffprobe r_frame_rate | 180° shutter; K ≥ 4 subframes; confirm encoder fps matches shot |
| Blur shows discrete copies | K too small for blur width | count copies along a trail (compare with Table 9-2) | raise K, enable in-stratum jitter, or velocity route |
| Double image at object edges | velocity taps not symmetric; tap count too low | only on velocity route; center tap present? | symmetric \[-0.5, +0.5\] taps, N ≥ 16, velocity scaled by angle/360 |
| Ghosting / trails after movers | TAA history accepted on disocclusion; dirty-state routing missed a change | appears only with history effects; check the update/reset order log | velocity/depth rejection + neighborhood clipping; reset on invalidation and cuts |

#### Original Guide Page 46

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 45 -->

| Visible symptom | Likely causes | How to distinguish | Remedy |
| --- | --- | --- | --- |
| Wrong-frame content after a seek | stateful subsystem (physics, emitters, shader phase) kept state | re-render same frame twice: bytes differ | audit ownership table 4.5; make evaluation a pure function of t |
| Moving highlights dim during motion | tone mapping applied per subframe | blur region darker than the same pose rendered sharp | NoToneMapping during accumulation; single OutputPass |
| Spokes crawl or rotate backward | temporal aliasing (spoke-pass &gt; fps/2) | compute spokes × rev/s vs fps/2 | reduce rate, raise fps, or adopt as style |
| Shimmer on static edges | spatial aliasing only | static scene, static camera still shimmers | MSAA/SMAA/FXAA or TAA (sequential only) |
| Noise flickers across frames | path SPP too low; clamps hiding it | compare N and 2N: noise halves (∝ 1/√N) | raise N 4× to halve; MIS on; enlarge emitters |
| Frame order wrong / gaps in video | unbounded queue; produce/consume race; odd dimensions | ffprobe nb_read_frames vs frameCount | bounded ordered queue with backpressure; even W/H; callback-based writes |
| Upside-down frames | GL readback rows bottom-up into top-down ImageData | only on readRenderTargetPixels route | flipRGBA before PNG encode (Ch. 2.4) |
| Washed-out or double-toned image | tone mapping applied twice or never | inspect pass chain; render a linear ramp | exactly one OutputPass; verify linear targets carry no sRGB tag |
| DOF halo around sharp foreground | screen-space DOF leakage | defocused background color bleeding into silhouette | depth-rejecting taps, foreground dilation, or path-traced lens |
| Black or partial captures | drawing buffer consumed before toBlob; async completion not awaited | intermittent, load-dependent | same-task capture or preserveDrawingBuffer; await completion contract |

### 11.2 Checks that must run in motion

• Trail legibility test. Play the shot at 1× and at 0.25×: a correct 180° blur reads as motion at 1× and as a smooth streak at 0.25×; banding copies at 0.25× mean K is too low.

• Occlusion crossing test. Scrub frame by frame across the post crossing: the wheel must fade through the silhouette, not pop (Section 9.3).

• Focus-pull continuity. Watch highlight bokeh discs during the pull: their diameter must change smoothly; a

jump on the first frame means linear easing.

• Spoke stability. Watch the wheel stop: spokes must not appear to rotate backward during deceleration (they

will, if the pass rate exceeds Nyquist mid-spin).

• Re-render equality. Frames 0, mid, last re-rendered after the batch must hash identically (same backend); a

shuffled request 0, 33, 59, 0 must match its first render.

• Encoder trust but verify. ffprobe count/dimensions/rate plus blackdetect and freezedetect as review flags;

intentional fades and holds are legitimate (Guide 03 p. 15).

### 11.3 Production gates for temporal work

| Gate | Acceptance evidence |
| --- | --- |
| TQ1 shutter correctness | scheduler unit output matches hand-computed times (Table 9-1 offsets); first/last frame windows clipped and weights renormalized |
| TQ2 exposure linearity | accumulated flat-field render equals single render (within rounding) for a static scene at K = 1 vs K = 8 |

#### Original Guide Page 47

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 46 -->

| Gate | Acceptance evidence |
| --- | --- |
| TQ3 determinism | same-frame re-render byte equality (L1); shuffled order equality; documented tolerance if fixed-device equality fails |
| TQ4 statelessness | backward seek reproduces bytes; no subsystem’s state differs after seeking (audit log of evaluateAtTime calls) |
| TQ5 delivery integrity | exact frame count, dimensions, fps via ffprobe; ordered writes; queue stops on injected consumer failure |
| TQ6 resource lifecycle | repeated job runs show stable GPU/CPU budgets; targets disposed by owner; no context loss at shot end |

These extend - not replace - the existing validators: Guide 01’s V5 (animation) and V6 (rendering) families and Guide 03’s VQ1-VQ6 production gates remain the umbrella; TQ gates are their temporal-specialized instantiations. The deliberately-invalid fixtures pattern carries over: inject a wrong K, a tone-mapped subframe and an unclipped shutter window across a cut, and assert each gate fires.
