[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Emitters, curl fields, trails, rain, wetness and runoff

**Guide 08** · Corrected PDF 20–22 · Original pages 26–28 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Rain timeline, wetness buffers and replay](study-rain.md)

**Related topics**  
[05 · stone wood](../05-materials/stone-wood.md) · [08 · water](water.md) · [08 · sky](sky.md) · [08 · forest](forest.md) · [08 · forest listing](forest-listing.md) · [08 · placement](placement.md) · [07 · cuts](../07-cinematography/cuts.md)

---

## 7  Weather, Particles and Outdoor Light

Weather ties the scene together: rain darkens the ground the moisture field predicted, wind slants it, the sky matches the fog, and shadows land where the sun says. This chapter supplies the deterministic particle machinery (emitter contract, curl fields, pooling, trails), the recipe table for rain/smoke/fire/wisps, the rain-wetness-runoff state sharing, and the outdoor lighting rig with its shadow diagnostics - the largest single import from Guide 03 (pp. 34-37 / att. 33-36).

### 7.1 The emitter contract

Guide 01 chapter 18 formalizes one emitter schema for every effect (01, p. 40 / att. 9; Guide 02 retires its own emitter in favor of it - 02, p. 38 / att. 15): a spawn distribution (point/sphere/box/disc/meshSurface/curve, optionally field-driven), a rate or burst schedule, a lifetime range, forces (gravity, drag, wind, curlNoise, attract, vortex), appearance (quad/streak/mesh, scale and opacity over life), blend mode and a seed. Two evaluation strategies are selected per effect (01, pp. 40-41 / att. 9-10): closed-form - for constant or analytically integrable forces, particle state at any t is a function of (birth b, index i, seed) via kinematics, giving random access to any frame, ideal for scrubbing and offline capture; and fixed-step replay - for curl fields and couplings, simulate

#### Original Guide Page 27

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 26 -->

forward at fixed dt with checkpoints for O(1) random access. Rendering is one InstancedMesh or one BufferGeometry with per-instance attributes (01, att. 10). The contract’s determinism note: same states plus same backend produce identical images; across backends only tolerance comparison holds.

Closed-form rain, concretely. Spawn (xᵢ, zᵢ) on the plot, yᵢ = spawnHeight, birth bᵢ staggered so count stays steady: with lifetime L and fall time T = spawnHeight / vFall, frame t evaluates y = yᵢ - vFall \* (t - bᵢ) mod T exactly - no integration, seeking free, and the streak geometry is one elongated quad per drop tilted by wind. This is the pattern env-weather.mjs uses; recycling is the modulo, not a pool.

### 7.2 Curl fields, pooling and trails

Smoke and wisps must not converge to points or escape to infinity; both defects come from velocity fields with nonzero divergence. The fix is curl noise (Bridson, Hourihan, Nordenstam, "Curl-Noise for Procedural Fluid Flow", ACM TOG 26(3) art. 46, 2007 - paper): build a smooth potential ψ and use v = curl(ψ), divergence-free by construction. Guide 02’s verified makeCurlField builds ψ from three offset 2D noise slices (two partials zero by construction), six noise evaluations per particle per step (02, p. 36 / att. 16). Its documented limits: keep field scale ≥ 0.3 on unit scenes (derivatives of a flat field are noise), fixed dt is mandatory, and above about 20k CPU particles move to instanced/GPU paths with the contract unchanged (02, p. 39 / att. 19).

Pooling closes the loop for burst effects: pre-create objects and cycle them through acquire/release instead of constructing scene nodes at effect time - faster and free of GC pauses mid-shot (02, pp. 37-38 / att. 17-18; the audit row tracks it as optimization.mjs Pool with test AT-P5). Ribbon trails are a ring buffer of recent positions rebuilt into a triangle strip with pre-allocated geometry and drawRange, width tapering head-to-tail and per-vertex alpha fading with age; the side vector is segment-direction crossed with world up, unstable for vertical motion - cross with camera-right or reuse the last valid side vector (02, att. 18-19). PointsMaterial fades globally, not per particle: per-particle alpha needs the custom shader path or vertexColors (02, att. 19).

### 7.3 Recipe table (retained from the sources)

| Effect | Spawn | Field | Material notes |
| --- | --- | --- | --- |
| Rain | random x/z over area, y near top, life = fall time | constant gravity, no curl | small size, high count, depthWrite off; streaks via elongated sprite or LineSegments |
| Smoke | clustered at source, small random velocity | curl + gentle upward bias | normal blending (not additive), soft circular sprite, grow size over life |
| Fire | dense spawn at base, upward velocity | curl, high frequency + strong up bias | additive, color ramp orange → yellow via vertex colors, short lifetime |
| Energy wisps | orbit anchors around subject | curl + centripetal pull | additive, small size, long life; pair with Trail |
| Shockwave | ring mesh at impact | authored scale animation | scale = ease(t), opacity = 1 - t; deterministic easing |
| Sparks/debris | radial burst at impact | gravity + ground bounce | pooled small meshes; decal optional |

Table 13. Standard effects as parameter sets (Guide 02 table 6, 02, p. 39 / att. 19).

The source acceptance tests AT-P1-P5 remain the bar (02, pp. 39-40 / att. 19-20): identical buffer hashes over 600 fixed steps (determinism); 500 particles in a curl field never leave a closed box with bounded speeds (divergence preservation); constant count with staggered age reset on recycle; trail drawRange and monotonic alpha; pool stability with no post-warm-up construction.

#### Original Guide Page 28

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 27 -->

### 7.4 Rain, wetness and runoff share state

The realism brief ("after rainfall") is a state machine, not three independent effects. One weather state object owns: rainIntensity \[0, 1\] (drives emitter rate, streak tilt from wind, cloud opacity), wetness field W(x, z) on the terrain grid (0-1; rain raises W toward saturation, sun and wind dry it back with an exponential half-life of minutes), and runoff - when W saturates, excess routes through the D8 accumulation as a temporary thin-water depth, exactly the virtual-pipes layer of §4.6 with small dt. Consumers read, never write: the terrain material darkens by W (albedo \* (1 - 0.3 W), roughness down), foam width in the water material widens with W, puddle gloss appears where local depression depth exceeds a threshold. The chain stays one-way (weather → terrain → water look), which keeps seeking possible: to render frame 5000 alone, replay the weather state forward in fixed steps from its checkpointed history.
