import * as THREE from 'three';
import { addMeadowGround } from './meadow-ground.mjs';
import { addAnimeMeadowGrass } from './anime-meadow-grass.mjs';
import { randomFrom } from './fields.mjs';
import { lightLandscape } from './sky.mjs';
import { addRocks, addTerrain } from './terrain.mjs';
import { mix } from './timeline.mjs';
import { addTrees } from './vegetation.mjs';

const SUNSET_LIGHTING = {
  sky: {
    sun: [.143, .169, -.975], sunColor: 0xffc38f, intensity: 4.15,
    hemi: 0xc8d9ef, ambient: .81, ground: 0xa48854, horizon: 0xffb081,
    zenith: 0xc390a5, glow: .46, sunHalo: .55,
    cloudShade: 0xe8ad9d, cloudLight: 0xffcc9f, cloudSeed: 192, clouds: .35,
    shadow: 6.6, focus: -1.0, environment: .67, exposure: 1.04,
  },
  backgroundIntensity: 1.22,
  fog: { color: 0xe9b297, density: .015 },
  fill: { color: 0xffead8, intensity: 1.35, position: [-3.2, 4.4, 5.1] },
};

const MIDDAY_LIGHTING = {
  sky: {
    sun: [-.36, .89, .27], sunColor: 0xfff6e6, intensity: 3.25,
    hemi: 0xc7e1ff, ambient: .87, ground: 0x8e906c, horizon: 0x9bc4e6,
    zenith: 0x2575c3, glow: .12, sunHalo: .10,
    cloudShade: 0xc8d9ed, cloudLight: 0xfffcf6, cloudSeed: 111, clouds: .23,
    shadow: 6.6, focus: -1.0, environment: .70, exposure: 1.02,
  },
  backgroundIntensity: 1,
  fog: { color: 0xb9d0e7, density: .009 },
  fill: { color: 0xe5eeff, intensity: .42, position: [3.2, 3.8, 5.1] },
};

const BLADE_PALETTE = [0x425d11, 0x536b10, 0x677f14, 0x78891d, 0x8c9625, 0xa49837];
const ROCK_STYLE = { palette: [0x84796e, 0x8e7b66, 0xa88e75, 0x786e62], roughness: .92 };

/** Add an HDR sky, low directional sun and optional fog and fill light. */
export function addSunsetLighting(renderer, scene, options) {
  return addOutdoorLighting(renderer, scene, SUNSET_LIGHTING, options);
}

/** Add a blue HDR sky, high directional sun and optional fog and fill light. */
export function addmiddaylight(renderer, scene, options) {
  return addOutdoorLighting(renderer, scene, MIDDAY_LIGHTING, options);
}

function addOutdoorLighting(renderer, scene, preset, {
  sky, quality,
  backgroundIntensity = preset.backgroundIntensity,
  fog = {},
  fill = {},
} = {}) {
  const previousIntensity = scene.backgroundIntensity;
  const previousFog = scene.fog;
  const landscape = lightLandscape(renderer, scene, { ...preset.sky, ...sky }, {
    skyWidth: 1536, skySamples: 30, shadowSize: 2048, ...quality,
  });
  scene.backgroundIntensity = backgroundIntensity;
  const meadowFog = fog ? new THREE.FogExp2(fog.color ?? preset.fog.color, fog.density ?? preset.fog.density) : null;
  scene.fog = meadowFog;
  const fillLight = fill ? new THREE.DirectionalLight(fill.color ?? preset.fill.color, fill.intensity ?? preset.fill.intensity) : null;
  if (fillLight) {
    fillLight.position.set(...(fill.position ?? preset.fill.position));
    scene.add(fillLight);
  }
  return {
    ...landscape,
    dispose() {
      if (scene.background === landscape.sky) {
        scene.backgroundIntensity = previousIntensity;
        if (scene.fog === meadowFog) scene.fog = previousFog;
      }
      if (fillLight) {
        fillLight.removeFromParent();
        fillLight.dispose();
      }
      landscape.dispose();
    },
  };
}

