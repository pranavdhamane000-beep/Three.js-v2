import * as T from 'three';
import { field, fractal, ramp } from './fields.mjs';
import { grassMaterial } from './grass-texture.mjs';

const flat = () => 0;

/**
 * Create a large multi-tile procedural grass field with an editable central patch (`excavate(heightAt)`).
 * Negative heights in `excavate` cut trenches/moats and automatically reveal stratified soil.
 * @param {T.Scene} scene
 * @param {{ patchBounds?: [number, number, number, number], patchSegments?: [number, number], repeat?: number, materialOptions?: Parameters<typeof grassMaterial>[0], allowRaise?: boolean }} [options]
 * @returns {{ geometry: T.BufferGeometry, meshes: T.Mesh[], material: T.MeshStandardMaterial, excavate: (heightAt?: (x: number, z: number) => number) => void, dispose: () => void }}
 */
export function addField(scene, options = {}) {
  const {
    patchBounds = [-16, 16, -23, 11],
    patchSegments = [352, 362],
    repeat = 2.28,
    materialOptions = {},
    allowRaise = false,
  } = options;

  const [px0, px1, pz0, pz1] = patchBounds;
  const mat = grassMaterial(materialOptions);
  const shade = new T.Color();
  const green = new T.Color(0xffffff);
  const shadeTint = new T.Color(0xabbf8a);
  const sunbleached = new T.Color(0xe8d1a3);
  const meshes = [];
  const geometries = [];

  function makeTile(x0, x1, z0, z1, nx, nz) {
    const geometry = new T.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const { position, uv } = geometry.attributes;
    const tint = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      uv.setXY(i, (x * 0.956 + z * 0.292) / repeat, (z * 0.956 - x * 0.292) / repeat);
      const wide = fractal(x * 0.049, z * 0.049, 121);
      const local = fractal(x * 0.42, z * 0.39, 53);
      shade.copy(green).lerp(shadeTint, ramp(wide, 0.27, 0.80) * 0.65);
      shade.lerp(sunbleached, ramp(local, 0.45, 0.82) * 0.48);
      shade.multiplyScalar(0.89 + 0.21 * field(x * 0.88, z * 0.85, 22));
      shade.toArray(tint, i * 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(tint, 3));
    const tile = new T.Mesh(geometry, mat);
    tile.receiveShadow = true;
    scene.add(tile);
    meshes.push(tile);
    geometries.push(geometry);
    return geometry;
  }

  const edited = makeTile(px0, px1, pz0, pz1, patchSegments[0], patchSegments[1]);
  const outerRows = [
    [-270, px0, -300, 235, 117, 140],
    [px1, 270, -300, 235, 117, 140],
    [px0, px1, -300, pz0, 55, 140],
    [px0, px1, pz1, 235, 55, 100],
    [-1400, 1400, -1600, -300, 90, 45],
    [-1400, -270, -300, 360, 50, 45],
    [270, 1400, -300, 360, 50, 45],
  ];
  for (const row of outerRows) {
    if (row[1] > row[0] && row[3] > row[2]) makeTile(...row);
  }

  const position = edited.attributes.position;
  position.setUsage(T.DynamicDrawUsage);
  const feather = 0.4;

  function excavate(heightAt = flat) {
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const edge =
        ramp(x, px0, px0 + feather) *
        (1 - ramp(x, px1 - feather, px1)) *
        ramp(z, pz0, pz0 + feather) *
        (1 - ramp(z, pz1 - feather, pz1));
      const h = heightAt(x, z);
      position.setY(i, (allowRaise ? h : Math.min(0, h)) * edge);
    }
    position.needsUpdate = true;
    edited.computeVertexNormals();
    edited.computeBoundingSphere();
  }

  return {
    geometry: edited,
    meshes,
    material: mat,
    excavate,
    dispose() {
      for (const m of meshes) m.removeFromParent();
      for (const g of geometries) g.dispose();
      mat.map?.dispose();
      mat.bumpMap?.dispose();
      mat.dispose();
    },
  };
}
