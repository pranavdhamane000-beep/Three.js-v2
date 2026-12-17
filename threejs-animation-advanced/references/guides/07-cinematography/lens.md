[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Pinhole projection, sensor gates, focal lengths and perspective

**Guide 07** · Corrected PDF 10–11 · Original pages 12–14 · [Page map](../coverage.md)

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Sensor gates, projection and bounds](study-lens.md)

**Related topics**  
[07 · framing](framing.md) · [09 · optics](../09-rendering/optics.md) · [09 · wheel](../09-rendering/wheel.md)

---

## Chapter 3 Camera Geometry and Framing

A shot list says "medium shot, subject 62% of frame height"; this chapter is where that sentence becomes camera coordinates. It builds the pinhole model that three.js actually implements, derives the lens mathematics that filmmakers reason with (focal length, field of view, sensor gates), separates what moving the camera changes from what changing the lens changes, and closes with the corrected, aspect-aware framing algorithm - the single most reused piece of code in the volume, inherited from G01 §17.2 (att. pp.4-5) and verified numerically here.

### 3.1 The pinhole model and three.js PerspectiveCamera

three.js renders with a pinhole (rectilinear) camera model: rays pass through one point and project linearly onto a plane. PerspectiveCamera(fov, aspect, near, far) declares fov as the vertical field of view in degrees (default 50), aspect as width/height, and near/far as the clip range in metres \[6\]. Everything else follows from two triangles. At distance D the frustum's visible vertical extent is h = 2·D·tan(fovY/2), so a subject of height hs at distance D fills the fraction:

fill = hs / (2 · D · tan(fovY / 2)) (vertical, subject centered)

This one equation is the workhorse of the volume: given any two of {fill, D, fovY} it yields the third. It is the "projection" half of the framing problem - it ignores clipping and off-axis cases, which Section 3.6 and 3.5 handle. Worked numbers: a 1.75 m actor at D = 4.55 m with fovY = 42° gives fill = 1.75 / (2·4.55·tan 21°) = 0.501 (a medium-full shot); the same actor at D = 1.72 m needs fovY = 2·atan(0.52/0.62 / (2·1.72)) = 27.7° to hold fill 0.62 for a 0.52 m head-and-chest subject (Chapter 8, shot S2).

Projection into pixels runs through NDC (normalized device coordinates): v.project(camera) maps a world point to x, y in \[-1, 1\] and depth z in \[-1, 1\] after the perspective divide \[51\]. Points with |x| &gt; 1 or |y| &gt; 1 are outside the frame; negative z is behind the near plane. All framing assertions in this volume are NDC assertions, which is what makes them camera-independent and cheap: eight corner projections per check, no ray casting.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 10 -->

#### Original Guide Page 13

> **VERIFIED CORRECTION — PAGE 13 (§3.2) — SENSOR GATE RECONCILIATION WITH GUIDE 09 &amp; THREE.JS PERSPECTIVECAMERA**

> Three.js PerspectiveCamera.setFocalLength(f)  uses filmGauge  (default 35 mm ) on the larger axis ( getFilmHeight() = filmGauge / aspect  for aspect &gt;= 1 ). Under 36 mm  horizontal fit at 16:9 (Guide 09 canonical), 50 mm  yields vFOV = 22.895°  ( 27.0°  corresponds to a 24 mm  vertical 3:2 gate). Both conventions are supported in src/guide_07_cinematography.mjs .

### 3.2 Sensor gates, focal length and the lens-language table

Film language speaks in millimetres, and briefs will too ("35 mm look"). Millimetres only mean something relative to a sensor or film gate - the light-sensitive rectangle behind the lens. The conventional gates \[25\]: full frame (still photography, "35 mm format") is 36 × 24 mm with 43.3 mm diagonal; Super 35 motion picture is 24.89 × 18.66 mm (4-perf); 16 mm is 10.26 × 7.49 mm; IMAX 15/70 is 69.6 × 48.5 mm. The angle of view formula converts gate dimension d and focal length f into an angle:

alpha = 2 · arctan( d / (2 f) ) (d = gate width, height or diagonal)

| Focal length | Horizontal FOV | Vertical FOV | Typical narrative use |
| --- | --- | --- | --- |
| 14 mm | 104.3° | 81.2° | Extreme environments, distortion used deliberately |
| 24 mm | 73.7° | 53.1° | Wide establishing, interiors, dynamic proximity |
| 35 mm | 54.4° | 37.8° | Observational medium shots, "what the eye sees" (approx.) |
| 50 mm | 39.6° | 27.0° | Neutral singles, MCU; minimal size distortion |
| 85 mm | 23.9° | 16.1° | Close-ups, flattering portraits, compressed inserts |
| 135 mm | 15.2° | 10.2° | Long-lens compression, surveillance feel |

Table 3.1 - Focal length to field of view on a 36 × 24 mm full-frame gate (computed from the angle-of-view formula; values match the reference table \[25\])

In three.js the gate is virtual: fovY directly encodes the vertical angle, so the equivalent full-frame vertical focal length is f = 12 mm / tan(fovY/2) (12 mm is the half-height of the 24 mm gate). The workshop sequence's five shots evaluate to 25.7, 48.7, 86.5, 33.2 and 25.7 mm - a 24 / 50 / 85 / 35 / 24 progression that reads exactly like a conventional lens kit (Section 8.4). Keep a mental two-column conversion (fovY degrees ↔ mm on full frame) whenever a brief or a reviewer speaks lens language; never "render 35 mm" without deciding the gate it is relative to.

### 3.3 Moving the camera versus changing the lens

The two classic levers - camera position and focal length - act on the image differently, and conflating them is the most common framing bug in generated video. Subject fill depends on the ratio f/D (image height = f·hs/D by similar triangles through the pinhole), so any change that preserves f/D preserves the subject's size: that is a matched framing. Doubling the focal length while doubling the distance keeps the subject identical in size and angle (the 1.75 m actor subtends 21.8° at 4.55 m with fovY 42°, and 11.0° at 9.10 m with fovY \~22° - both fill 0.50). What changes is everything that is not the subject: at the longer setup the backdrop is magnified less (it sits proportionally closer to the subject in depth) and the space reads compressed; at the shorter setup the background shrinks and the space reads deep. This is the mechanism behind the dolly zoom - zoom out while dollying in (or the reverse) holding the subject constant, invented by Irmin Roberts for Hitchcock's Vertigo and reused for realization shots (Jaws) - the background stretches or compresses while the subject stays fixed \[26\].

Consequences for agents: to make a subject bigger, prefer moving the camera (fill via D) unless the story wants the world to feel closer too; to change the world's scale feeling without moving, change fovY and re-solve D for the same fill. Camera height is the third lever with its own semantics: eye level (adult standing eye height is commonly taken as 1.5-1.7 m - a convention, not a standard) reads neutral; low angles (below the

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 11 -->

#### Original Guide Page 14

eye line, looking up) make subjects powerful \[44\]; high angles diminish or expose. Height changes perspective (what you see over/under things) in ways no lens change can mimic - the levers do not substitute for each other.
