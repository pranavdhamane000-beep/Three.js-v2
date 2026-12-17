[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Rain, wetness, sky and shadow listings

**Guide 08** · Corrected PDF 40–43 · Original pages 50–52 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Rain timeline, wetness buffers and replay](study-rain.md)

---

### 10.7 env-weather.mjs - rain, wetness state

Rain uses the closed-form emitter of §7.1: every drop is a pure function of (t, index, seed), so seeking is free and no pool is needed. The wetness field is a Float32Array over the terrain grid, uploaded as an R8 DataTexture the terrain material samples (Chapter 9’s state machine).

#### Original Guide Page 51

> **VERIFIED CORRECTION — PAGES 51, 54 (ISSUES 2, 3, 5: RAIN TIMELINE, UINT8ARRAY BUFFER ISOLATION &amp; DETERMINISTIC SEEKING)**

> 1. Added deterministic rainTimeline(t)  (onset 0-&gt;0.9 \[0,6\]s , steady \[6,18\]s , cessation \[18,22\]s , drying &gt;22s ) and coupled P.wind . 2. Separated Float32Array  wetness simulation state from Uint8Array  GPU upload buffer ( RedFormat , UnsignedByteType , NoColorSpace , unpackAlignment = 1 ), eliminating 0.5 -&gt; 128  state corruption. 3. Implemented fixed-step ( dt = 1/fps ) integration with snapshot checkpoints for deterministic forward/backward frame seeking.

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 50 -->

