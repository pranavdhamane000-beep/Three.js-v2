[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Plant deformation, gusts, wind phases and shadow agreement

**Guide 08** · Corrected PDF 18–20 · Original pages 24–26 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Instance wind and shadows](study-wind.md)

**Related topics**  
[08 · vegetation](vegetation.md) · [08 · placement](placement.md) · [08 · performance](performance.md) · [04 · smoothing](../04-geometry/smoothing.md)

---

#### Original Guide Page 24

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 23 -->

## 6  Wind: Multi-Scale Motion for Plants

Wind is judged in motion: a still forest reads as fake instantly, and so does one that pulses like jelly. The phenomenological approach - synthesize believable motion from noise bands instead of solving aerodynamics - is the established GPU practice (GPU Gems 3 chapter 6, Renaldas Zioma, Electronic Arts/DICE) and matches Guide 03’s instanced wind recipe, which is the verified core this chapter builds on (03, pp. 26, 41-42 / att. 32, 41-42).

### 6.1 The phenomenological model

GPU Gems 3 chapter 6 (Zioma, "GPU-Generated Procedural Wind Animations for Trees") makes the case for synthesis: tree motion is chaotic, physical per-branch simulation is prohibitive and can look wrong, so motion is composed from periodic functions plus noise, organized as a shallow hierarchy - trunk, branches, leaves - two to three levels deep. The trunk gets a low-frequency lean composed of parallel and perpendicular noise with a small axial rotation; branches get drag/lift-shaped sway with per-branch random phase shifts; leaves flutter at high frequency. The chapter’s mechanical anchor is the oscillator m a(t) + c v(t) + k x(t) = f(t): mass lowers frequency, stiffness raises it - a big stiff tree gets lower amplitude and lower frequency, which is why one amplitude knob per hierarchy level is enough for art direction. Branch rules worth copying: wind-facing branches are pressed toward the trunk (less sway), lee branches flap more, perpendicular branches bend around the parent axis; inertia is faked by releasing suppression when the trunk swings away from the wind.

### 6.2 The profile function and its derivative

Guide 03’s verified recipe animates a flexible blade or branch with a normalized height u = clamp((y - root) / height, 0, 1) from anchored root (u = 0) to free tip (u = 1), displaced along the wind direction by A \* sin(ω t + φ) \* u² - the quadratic profile keeps roots fixed and tips free. The derivative inside the flexible region is 2 A sin(ω t + φ) u / height, and the recipe adjusts normals with a shear-Jacobian term: nY -= slope \* dot(dir, nXZ) (03, p. 26 / att. 32). The source test pins both anchors: offset is exactly 0 at the root, and a numerical derivative matches the analytic slope (03, test.mjs - "wind anchors and Jacobian", att. 44). Keeping the derivative analytic is what lets normals stay coherent with displacement without numerical differencing in the shader.

````js
// Verified core (03, p. 26 / att. 32; full shader install: Chapter 10).
export function windOffset(y, root, height, amp, omega, t, phase) {
  const u = Math.max(0, Math.min(1, (y - root) / height));
  const a = amp * Math.sin(omega * t + phase);
  return { offset: a * u * u,
           slope: (y > root && y < root + height) ? 2 * a * u / height : 0 };
}
````

Listing 4. Wind profile with fixed root and analytic slope (03, att. 32).

### 6.3 Spatially coherent gusts, delay, and instance variation

Single-oscillator wind synchronizes a canopy - every tree nods on the same beat, the classic dead giveaway. Three mechanisms break it, in increasing sophistication:

• Per-instance phase φᵢ drawn from the layout stream and uploaded as an InstancedBufferAttribute (03’s recipe does exactly this). Cheap, kills synchronization, but motion stays locally incoherent.

#### Original Guide Page 25

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 24 -->

• Gust field: sample a scrolling seeded noise field g(x, z, t) (two fBm octaves, advected along the wind direction at gust speed) so whole patches lean together and gusts visibly travel across the scene. Amplitude becomes A \* (base + gustStrength \* g).

• Delayed response: GPU Gems 3’s inertia trick per instance - lerp the applied amplitude toward the gust target with rate k (per-instance from its seed), so light trees snap and heavy trees lag. In shader terms: Aᵢ(t) = mix(Aᵢ, A_target, min(1, k \* dt)) updated per frame on the CPU into an instance attribute, or approximated fully on the GPU with a second, slower noise band per instance (stiffness frequency ωᵢ = ω \* (0.7 + 0.6 \* rand)).

