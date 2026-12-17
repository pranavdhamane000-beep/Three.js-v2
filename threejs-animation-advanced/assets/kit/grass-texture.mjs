import * as T from 'three';
import { hash, randomFrom } from './fields.mjs';
import { mix, smooth } from './timeline.mjs';

const TAU = 2 * Math.PI;

function tileNoise(u, v, scale, seed) {
  const x = u * scale;
  const z = v * scale;
  const i = Math.floor(x);
  const j = Math.floor(z);
  const a = (i + 1) % scale;
  const b = (j + 1) % scale;
  const s = smooth(x - i);
  const t = smooth(z - j);
  return mix(
    mix(hash(i, j, seed), hash(a, j, seed), s),
    mix(hash(i, b, seed), hash(a, b, seed), s),
    t
  );
}

function makeCanvas(size) {
  const map = document.createElement('canvas');
  map.width = map.height = size;
  return map.getContext('2d', { alpha: false });
}

function drawBlade(ctx, x, y, dx, dy, w, bend) {
  const sideX = -dy * w;
  const sideY = dx * w;
  const tipX = x + dx - dy * bend;
  const tipY = y + dy + dx * bend;
  ctx.moveTo(x + sideX, y + sideY);
  ctx.quadraticCurveTo(x + dx * 0.44 + sideX * 0.78, y + dy * 0.44 + sideY * 0.78, tipX, tipY);
  ctx.quadraticCurveTo(x + dx * 0.53 - sideX * 0.50, y + dy * 0.53 - sideY * 0.50, x - sideX, y - sideY);
  ctx.closePath();
}

function turfAtlas(size = 1024, seed = 637, bladeCount = 42500) {
  const paint = makeCanvas(size);
  const bump = makeCanvas(size);
  const base = paint.createImageData(size, size);
  const height = bump.createImageData(size, size);

  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (z + 0.5) / size;
      const damp = tileNoise(u, v, 42, 45) * 0.64 + tileNoise(u, v, 133, 21) * 0.36;
      const grain = hash(x, z, 231);
      const k = (z * size + x) * 4;
      base.data[k] = 29 + 34 * damp + 13 * grain;
      base.data[k + 1] = 44 + 39 * damp + 15 * grain;
      base.data[k + 2] = 18 + 15 * damp + 8 * grain;
      base.data[k + 3] = 255;
      height.data[k] = height.data[k + 1] = height.data[k + 2] = 48 + 58 * damp + 27 * grain;
      height.data[k + 3] = 255;
    }
  }
  paint.putImageData(base, 0, 0);
  bump.putImageData(height, 0, 0);

  const random = randomFrom(seed);
  const scaleFactor = size / 1024;
  for (let i = 0; i < bladeCount; i++) {
    const u = random();
    const v = random();
    const x = u * size;
    const y = v * size;
    const texture = tileNoise(u, v, 20, 83);
    const brown = tileNoise(u, v, 11, 7);
    const angle = TAU * texture + (random() - 0.5) * 4.97;
    const length = (5 + 22 * random() ** 1.9) * scaleFactor;
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    const width = ((0.48 + random() * 1.02) * scaleFactor) / length;
    const bend = (random() - 0.5) * 0.43;
    const dry = brown > 0.60 && random() > 0.78;
    const tone = 0.50 + 0.50 * random();

    paint.fillStyle = dry
      ? `rgb(${109 * tone},${105 * tone},${54 * tone})`
      : `rgb(${(70 + 37 * texture) * tone},${(103 + 31 * texture) * tone},${(30 + 17 * texture) * tone})`;
    paint.beginPath();
    bump.fillStyle = `rgb(${110 + 99 * tone},${110 + 99 * tone},${110 + 99 * tone})`;
    bump.beginPath();

    const xx = [0];
    const yy = [0];
    if (x < length + 3) xx.push(size);
    if (x > size - length - 3) xx.push(-size);
    if (y < length + 3) yy.push(size);
    if (y > size - length - 3) yy.push(-size);
    for (const a of xx) {
      for (const b of yy) {
        drawBlade(paint, x + a, y + b, dx, dy, width, bend);
        drawBlade(bump, x + a, y + b, dx, dy, width, bend);
      }
    }
    paint.fill();
    bump.fill();
  }

  const toTexture = (ctx, colorSpace) => {
    const texture = new T.CanvasTexture(ctx.canvas);
    texture.colorSpace = colorSpace;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.anisotropy = 16;
    return texture;
  };
  return [toTexture(paint, T.SRGBColorSpace), toTexture(bump, T.NoColorSpace)];
}

/**
 * Create a procedural turf + bump MeshStandardMaterial with rotated dual-UV anti-tiling
 * and automatic stratified soil exposure below `soilTopY`.
 * @param {{ size?: number, seed?: number, bladeCount?: number, soilColor?: number, soilTopY?: number, soilBottomY?: number, bumpScale?: number, roughness?: number }} [options]
 * @returns {T.MeshStandardMaterial}
 */
export function grassMaterial(options = {}) {
  const {
    size = 1024,
    seed = 637,
    bladeCount = 42500,
    soilColor = 0x846248,
    soilTopY = -0.011,
    soilBottomY = -0.079,
    bumpScale = 0.022,
    roughness = 0.93,
  } = options;

  const [map, bumpMap] = turfAtlas(size, seed, bladeCount);
  const soil = new T.Color(soilColor);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap,
    bumpScale,
    roughness,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.soilColor = { value: soil };
    shader.uniforms.soilBounds = { value: new T.Vector2(soilBottomY, soilTopY) };
    shader.vertexShader =
      'varying vec3 vField;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvField=transformed;');
    shader.fragmentShader =
      'varying vec3 vField; uniform vec3 soilColor; uniform vec2 soilBounds;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 uvA=vMapUv;
      mat2 twist=mat2(.628,-.778,.778,.628);
      vec2 uvB=twist*uvA*.794+vec2(.271,.613);
      float balance=.43+.22*sin(vField.x*.69+vField.z*.38)*cos(vField.z*.51-vField.x*.17);
      vec3 turf=mix(texture2D(map,uvA).rgb,texture2D(map,uvB).rgb,balance);
      float exposed=1.-smoothstep(soilBounds.x,soilBounds.y,vField.y);
      float stripe=sin(vField.y*53.5+.54*sin(vField.x*7.)+.39*sin(vField.z*8.2));
      vec3 earth=soilColor*(.83+.053*stripe+.17*texture2D(map,uvB).g);
      diffuseColor.rgb*=mix(turf,earth,exposed);
      `
      );
  };
  material.customProgramCacheKey = () => 'grass-turf-soil-v1';
  return material;
}
