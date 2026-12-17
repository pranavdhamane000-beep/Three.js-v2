[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Botanical form, field-driven placement, instancing and LOD

**Guide 08** · Corrected PDF 17–18 · Original pages 22–23 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Tree grammar, scattering and LOD](study-plants.md)

**Related topics**  
[08 · vegetation](vegetation.md) · [08 · wind](wind.md) · [08 · performance](performance.md) · [04 · smoothing](../04-geometry/smoothing.md) · [08 · forest](forest.md) · [08 · forest listing](forest-listing.md) · [08 · rain](rain.md) · [07 · cuts](../07-cinematography/cuts.md)

---

#### Original Guide Page 22

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 21 -->

### 5.5 Botanical structure that reads correctly

Three botanical principles do most of the visual work. Taper: the pipe model theory (Shinozaki et al. 1964, reviewed by Lehnebach et al. 2018) models a tree as a bundle of unit pipes, so cross-sectional area is conserved across splits; Leonardo’s rule is the area-conserving version of the same intuition (Minamino &amp; Tateno 2014 tests both against biomechanical models). Practically: when a branch of radius r splits into n children, give each child r / sqrt(n) - for 2-way splits the familiar r / 1.41. Exponent tweaks of ±0.1 read as species character; the sources’ turtle tapering "per depth" is this rule in depth-steps (02, att. 23).

Crown shape is controlled by branch angle and phyllotaxis (rotation between siblings): 20-45 degree pitch angles with 90-137 degree roll steps give broadleaf crowns; steep angles with dense whorls give conifers. Keep trunk fraction (bare height) explicit as a parameter - it separates park trees from forest trees. Leaves and grass are camera-facing quads or small crossed planes with per-instance color variation; a clump is 5-15 blades fanned from one root with slight curvature. Contact with terrain: place the root at terrainHeight(x, z) - sinkDepth with sinkDepth 0.05-0.15 m to kill the floating-prop look, and flatten the first taper step for roots at the soil line; a brief that shows the bank in close-up (Chapter 9) earns exposed root geometry - three short arcs around the trunk base.

### 5.6 Placement: fields first, blue noise second

Placement is a two-stage deterministic filter. Stage one is the density field: every candidate point is accepted only if field rules pass - moisture above the species minimum, slope below the species maximum, distance-to-water inside the species band, and flow accumulation below the "in-stream" cutoff. Transition zones use a seeded probability edge: within the band margin, accept with probability p(margin) so species boundaries blur instead of sawtoothing. Stage two is minimum-distance placement: Bridson’s Poisson-disk sampling keeps neighbors r apart with an O(N) grid-accelerated front (Bridson 2007; Guide 02 ships the deterministic implementation with k = 30 candidates per active point and cell size r/√2 - 02, p. 46 / att. 22). The defining property is testable and tested in the source: every pairwise distance ≥ minDist and same-seed runs are identical (AT-PR3).

Order of operations matters for reproducibility: sample the disk pattern first over the whole plot, then for each disk point evaluate the field rules and either emit the instance or retire the point - or run rules first inside the candidate loop. Either is fine; choosing one and documenting it is what makes re-runs identical. Species clustering: give each species its own stream and let parent seeds spawn child streams per instance (trunk/branch draws never perturb placement, §2.2). Rocks and debris use the same machinery with different fields (slope-tolerant, moisture-indifferent).

Worked placement decision. A disk point at (37.2, 41.8) m, species alder: moisture m = 0.62 ≥ 0.45 (pass); slope 6.1° ≤ 25° (pass); distance-to-water 2.4 m within \[1.5, 12\] (pass); accumulation below in-stream cutoff (pass). Accept, then draw scale from the layout stream: scale = 0.85 + 0.3 \* rand() = 1.06; rotation 2π \* rand(); sink 0.12 m. The decision trace is exactly what an agent reports when asked why a plant stands where it stands.

### 5.7 Instancing, variation and LOD

Vegetation is the poster child for the sources’ instance-table rule: generators emit tables, never baked copies (01, p. 43 / att. 12), and rendering consumes one InstancedMesh per archetype (InstancedMesh, verified at r187: setMatrixAt/getMatrixAt, setColorAt lazily creating a Float32Array(count \* 3) instanceColor, count property, automatic bounding-sphere computation for culling). Per-instance variation comes from the matrix (scale, rotation) plus instanceColor tints; per-instance attributes (wind phase, growth stage) ride InstancedBufferAttribute as Chapter 6 does. When archetypes share a material but differ in geometry (three trunk heights, four rock

#### Original Guide Page 23

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 22 -->

shapes), BatchedMesh at r187 takes (maxInstanceCount, maxVertexCount, maxIndexCount = maxVertexCount \* 2, material) with addGeometry/addInstance per geometry (BatchedMesh source, r187; the sources’ audit row confirms the default index budget - 02, att. 27). Static same-material clutter merges with BufferGeometryUtils.mergeGeometries, the sources’ "#1 draw-call reducer" (01, p. 45 / att. 14).

LOD without popping. Three.js LOD suits single meshes; for forests the working pattern is band-based instanced LOD: split instances into 2-3 distance bands around the camera, each band its own InstancedMesh with a cheaper geometry (fewer segments, leaf quads instead of leaf clusters), and rebuild band membership only when the camera crosses hysteresis thresholds (recheck every N frames, or on cut edits, never per frame in offline capture). The geometry can come from SimplifyModifier - the audit row records it became async in r186 and its count parameter means vertices removed (02, att. 27) - but authored low-poly variants are more predictable. Bounds: keep InstancedMesh bounding spheres fresh after matrix changes (r187 computes them automatically when needed; stale bounds are the classic "objects disappear when panning" bug the sources call out - 01, p. 45 / att. 14).

### 5.8 Errors and checks

| Symptom | Likely cause | Correction |
| --- | --- | --- |
| Trees intersect each other | Scatter skipped min-distance check or species radii too small | Re-run Bridson with per-species r; check property test (AT-PR3) |
| Plants float above / sink below ground | Root at field height without sink term, or terrain eroded after placement | Sink by 0.05-0.15 m; place after final terrain; store placement seed for replay |
| Branch directions wrong after transforms | applyMatrix4 on direction vectors | extractBasis/transformDirection (02, att. 23 pitfall) |
| Iteration explodes memory | No string-length cap on grammar | Cap \~50k symbols inside the module (02, att. 24) |
| Forest z-fights with terrain on slopes | Sink term constant on graded banks | Sink proportional to local slope; or conform quad clumps to gradient |
| Draw calls explode with species count | One mesh per instance (baked copies) | Instance tables + InstancedMesh per archetype; merge static clutter |
| LOD bands pop at distance | No hysteresis; per-frame band rebuild | Hysteresis thresholds + rebuild on cuts only (§5.7) |
| Wind phases synchronized across canopy | Phase drawn once, shared by all instances | Per-instance seeded phase attribute (Ch. 6) |

Table 11. Vegetation troubleshooting.
