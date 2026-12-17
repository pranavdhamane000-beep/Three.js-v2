[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Forest assembly, camera cuts and disposal

**Guide 08** · Corrected PDF 88–91 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_08_forest_stream.mjs` · lines 1571–1766. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Companion reading**  
[Forest stream after rainfall and contrasting dry hillside](forest.md) · [Scene assembly, frame loop and dry hillside listings](forest-listing.md)

**Names in this excerpt**  
`PARAMS`, `buildScene`, `renderFrame`

---

````js
// ---------------------------------------------------------------------------
// 10.9 main — Shot Spec, Complete Assembly, Cut-Only Shadow/LOD, Teardown
// ---------------------------------------------------------------------------

export const PARAMS = {
  seed: 20260408,
  shot: { width: 1920, height: 1080, fps: 30, frameCount: 900 },
  terrain: {
    size: 100,
    segments: 128,
    baseAmp: 4.5,
    ridgeAmp: 3.0,
    erosion: { droplets: 60000 },
    thermal: { iterations: 12 },
  },
  water: {
    waterLevel: 1.6,
    foamWidth: 0.6,
    waves: [
      { amp: 0.03, k: 2.1, dir: [1, 0], omega: 2.4 },
      { amp: 0.02, k: 3.3, dir: [0.8, 0.6], omega: 3.1 },
    ],
  },
  wind: { dir: [1, 0], speed: 3.0, omega: 2.0, amp: 0.14, height: 2.4 },
  weather: {
    drops: 900,
    vFall: 9,
    fallHeight: 18,
    initialWetness: 0.86,
    bankWetness: 0.95,
    bankWidth: 2.5,
    timeline: { onsetEnd: 6, steadyEnd: 18, stopTime: 22, peakIntensity: 0.9 },
  },
  sky: { elevation: 18, azimuth: 235, fogNear: 40, fogFar: 160 },
  camera: {
    legs: [
      { start: 0, end: 330, from: [42, 26, 48], to: [-8, 6, 8], lookAt: [0, 1.6, 0], shadowHalf: 52 },
      { start: 331, end: 660, from: [30, 4.2, 30], to: [12, 3.0, 14], lookAt: [4, 1.6, 4], shadowHalf: 24 },
      { start: 661, end: 900, from: [18, 2.2, 12], to: [16, 1.6, 9], lookAt: [6, 1.6, 4], shadowHalf: 12 },
    ],
  },
};

export function buildScene(THREE_, P = PARAMS, { SkyClass = null, mergeGeometries, renderer = null } = {}) {
  const streams = makeStreams(P.seed);
  const ownedRenderer = !renderer;
  const activeRenderer = renderer ?? new THREE_.WebGLRenderer({ antialias: true });
  activeRenderer.setSize(P.shot.width, P.shot.height);
  activeRenderer.setPixelRatio(1);
  activeRenderer.shadowMap.enabled = true;
  activeRenderer.shadowMap.type = THREE_.PCFSoftShadowMap;

  const scene = new THREE_.Scene();
  const camera = new THREE_.PerspectiveCamera(45, P.shot.width / P.shot.height, 0.1, 500);
  const skyRig = createSkyAndLights(THREE_, activeRenderer, scene, { ...P.sky, SkyClass });

  const g = createTerrain(P.terrain, streams);
  const route = routeD8(g);
  const sunAzimuthRad = (P.sky.azimuth * Math.PI) / 180;
  const fields = buildFields(g, route, {
    moistureSeed: P.seed % 1000,
    sunAzimuth: sunAzimuthRad,
  });
  carveChannel(g, fields, { depth: 1.1, bankWidth: 6, sunAzimuth: sunAzimuthRad });
  const terrain = buildTerrainMesh(THREE_, g, fields);
  scene.add(terrain.mesh);

  const water = makeStreamWater(THREE_, {
    sampleDepth: (x, z) => P.water.waterLevel - sampleGrid(g, x, z),
    waterLevel: P.water.waterLevel,
    domain: [-45, -45, 45, 45],
    waves: P.water.waves,
    flowDir: [1, 0],
    foamWidth: P.water.foamWidth,
  });
  scene.add(water.mesh);

  const rng = makeRng(streams.stream('layout'));
  const archetype = buildTreeArchetype(THREE_, rng, {
    rules: { A: 'F[&FLA]/////[&FLA]///////[&FLA]' },
    iterations: 5,
    mergeGeometries,
  });

  const plants = scatterVegetation(THREE_, g, fields, rng, {
    species: [
      {
        name: 'alder',
        geometry: archetype,
        radius: 4.2,
        sink: 0.12,
        tint: 0x4f7a42,
        rule: (m, sl, dw) => m >= 0.45 && sl <= 0.44 && dw >= 1.5 && dw <= 12,
      },
      {
        name: 'oak',
        geometry: archetype,
        radius: 5.0,
        sink: 0.10,
        tint: 0x607838,
        rule: (m, sl) => m >= 0.25 && m < 0.45 && sl <= 0.61,
      },
    ],
  });

  // Issue 1: Attach both high and low LOD InstancedMeshes and install wind on both
  const windHandles = [];
  for (const pl of plants) {
    scene.add(pl.mesh);
    scene.add(pl.lowMesh);
    windHandles.push(
      installWind(THREE_, pl.mesh, { ...P.wind, phases: pl.mesh.userData.phases, gustSeed: P.seed % 977 }),
      installWind(THREE_, pl.lowMesh, { ...P.wind, phases: pl.lowMesh.userData.phases, gustSeed: P.seed % 977 })
    );
  }

  const weather = createWeather(THREE_, {
    ...P.weather,
    plot: P.terrain.size,
    N: g.N,
    windDir: P.wind.dir,
    windSpeed: P.wind.speed,
    fps: P.shot.fps,
    distWater: fields.distWater,
    seed: P.seed % 1009,
  });
  scene.add(weather.mesh);
  terrain.wetUniform.value = weather.wetTex;

  let currentLegIdx = -1;
  function setLeg(frame) {
    let legIdx = P.camera.legs.findIndex((L) => frame >= L.start && frame < L.end);
    if (legIdx < 0) legIdx = P.camera.legs.length - 1;
    const leg = P.camera.legs[legIdx];
    const u = clamp((frame - leg.start) / Math.max(1, leg.end - leg.start), 0, 1);
    const ease = u * u * (3 - 2 * u);
    camera.position.set(...leg.from).lerp(new THREE_.Vector3(...leg.to), ease);
    camera.lookAt(...leg.lookAt);

    // Refit shadow & rebuild LOD bands on cuts only (never mid-leg)
    if (legIdx !== currentLegIdx) {
      currentLegIdx = legIdx;
      const [lx, ly, lz] = leg.lookAt;
      const sh = leg.shadowHalf;
      skyRig.fitShadow(
        new THREE_.Box3(
          new THREE_.Vector3(lx - sh, ly - 6, lz - sh),
          new THREE_.Vector3(lx + sh, ly + 18, lz + sh)
        )
      );
      for (const pl of plants) pl.updateLOD(camera.position);
    }
  }

  return {
    renderer: activeRenderer,
    scene,
    camera,
    grid: g,
    fields,
    terrain,
    water,
    plants,
    weather,
    skyRig,
    windHandles,
    setLeg,
    params: P,
    dispose() {
      for (const h of windHandles) h.dispose();
      for (const pl of plants) {
        scene.remove(pl.mesh, pl.lowMesh);
        pl.dispose();
      }
      archetype.high.dispose();
      archetype.low.dispose();
      scene.remove(weather.mesh);
      weather.dispose();
      scene.remove(water.mesh);
      water.dispose();
      scene.remove(terrain.mesh);
      terrain.dispose();
      skyRig.dispose();
      if (ownedRenderer && typeof activeRenderer.dispose === 'function') activeRenderer.dispose();
    },
  };
}

export function renderFrame(env, frameIndex) {
  const t = frameIndex / env.params.shot.fps;
  env.setLeg(frameIndex);
  env.water.update(t);
  for (const h of env.windHandles) h.update(t);
  env.weather.update(t, 1 / env.params.shot.fps, frameIndex);
  env.renderer.render(env.scene, env.camera);
}
````
