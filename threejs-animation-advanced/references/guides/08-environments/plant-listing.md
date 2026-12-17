[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Vegetation, tree archetypes and scatter listings

**Guide 08** · Corrected PDF 36–39 · Original pages 45–48 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Tree grammar, scattering and LOD](study-plants.md)

---

### 10.5 env-plants.mjs - structure, scatter, instances

Three generators live here: the L-system + turtle from Guide 02 (02, p. 47 / att. 23, with its matrix-convention pitfall handled), the Bridson scatter (02, p. 46 / att. 22, kept verbatim in behavior), and the archetype builder that turns branch tables into merged cylinder geometry with leaf quads and a low-LOD twin (§5.5, §5.7). Space colonization is referenced in Chapter 5 §5.3 and left as the labeled alternative; the shipped archetype uses the L-system path so the whole pipeline stays string-deterministic.

#### Original Guide Page 46

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 45 -->

````js
// env-plants.mjs - vegetation (adapted from 02, att. 22-24)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function lSystem(axiom, rules, iterations, maxLen = 50000) {
  let s = axiom;
  for (let i = 0; i < iterations; i++) {
    let out = '';
    for (const ch of s) out += rules[ch] ?? ch;
    if (out.length > maxLen) throw Error('L-system budget exceeded');
    s = out;
  }
  return s;
}
export function interpretTurtle(system, { angle = 25 * Math.PI / 180,
    step = 1 } = {}) {
  const branches = [];                          // {from, length, depth}
  let m = new THREE.Matrix4(), depth = 0;
  const stack = [];
  const xAxis = new THREE.Vector3(1, 0, 0);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const rot = (axis, a) =>
    m.multiply(new THREE.Matrix4().makeRotationAxis(axis, a));
  for (const ch of system) {
    if (ch === 'F') {
      const from = m.clone();                   // pose before advancing
      m.multiply(new THREE.Matrix4().makeTranslation(0, step, 0));
      branches.push({ from, length: step, depth });
    } else if (ch === '+') rot(xAxis, angle);
    else if (ch === '-') rot(xAxis, -angle);
    else if (ch === '&') rot(zAxis, angle);
    else if (ch === '<') rot(zAxis, -angle);
    else if (ch === '[') { stack.push(m.clone()); depth++; }
    else if (ch === ']') { m = stack.pop(); depth--; }
  }
  return branches;
}
function branchCylinder(THREE_, from, length, depth, taperBase = 0.06) {
  const dir = new THREE.Vector3(0, 1, 0);       // local +Y is the branch axis
  dir.transformDirection(from);                 // NOT applyMatrix4 (02 att. 23)
  const r = taperBase * Math.pow(0.62, depth);  // pipe-model taper (Ch. 5.5)
  const geo = new THREE.CylinderGeometry(r * 0.8, r, length, 5, 1, true);
  const pos = new THREE.Vector3().setFromMatrixPosition(from);
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0), dir);
  geo.applyQuaternion(quat); geo.translate(pos.x, pos.y, pos.z);
  return geo;
}
````

Listing 11. env-plants.mjs - grammar and turtle (part 1 of 3).

#### Original Guide Page 47

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 46 -->

````js
// env-plants.mjs (part 2 of 3) - archetype builder + Bridson scatter
export function buildTreeArchetype(THREE_, rng, { rules, axiom = 'FFA',
    iterations = 5, angle = 0.42, step = 1.1, leaves = true } = {}) {
  const sys = lSystem(axiom, rules, iterations);
  const branches = interpretTurtle(sys, { angle, step });
  const geos = branches.map((b) => branchCylinder(THREE_, b.from, b.length,
    b.depth));
  if (leaves) {                                 // leaf quads at tips
    const leaf = new THREE.PlaneGeometry(0.5, 0.5);
    leaf.translate(0, 0.25, 0);
    let seedIdx = 0;
    for (const b of branches) {
      if (b.depth < 2 || (seedIdx++ % 3)) continue;
      const tip = new THREE.Vector3().setFromMatrixPosition(b.from);
      const dir = new THREE.Vector3(0, 1, 0).transformDirection(b.from);
      tip.addScaledVector(dir, b.length);
      for (let k = 0; k < 2; k++) {
        const q = leaf.clone();
        q.rotateY(rng.range(0, Math.PI * 2));
        q.translate(tip.x, tip.y, tip.z);
        geos.push(q);
      }
    }
  }
  const high = mergeGeometries(geos, false);
  const lowGeos = geos.slice(0, Math.max(1, Math.floor(geos.length * 0.3)))
    .map((geoPart) => geoPart.clone());
  const low = mergeGeometries(lowGeos, false);
  for (const geoPart of geos.concat(lowGeos)) geoPart.dispose();
  return { high, low };                         // LOD pair (Ch. 5.7)
}
export function poissonDisk2D(rand, width, height, minDist, k = 30) {
  const cell = minDist / Math.SQRT2;
  const gw = Math.ceil(width / cell), gh = Math.ceil(height / cell);
  const grid = new Int32Array(gw * gh).fill(-1);
  const points = [], active = [];
  const cellOf = (p) =>
    Math.floor(p[0] / cell) + Math.floor(p[1] / cell) * gw;
  const fits = (p) => {
    const cx = Math.floor(p[0] / cell), cy = Math.floor(p[1] / cell);
    for (let y = Math.max(0, cy - 2); y <= Math.min(gh - 1, cy + 2); y++)
      for (let x = Math.max(0, cx - 2); x <= Math.min(gw - 1, cx + 2); x++) {
        const idx = grid[y * gw + x];
        if (idx < 0) continue;
        const q = points[idx], dx = q[0] - p[0], dy = q[1] - p[1];
        if (dx * dx + dy * dy < minDist * minDist) return false;
      }
    return true;
  };
  const p0 = [rand() * width, rand() * height];
  points.push(p0); active.push(0); grid[cellOf(p0)] = 0;
  while (active.length) {
    const ai = Math.floor(rand() * active.length);
    const p = points[active[ai]];
    let placed = false;
    for (let n = 0; n < k; n++) {
      const ang = rand() * Math.PI * 2;
      const r = minDist * (1 + rand());
      const q = [p[0] + Math.cos(ang) * r, p[1] + Math.sin(ang) * r];
      if (q[0] < 0 || q[1] < 0 || q[0] >= width || q[1] >= height) continue;
      if (!fits(q)) continue;
      points.push(q); active.push(points.length - 1);
      grid[cellOf(q)] = points.length - 1;
      placed = true; break;
    }
    if (!placed) active.splice(ai, 1);
  }
  return points;                                // min distance guaranteed
}
````

