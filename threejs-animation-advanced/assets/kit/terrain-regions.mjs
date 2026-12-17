import {
  BufferGeometry, Color, DataTexture, Float32BufferAttribute, LinearFilter,
  LinearMipmapLinearFilter, RGFormat, ShapeUtils, Vector2, Vector4,
} from 'three';

const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const inRange = (v, a, b) => v >= Math.min(a, b) && v <= Math.max(a, b);

function intersects(a, b, c, d) {
  const side = [cross(a, b, c), cross(a, b, d), cross(c, d, a), cross(c, d, b)];
  if (side[0] * side[1] < 0 && side[2] * side[3] < 0) return true;
  return [[c, a, b], [d, a, b], [a, c, d], [b, c, d]].some(([p, u, v], i) =>
    side[i] === 0 && inRange(p.x, u.x, v.x) && inRange(p.y, u.y, v.y));
}

export function outlineRegion(outline) {
  if (!Array.isArray(outline) || !outline.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite))) {
    throw new TypeError('A terrain outline must contain [x, z] pairs.');
  }
  const points = outline.map(([x, z]) => new Vector2(x, z));
  if (points[0]?.equals(points.at(-1))) points.pop();
  if (points.length < 3 || ShapeUtils.area(points) === 0) throw new RangeError('A terrain outline must enclose an area.');
  const edges = points.map((point, i) => [point, points[(i + 1) % points.length]]);
  for (let i = 0; i < edges.length; i++) {
    if (edges[i][0].equals(edges[i][1])) throw new RangeError('A terrain outline has a repeated point.');
    for (let j = i + 2; j < edges.length; j++) {
      if (i === 0 && j === edges.length - 1) continue;
      if (intersects(...edges[i], ...edges[j])) throw new RangeError('A terrain outline crosses or touches itself.');
    }
  }
  const min = points[0].clone();
  const max = points[0].clone();
  for (const point of points) { min.min(point); max.max(point); }
  function contains(x, z) {
    if (x < min.x || x > max.x || z < min.y || z > max.y) return false;
    let inside = false;
    for (const [a, b] of edges) {
      const side = (b.x - a.x) * (z - a.y) - (b.y - a.y) * (x - a.x);
      if (side === 0 && inRange(x, a.x, b.x) && inRange(z, a.y, b.y)) return true;
      if ((a.y > z) !== (b.y > z) && x < a.x + (z - a.y) * (b.x - a.x) / (b.y - a.y)) inside = !inside;
    }
    return inside;
  }
  return { points, edges, contains };
}

function clip(polygon, axis, limit, side) {
  const result = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const aInside = side * (a[axis] - limit) >= 0;
    const bInside = side * (b[axis] - limit) >= 0;
    if (aInside) result.push(a);
    if (aInside !== bInside) {
      const t = (limit - a[axis]) / (b[axis] - a[axis]);
      const intersection = a.clone().lerp(b, t);
      intersection[axis] = limit;
      result.push(intersection);
    }
  }
  return result;
}

