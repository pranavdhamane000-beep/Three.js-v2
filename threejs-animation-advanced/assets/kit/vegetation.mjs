import * as T from 'three';
import { field, hash, randomFrom } from './fields.mjs';
import { mix } from './timeline.mjs';

const TAU = 2 * Math.PI;
const vector = (x, y, z) => new T.Vector3(x, y, z);
const up = vector(0, 1, 0);

/**
 * Return true when horizontal point (x, z) is outside a cylindrical corridor of `radius` around segment [a, b].
 * Keeps tree crowns out of moving camera paths.
 * @param {number} x
 * @param {number} z
 * @param {number[]} a [x, y, z]
 * @param {number[]} b [x, y, z]
 * @param {number} radius
 * @returns {boolean}
 */
export function clearCorridor(x, z, a, b, radius) {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const lenSq = dx * dx + dz * dz;
  const t = lenSq > 1e-9 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / lenSq)) : 0;
  return Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t) > radius;
}

/**
 * Generate seeded tree placement records across terrain patches.
 * @param {(x: number, z: number) => number} height
 * @param {Array<[number, number, number, number, number, number, number]>} patches [x0, x1, z0, z1, count, minSize, maxSize][]
 * @param {(x: number, z: number, y: number) => boolean} eligible
 * @param {number} seed
 * @param {number|null} [kind=null] 0-2 broadleaf, 3 conifer, or null for mixed broadleaf.
 * @param {number} [nearZ=-47] Z threshold above which trees cast full shadows and use high crown detail.
 * @returns {Array<{ x: number, z: number, scale: number, yaw: number, width: number, kind: number, variant: number, near: boolean }>}
 */
export function woodland(height, patches, eligible, seed = 168, kind = null, nearZ = -47) {
  const placements = [];
  for (const [k, [x0, x1, z0, z1, count, minSize, maxSize]] of patches.entries()) {
    const rand = randomFrom(seed + k * 81);
    for (let i = 0; i < count; i++) {
      const x = mix(x0, x1, rand());
      const z = mix(z0, z1, rand());
      const y = height(x, z);
      if (!eligible(x, z, y) || rand() > 0.32 + 1.03 * field(x * 0.084, z * 0.078, seed)) continue;
      placements.push({
        x,
        z,
        scale: mix(minSize, maxSize, rand() ** 0.72),
        yaw: rand() * TAU,
        width: 0.82 + 0.32 * rand(),
        kind: kind === null ? Math.floor(rand() * 3) : kind,
        variant: Math.floor(rand() * 4),
        near: z > nearZ,
      });
    }
  }
  return placements;
}

function surfaces(indexed = false) {
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  return {
    vertex(p, n, c) {
      const index = positions.length / 3;
      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      colors.push(c.r, c.g, c.b);
      return index;
    },
    face(a, b, c) {
      indices.push(a, b, c);
    },
    geometry() {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      if (indexed) geometry.setIndex(indices);
      geometry.computeBoundingSphere();
      return geometry;
    },
  };
}

function limb(surface, base, tip, baseRadius, tipRadius, bark, seed) {
  const axis = tip.clone().sub(base).normalize();
  const u = (Math.abs(axis.x) > 0.95 ? up.clone() : vector(1, 0, 0)).cross(axis).normalize();
  const v = axis.clone().cross(u);
  const rings = [];
  for (let i = 0; i <= 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const n = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle));
    const rib = hash(i % 9, seed, 55);
    const b = base.clone().addScaledVector(n, baseRadius * (0.88 + 0.22 * rib));
    const t = tip.clone().addScaledVector(n, tipRadius * (0.88 + 0.22 * rib));
    rings.push({ b, t, n, c: bark.clone().multiplyScalar(0.69 + 0.52 * rib) });
  }
  for (let i = 0; i < 9; i++) {
    const a = rings[i];
    const b = rings[i + 1];
    surface.vertex(a.b, a.n, a.c);
    surface.vertex(b.b, b.n, b.c);
    surface.vertex(a.t, a.n, a.c);
    surface.vertex(b.b, b.n, b.c);
    surface.vertex(b.t, b.n, b.c);
    surface.vertex(a.t, a.n, a.c);
  }
}

