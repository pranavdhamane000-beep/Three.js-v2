import * as T from 'three';
import { field, fractal, hash, ramp, randomFrom, ridge } from './fields.mjs';
import { mix, smooth } from './timeline.mjs';

const tau = Math.PI * 2;

/**
 * Convert an array of hex/CSS colors into Three.js Color instances.
 * @param {(number|string)[]} values
 * @returns {T.Color[]}
 */
export const colors = (values) => values.map((value) => new T.Color(value));

function tileNoise(u, v, size, seed) {
  const x = u * size;
  const z = v * size;
  const a = Math.floor(x);
  const b = Math.floor(z);
  const c = (a + 1) % size;
  const d = (b + 1) % size;
  const s = smooth(x - a);
  const t = smooth(z - b);
  return mix(
    mix(hash(a, b, seed), hash(c, b, seed), s),
    mix(hash(a, d, seed), hash(c, d, seed), s),
    t
  );
}

function surfaceMaps(kind = 'earth') {
  const size = 384;
  const color = new Uint8Array(size * size * 4);
  const relief = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const grain = hash(x, y, 93);
      const trace = tileNoise(u, v, 29, 11);
      const chip = tileNoise(u, v, 76, 38);
      const ripple =
        kind === 'sand'
          ? Math.sin(
              tau * (v * 19 + 0.105 * Math.sin(tau * (u * 3 + v * 2)) + 0.055 * Math.sin(tau * u * 7) + 0.20 * trace)
            ) *
              0.5 +
            0.5
          : chip;
      const n =
        kind === 'sand'
          ? 211 + 15 * trace + 12 * ripple + 14 * grain
          : 174 + 32 * trace + 23 * chip + 15 * grain;
      const h =
        kind === 'sand'
          ? 85 + 88 * ripple + 21 * chip + 28 * grain
          : 56 + 81 * trace + 48 * chip + 49 * grain;
      const i = (y * size + x) * 4;
      color.set([n, n, n, 255], i);
      relief.set([h, h, h, 255], i);
    }
  }
  const make = (bytes, space) => {
    const texture = new T.DataTexture(bytes, size, size);
    texture.colorSpace = space;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.magFilter = T.LinearFilter;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 12;
    texture.needsUpdate = true;
    return texture;
  };
  return [make(color, T.SRGBColorSpace), make(relief, T.NoColorSpace)];
}

export function createTerrainMaterial(kind, options = {}) {
  const [map, bumpMap] = surfaceMaps(kind);
  return new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap,
    roughness: 0.95,
    bumpScale: kind === 'sand' ? 0.033 : 0.11,
    ...options,
  });
}

/**
 * Create a sculpted heightfield terrain mesh with optional foreground/shoreline tessellation focus.
 * @param {T.Scene} scene
 * @param {{ bounds: [number, number, number, number], height: (x: number, z: number) => number, shade: (x: number, y: number, z: number, normalY: number, c: T.Color) => void, segments?: [number, number], kind?: 'earth'|'sand'|'stone', repeat?: number, angle?: number, focus?: [number, number, number, number] }} profile
 * @returns {T.Mesh}
 */
export function addTerrain(scene, profile) {
  const {
    bounds: [left, right, back, front],
    height,
    shade,
    segments = [320, 280],
    kind = 'earth',
    repeat = 4.5,
    angle = 0,
    focus,
  } = profile;

  const material = createTerrainMaterial(kind);

  const geo = new T.PlaneGeometry(right - left, front - back, ...segments);
  geo.rotateX(-Math.PI / 2);
  geo.translate((left + right) * 0.5, 0, (back + front) * 0.5);

  const { position, uv } = geo.attributes;
  const RGB = new Float32Array(position.count * 3);
  const c = new T.Color();
  const sine = Math.sin(angle);
  const cosine = Math.cos(angle);

  // Spend tessellation at the shoreline and foreground rather than distant flat land.
  const warp = (u, lo, hi, a, b) =>
    u < 0.23 ? mix(lo, a, u / 0.23) : u > 0.78 ? mix(b, hi, (u - 0.78) / 0.22) : mix(a, b, (u - 0.23) / 0.55);

  for (let i = 0; i < position.count; i++) {
    const x = focus
      ? warp((position.getX(i) - left) / (right - left), left, right, focus[0], focus[1])
      : position.getX(i);
    const z = focus
      ? warp((position.getZ(i) - back) / (front - back), back, front, focus[2], focus[3])
      : position.getZ(i);
    position.setX(i, x);
    position.setZ(i, z);
    position.setY(i, height(x, z));
    uv.setXY(i, (x * cosine + z * sine) / repeat, (-x * sine + z * cosine) / repeat);
  }

  geo.computeVertexNormals();
  const { normal } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    shade(position.getX(i), position.getY(i), position.getZ(i), normal.getY(i), c);
    c.toArray(RGB, i * 3);
  }
  geo.setAttribute('color', new T.BufferAttribute(RGB, 3));

  const mesh = new T.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}

/**
 * Bake a bed elevation function into a HalfFloat RedFormat DataTexture for depth-aware water shading.
 * @param {(x: number, z: number) => number} bed
 * @param {[number, number, number, number]} bounds [x0, x1, z0, z1]
 * @param {number} [size=768]
 * @returns {T.DataTexture}
 */
