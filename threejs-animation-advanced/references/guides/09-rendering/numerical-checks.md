[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Original numerical verification and provenance

**Guide 09** · Corrected PDF 48–49 · Original pages 54–56 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Camera optics, projection and tracking](study-lens.md) · [Thin lens, focus pulls, budgets and history](study-focus.md)

---

## Appendix A. Numerical Verification Script

Every number quoted in this guide is reproduced by this script (condensed from the full verification run; Python 3, no dependencies). Run it after any change to the shot contract to regenerate Tables 9-1, 9-2, 9-3 and Section 9.4.

````python
verify.py - reproduces all worked-example numbers
import math
FPS = 24.0
f_px = 50.0 / (36.0 / 1920) # 50 mm lens on a 36 mm / 1920 px sensor
def blur(v, angle): # v in m/s at depth Z = 6 m
return f_px * v / 6.0 * (angle / 360.0) / FPS
# --- shutter ---
for a in (90, 180, 360):
````

#### Original Guide Page 55

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 54 -->

````python
T = (a / 360.0) / FPS
print(f"{a:3d} deg: T = {T*1000:.4f} ms = 1/{1/T:.0f} s")
T180 = 0.5 / FPS
offs = [-T180/2 + (k + 0.5) * (T180/8) for k in range(8)]
print("8 strata midpoints (ms):", [round(o*1000, 4) for o in offs])
print(" in frame units:", [round(o*FPS, 5) for o in offs])
# --- motion ---
v_img = f_px * 3.0 / 6.0 # hub translating 3 m/s at Z = 6 m
print(f"v_img = {v_img:.2f} px/s = {v_img/FPS:.2f} px/frame")
for a in (90, 180, 360):
print(f" blur {a:3d} deg = {v_img * (a/360)/FPS:.2f} px")
print("spoke-pass 1 rev/s:", 8*1.0, "Hz vs Nyquist", FPS/2)
# --- thin lens ---
A = 50.0 / 2.8 # aperture diameter, mm
def coc_px(Z, s): # exact thin-lens CoC in pixels
Zm, sm = Z*1000, s*1000
vZ = 50.0*Zm/(Zm-50.0); vs = 50.0*sm/(sm-50.0)
return A*abs(vZ-vs)/vZ / (36.0/1920)
def dof(s, c=0.03): # exact near/far for CoC limit c (mm)
sm = s*1000
Zn = A*50*sm/(c*(sm-50)+A*50); Zf = A*50*sm/(A*50-c*(sm-50))
return Zn/1000, Zf/1000
print("CoC wheel@6m, focus 3 m:", round(coc_px(6,3), 2), "px")
print("DoF focus 3 m:", [round(x,3) for x in dof(3)])
print("DoF focus 6 m:", [round(x,3) for x in dof(6)])
print("hyperfocal:", round(50.0**2/(2.8*0.03)/1000, 2), "m")
def pull(f, a=12, b=60): # smoothstep 3 -> 6 m, frames 12-60
if f <= a: return 3.0
if f >= b: return 6.0
u = (f-a)/(b-a); u = u*u*(3-2*u)
return 3.0 + 3.0*u
for f in (12, 24, 36, 48, 60):
print(f" frame {f:2d}: focus {pull(f):.3f} m, wheel CoC "
f"{coc_px(6, pull(f)):.2f} px")
````

Expected output (abridged): 180 deg: T = 20.8333 ms = 1/48 s; midpoints ±1.3021, ±3.9062, ±6.5104, ±9.1146 ms; v_img = 1333.33 px/s = 55.56 px/frame; blur 13.89 / 27.78 / 55.56 px; CoC 8.07 px; DoF (2.729, 3.330) and (5.000, 7.499) m; hyperfocal 29.76 m; pull 8.07 / 5.88 / 2.68 / 0.68 / 0.00 px. The full script including memory budgets and tracking-camera symmetry is archived with this guide’s build files.

### A.2 Document provenance and regeneration

This volume was assembled from the three supplied source guides (all excerpts cited by guide, original page and attachment page throughout), the primary sources of Section 14.1, and original derivations for the material the sources left open: shutter scheduling, the accumulation route, the motion-vector derivations, the thin-lens numbers and the worked example. Three properties hold for every quantitative claim:

• Every number in Chapters 3, 7, 8 and 9 is reproduced by the script in Section A.1; the hand-computed spot

checks in the text match its output.

• Every API statement about Three.js r187 is taken from the published r187 release source or official documentation (Section 14.1), or is quoted from the source guides with their attribution; nothing else is asserted as verified.

• Every listing in Chapters 4, 5, 9 and 10 is author-written reference code for a pinned three@0.187.0; it has not been executed. The executed evidence base is exactly the r160 CPU/queue/FFmpeg test set recorded in the source guides (Section 12.2).

#### Original Guide Page 56

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 55 -->

To regenerate or extend this guide: update the shot contract in Section 10.3, rerun the verification script to refresh the numeric tables, re-check any changed API claim against the pinned release, and rerun the TQ gates of Section 11.3 on the implementation machine before trusting a rendered frame. A future agent holding only this PDF therefore has the full derivation chain from brief to number to code to acceptance test.
