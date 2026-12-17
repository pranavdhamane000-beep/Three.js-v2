[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Waves, derivatives, foam, shorelines, streams and oceans

**Guide 08** · Corrected PDF 12–15 · Original pages 16–20 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Analytic stream, shoreline and foam](study-water.md)

**Related topics**  
[05 · stone wood](../05-materials/stone-wood.md) · [08 · rain](rain.md) · [08 · sky](sky.md) · [08 · fields](fields.md) · [08 · terrain](terrain.md) · [08 · erosion](erosion.md) · [04 · noise](../04-geometry/noise.md)

---

## 4  Water: Waves, Streams and Foam

Water is where cheap approximations earn their keep. A scene needs a moving, correctly-lit surface, foam where water meets land or flow concentrates, and wetness on the banks - not a Navier-Stokes solve. This chapter builds that ladder: analytic displacement waves with exact derivatives (Guide 03), Gerstner chop for open water (GPU Gems 1), a shoreline/foam mask baked from a distance field, and a virtual-pipes shallow-water layer reserved for flow that must obey the terrain.

### 4.1 Choosing the water model

#### Original Guide Page 17

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 16 -->

| Scene need | Model | Limit |
| --- | --- | --- |
| Pond / calm lake / stream surface | Sum of directional sine waves + shoreline mask (Ch. 10 env-water.mjs) | No cross-wave crests; fine below 20 m visibility |
| Open water with chop | Gerstner sum, Q from steepness (GPU Gems 1) | Self-intersection if total steepness &gt; 1; no flow |
| Flow that must follow terrain, rise/fall, interact with banks | Virtual pipes shallow water (§4.6) | Explicit dt limit (CFL); CPU cost |
| Large ocean, whitecaps, swell spectrum | Spectral synthesis (Tessendorf FFT) - out of scope | FFT per frame + spectrum data: heavy in pure JS, breaks the no-asset rule only marginally but the cost rule badly |

Table 8. Water decision ladder. The reference implementation ships rows 1 and 2.

### 4.2 Analytic waves with exact derivatives

Guide 03’s verified surface function (03, pp. 24, 39 / att. 30, 40) displaces a subdivided XZ plane and, crucially, computes the normal from the analytic derivative rather than finite differences. For each wave i with unit direction d, amplitude A, wavenumber k = 2π/λ, angular frequency ω = 2π/T and phase φ:

• Height: h(x, z, t) = Σ Aᵢ sin(aᵢ), aᵢ = kᵢ (dᵢ · (x, z)) - ωᵢ t + φᵢ.

• Slope: ∂h/∂x = Σ Aᵢ kᵢ dᵢ.x cos(aᵢ); same in z.

• Normal: n = normalize(-∂h/∂x, 1, -∂h/∂z).

The source test suite pins this exact contract on r160: a central-difference estimate of the derivative matches the analytic slope to 1e-7, and the surface is time-repeatable (03, test.mjs, att. 44 - "wave derivative normal and time repeat"). That test is evidence the recipe is numerically sound, and Chapter 11 re-uses it as an acceptance check.

Gerstner chop. Sine waves roll but do not pinch. Gerstner waves displace horizontally toward the crest as well as vertically; GPU Gems 1 chapter 1 states the position as P(x, y, t) = (x, y, 0) + Σ Dᵢ Qᵢ Aᵢ sin(wᵢ (Dᵢ · (x, y)) - Sᵢ t) with Qᵢ the steepness, and builds the normal from the partial-derivative binormal/tangent pair B and T via N = B × T (GPU Gems 1, ch. 1, eqs. 9-12). Its authoring guidance, verified from that chapter: use about four geometric waves (plus texture-scale detail waves if you add normal perturbation), pick wavelengths between half and double a median value, keep the amplitude/wavelength ratio constant, and drive steepness by a single artist parameter Q in \[0, 1\] with Qᵢ = Q / (wᵢ Aᵢ numWaves) so the sum never exceeds the self-intersection limit.

### 4.3 Shoreline distance, foam and wetness masks

Foam needs a notion of "near land" and "near crest". Guide 03 bakes a shoreline texture from a signed distance field: positive distance means water; the R channel stores foam falloff 1 - smoothstep(0, width, d), the G channel stores the water-side flag, and the texture is generated at build time - "generate at build time; do not regenerate every frame unless the shore moves" (03, p. 24 / att. 30). The distance source is any field: for terrain, an interpolated grid SDF derived from the water level (Ch. 9 bakes it from the height array); the recipe warns to give the foam band several texels so bilinear filtering softens the border.

Crest foam (open water) comes from the Jacobian: summing the Gerstner derivative terms, small det(J) marks pinched crests - GPU Gems 1’s companion approach and standard practice; with only directional sines, use the wave-top heuristic sin²(a) peaked at crests instead. Foam then decays: keep a foam-age channel or simply modulate the mask by an animated seeded noise (03’s recipe multiplies by smoothstep of a moving stripe) so foam

#### Original Guide Page 18

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 17 -->

breathes instead of strobing. Wetness on banks is the same distance field read from the terrain side: darken albedo by up to \~30% for d in \[-wetWidth, 0\], with the amount owned by the weather state (rain intensity raises wetWidth; sun dries it back - Ch. 7).

### 4.4 Water material and CPU update contract

