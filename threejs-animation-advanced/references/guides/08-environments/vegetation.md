[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# L-systems, turtles, branching, space colonization and structures

**Guide 08** · Corrected PDF 15–17 · Original pages 20–21 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Tree grammar, scattering and LOD](study-plants.md)

**Related topics**  
[08 · placement](placement.md) · [08 · wind](wind.md) · [08 · performance](performance.md) · [04 · smoothing](../04-geometry/smoothing.md)

---

## 5  Vegetation: Structure, Placement and LOD

Vegetation sells an environment. It is also where naive generators fail visibly: plants that ignore moisture, props that overlap, and canopies that pop at distance. This chapter gives three structural generators (L-systems, space colonization, constructed grammars), the botanical rules that make structure readable (taper, crowns, leaves), field-driven placement with blue-noise guarantees, and the instancing/LOD strategy that keeps thousands of plants inside a draw-call budget.

### 5.1 Choosing a structural generator

| Need | Generator | Why |
| --- | --- | --- |
| Natural trees/bushes with organic branching | Space colonization | Grows toward free attraction points; more natural than pure L-systems for crown shapes (01, p. 43 / att. 12) |
| Stylized plants, ferns, deterministic repeatability as a feature | L-system + 3D turtle | String rewriting is order-independent and seedless by construction (02, p. 47 / att. 23) |
| Buildings, shelves, fences, constructed forms | Split/repeat shape grammar | Pure functions of an oriented box; serializable and AI-authorable (01, p. 43 / att. 12) |
| Background forests at scale | One seed-grown archetype + instanced variation | Structure is shared; per-instance seeds vary scale/rotation/color |

Table 10. Structural generator decision table.

### 5.2 L-systems and the 3D turtle

A deterministic L-system is a string-rewriting system: start from an axiom and, for n iterations, replace every symbol with its rule’s right side (unrecognized symbols pass through). The classic 3D interpretation is a turtle with a transform stack: F adds a branch segment, + and - pitch, &amp; and &lt; roll, \[ pushes the transform, \] pops it (02, p. 47

#### Original Guide Page 21

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 20 -->

/ att. 23; the formalism follows Prusinkiewicz &amp; Lindenmayer 1990, whose turtle grammar defines the same yaw/pitch/roll and bracket vocabulary). Because rewriting is order-independent and the turtle is seedless, the same axiom and rules always produce the same model - determinism by construction. Segment geometry comes from cylinders merged with BufferGeometryUtils.mergeGeometries so a 200-branch tree is a single draw call; tapering radius per depth and seeded split-angle jitter give the natural look (02, att. 23).

````js
// Grammar + turtle essentials (complete: env-plants.mjs, Chapter 10).
export function lSystem(axiom, rules, iterations) {
  let s = axiom;
  for (let i = 0; i < iterations; i++) {
    let out = '';
    for (const ch of s) out += rules[ch] ?? ch;   // pass unknown through
    s = out;
  }
  return s;
}
// interpretTurtle(system, {angle, step}) -> [{from: Matrix4, length, depth}]
//   'F' records the pose, then advances along local +Y;
//   '+'/'-' pitch about local X; '&', '<' roll about local Z;
//   '[' push pose, ']' pop.
const PITFALL = 'read directions with m.extractBasis()/transformDirection,' +
                ' NOT Vector3.applyMatrix4 - the latter applies the' +
                ' translation column and yields a position, not a direction.';
````

Listing 3. L-system core and the turtle convention pitfall (adapted from 02, p. 47 / att. 23).

Two budgets are mandatory (02, att. 24): L-system growth is exponential - F → FF for 8 iterations is 256 symbols per base F - so cap string length (about 50k) inside the module; and the turtle’s axis convention must be pinned by a test that interprets a known axiom and asserts the output matrix (the source AT-PR5 asserts F+F turns exactly 90 degrees about the pitch axis).

### 5.3 Space colonization

Space colonization (Runions, Lane, Prusinkiewicz 2007) grows a tree by competition for space: distribute attraction points through the intended crown volume (a seeded ellipsoid or two lobes), then iterate - each attraction point is claimed by the nearest branch node within the attraction radius; each node with claims grows a new segment toward the normalized sum of its claim directions; points within the kill distance of any segment are removed; repeat until no points remain. The result follows the free space rather than an alphabet, which is why crowns look natural and why the method coexists with the L-system in the sources’ registry (01, att. 12). Practical notes for a 100 m plot: 200-600 attraction points per tree, branch step 0.3-0.6 m, attraction radius \~3-5 × step, kill distance \~step (typical starting points, unverified against the paper’s parameter studies); convert the node graph to tapered cylinders and leaf quads exactly as for L-system output, from the same instance table format.

### 5.4 Constructed structures from split/repeat rules

Guide 01’s CGA-lite grammars are pure functions over an oriented bounding box: split divides a box on an axis by absolute or fractional sizes; repeat tiles a box n times; size/offset carve and place (01, p. 43 / att. 12). A worked fence post-and-rail: box 2.0 × 0.06 × 0.10 m (length × thickness × height) splits vertically into rail1 (y 0.55-0.75), rail2 (y 0.25-0.45), post zones repeated every 0.5 m along x with 0.08 m width. Each leaf box maps to a named part (rail, post) consumed by the same instance-table path as trees, so constructed and natural assets share placement, caching and LOD. Grammar = data (a JSON list) means the result caches by input hash exactly like Guide 01’s generate() registry (01, p. 44 / att. 13).
