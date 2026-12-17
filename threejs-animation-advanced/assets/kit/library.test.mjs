import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import * as Kit from './index.mjs';

test('fields: deterministic hash, noise, fractal, ridge, ramp, randomFrom', () => {
  assert.equal(Kit.hash(12, -5, 42), Kit.hash(12, -5, 42));
  const v = Kit.field(1.25, -3.5, 7);
  assert.ok(v >= 0 && v <= 1);
  const f = Kit.fractal(0.4, 0.8, 11);
  assert.ok(f >= 0 && f <= 1);
  assert.equal(Kit.ridge(0.5), 1);
  assert.equal(Kit.ridge(0), 0);
  assert.equal(Kit.ramp(5, 10, 20), 0);
  assert.equal(Kit.ramp(25, 10, 20), 1);
  assert.equal(Kit.ramp(10, 10, 10), 1);
  const r1 = Kit.randomFrom(99);
  const r2 = Kit.randomFrom(99);
  assert.deepEqual([r1(), r1(), r1()], [r2(), r2(), r2()]);
});

test('timeline: frameSample, beatProgress, glide, shotProgress', () => {
  assert.deepEqual(Kit.frameSample(0, 30, 150), { frame: 0, time: 0, progress: 0 });
  assert.deepEqual(Kit.frameSample(149, 30, 150), { frame: 149, time: 149 / 30, progress: 1 });
  assert.equal(Kit.frameSample(-5, 30, 300).frame, 0);
  assert.equal(Kit.frameSample(999, 30, 300).frame, 299);
  assert.throws(() => Kit.frameSample(NaN));
  assert.equal(Kit.beatProgress(1.0, 2.0, 4.0), 0);
  assert.equal(Kit.beatProgress(3.0, 2.0, 4.0), 0.5);
  assert.equal(Kit.beatProgress(5.0, 2.0, 4.0), 1);
  assert.deepEqual(Kit.glide([0, 10, 20], [10, 20, 40], 0.5), [5, 15, 30]);
  assert.ok(Kit.shotProgress(0.6) > Kit.shotProgress(0.4));
});

test('quality & presets: valid profiles, sky presets, water presets', () => {
  for (const name of ['preview', 'high', 'ultra']) {
    const p = Kit.qualityFor(name);
    assert.equal(p.name, name);
    assert.ok(p.reflectionWidth > 0 && p.shadowSize > 0 && p.skyWidth % 2 === 0);
  }
  assert.throws(() => Kit.qualityFor('invalid'));
  for (const key of ['daylight', 'desert', 'mountain', 'river', 'sea']) {
    assert.ok(Kit.SKY_PRESETS[key]);
  }
  for (const key of ['pool', 'lake', 'river', 'sea']) {
    assert.ok(Kit.WATER_PRESETS[key]);
  }
});

test('terrain, rocks, meadow, vegetation, and depthTexture build finite geometry', () => {
  const scene = new T.Scene();
  const ground = (x, z) => 0.5 * Kit.fractal(x * 0.1, z * 0.1, 3) + Kit.irregularPeak(x, z, { x: 0, z: -20, w: 12, d: 12, h: 6, seed: 1 });
  const pal = Kit.colors([0x557733, 0x889955]);
  const mesh = Kit.addTerrain(scene, {
    bounds: [-20, 20, -20, 20],
    segments: [24, 24],
    focus: [-8, 8, -8, 8],
    height: ground,
    shade: (x, y, z, nY, c) => c.copy(pal[0]).lerp(pal[1], Kit.clamp(nY)),
  });
  assert.ok(mesh.geometry.attributes.position.count > 0);

  const rockPlacements = Kit.terrainRocks(ground, [-10, 10, -10, 10], 20, () => true, 5, (r) => 0.2 + r * 0.4);
  assert.equal(rockPlacements.length, 20);
  const rockMeshes = Kit.addRocks(scene, rockPlacements, { palette: [0x777777, 0x999999], coat: 0.1 });
  assert.ok(rockMeshes.length > 0);

  const meadow = Kit.addMeadowEnvironment(scene, {
    heightAt: ground,
    ground: { bounds: [-8, 8, -8, 8], segments: [24, 24] },
    grass: { patches: [[-8, 8, -8, 8, 80]], seed: 12 },
  });
  meadow.update(1.25);
  assert.equal(scene.getObjectByName('curved_meadow_grass').count, 80);

  assert.equal(Kit.clearCorridor(0, 0, [0, 0, -5], [0, 0, 5], 2), false);
  assert.equal(Kit.clearCorridor(5, 0, [0, 0, -5], [0, 0, 5], 2), true);

  const treePlacements = Kit.woodland(ground, [[-10, 10, -10, 10, 25, 0.8, 1.4]], () => true, 7, null);
  const trees = Kit.addTrees(scene, ground, treePlacements);
  trees.evaluate(0.5);

  const depthTex = Kit.depthTexture(ground, [-10, 10, -10, 10], 32);
  assert.equal(depthTex.image.width, 32);

  scene.traverse((o) => {
    if (!o.geometry) return;
    const pos = o.geometry.attributes.position;
    for (const v of pos.array) assert.ok(Number.isFinite(v));
  });

  Kit.disposeScene(scene);
  trees.dispose();
  depthTex.dispose();
});

test('water: addWater creates mesh, updates level via setLevel, and disposes cleanly', () => {
  const scene = new T.Scene();
  const bed = (x, z) => -1 + 0.05 * (x * x + z * z);
  const dummySky = new T.DataTexture(new Uint16Array(16), 2, 2, T.RGBAFormat, T.HalfFloatType);
  const light = { sky: dummySky, sunDirection: new T.Vector3(0, 1, 0), sunColor: new T.Color(0xffffff) };
  const water = Kit.addWater(
    scene,
    { style: 1, bounds: [-10, 10, -10, 10], bed, bedArea: [-10, 10, -10, 10] },
    light,
    { reflectionWidth: 64 }
  );
  assert.equal(water.mesh.position.y, 0);
  water.setLevel(1.75);
  assert.equal(water.mesh.position.y, 1.75);
  water.dispose();
  dummySky.dispose();
});

test('ground & grass-texture: addField builds field and excavate cuts and resets patch', () => {
  const prevDoc = globalThis.document;
  globalThis.document = {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({
          canvas,
          fillStyle: '',
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData() {},
          beginPath() {},
          moveTo() {},
          quadraticCurveTo() {},
          closePath() {},
          fill() {},
        }),
      };
      return canvas;
    },
  };
  try {
    const scene = new T.Scene();
    const fieldObj = Kit.addField(scene, {
      patchBounds: [-8, 8, -8, 8],
      patchSegments: [16, 16],
      materialOptions: { size: 64, bladeCount: 200 },
    });
    const pos = fieldObj.geometry.attributes.position;
    fieldObj.excavate((x, z) => (Math.hypot(x, z) < 3 ? -0.5 : 0));
    let minY = Infinity;
    for (let i = 0; i < pos.count; i++) minY = Math.min(minY, pos.getY(i));
    assert.ok(minY < -0.45);
    fieldObj.excavate();
    let maxAbsY = 0;
    for (let i = 0; i < pos.count; i++) maxAbsY = Math.max(maxAbsY, Math.abs(pos.getY(i)));
    assert.equal(maxAbsY, 0);
    fieldObj.dispose();
  } finally {
    globalThis.document = prevDoc;
  }
});