function leaf(surface, base, long, width, length, normal, color) {
  const across = long.clone().cross(normal).normalize();
  const center = base.clone().addScaledVector(long, length * 0.48);
  const ridge = center.clone().addScaledVector(normal, width * 0.18);
  const left = center.clone().addScaledVector(across, -width * 0.5);
  const right = center.clone().addScaledVector(across, width * 0.5);
  const tip = base.clone().addScaledVector(long, length);
  const edge = color.clone().multiplyScalar(0.87);
  const anchor = surface.vertex(base, normal, edge);
  const rightEdge = surface.vertex(right, normal, color);
  const end = surface.vertex(tip, normal, edge);
  const leftEdge = surface.vertex(left, normal, color);
  const fold = surface.vertex(ridge, normal, color);
  surface.face(anchor, rightEdge, fold);
  surface.face(rightEdge, end, fold);
  surface.face(end, leftEdge, fold);
  surface.face(leftEdge, anchor, fold);
}

function leavesInCluster(surface, center, spread, height, count, conifer, random, foliage) {
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const y = 2 * random() - 1;
    const radial = Math.sqrt(1 - y * y);
    const fullness = Math.cbrt(random());
    const direction = vector(Math.cos(angle) * radial, y, Math.sin(angle) * radial);
    const base = center.clone().add(
      vector(direction.x * spread * fullness, y * height * fullness, direction.z * spread * fullness)
    );
    const long = direction
      .clone()
      .add(vector(-0.48 + random(), -0.37 + random() * 0.74, -0.48 + random()))
      .normalize();
    const side = long.clone().cross(up).normalize();
    const normal = side.cross(long).normalize().addScaledVector(direction, 0.37).normalize();
    const color = foliage
      .clone()
      .multiplyScalar((0.58 + 0.46 * fullness + 0.36 * random()) * mix(0.82, 1.14, (y + 1) / 2));
    const size = 0.66 + 0.72 * random();
    leaf(surface, base, long, (conifer ? 0.061 : 0.117) * size, (conifer ? 0.27 : 0.20) * size, normal, color);
  }
}

function treeGeometry(kind, seed, detail) {
  const wood = surfaces();
  const crown = surfaces(true);
  let index = 0;
  const random = () => hash(index++, seed, 719);
  const conifer = kind === 3;
  const bark = new T.Color(conifer ? 0x58483c : 0x6a5945);
  const foliage = new T.Color([0x557438, 0x6b8146, 0x547846, 0x405f47][kind]);
  const height = [3.28, 4.18, 3.55, 4.18][kind] * (0.90 + 0.19 * random());
  const lean = vector((random() - 0.5) * 0.43, 0, (random() - 0.5) * 0.35);
  const at = (y) => vector(y * y * lean.x, y * height, y * y * lean.z);
  const stages = [0, 0.18, 0.40, 0.63, 0.82, 1];
  for (let i = 1; i < stages.length; i++) {
    limb(
      wood,
      at(stages[i - 1]),
      at(stages[i]),
      0.142 * (1 - stages[i - 1]) + 0.010,
      0.142 * (1 - stages[i]) + 0.010,
      bark,
      seed + i
    );
  }
  const tiers = conifer ? 19 : 13;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const y = mix(conifer ? 0.26 : 0.44, 0.96, t);
    const base = at(y);
    const angle = i * 2.39996 + random() * 0.63;
    const spread = conifer
      ? 1.17 - t * 0.99
      : [1.16, 0.72, 1.31][kind] * (0.52 + 0.54 * Math.sin(Math.PI * (0.17 + t * 0.83)));
    const reach = spread * (0.75 + random() * 0.39);
    const dx = Math.cos(angle) * reach;
    const dz = Math.sin(angle) * reach;
    const elbow = base.clone().add(vector(dx * 0.58, conifer ? -0.07 : 0.22, dz * 0.58));
    const tip = base.clone().add(vector(dx, conifer ? 0.07 : 0.40 + random() * 0.15, dz));
    limb(wood, base, elbow, 0.057 * (1 - t * 0.71), 0.024, bark, seed + i * 3);
    limb(wood, elbow, tip, 0.024, 0.005, bark, seed + i * 3 + 1);
    for (const side of [-1, 1]) {
      const center = elbow
        .clone()
        .lerp(tip, 0.55 + random() * 0.34)
        .add(vector(-dz * side * 0.25, 0.13 + random() * 0.18, dx * side * 0.25));
      limb(wood, elbow, center, 0.018, 0.004, bark, seed + i * 3 + 2);
      const mass = conifer ? 0.28 + spread * 0.12 : 0.39 + random() * 0.18;
      leavesInCluster(
        crown,
        center,
        mass,
        conifer ? 0.16 : mass * 1.10,
        Math.round((conifer ? 79 : 109) * detail),
        conifer,
        random,
        foliage
      );
    }
  }
  leavesInCluster(
    crown,
    at(0.99),
    conifer ? 0.2 : 0.44,
    conifer ? 0.26 : 0.52,
    Math.round((conifer ? 92 : 170) * detail),
    conifer,
    random,
    foliage
  );
  return [wood.geometry(), crown.geometry()];
}