Guide 03’s makeWater (pp. 25, 40 / att. 31, 40) is the complete, tested pattern this guide adopts: a MeshStandardMaterial whose onBeforeCompile injects the foam mix at #include &lt; color_fragment &gt;, uniforms for the mask texture, bounds and time, and a customProgramCacheKey so the patched program is cached distinctly. The CPU update writes position.y and normals per vertex from waveSurface and sets needsUpdate; mesh.castShadow stays false and receiveShadow true. Ownership rules from the recipe: the material owns the foam look, the update loop owns displacement, and the returned handle owns disposal. Two documented limits: the water rectangle is not a clipping polygon (land geometry must occlude it, or the mesh must follow the shoreline), and transparency/reflections are optional extensions requiring matching depth adapters (03, p. 25 / att. 31).

Matching displacement for lighting and shadows. The sources state the rule plainly: "Keep the same displacement function for lighting and shadows if vertices actually move" (03, p. 10 / att. 29). On the strict route, water does not cast shadows here (castShadow false), so the rule is satisfied trivially; if you enable casting, patch a MeshDepthMaterial with the same vertex displacement exactly as the wind system does in Chapter 6.

### 4.5 A stream, concretely

The Chapter 9 scene needs a stream, not a lake. Build order, all deterministic:

1.  Channel: threshold D8 accumulation (§3.7) to a mask; lower the terrain along the mask by a channel depth profile (banks smoothstep, bed flat) - done in the terrain pass, before vegetation.

2.  Water level: a horizontal plane at waterLevel metres; depth field d(x, z) = waterLevel - terrain(x, z), positive inside the channel. The surface mesh covers the bounding box of positive depth.

3.  Surface motion: small analytic waves (amplitude 2-4 cm, wavelength 2-4 m) plus a flow-direction advection term for foam: foamUV scrolls with velocity v from the downhill gradient of the water surface (v ≈ sqrt(g \* d) \* -normalize(∇ surf) capped to bank-safe speeds).

4.  Foam: shoreline mask from d near zero plus a noise breakup; near obstacles (rocks placed later), add distance-to-rock masks to the same texture channels.

5.  Wetness: terrain material reads the same d field: dark, slightly rough band above the waterline that the weather state widens after rain.

The r160 evidence for this family (03, test-results.txt, att. 45) records "water CPU update bounds and disposal" and "shore mask sign and falloff" passing: bounds stay finite after updates, disposal releases geometry/material/mask, and the mask’s R channel falls monotonically with distance. Keep those two properties as checks after any adaptation.

#### Original Guide Page 19

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 18 -->

### 4.6 Virtual pipes for visible flow

When the brief wants visible water motion obeying terrain - a rising flood, flow splitting around a rock - promote the stream to the virtual-pipes layer of §3.6: the same flux fields that eroded the terrain now drive a depth field you render as displaced geometry. The lisyarus formulation is the compact reference (verified equations quoted in Ch. 3): flow acceleration with friction, outflow scaling by available water, depth update by net flux, all under dt &lt; dx / sqrt(g \* h_max). Bank interaction needs no special code if the bed is part of the height field: flux into a cell whose surface exceeds its bank spills to neighbors, which is the flood behavior. Sediment coupling stays off for display water unless the brief wants erosion while recording; running erosion and render-water from one state is the honest way to keep them consistent.

### 4.7 Ocean techniques and their limits

Spectral ocean synthesis (Tessendorf’s FFT method) evolves a Phillips spectrum on a periodic grid and reads the surface by inverse FFT each frame, with dispersion ω = sqrt(g k) governing phase speeds. It produces statistically correct deep-water seas and is the industry standard for oceans; it is also the wrong tool inside this guide’s constraints for two reasons stated openly: per-frame FFTs over useful resolutions (256²+) dominate the CPU budget in JavaScript, and the periodic tile wants large, far horizons that a 100 m plot does not have. The practical pure-JS ceiling is the Gerstner sum of §4.2 with 4-8 bands - GPU Gems 1 itself ships that as the geometric layer under its texture waves, and the same chapter’s guidance (median wavelength, constant amplitude/wavelength ratio, Q via the steepness formula) transfers directly. Treat spectral synthesis as a labeled option for future volumes with GPU compute; flag any brief that genuinely needs it as out of scope rather than imitating it badly.

For reference quality, the official three.js ocean example (webgl_shaders_ocean, code at

examples/webgl_shaders_ocean.html in the repository) demonstrates the Water addon with real reflections - and depends on an external normal-map image (waternormals.jpg), which violates this guide’s no-import rule; the docs also restrict the Water class to WebGLRenderer (WaterMesh for WebGPU). It is cited as a look reference, not a dependency.

### 4.8 Errors and checks

#### Original Guide Page 20

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 19 -->

| Symptom | Likely cause | Correction |
| --- | --- | --- |
| Water covers flat land far from the channel | Water plane rendered over the whole domain | Clip the mesh to positive depth (build mask), or let terrain occlude; never use the plane as a clip polygon (03, att. 31) |
| Foam flickers frame to frame | Mask regenerated per frame or noise phase not seeded | Bake once (03 rule); animate one seeded noise phase |
| Normals swim vs displacement | Lighting uses mesh normals from a different function than displacement | Single displacement function for both (03 rule, §4.4) |
| Gerstner crests fold over | Σ Qᵢ Aᵢ wᵢ &gt; 1 locally | Renormalize steepness via Q/(w A numWaves) each band (GPU Gems 1) |
| Stream flows uphill | Velocity from raw gradient without water surface, or stale accumulation after erosion | Use ∇ of the water surface; recompute D8 after erosion |
| Bank wetness band too wide | wetWidth in texel units instead of metres | Convert with grid spacing; clamp to shoreline mask width |
| CPU update jitters at high vertex count | Per-frame allocation in the update loop | Preallocate arrays; typed-array reuse (02, att. 27 pooling row) |

Table 9. Water troubleshooting.