export function depthTexture(bed, bounds, size = 768) {
  const data = new Uint16Array(size * size);
  const [x0, x1, z0, z1] = bounds;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = mix(x0, x1, (i + 0.5) / size);
      const z = mix(z0, z1, (j + 0.5) / size);
      data[j * size + i] = T.DataUtils.toHalfFloat(bed(x, z));
    }
  }
  const texture = new T.DataTexture(data, size, size, T.RedFormat, T.HalfFloatType);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural ridged peak/hill height contribution centered at (x, z).
 * @param {number} x
 * @param {number} z
 * @param {{ x: number, z: number, w: number, d: number, h: number, seed: number }} opts
 * @returns {number}
 */
export function irregularPeak(x, z, { x: cx, z: cz, w, d, h, seed }) {
  const X = (x - cx) / w;
  const Z = (z - cz) / d;
  const distance = Math.hypot(X + 0.17 * Z, Z);
  if (distance >= 1.29) return 0;
  const phi = Math.atan2(Z, X);
  const cliffs = 0.88 + 0.11 * Math.cos(phi * 5 + seed) + 0.07 * Math.cos(phi * 9 - seed);
  const edge = distance / cliffs;
  const face = Math.max(0, 1 - edge);
  const cut = ridge(field(6.3 * X + 1.48 * Z, 4.1 * Z + 0.65 * X, seed));
  const detail = fractal(8.0 * X - 1.8 * Z, 7.4 * Z + X, seed + 1) - 0.50;
  const ravine = Math.max(0, Math.sin(phi * 7.0 + seed + 0.94 * detail) - 0.47);
  const buttress = (0.21 * cut + 0.48 * detail - 0.28 * ravine) * face * (1 - face);
  return h * Math.max(0, Math.pow(face, 1.02 + 0.22 * Math.sin(phi * 4 + seed)) + buttress);
}

/**
 * Generate seeded rock placement records conforming to a terrain height function.
 * @param {(x: number, z: number) => number} height
 * @param {[number, number, number, number]} bounds [x0, x1, z0, z1]
 * @param {number} count
 * @param {(x: number, z: number, y: number) => boolean} filter
 * @param {number} seed
 * @param {(r: number) => number} sizing
 * @returns {Array<{ x: number, z: number, y: number, scale: number }>}
 */
export function terrainRocks(height, bounds, count, filter, seed, sizing) {
  const rand = randomFrom(seed);
  const result = [];
  for (let i = 0; i < count; i++) {
    const x = mix(bounds[0], bounds[1], rand());
    const z = mix(bounds[2], bounds[3], rand());
    const y = height(x, z);
    if (!filter(x, z, y)) continue;
    const scale = sizing(rand());
    result.push({ x, z, y: y + scale * 0.14, scale });
  }
  return result;
}

function weatheredRock(seed) {
  const geometry = new T.IcosahedronGeometry(1, 3);
  const p = geometry.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const profile = fractal(2.6 * x + 1.3 * y, 2.6 * z + 1.1 * y, seed);
    const shape = 0.72 + 0.57 * profile;
    const layers = Math.sin((y + 0.16 * x) * 26 + 1.9 * profile) * 0.5 + 0.5;
    p.setXYZ(i, shape * x + 0.15 * y, shape * y + 0.05 * Math.sin(x * 11) * Math.sin(z * 7), shape * z);
    const tone = 0.68 + profile * 0.40 + layers * 0.13;
    c.set([tone, tone, tone * 0.97], i * 3);
  }
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal;
  const seam = new Map();
  const keys = [];
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join('/');
    keys.push(key);
    const sum = seam.get(key) ?? new T.Vector3();
    sum.x += normals.getX(i);
    sum.y += normals.getY(i);
    sum.z += normals.getZ(i);
    seam.set(key, sum);
  }
  for (const value of seam.values()) value.normalize();
  const normal = new T.Vector3();
  for (let i = 0; i < normals.count; i++) {
    normal.fromBufferAttribute(normals, i).lerp(seam.get(keys[i]), 0.78).normalize();
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }
  geometry.setAttribute('color', new T.BufferAttribute(c, 3));
  return geometry;
}

/**
 * Scatter instanced weathered strata rocks across placement coordinates.
 * @param {T.Scene} scene
 * @param {Array<{ x: number, y: number, z: number, scale: number, stretch?: number[], yaw?: number }>} placements
 * @param {{ palette: (number|string)[], roughness?: number, coat?: number }} settings
 * @returns {T.InstancedMesh[]}
 */
export function addRocks(scene, placements, settings) {
  const palette = colors(settings.palette);
  const material = new T.MeshPhysicalMaterial({
    roughness: settings.roughness ?? 0.75,
    clearcoat: settings.coat ?? 0,
    clearcoatRoughness: 0.36,
    vertexColors: true,
  });
  const pose = new T.Object3D();
  const created = [];
  for (let k = 0; k < 4; k++) {
    const placed = placements.filter((_, i) => i % 4 === k);
    if (!placed.length) continue;
    const mesh = new T.InstancedMesh(weatheredRock(12 + k * 19), material, placed.length);
    mesh.castShadow = mesh.receiveShadow = true;
    for (const [i, { x, y, z, scale, stretch = [1, 0.66, 0.84], yaw }] of placed.entries()) {
      pose.position.set(x, y, z);
      pose.rotation.set(0.19 * Math.sin(i * 2.33), yaw ?? hash(i, k, 82) * tau, 0.23 * Math.sin(i * 2.89));
      pose.scale.set(...stretch.map((value) => value * scale));
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
      mesh.setColorAt(i, palette[(i + k) % palette.length]);
    }
    mesh.computeBoundingSphere();
    scene.add(mesh);
    created.push(mesh);
  }
  return created;
}
