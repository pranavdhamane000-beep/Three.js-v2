[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Interpolation, easing, bounds and quaternion rotation

**Guide 06** · Corrected PDF 9–11 · Original pages 13–16 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Original diagrams**  
[Figure 4-1 on p. 15](../../corrected-research-guides/.working/06-motion-and-biomechanics-complete.pdf#page=15)

**Related topics**  
[06 · face](face.md) · [07 · staging](../07-cinematography/staging.md) · [07 · continuity](../07-cinematography/continuity.md)

---

## 4   Keyframes, Interpolation, Easing and Rotation

### 4.1  A. Choice and intent

Keyframes freeze the shape of a motion; interpolation and easing decide its quality. Choose authored tracks when a motion must hit exact poses at exact times (a punch, a door beat); choose procedural curves when the motion is a family (walk at any speed). The two combine: clips give the pose anchors, drivers give the continuum between them. Underspecified brief ("make it feel snappy") maps to: timing = fewer frames, spacing = ease-out on the attack (C4.3), plus one overshoot bounce when the object is soft or cartoonish (C4.5).

### 4.2  B. Track types and the declarative API

r187 provides six track types; this volume uses three: VectorKeyframeTrack (position/scale), QuaternionKeyframeTrack (rotation) and NumberKeyframeTrack (morph influences, scalar material channels, hinge angles). Track names bind through PropertyBinding paths: 'nodeName.position', 'nodeName.quaternion', root-level '.property' when the mixer root is the animated object, 'parentName/nodeName.property' for deeper targets (02 p. 33 / att. 16; parse grammar quoted at C5.4). Guide 01 formalizes a declarative front end (16.2, att. 5):

Declarative animate() surface (01 p. 55 / att. 5), compiled to KeyframeTracks

````js
animate(target, {
  property: 'rotation.y',                        // PropertyBinding path
  keyframes: [ { t: 0,  v: 0, ease: 'cubic-in-out' },
               { t: 60, v: Math.PI * 2 } ],
  interpolation: 'linear' | 'smooth' | 'cubic' | 'discrete',
  loop: true | { mode: 'loop' | 'pingpong', count },
  clip: 'openLid',                               // group into named clips
});
// Easing beyond three's built-in modes is compiled to cubic-bezier
// sampling at track-build time: monotone sampling into N = 16 subkeys,
// deterministic and mixer-compatible (01 p. 55 / att. 5).
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 8 -->

#### Original Guide Page 14

### 4.3  C. Why interpolation quality matters

C0 continuity (no position jump) is the minimum; a C0-only path reads as teleport when sampled densely (validator V5.1 treats a discontinuity above maxSpeed x dt x 1.5 as a teleport error, 01 p. 69 / att. 12). C1 (continuous velocity) is what limbs need - a knee whose speed reverses instantly reads as a pop. C2 (continuous acceleration) is what weight needs: motion reads heavy when force (the derivative of momentum) changes smoothly, and reads mechanical when acceleration jumps. This is why the default for stylized 3D is ease-in-out on position channels; linear interpolation is reserved for constant-rate effects (belt sanders, conveyor belts, slow drifts).

The three built-in modes map exactly: InterpolateDiscrete holds values (discrete events); InterpolateLinear is C1 piecewise

(and for QuaternionKeyframeTrack it is slerp through QuaternionLinearInterpolant);

InterpolateSmooth gives C1-per-segment cubic (Catmull-Rom style) easing across keys. One verified r187 quirk: QuaternionKeyframeTrack sets InterpolantFactoryMethodSmooth = undefined, so InterpolateSmooth silently has no smooth implementation there \[30\] - keep quaternion tracks linear (slerp) and put ease-in-out on vector or scalar tracks instead (02 p. 34 / att. 17, now verified against r187 source).

Easing library

| Name | Formula (u in \[0, 1\]) | Continuity at keys | Typical use |
| --- | --- | --- | --- |
| none / linear | u | C1 per segment, C0 overall | constant-rate, mechanical |
| sine.inOut | 0.5 - 0.5 cos(pi u) | C1, near-C2 at rest | gentle settles, breathing |
| power2.inOut | u&lt;0.5 ? 2u2 : 1 - 2(1-u)2 | C1 | camera moves, body shifts |
| power3.out | 1 - (1-u)3 | C1 (zero entry velocity) | arrivals, overshoot attacks |
| power4.in | u4 | C1 (zero exit velocity) | wind-ups, anticipation |
| expo.inOut | u==0 ? 0 : u==1 ? 1 : 210u-10/2 scaled | C1 approx | very fast attacks |
| cubic-in-out (bezier) | cubic-bezier(0.65, 0, 0.35, 1) sampled into 16 subkeys | C1 | general limb moves |

Table 4-1. Deterministic easing set (whitelist from B.5 / att. 29 plus none/linear). ease(u) applies to the segment ending at the key that names it.

Worked example: velocity contrast

A wrist lifts 0.50 m over 24 frames (0.8 s). Linear spacing: peak speed = 0.625 m/s throughout - the hand leaves and arrives at full speed, reading as a robotic swipe. Smoothstep (sine.inOut): peak speed = 1.5 x 0.625 = 0.9375 m/s at u = 0.5 (derivative of 3u2 - 2u3 peaks at 1.5), with zero entry and exit velocity - the hand departs, cruises

and settles. Same endpoints, same duration, different creature. This is spacing in the animator's sense: the drawings exist, the timing table is identical, and only the spacing differs (C1 of the twelve-principles discussion in C10 preface and \[21\]).

### 4.4  D. Bounded interpolation: the critically damped spring

When a channel must chase a moving target (aim, follow, settle), a bounded impulse response beats hand-keyed bezier curves. The workhorse is the damped harmonic oscillator driven toward xt:

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 9 -->

#### Original Guide Page 15

x'' + 2 zeta omega0 x' + omega0 2 (x - xt) = 0, evaluated with semi-implicit Euler at fixed dt (C8.4 gives the

stability limit dt &lt; 2 / omega0).

Damping ratio zeta decides the character: zeta &lt; 1 overshoots and rings; zeta = 1 is critically damped - the fastest approach with no overshoot; zeta &gt; 1 crawls in sluggishly. Fig. 4-1 plots all four. Rule of thumb: zeta = 1 for aiming and camera, zeta = 0.6-0.8 for soft tissue and hair, zeta = 0.3-0.5 only for deliberate cartoon bounce. For a fixed settling budget: 2 percent settling time of the critically damped case is about 5.8 / omega0 seconds, so omega0 = 10 rad/s settles in roughly 0.6 s - a handy way to convert "settle within N frames" into a parameter.

Figure 4-1. Unit-step response of x'' + 2 zeta omega x' + omega2 x = omega2, omega = 10 rad/s, semi-implicit Euler at dt = 1/240

(author-computed). Overshoot exists only for zeta &lt; 1.

### 4.5  E. Rotation: quaternions and the Euler unwrap

| Problem | Contract / algorithm |
| --- | --- |
| Scalar hinge (door, knee flexion) | Tween the unwrapped scalar angle; write it to the one axis. No Euler wrap artifacts possible. |
| Free rotation between two fixed poses | Tween scalar u in \[0, 1\], then q = normalize(slerp(qA, qB, u)) from fixed normalized endpoints. |
| Quaternion crossfade of two poses | slerp with hemisphere check: if dot(qA, qB) &lt; 0 negate qB first (three.js slerp handles the short path; explicit check guards hand-built inputs). |
| Track interpolation | QuaternionKeyframeTrack: linear = slerp \[30\]; InterpolateSmooth unavailable \[30\]. Store unit quaternions (V5.2 checks norms and flip continuity). |
| Camera orbit | Tween azimuth unwrapped, radius, height; compute xyz via sin/cos; evaluate aim then lookAt; never tween Euler and aim concurrently (B.7 / att. 31). |

Table 4-2. Rotation decisions (A.4 / att. 15 problem table, plus verified r187 interpolation behaviour \[30\]).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 10 -->

#### Original Guide Page 16

### 4.6  F. Skill extraction

Rules: (1) positions ease in-out by default; linear only for constant-rate; (2) rotation = slerp between fixed normalized endpoints or an unwrapped scalar; never per-axis Euler interpolation; (3) chasing channels use a critically damped spring, zeta chosen from the feel table above; (4) any ease name must come from a registered deterministic whitelist (Table 4-1); (5) validate every generated clip with the C6.3 checks before use. Signatures: buildEaseTrack(property, keys, {subkeys = 16}) -&gt; KeyframeTrack; springStep(state, target, {w0, zeta, dt}) -&gt; state. Sources: \[21\] (principles context), 01 pp. 55, 85-86 (att. 5, 14-15), 02 pp. 29-31 (att. 29-31), \[30\].
