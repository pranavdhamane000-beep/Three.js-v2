[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Tree grammar, scattering and LOD

**Guide 08** · Corrected PDF 77–82 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_08_forest_stream.mjs` · lines 824–1141. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Companion reading**  
[L-systems, turtles, branching, space colonization and structures](vegetation.md) · [Botanical form, field-driven placement, instancing and LOD](placement.md) · [Vegetation, tree archetypes and scatter listings](plant-listing.md) · [Forest stream after rainfall and contrasting dry hillside](forest.md) · [Scene assembly, frame loop and dry hillside listings](forest-listing.md)

**Names in this excerpt**  
`lSystem`, `interpretTurtle`, `buildTreeArchetype`, `poissonDisk2D`, `scatterVegetation`

---

````js
// ---------------------------------------------------------------------------
// 10.5 env-plants — L-System, Turtle, Bridson Scatter, 2-Band LOD Instancing
// ---------------------------------------------------------------------------

export function lSystem(axiom, rules, iterations, maxLen = 50000) {
  let s = axiom;
  for (let i = 0; i < iterations; i++) {
    let out = '';
    for (const ch of s) out += rules[ch] ?? ch;
    if (out.length > maxLen) throw new Error('L-system budget exceeded');
    s = out;
  }
  return s;
}

export function interpretTurtle(system, { angle = (25 * Math.PI) / 180, step = 1 } = {}) {
  const branches = [];
  let m = null;
  // Pure 4x4 matrix math so interpretTurtle works with or without THREE
  const mulMat = (a, b) => {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  };
  const ident = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const rotX = (a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  };
  const rotZ = (a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  };
  const transY = (y) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, 0, 1]);

  m = ident();
  let depth = 0;
  const stack = [];
  for (const ch of system) {
    if (ch === 'F') {
      branches.push({ elements: Float32Array.from(m), length: step, depth });
      m = mulMat(m, transY(step));
    } else if (ch === '+') m = mulMat(m, rotX(angle));
    else if (ch === '-') m = mulMat(m, rotX(-angle));
    else if (ch === '&') m = mulMat(m, rotZ(angle));
    else if (ch === '<') m = mulMat(m, rotZ(-angle));
    else if (ch === '[') {
      stack.push(Float32Array.from(m));
      depth++;
    } else if (ch === ']') {
      m = stack.pop();
      depth--;
    }
  }
  return branches;
}

function branchCylinder(THREE_, elements, length, depth, taperBase = 0.06) {
  const m = new THREE_.Matrix4().fromArray(elements);
  const dir = new THREE_.Vector3(0, 1, 0).transformDirection(m);
  const r = taperBase * Math.pow(0.62, depth);
  const geo = new THREE_.CylinderGeometry(r * 0.8, r, length, 5, 1, true);
  // Shift cylinder base from -length/2 to 0 so it sits cleanly at joint `from`
  geo.translate(0, length * 0.5, 0);
  const pos = new THREE_.Vector3().setFromMatrixPosition(m);
  const quat = new THREE_.Quaternion().setFromUnitVectors(new THREE_.Vector3(0, 1, 0), dir);
  geo.applyQuaternion(quat);
  geo.translate(pos.x, pos.y, pos.z);
  return geo;
}

export function buildTreeArchetype(
  THREE_,
  rng,
  { rules, axiom = 'FFA', iterations = 5, angle = 0.42, step = 1.1, leaves = true, mergeGeometries } = {}
) {
  const sys = lSystem(axiom, rules, iterations);
  const branches = interpretTurtle(sys, { angle, step });
  const branchGeos = branches.map((b) => branchCylinder(THREE_, b.elements, b.length, b.depth));
  const leafGeos = [];

  if (leaves) {
    const leaf = new THREE_.PlaneGeometry(0.5, 0.5);
    leaf.translate(0, 0.25, 0);
    let seedIdx = 0;
    for (const b of branches) {
      if (b.depth < 2 || seedIdx++ % 3) continue;
      const m = new THREE_.Matrix4().fromArray(b.elements);
      const tip = new THREE_.Vector3().setFromMatrixPosition(m);
      const dir = new THREE_.Vector3(0, 1, 0).transformDirection(m);
      tip.addScaledVector(dir, b.length);
      for (let k = 0; k < 2; k++) {
        const q = leaf.clone();
        q.rotateY(rng.range(0, Math.PI * 2));
        q.translate(tip.x, tip.y, tip.z);
        leafGeos.push(q);
      }
    }
    leaf.dispose();
  }

  const allHigh = branchGeos.concat(leafGeos);
  // Low LOD keeps primary branches (depth <= 2) + every 4th leaf quad for silhouette parity
  const lowBranches = branches
    .map((b, idx) => (b.depth <= 2 ? branchGeos[idx].clone() : null))
    .filter(Boolean);
  const lowLeaves = leafGeos.filter((_, idx) => idx % 4 === 0).map((g) => g.clone());
  const allLow = lowBranches.length ? lowBranches.concat(lowLeaves) : [allHigh[0].clone()];

  const high = mergeGeometries(allHigh, false);
  const low = mergeGeometries(allLow, false);
  for (const part of allHigh.concat(allLow)) part.dispose();
  return { high, low };
}

export function poissonDisk2D(rand, width, height, minDist, k = 30) {
  const cell = minDist / Math.SQRT2;
  const gw = Math.ceil(width / cell);
  const gh = Math.ceil(height / cell);
  const grid = new Int32Array(gw * gh).fill(-1);
  const points = [];
  const active = [];

  const cellOf = (p) => Math.floor(p[0] / cell) + Math.floor(p[1] / cell) * gw;
  const fits = (p) => {
    const cx = Math.floor(p[0] / cell);
    const cy = Math.floor(p[1] / cell);
    for (let y = Math.max(0, cy - 2); y <= Math.min(gh - 1, cy + 2); y++) {
      for (let x = Math.max(0, cx - 2); x <= Math.min(gw - 1, cx + 2); x++) {
        const idx = grid[y * gw + x];
        if (idx < 0) continue;
        const q = points[idx];
        const dx = q[0] - p[0];
        const dy = q[1] - p[1];
        if (dx * dx + dy * dy < minDist * minDist) return false;
      }
    }
    return true;
  };

  const p0 = [rand() * width, rand() * height];
  points.push(p0);
  active.push(0);
  grid[cellOf(p0)] = 0;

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
      points.push(q);
      active.push(points.length - 1);
      grid[cellOf(q)] = points.length - 1;
      placed = true;
      break;
    }
    if (!placed) active.splice(ai, 1);
  }
  return points;
}

export function scatterVegetation(THREE_, g, fields, rng, { species }) {
  const out = [];
  let accMax = 1;
  for (let k = 0; k < fields.acc.length; k++) if (fields.acc[k] > accMax) accMax = fields.acc[k];
  const half = g.size * 0.5;

  for (const sp of species) {
    // Sample [0, size] then shift to world-centered [-size/2, +size/2]
    const pts = poissonDisk2D(rng.rand, g.size, g.size, sp.radius);
    const accepted = [];
    for (const [ux, uz] of pts) {
      const px = ux - half;
      const pz = uz - half;
      const i = clamp(Math.round(ux / g.dx), 0, g.N - 1);
      const j = clamp(Math.round(uz / g.dx), 0, g.N - 1);
      const k = j * g.N + i;
      const m = fields.moisture[k];
      const slope = fields.slope[k];
      const dw = fields.distWater[k] === 1e9 ? 999 : fields.distWater[k];
      if (sp.rule(m, slope, dw, fields.acc[k], accMax)) accepted.push([px, pz]);
    }

    const count = accepted.length;
    const baseTint = new THREE_.Color(sp.tint ?? 0xffffff);
    const matHigh = new THREE_.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      side: THREE_.DoubleSide,
    });
    const matLow = new THREE_.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      side: THREE_.DoubleSide,
    });

    const imHigh = new THREE_.InstancedMesh(sp.geometry.high, matHigh, count);
    const imLow = new THREE_.InstancedMesh(sp.geometry.low, matLow, count);

    const matrices = [];
    const colors = [];
    const phases = new Float32Array(count);
    const q = new THREE_.Quaternion();
    const up = new THREE_.Vector3(0, 1, 0);

    accepted.forEach(([px, pz], idx) => {
      // Bilinear height sample so plants sit flush on slopes
      const h = sampleGrid(g, px, pz);
      q.setFromAxisAngle(up, rng.range(0, Math.PI * 2));
      const s = rng.range(0.85, 1.15);
      const mtx = new THREE_.Matrix4().compose(
        new THREE_.Vector3(px, h - sp.sink, pz),
        q.clone(),
        new THREE_.Vector3(s, s, s)
      );
      const col = baseTint.clone().offsetHSL(
        rng.range(-0.02, 0.02),
        rng.range(-0.05, 0.05),
        rng.range(-0.06, 0.06)
      );
      const phase = rng.range(0, Math.PI * 2);

      imHigh.setMatrixAt(idx, mtx);
      imHigh.setColorAt(idx, col);
      imLow.setMatrixAt(idx, mtx);
      imLow.setColorAt(idx, col);

      matrices.push(mtx);
      colors.push(col);
      phases[idx] = phase;
    });

    imHigh.instanceMatrix.needsUpdate = true;
    imLow.instanceMatrix.needsUpdate = true;
    if (imHigh.instanceColor) imHigh.instanceColor.needsUpdate = true;
    if (imLow.instanceColor) imLow.instanceColor.needsUpdate = true;
    if (count > 0) {
      imHigh.computeBoundingSphere();
      imLow.computeBoundingSphere();
    }

    imHigh.userData.phases = phases;
    imLow.userData.phases = Float32Array.from(phases);
    imHigh.castShadow = true;
    imHigh.receiveShadow = true;
    imLow.castShadow = true;
    imLow.receiveShadow = true;

    // Band-based LOD state (rebuilt on camera cuts with hysteresis)
    const lodState = {
      isHigh: new Uint8Array(count).fill(1),
      highIndices: [],
      lowIndices: [],
    };

    function updateLOD(cameraPos, { highDist = 38, hysteresis = 4 } = {}) {
      let hiCount = 0;
      let loCount = 0;
      for (let idx = 0; idx < count; idx++) {
        const [px, pz] = accepted[idx];
        const dist = Math.hypot(px - cameraPos.x, pz - cameraPos.z);
        const wasHigh = lodState.isHigh[idx] === 1;
        const nowHigh = wasHigh ? dist < highDist + hysteresis : dist < highDist - hysteresis;
        lodState.isHigh[idx] = nowHigh ? 1 : 0;
        if (nowHigh) {
          imHigh.setMatrixAt(hiCount, matrices[idx]);
          imHigh.setColorAt(hiCount, colors[idx]);
          imHigh.userData.phases[hiCount] = phases[idx];
          hiCount++;
        } else {
          imLow.setMatrixAt(loCount, matrices[idx]);
          imLow.setColorAt(loCount, colors[idx]);
          imLow.userData.phases[loCount] = phases[idx];
          loCount++;
        }
      }
      imHigh.count = hiCount;
      imLow.count = loCount;
      imHigh.instanceMatrix.needsUpdate = true;
      imLow.instanceMatrix.needsUpdate = true;
      if (imHigh.instanceColor) imHigh.instanceColor.needsUpdate = true;
      if (imLow.instanceColor) imLow.instanceColor.needsUpdate = true;
      const pAttrHigh = imHigh.geometry.getAttribute('windPhase');
      if (pAttrHigh) pAttrHigh.needsUpdate = true;
      const pAttrLow = imLow.geometry.getAttribute('windPhase');
      if (pAttrLow) pAttrLow.needsUpdate = true;
    }

    out.push({
      name: sp.name,
      mesh: imHigh,
      lowMesh: imLow,
      points: accepted,
      updateLOD,
      dispose() {
        matHigh.dispose();
        matLow.dispose();
      },
    });
  }
  return out;
}

````