/**
 * Instantiate procedural ribbed-bark and folded-leaf-cluster trees with wind sway and synced shadow depth.
 * @param {T.Scene} scene
 * @param {(x: number, z: number) => number} groundY
 * @param {Array<{ x: number, z: number, scale: number, yaw: number, kind: number, variant?: number, near?: boolean, width?: number }>} placements
 * @returns {{ evaluate: (time: number) => void, dispose: () => void }}
 */
export function addTrees(scene, groundY, placements) {
  const breeze = { value: 0 };
  const wind = (shader) => {
    shader.uniforms.treeTime = breeze;
    shader.vertexShader =
      'uniform float treeTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      float phase = dot(instanceMatrix[3].xz, vec2(0.23, 0.11));
      float bend = pow(max(0.0, position.y) * 0.25, 2.0);
      transformed.x += bend * (0.055 * sin(1.73 * treeTime + phase) + 0.025 * sin(3.16 * treeTime + phase));
      transformed.z += bend * 0.035 * cos(1.32 * treeTime + phase);
      `
      );
  };
  const bark = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const leaves = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83, side: T.DoubleSide });
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  for (const material of [bark, leaves, depth]) {
    material.onBeforeCompile = wind;
    material.customProgramCacheKey = () => 'tree-wind-v2';
  }
  const tree = new T.Object3D();
  const palette = [0xa9b4a2, 0xffffff, 0xe3efdd, 0xd0dac7].map((value) => new T.Color(value));
  const batches = new Map();
  for (const entry of placements) {
    const variant = entry.variant ?? 0;
    const near = entry.near ?? true;
    const key = [entry.kind, variant, near ? 1 : 0].join('/');
    const batch = batches.get(key) ?? [];
    batch.push({ ...entry, variant, near });
    batches.set(key, batch);
  }
  for (const group of batches.values()) {
    const { kind, variant, near } = group[0];
    const [wood, foliage] = treeGeometry(kind, kind * 113 + variant * 29, near ? 0.94 : 0.43);
    const barkBatch = new T.InstancedMesh(wood, bark, group.length);
    const leafBatch = new T.InstancedMesh(foliage, leaves, group.length);
    for (const [i, p] of group.entries()) {
      tree.position.set(p.x, groundY(p.x, p.z) - 0.08, p.z);
      tree.scale.set(p.scale * (p.width ?? 1), p.scale, p.scale * (p.width ?? 1));
      tree.rotation.y = p.yaw;
      tree.updateMatrix();
      barkBatch.setMatrixAt(i, tree.matrix);
      leafBatch.setMatrixAt(i, tree.matrix);
      leafBatch.setColorAt(i, palette[(i + variant) % palette.length]);
    }
    for (const mesh of [barkBatch, leafBatch]) {
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius += 0.32;
      mesh.castShadow = near;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = depth;
      scene.add(mesh);
    }
  }
  return {
    evaluate(time) {
      breeze.value = time;
    },
    dispose() {
      depth.dispose();
      bark.dispose();
      leaves.dispose();
    },
  };
}
