import { Mesh, PlaneGeometry } from 'three';
import { createTerrainMaterial } from './terrain.mjs';
import { applySurfaces, cutoutGeometry, outlineRegion, surfaceRegions } from './terrain-regions.mjs';

/**
 * Add the soil heightfield beneath the meadow vegetation.
 * Bounds are [minX, maxX, minZ, maxZ] in scene units. heightAt(x, z) returns Y.
 * With zero detail bias the grid is uniform. Positive centerDetail and
 * foregroundDetail concentrate vertices near the middle X and maximum Z.
 * Cutouts are polygon outlines. Surfaces paint material regions on the heightfield.
 */
export function addMeadowGround(scene, {
  bounds = [-20, 20, -20, 20],
  heightAt = () => 0,
  segments = [128, 128],
  color = 0x59582e,
  textureRepeat = 3.10,
  centerDetail = 0,
  foregroundDetail = 0,
  cutouts = [],
  surfaces = [],
  maskResolution = 512,
} = {}) {
  const [minX, maxX, minZ, maxZ] = bounds;
  if (bounds.length !== 4 || !bounds.every(Number.isFinite) || maxX <= minX || maxZ <= minZ) {
    throw new RangeError('Meadow ground bounds must be [minX, maxX, minZ, maxZ] with positive spans.');
  }
  if (segments.length !== 2 || !segments.every(value => Number.isInteger(value) && value >= 1)) {
    throw new RangeError('Meadow ground segments must contain two positive integers.');
  }
  if (!Number.isFinite(textureRepeat) || textureRepeat <= 0) {
    throw new RangeError('Soil texture repeat must be a positive distance.');
  }
  if (![centerDetail, foregroundDetail].every(value => Number.isFinite(value) && value >= 0 && value <= 20)) {
    throw new RangeError('Meadow ground detail bias must be between 0 and 20.');
  }
  if (typeof heightAt !== 'function') throw new TypeError('Meadow ground heightAt must be a function.');
  if (!Array.isArray(cutouts) || !Array.isArray(surfaces)) throw new TypeError('Cutouts and surfaces must be arrays.');
  if (surfaces.length && (!Number.isInteger(maskResolution) || maskResolution < 1)) {
    throw new RangeError('Terrain mask resolution must be a positive integer.');
  }
  const openings = cutouts.map(outlineRegion);
  const regions = surfaceRegions(surfaces);

  const centerX = (minX + maxX) / 2;
  const radiusX = (maxX - minX) / 2;
  const spanZ = maxZ - minZ;
  const distributeX = centerDetail
    ? x => Math.sinh(x * 2 * centerDetail) / Math.sinh(centerDetail)
    : x => x * 2;
  const distributeZ = foregroundDetail
    ? z => Math.expm1(z * foregroundDetail) / Math.expm1(foregroundDetail)
    : z => z;

  let geometry;
  if (openings.length) {
    const [nx, nz] = segments;
    const xs = Array.from({ length: nx + 1 }, (_, i) => centerX + radiusX * distributeX(i / nx - .5));
    const zs = Array.from({ length: nz + 1 }, (_, i) => maxZ - spanZ * distributeZ(1 - i / nz));
    [xs[0], xs[nx], zs[0], zs[nz]] = bounds;
    geometry = cutoutGeometry(bounds, openings, xs, zs);
  } else {
    geometry = new PlaneGeometry(1, 1, ...segments);
  }
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = openings.length ? position.getX(i) : centerX + radiusX * distributeX(position.getX(i));
    const z = openings.length ? position.getZ(i) : maxZ - spanZ * distributeZ(.5 + position.getY(i));
    const y = heightAt(x, z);
    if (!Number.isFinite(y)) throw new RangeError(`Meadow ground height is invalid at (${x}, ${z}).`);
    position.setXYZ(i, x, y, z);
    uv.setXY(i, (x * .946 + z * .324) / textureRepeat, (-x * .324 + z * .946) / textureRepeat);
  }
  geometry.computeVertexNormals();

  const material = createTerrainMaterial('earth', { color, vertexColors: false, bumpScale: .022 });
  if (regions.length) applySurfaces(material, bounds, regions, maskResolution);
  const ground = new Mesh(geometry, material);
  ground.castShadow = ground.receiveShadow = true;
  const isGround = (x, z) => x >= minX && x <= maxX && z >= minZ && z <= maxZ && !openings.some(region => region.contains(x, z));
  ground.userData.terrain = {
    heightAt,
    isGround,
    surfaceAt(x, z) {
      if (!isGround(x, z)) return undefined;
      return regions.findLast(region => region.sample(x, z) >= .5)?.surface;
    },
  };
  scene.add(ground);
  return ground;
}