````js
// env-weather.mjs - rain + wetness (author-written, unexecuted)
import * as THREE from 'three';
import { makeRng } from './env-rng.mjs';
export function createWeather(THREE_, { plot = 100, N = 129, drops = 900,
    fallHeight = 18, vFall = 9, windDir = [1, 0], windSpeed = 3,
    seed = 5 } = {}) {
  const rand = makeRng((() => { let s = seed >>> 0;   // tiny local stream
    return () => { s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296; }; })());
  const xs = new Float32Array(drops), zs = new Float32Array(drops);
  const births = new Float32Array(drops);
  const fallTime = fallHeight / vFall;
  for (let i = 0; i < drops; i++) {
    xs[i] = rand.range(-plot * 0.6, plot * 0.6);
    zs[i] = rand.range(-plot * 0.6, plot * 0.6);
    births[i] = rand.range(0, fallTime);        // staggered steady state
  }
  const geo = new THREE_.PlaneGeometry(0.015, 0.55);   // streak quad
  geo.translate(0, -0.275, 0);                  // origin at top of streak
  const mat = new THREE_.MeshBasicMaterial({ color: 0xa8c4d4,
    transparent: true, opacity: 0.42, depthWrite: false });
  const mesh = new THREE_.InstancedMesh(geo, mat, drops);
  mesh.frustumCulled = false; mesh.castShadow = false;
  const wetness = new Float32Array(N * N);      // 0..1 per terrain cell
  const wetTex = new THREE_.DataTexture(wetness, N, N, THREE_.RedFormat,
    THREE_.UnsignedByteType);
  wetTex.minFilter = wetTex.magFilter = THREE_.LinearFilter;
  const tilt = new THREE_.Quaternion(), base = new THREE_.Vector3();
  const m4 = new THREE_.Matrix4(), scaleV = new THREE_.Vector3();
  const axis = new THREE_.Vector3(-windDir[1], 0, windDir[0]).normalize();
  const state = { rainIntensity: 0 };
  function update(t, dt) {                      // dt = fixed 1/fps (contract)
    const fade = Math.min(1, Math.max(0, state.rainIntensity));
    mesh.count = fade > 0.02 ? drops : 0;
    tilt.setFromAxisAngle(axis, Math.atan2(windSpeed, vFall) * fade);
    for (let i = 0; i < mesh.count; i++) {
      const phase = (t + births[i]) % fallTime; // closed-form recycling
      base.set(xs[i], fallHeight - phase * vFall, zs[i]);
      scaleV.setScalar(0.7 + 0.6 * ((i * 2654435761 >>> 8 & 255) / 255));
      m4.compose(base, tilt, scaleV);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mat.opacity = 0.42 * fade;
    for (let k = 0; k < wetness.length; k++) {  // wetness state machine
      const target = fade > 0.3 ? 0.9 : 0.0;
      const rate = fade > 0.3 ? 0.8 : 0.012;    // saturate fast, dry slow
      wetness[k] += (target - wetness[k]) * Math.min(1, rate * dt);
      wetTex.image.data[k] = Math.round(255 * Math.min(1, wetness[k]));
    }
    wetTex.needsUpdate = true;
  }
  return { mesh, update, state, wetTex,
    dispose() { geo.dispose(); mat.dispose(); wetTex.dispose(); } };
}
````

Listing 15. env-weather.mjs - complete. (continued over 2 cards)

### 10.8 env-sky.mjs - sun, sky dome, fog, shadow fit

Assembles the Chapter 7 rig: the Preetham Sky addon as background and PMREM environment (three.js Sky docs; r187 addon path three/addons/objects/Sky.js), directional sun with a fitted ortho shadow camera, hemisphere fill with cool sky / warm ground, and linear fog matched to the horizon. fitShadow() refits per camera leg, on cuts only (§9.7).

#### Original Guide Page 52

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 51 -->

````js
// env-sky.mjs - outdoor rig (author-written, unexecuted; addon verified)
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
export function createSkyAndLights(THREE_, renderer, scene,
    { elevation = 18, azimuth = 235, turbidity = 8, rayleigh = 1.7,
      mieCoefficient = 0.005, mieDirectionalG = 0.8,
      sunIntensity = 2.2, hemiIntensity = 0.55, fogNear = 40, fogFar = 160 }
    = {}) {
  const sky = new Sky();
  sky.scale.setScalar(2000);
  const u = sky.material.uniforms;
  u.turbidity.value = turbidity; u.rayleigh.value = rayleigh;
  u.mieCoefficient.value = mieCoefficient;
  u.mieDirectionalG.value = mieDirectionalG;
  const e = THREE_.MathUtils.degToRad(elevation);
  const a = THREE_.MathUtils.degToRad(azimuth);
  const sunDir = new THREE_.Vector3().setFromSphericalCoords(
    1, Math.PI / 2 - e, a);
  u.sunPosition.value.copy(sunDir);
  scene.add(sky);
  const pmrem = new THREE_.PMREMGenerator(renderer);   // dispose mandatory
  const envRT = pmrem.fromScene(sky);                  // IBL from the dome
  scene.environment = envRT.texture;
  pmrem.dispose();
  const sun = new THREE_.DirectionalLight(0xffffff, sunIntensity);
  sun.position.copy(sunDir).multiplyScalar(60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun); scene.add(sun.target);
  const hemi = new THREE_.HemisphereLight(0xbfd6e4, 0x54483a, hemiIntensity);
  scene.add(hemi);
  scene.fog = new THREE_.Fog(0xc7d5cd, fogNear, fogFar);  // horizon-matched
  function fitShadow(box) {                     // refit on cuts only
    const c = sun.shadow.camera;
    c.left = box.min.x; c.right = box.max.x;
    c.top = box.max.z; c.bottom = box.min.z;
    c.near = 0.5; c.far = 200;
    sun.target.position.set((box.min.x + box.max.x) / 2, 0,
                            (box.min.z + box.max.z) / 2);
    sun.position.copy(sun.target.position)
      .addScaledVector(sunDir, 60);
    c.updateProjectionMatrix();
  }
  return { sky, sun, hemi, sunDir, fitShadow,
    dispose() { envRT.dispose(); scene.fog = null;
      scene.remove(sky, sun, sun.target, hemi); } };
}
````

Listing 16. env-sky.mjs - complete.
