[All guides](index.md)  /  Appendix B

# Shared conventions for the six guides

Identical in all six corrected editions. [04 pp. 69–70](04-geometry/index.md) · [05 pp. 55–56](05-materials/index.md) · [06 pp. 62–63](06-motion/index.md) · [07 pp. 56–57](07-cinematography/index.md) · [08 pp. 63–64](08-environments/index.md) · [09 pp. 59–60](09-rendering/index.md)

The recovery notes describe the sources available to the original authors. Claims about unavailable files refer to their research package.

See also [Provenance, architecture, resource ownership and validation](architecture.md).

---

## 3. Unified Shared Technical Contract (All 6 Guides)

| Domain | Authoritative Standard |
| --- | --- |
| Coordinate System | Right-handed, +Y  up, -Z  forward (camera at rest), +X screen right. Character root faces +Z ; bone local +Y points toward child joint. |
| World Scale &amp; Units | Meters (m), kilograms (kg), seconds (s). Gravity = \[0, -9.81, 0\] m/s² . |
| Angular Units | Radians in all APIs, math, and descriptors. Degrees marked deg  in prose/tables/FOV. PerspectiveCamera uses vertical FOV ( 2 \* atan(sensorH / (2 \* focalPx)) ); match projection before computing pixel blur. |
| Time &amp; Frame Indexing | 0-based integer frameIndex $\in [0, \text{frameCount})$. t = frameIndex / fps (s). Public entry: evaluateAtFrame(f). Internal fractional sampling (shutter blur): pure evaluateAtTime(t). Never read Date.now() or rAF timestamps. |
| Simulation Timestep | Fixed dt = 1/120 s  default (4 ticks per 30 fps frame; no frame-dependent substep counts). Evaluate forces/inputs per tick; seek via initial state or periodic checkpoints + deterministic replay. |
| Seeded Randomness | mulberry32(seed) for short art streams; sfc32(a,b,c,d) for long streams (particles/generations); hash32(...xs) for named streams (makeRNG(rootSeed).stream(name)) and order-independent spatial hashing. Zero Math.random(). |
| Scene Descriptors | Versioned JSON { id, geometry: { id, version, seed, params }, surfaces, shading, rig? }, canonical sorted keys, no JS code strings. |
| Geometry Data (MeshData) | Semantic { attributes: { \[k\]: { array: TypedArray, itemSize, normalized, name } }, |

<!-- •  •  •  •  •  •  -->

|  | index, groups, name, drawRange }  via copy-in/copy-out adapters ( fromBufferGeometry  / toBufferGeometry ). Deinterleave before editing; finalize once via finalizeMesh . |
| --- | --- |
| Material &amp; Color | defineSurface / compileMaterial separation. Linear-sRGB working space; color/emissive maps = SRGBColorSpace; data maps = NoColorSpace; HDR equirect = LinearSRGBColorSpace FloatType. Single display transform (OutputPass last in legacy, RenderPipeline in node). |
| Camera Conventions | aspect = width / height updated via updateProjectionMatrix(). Aspect-aware framing checks all 8 AABB corners in NDC space. |
| Renderer Profiles (three@0.187.0) | legacy-webgl  ( WebGLRenderer  + EffectComposer , default), node-webgpu  ( WebGPURenderer  + RenderPipeline  + TSL), node-webgl ( WebGPURenderer({ forceWebGL: true }) ), path-webgpu  ( WebGPURenderer  + three-gpu-pathtracer@0.0.31 ). Never mix families. |
| Ownership &amp; Disposal | Creator disposes (ResourcePool ref-count or try/finally); PMREMGenerator &amp; render targets disposed by owner; Object3D.dispose() (r186+). |
| Error Handling &amp; Validation | Reject invalid inputs/NaNs/unregistered eases/fallback backends explicitly (no silent degradation). Pass V1–V6, VQ1–VQ6, and TQ1–TQ6 gates; verify ffprobe on final video. |
