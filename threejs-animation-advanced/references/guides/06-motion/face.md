[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Gaze, blinks, FACS and competing expressions

**Guide 06** · Corrected PDF 27–29 · Original pages 35–36 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[06 · interpolation](interpolation.md) · [07 · staging](../07-cinematography/staging.md) · [07 · continuity](../07-cinematography/continuity.md)

---

#### Original Guide Page 35

## 12   Facial Animation and Gaze

### 12.1  A. Scope

The face sells intent. For code-only characters the working set is: gaze (eyes + head coordination), blinks, brow actions, jaw/lip actions, mapped onto procedural morphs (C5.4). What follows gives the timing numbers from the literature, a FACS-to-morph mapping, and the rule for combining competing influences safely.

### 12.2  B. Gaze shifts: eyes lead, head follows

Saccades complete in 30-100 ms with peak velocities up to roughly 600 deg/s, and a sudden target triggers them after a latency of about 200 ms \[18\]; when the head joins a large gaze shift, eyes and head move together with the eyes leading and the vestibulo-ocular reflex counter-rotating the eyes during the head turn to keep the target fixated \[19\]. Animation recipe at 30 fps (staged from the literature, assumption on frame splits): eyes snap to the target in 2-3 frames (saccade); head starts 1-2 frames later and eases over 6-10 frames (power2.inOut), covering the large-angle part; eyes counter-rotate by 20-40 percent of the head motion during the turn so the net gaze stays on target. For slow deliberate looks, lengthen the head phase and skip the counter-rotation.

### 12.3  C. Blinks

Spontaneous blinks occur at roughly 12-20 per minute in adults \[17\]\[29\]; one blink lasts about 0.1-0.4 s, closing faster than it reopens \[17\]. Recipe: closure 2-3 frames (power3.out), reopen 4-6 frames (sine.inOut); schedule from the seeded stream (blink at frames 118, 176 with hash32 jitter) so the shot replays identically (C2.4). Blinks cluster at gaze-shift ends and before/after speech emphasis; a blink during the door effort (C14) is the cheapest "alive" cue available. The eyelid also rides downward gaze slightly (gaze-evoked lid movement) - a 10-20 percent eyelid follow of eye pitch is a safe stylization (assumption).

### 12.4  D. FACS action units to procedural morphs

FACS decomposes expressions into Action Units (AUs) - named, anatomically grounded muscle actions \[20\]. The table maps the AUs this volume uses onto morph targets a code-built face can generate (sphere-masked vertex deltas around the relevant regions, the same technique Guide 01 uses for 'blink', 01 p. 55 / att. 5).

| AU | Name | Procedural morph (delta region) | Typical peak weight |
| --- | --- | --- | --- |
| AU1 | Inner brow raiser | inner-brow up delta | 0.4-0.7 (surprise, worry) |
| AU2 | Outer brow raiser | outer-brow up delta | 0.4-0.6 |
| AU4 | Brow lowerer | brow down + slight lid narrow | 0.3-0.8 (effort, frown) |
| AU5 | Upper lid raiser | upper-lid open delta | 0.3-0.6 (surprise) |
| AU6 | Cheek raiser | cheek up delta | 0.3-0.5 (Duchenne smile) |
| AU7 | Lid tightener | lid narrow delta | 0.2-0.5 (glare, effort) |
| AU12 | Lip corner puller | smile delta (corners up/back) | 0.4-0.8 |
| AU15 | Lip corner depressor | corners down delta | 0.2-0.4 |
| AU25 | Lips part | upper-lip lift small | follows jaw 0.3-0.8 |
| AU26 | Jaw drop | jaw rotation + lower-face delta | 0.2-0.6 (talk, surprise) |

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 30 -->

#### Original Guide Page 36

| AU | Name | Procedural morph (delta region) | Typical peak weight |
| --- | --- | --- | --- |
| AU43 | Eyes closed | blink morph (full) | 1.0 during blink |

Table 12-1. AU to morph mapping \[20\]; weights are per-frame influence contributions.

### 12.5  E. Combining competing influences safely

Influences add linearly and then clamp; conflicting AUs on one channel resolve by subtractive opposition with clamping, so the result always stays in \[0, 1\]. Formal rule: for each morph m, wm = clamp( sumk ak gkm , 0, 1 ), where ak is AU k's activation and gkm its signed gain into morph m (positive = drives toward m, negative = opposes).

Numeric example (one frame, effort + look at the door handle): activations a = {AU4: 0.5 (effort frown), AU7: 0.3, AU12: 0.2 (faint polite smile), AU26: 0.3 (slight jaw set), AU43-blink: 0}. With gains g = {AU4 -&gt; browDown +1.0, lidNarrow +0.6; AU7 -&gt; lidNarrow +0.8; AU12 -&gt; smile +1.0, browDown -0.15; AU26 -&gt; jaw +1.0, lipsPart +0.7}, the morph weights are: browDown = clamp(0.5 x 1.0 - 0.2 x 0.15, 0, 1) = 0.47; lidNarrow = clamp(0.5 x 0.6 + 0.3 x 0.8, 0, 1) = 0.54; smile = 0.2; jaw = 0.3; lipsPart = 0.21. The clamp cannot overdrive a morph past its authored extreme, so no combination produces broken geometry - the worst case is a visually flat maximum. For genuinely incompatible pairs (full AU43 blink vs AU5 wide-open), the later-activated AU wins by a documented priority order rather than averaging, because averaging a blink with wide-open eyes produces a permanent squint.

### 12.6  F. Timing pattern, asymmetry, correctives

• Expression timing at 30 fps (artist starting points, assumption): attack 2-4 frames, hold 6-20, release 6-10;

release always slower than attack.

• Asymmetry: apply a per-side gain of 0.85-1.0 with the bias drawn from hash32(seed) per expression -

perfect symmetry reads synthetic.

• Corrective morphs: when two AUs combine in a region and the sum looks wrong (deep frown while jaw

wide), author a corrective delta and drive it with the product term wA x wB (second-order interaction), e.g. frownJawFix = browDown x jaw x 0.4.

• The whole facial layer is a stage-3 driver: it writes morphTargetInfluences directly, reads only (frame, seed,

event state), and owns its channels (Table 2-1) - no clip competes with it in the worked example.

Extraction: signature faceEvaluate(frame, events) -&gt; {morphWeights, eyeRotations, headYaw}. Rules: saccade 2-3 frames then head follows; blink closure faster than opening; additive clamped AU gains with priority for incompatible pairs; corrective morphs as product terms. Sources: \[17\], \[18\], \[19\], \[20\], \[29\], C5.4.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 31 -->