function firstCell(edges, value) {
  let lo = 0;
  let hi = edges.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (edges[mid + 1] <= value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function cutoutGeometry(bounds, cutouts, xs, zs) {
  const [minX, maxX, minZ, maxZ] = bounds;
  for (let i = 0; i < cutouts.length; i++) {
    const region = cutouts[i];
    if (region.points.some(p => p.x <= minX || p.x >= maxX || p.y <= minZ || p.y >= maxZ)) {
      throw new RangeError('Cutout outlines must lie inside the terrain bounds.');
    }
    for (const other of cutouts.slice(0, i)) {
      const [a] = region.points;
      const [b] = other.points;
      if (other.contains(a.x, a.y) || region.contains(b.x, b.y) ||
          region.edges.some(edge => other.edges.some(otherEdge => intersects(...edge, ...otherEdge)))) {
        throw new RangeError('Cutout outlines must be disjoint.');
      }
    }
  }

  // Triangulate the boundary first, then subdivide each face on the height-sampling grid.
  const outer = [[minX, minZ], [minX, maxZ], [maxX, maxZ], [maxX, minZ]].map(pair => new Vector2(...pair));
  const holes = cutouts.map(region => region.points);
  const faces = ShapeUtils.triangulateShape(outer, holes);
  const outlineVertices = outer.concat(...holes);
  const positions = [];
  const indices = [];
  const vertices = new Map();
  const scaleX = 1e9 / (maxX - minX);
  const scaleZ = 1e9 / (maxZ - minZ);
  const minArea = (maxX - minX) * (maxZ - minZ) * 1e-16;
  function vertex(p) {
    const key = `${Math.round((p.x - minX) * scaleX)},${Math.round((p.y - minZ) * scaleZ)}`;
    if (!vertices.has(key)) {
      vertices.set(key, positions.length / 3);
      positions.push(p.x, 0, p.y);
    }
    return vertices.get(key);
  }

  for (const face of faces) {
    const triangle = face.map(i => outlineVertices[i]);
    const startX = Math.min(...triangle.map(p => p.x));
    const endX = Math.max(...triangle.map(p => p.x));
    for (let x = firstCell(xs, startX); xs[x] < endX; x++) {
      const strip = clip(clip(triangle, 'x', xs[x], 1), 'x', xs[x + 1], -1);
      if (strip.length < 3) continue;
      const startZ = Math.min(...strip.map(p => p.y));
      const endZ = Math.max(...strip.map(p => p.y));
      for (let z = firstCell(zs, startZ); zs[z] < endZ; z++) {
        const polygon = clip(clip(strip, 'y', zs[z], 1), 'y', zs[z + 1], -1);
        for (let i = 1; i + 1 < polygon.length; i++) {
          const area = cross(polygon[0], polygon[i], polygon[i + 1]);
          if (Math.abs(area) <= minArea) continue;
          const a = vertex(polygon[0]);
          const b = vertex(polygon[i]);
          const c = vertex(polygon[i + 1]);
          if (a !== b && a !== c && b !== c) indices.push(a, area > 0 ? c : b, area > 0 ? b : c);
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2));
  geometry.setIndex(indices);
  return geometry;
}

const unit = value => Math.min(1, Math.max(0, value));

export function surfaceRegions(surfaces) {
  return surfaces.map(surface => {
    const { outline, mask, color, roughness = .93, grain = .55 } = surface;
    if (Boolean(outline) === (typeof mask === 'function') || (mask !== undefined && typeof mask !== 'function')) {
      throw new TypeError('A surface requires either an outline or a mask(x, z) function.');
    }
    if (color === undefined || ![roughness, grain].every(value => value >= 0 && value <= 1)) {
      throw new RangeError('Supply a surface color and roughness and grain values in [0, 1].');
    }
    const contains = outline ? outlineRegion(outline).contains : mask;
    const sample = (x, z) => {
      const value = Number(contains(x, z));
      if (!Number.isFinite(value)) throw new RangeError('A surface mask must return a finite weight.');
      return unit(value);
    };
    return { surface, sample, color: new Color(color), roughness, grain };
  });
}

export function applySurfaces(material, bounds, regions, resolution) {
  const [x0, x1, z0, z1] = bounds;
  const spanX = x1 - x0;
  const spanZ = z1 - z0;
  const longest = Math.max(spanX, spanZ);
  const width = Math.max(1, Math.round(resolution * spanX / longest));
  const height = Math.max(1, Math.round(resolution * spanZ / longest));
  const colors = new Uint8Array(width * height * 4);
  const styles = new Uint8Array(width * height * 2);
  const dx = spanX / width;
  const dz = spanZ / height;
  for (let row = 0; row < height; row++) {
    const z = z0 + row * dz;
    for (let col = 0; col < width; col++) {
      const x = x0 + col * dx;
      let r = 0, g = 0, b = 0, a = 0, roughness = 0, grain = 0;
      for (const region of regions) {
        const w = .25 * (region.sample(x + .25 * dx, z + .25 * dz) + region.sample(x + .75 * dx, z + .25 * dz) +
          region.sample(x + .25 * dx, z + .75 * dz) + region.sample(x + .75 * dx, z + .75 * dz));
        const keep = 1 - w;
        r = r * keep + region.color.r * w;
        g = g * keep + region.color.g * w;
        b = b * keep + region.color.b * w;
        a = a * keep + w;
        roughness = roughness * keep + region.roughness * w;
        grain = grain * keep + region.grain * w;
      }
      const i = row * width + col;
      colors[4 * i] = Math.round(unit(r) * 255);
      colors[4 * i + 1] = Math.round(unit(g) * 255);
      colors[4 * i + 2] = Math.round(unit(b) * 255);
      colors[4 * i + 3] = Math.round(a * 255);
      styles[2 * i] = Math.round(roughness * 255);
      styles[2 * i + 1] = Math.round(grain * 255);
    }
  }
  const surfaceTexture = new DataTexture(colors, width, height);
  const styleTexture = new DataTexture(styles, width, height, RGFormat);
  for (const map of [surfaceTexture, styleTexture]) {
    map.magFilter = LinearFilter;
    map.minFilter = LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 8;
    map.needsUpdate = true;
  }
  const compileMaterial = material.onBeforeCompile;
  const baseProgram = material.customProgramCacheKey();
  material.customProgramCacheKey = () => `${baseProgram}-surfaces`;
  material.onBeforeCompile = (shader, renderer) => {
    compileMaterial.call(material, shader, renderer);
    shader.uniforms.terrainSurface = { value: surfaceTexture };
    shader.uniforms.terrainSurfaceStyle = { value: styleTexture };
    shader.uniforms.terrainSurfaceBounds = { value: new Vector4(x0, z0, spanX, spanZ) };
    shader.vertexShader = 'varying vec2 terrainSurfaceCoord;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nterrainSurfaceCoord = transformed.xz;',
    );
    shader.fragmentShader = `
      varying vec2 terrainSurfaceCoord;
      uniform sampler2D terrainSurface, terrainSurfaceStyle;
      uniform vec4 terrainSurfaceBounds;
      float soilHash(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float soilNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 s = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(soilHash(i), soilHash(i + vec2(1., 0.)), s.x),
          mix(soilHash(i + vec2(0., 1.)), soilHash(i + vec2(1., 1.)), s.x), s.y);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `
      #include <color_fragment>
      vec2 surfaceUV = (terrainSurfaceCoord - terrainSurfaceBounds.xy) / terrainSurfaceBounds.zw;
      vec4 surface = texture2D(terrainSurface, surfaceUV);
      vec2 style = texture2D(terrainSurfaceStyle, surfaceUV).rg;
      vec2 gritUV = terrainSurfaceCoord * 37.;
      float gritWeight = 1. - smoothstep(.35, 1., length(fwidth(gritUV)));
      float grit = soilNoise(gritUV) - .5;
      diffuseColor.rgb = diffuseColor.rgb * (1. - surface.a) + surface.rgb +
        surface.rgb * (.24 * (soilNoise(terrainSurfaceCoord * 2.7) - .5)) +
        vec3(.27 * grit * gritWeight * style.g);
    `).replace('#include <roughnessmap_fragment>', /* glsl */ `
      #include <roughnessmap_fragment>
      roughnessFactor = roughnessFactor * (1. - surface.a) + style.r;
    `).replace('#include <normal_fragment_maps>', /* glsl */ `
      normal = perturbNormalArb(-vViewPosition, normal,
        dHdxy_fwd() * (1. - surface.a) + vec2(dFdx(grit), dFdy(grit)) * style.g * gritWeight * .12, faceDirection);
    `);
  };
  material.addEventListener('dispose', () => { surfaceTexture.dispose(); styleTexture.dispose(); });
}