Listing 12. env-plants.mjs - archetypes and scatter (part 2 of 3). (continued over 2 cards)

#### Original Guide Page 48

> **VERIFIED CORRECTION — PAGES 48, 54–55 (ISSUE 1: VEGETATION ATTACHMENT, LOD &amp; DISPOSAL) — FIXED IN SRC/GUIDE_08_FOREST_STREAM.MJS**

> Attached both high  and low  LOD InstancedMesh  instances to scene , applied sp.tint  per-species instanceColor , set THREE.DoubleSide  on leaf quads, added geo.translate(0, length \* 0.5, 0)  before applyQuaternion , and implemented full env.dispose() .

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 47 -->

````js
// env-plants.mjs (part 3 of 3) - field-driven scatter to InstancedMesh
export function scatterVegetation(THREE_, g, fields, rng, { species }) {
  // species: [{name, geometry:{high,low}, radius, rule(m,slope,dw,acc,accMax),
  //           sink, tint}]
  const out = [];
  const accMax = Math.max(...fields.acc);
  for (const sp of species) {
    const pts = poissonDisk2D(rng.rand, g.size, g.size, sp.radius);
    const accepted = [];
    for (const [px, pz] of pts) {               // rules first, then emit
      const i = Math.min(g.N - 1, Math.round(px / g.dx));
      const j = Math.min(g.N - 1, Math.round(pz / g.dx));
      const k = j * g.N + i;
      const m = fields.moisture[k], slope = fields.slope[k];
      const dw = fields.distWater[k] === 1e9 ? 999 : fields.distWater[k];
      if (sp.rule(m, slope, dw, fields.acc[k], accMax)) accepted.push([px, pz]);
    }
    const im = new THREE_.InstancedMesh(sp.geometry.high,
      new THREE_.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
      accepted.length);
    const mtx = new THREE_.Matrix4(), q = new THREE_.Quaternion();
    const up = new THREE_.Vector3(0, 1, 0), col = new THREE_.Color();
    const phases = new Float32Array(accepted.length);
    accepted.forEach(([px, pz], idx) => {
      const i = Math.min(g.N - 1, Math.round(px / g.dx));
      const j = Math.min(g.N - 1, Math.round(pz / g.dx));
      const h = g.heights[j * g.N + i];
      q.setFromAxisAngle(up, rng.range(0, Math.PI * 2));
      const s = rng.range(0.85, 1.15);
      mtx.compose(new THREE_.Vector3(px, h - sp.sink, pz), q,
        new THREE_.Vector3(s, s, s));
      im.setMatrixAt(idx, mtx);
      col.setRGB(0.9 + rng.range(-0.08, 0.08), 0.9 + rng.range(-0.08, 0.08),
                 0.9 + rng.range(-0.08, 0.08));
      im.setColorAt(idx, col);
      phases[idx] = rng.range(0, Math.PI * 2);   // wind phase (Ch. 6)
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.userData.phases = phases;                 // consumed by installWind
    im.castShadow = true; im.receiveShadow = true;
    out.push({ name: sp.name, mesh: im, points: accepted });
  }
  return out;
}
````

Listing 13. env-plants.mjs - instanced scatter (part 3 of 3).

Implementation note

Resource note: buildTreeArchetype disposes every intermediate part geometry after both merges, and the low LOD is a cloned prefix of the part list rather than a SimplifyModifier pass - the predictable variant, as argued in §5.7. dispose() of the merged high/low geometries belongs to the caller once the InstancedMesh pair is torn down.