The evaluation contract from Chapter 1 applies with full force: t = frameIndex / fps, never wall clock ("do not use uncontrolled shader wall time in offline shots" - 03, p. 10 / att. 29), and the gust field must be a pure function of (x, z, t) so any frame can be rendered alone. If a per-frame CPU state (the delayed lerp) is used, add the snapshot/replay strategy of the contract: state advances in fixed steps from frame 0 with checkpoints every second, so backward seeks replay deterministically.

### 6.4 Installing wind on instances, with matching shadows

Guide 03’s installWind (03, pp. 26, 41-42 / att. 32, 41-42) is the complete integration pattern, tested on r160 ("wind shares uniforms and restores source resources"; "wind and directional shadow" render - att. 44-45). Its shape, adapted for this guide in env-wind.mjs:

1.  Contract check: InstancedMesh only; no skinned/morphed geometry, no normal maps, no displacement maps, no transparency, opaque base material only; phases array length must equal instance count; otherwise throw - compose custom materials explicitly instead of stacking patches.

2.  Geometry: clone the source geometry, add windPhase as an InstancedBufferAttribute.

3.  Material patch: clone the base material; onBeforeCompile prepends a wind(y) GLSL helper, injects transformed.xz += windDir \* wind(position.y).x at #include &lt; begin_vertex &gt;, and the Jacobian normal correction at #include &lt; beginnormal_vertex &gt;; set customProgramCacheKey to a versioned string so programs cache correctly.

4.  Shadow parity: patch the same displacement into a MeshDepthMaterial (RGBADepthPacking) as customDepthMaterial and into a MeshDistanceMaterial as customDistanceMaterial - directional/spot and point-light shadows then follow the motion instead of staying static.

5.  Bounds: the reference conservatively sets frustumCulled = false; a production adapter may compute inflated bounds instead (03, p. 26 / att. 32).

6.  Ownership: update(t) feeds every pass before render; dispose() restores the borrowed

geometry/material/depth/distance/cull state and frees the clones - the r160 test asserts exactly this restoration.

Adaptation note (r160 → r187)

Limits to state in any deliverable: the recipe targets opaque, unskinned, non-morphing instanced geometry in local Y-anchored space; shadow deformation matches only for directional/spot (depth) and point (distance) shadow paths; and r187 behavior of onBeforeCompile composition matches r160 evidence in kind but re-verify the shader chunk names against your pinned version before shipping a new patch site.

#### Original Guide Page 26

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 25 -->

### 6.5 Coupling wind to the rest of the scene

Wind is a state owner, not a lone effect: it publishes the same direction and strength the rain system slants by (Ch. 7), the gust field scatters mist and seeds, and sheltered cells (Ch. 3 §3.8) can read the field to damp amplitude - one wind field, many consumers. Keep the wind → wetness → vegetation chain one-way: wind never reads vegetation state, so motion cannot feed back into placement and destabilize determinism. For close-ups, add a leaf-flutter band (high frequency, small amplitude, same phase attribute) on leaf-quad materials only; trunks should never flutter.

### 6.6 Errors and checks

| Symptom | Likely cause | Correction |
| --- | --- | --- |
| Whole canopy nods in unison | Single oscillator, no per-instance phase | Seeded phase attribute; add gust field (§6.3) |
| Roots slide on the ground | u profile starts at 0 offset but normal correction moves shading | Verify windOffset(0,...).offset == 0; keep normal slope zero at root |
| Shadows stay still while plants move | customDepthMaterial/customDistanceMateria l not patched | Patch both with the same displacement (03 recipe step 4) |
| Wind disappears with transparent leaves | Recipe excludes transparent bases | Opaque base only; compose custom materials explicitly (03 contract check) |
| Twigs snap while trunks barely move | One stiffness for all levels | Per-hierarchy amplitude/frequency; delayed response for heavy instances |
| Culling hides swaying tips at frame edge | Bounds not inflated | frustumCulled = false or inflated bounds (03 reference) |
| Motion differs between runs at same frame | Wall-clock time or Math.random in the path | t = frameIndex/fps; seeded phases only |

Table 12. Wind troubleshooting.