function addWildflowers(scene, heightAt, clearingMask, { clusters, count = 352, seed = 521, spread = 1.53 }) {
  if (!clusters?.length || count === 0) return;
  const random = randomFrom(seed);
  const foliage = new THREE.MeshStandardMaterial({ color: 0x536030, roughness: .9 });
  const petals = new THREE.MeshStandardMaterial({ color: 0xf9edc9, roughness: .9, side: THREE.DoubleSide });
  const pollen = new THREE.MeshStandardMaterial({ color: 0xe3a13c, roughness: .93 });
  const stem = new THREE.CylinderGeometry(.0011, .002, .162, 4).translate(0, .081, 0);
  const disk = new THREE.SphereGeometry(.0075, 8, 4).scale(1, .44, 1).translate(0, .163, 0);
  const positions = [];
  const normals = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const x = Math.cos(a);
    const z = Math.sin(a);
    positions.push(x * .005, .163, z * .005,
      x * .013 - z * .004, .165, z * .013 + x * .004,
      x * .021, .168, z * .021,
      x * .005, .163, z * .005,
      x * .021, .168, z * .021,
      x * .013 + z * .004, .165, z * .013 - x * .004);
    for (let v = 0; v < 6; v++) normals.push(0, 1, 0);
  }
  const bloom = new THREE.BufferGeometry();
  bloom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bloom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  const stems = new THREE.InstancedMesh(stem, foliage, count);
  const blossoms = new THREE.InstancedMesh(bloom, petals, count);
  const centers = new THREE.InstancedMesh(disk, pollen, count);
  const meshes = [stems, blossoms, centers];
  const colors = [0xf3e9d7, 0xfff2c3, 0xe8c27a, 0xe7b593].map(c => new THREE.Color(c));
  const pose = new THREE.Object3D();
  let index = 0;
  for (let attempt = 0; index < count && attempt < count * 5; attempt++) {
    const [cx, cz] = clusters[attempt % clusters.length];
    const a = random() * Math.PI * 2;
    const radius = spread * random() ** .68;
    const x = cx + Math.cos(a) * radius;
    const z = cz + Math.sin(a) * radius;
    if (clearingMask(x, z) > .15) continue;
    pose.position.set(x, heightAt(x, z) - .012, z);
    pose.rotation.set((random() - .5) * .43, random() * Math.PI * 2, (random() - .5) * .47);
    const size = mix(.68, 1.17, random());
    pose.scale.set(size, size * mix(.88, 1.76, random()), size);
    pose.updateMatrix();
    for (const mesh of meshes) mesh.setMatrixAt(index, pose.matrix);
    blossoms.setColorAt(index, colors[Math.floor(random() * colors.length)]);
    index++;
  }
  for (const mesh of meshes) {
    mesh.count = index;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }
}

function noClearing() {
  return 0;
}

/** Place a meadow on any (x, z) height function. update(time) advances the vegetation. */
export function addMeadowEnvironment(scene, {
  heightAt = () => 0,
  clearingMask = noClearing,
  ground = {},
  grass = {},
  backdrop,
  flowers,
  rockPlacements = [],
  rockStyle,
  trees = [],
} = {}) {
  const { bounds = [-10, 10, -10, 10], surfaces = [], ...groundOptions } = ground;
  const clearing = clearingMask === noClearing
    ? [] : [{ mask: clearingMask, color: 0x88765e, grain: .81, roughness: .98 }];
  const terrain = addMeadowGround(scene, {
    ...groundOptions, bounds, heightAt,
    surfaces: [...clearing, ...surfaces],
  });
  const { isGround } = terrain.userData.terrain;
  const clearingAt = (x, z) => isGround(x, z) ? clearingMask(x, z) : 1;
  if (backdrop) addTerrain(scene, backdrop);
  const moveGrass = grass === false ? null : addAnimeMeadowGrass(scene, {
    heightAt,
    seed: 847,
    patches: [[...bounds, 5500]],
    palette: BLADE_PALETTE,
    scale: .77,
    bladeWidth: .64,
    ...grass,
    coverage: (x, z) => (grass.coverage?.(x, z) ?? 1) * (1 - THREE.MathUtils.smoothstep(clearingAt(x, z), .015, .34)),
  });
  if (flowers) addWildflowers(scene, heightAt, clearingAt, flowers);
  if (rockPlacements.length) addRocks(scene, rockPlacements, { ...ROCK_STYLE, ...rockStyle });
  const treeMeshes = trees.length ? addTrees(scene, heightAt, trees) : null;
  return {
    terrain,
    update(time) {
      moveGrass?.(time);
      treeMeshes?.evaluate(time);
    },
  };
}
