[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Rain timeline, wetness buffers and replay

**Guide 08** · Corrected PDF 84–87 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_08_forest_stream.mjs` · lines 1288–1476. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Companion reading**  
[Emitters, curl fields, trails, rain, wetness and runoff](rain.md) · [Rain, wetness, sky and shadow listings](weather-listing.md) · [Forest stream after rainfall and contrasting dry hillside](forest.md) · [Scene assembly, frame loop and dry hillside listings](forest-listing.md)

**Names in this excerpt**  
`rainTimeline`, `createWeather`

---

````js
// ---------------------------------------------------------------------------
// 10.7 env-weather — Authored Rain Timeline, Separated Wetness Buffers, Checkpointed Seeking
// ---------------------------------------------------------------------------

export function rainTimeline(t, { onsetEnd = 6, steadyEnd = 18, stopTime = 22, peakIntensity = 0.9 } = {}) {
  if (t <= 0) return 0;
  if (t < onsetEnd) return peakIntensity * smoothstep(0, onsetEnd, t);
  if (t < steadyEnd) return peakIntensity;
  if (t < stopTime) return peakIntensity * (1 - smoothstep(steadyEnd, stopTime, t));
  return 0;
}

export function createWeather(
  THREE_,
  {
    plot = 100,
    N = 129,
    drops = 900,
    fallHeight = 18,
    vFall = 9,
    windDir = [1, 0],
    windSpeed = 3,
    fps = 30,
    seed = 5,
    initialWetness = 0.86,
    bankWetness = 0.95,
    bankWidth = 2.5,
    distWater = null,
    timeline = {},
    checkpointInterval = 30,
  } = {}
) {
  const rand = makeRng(mulberry32(hash32(seed, 'weather')));
  const xs = new Float32Array(drops);
  const zs = new Float32Array(drops);
  const births = new Float32Array(drops);
  const fallTime = fallHeight / vFall;
  for (let i = 0; i < drops; i++) {
    xs[i] = rand.range(-plot * 0.6, plot * 0.6);
    zs[i] = rand.range(-plot * 0.6, plot * 0.6);
    births[i] = rand.range(0, fallTime);
  }

  const geo = new THREE_.PlaneGeometry(0.015, 0.55);
  geo.translate(0, -0.275, 0);
  const mat = new THREE_.MeshBasicMaterial({
    color: 0xa8c4d4,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const mesh = new THREE_.InstancedMesh(geo, mat, drops);
  mesh.frustumCulled = false;
  mesh.castShadow = false;

  // Issue 3: Strictly separate Float32Array simulation state and Uint8Array GPU upload buffer
  const cellCount = N * N;
  const wetness = new Float32Array(cellCount);
  const wetUpload = new Uint8Array(cellCount);
  const initialState = new Float32Array(cellCount);
  for (let k = 0; k < cellCount; k++) {
    const isBank = distWater && distWater[k] < bankWidth;
    initialState[k] = isBank ? Math.max(initialWetness, bankWetness) : initialWetness;
  }
  wetness.set(initialState);

  const wetTex = new THREE_.DataTexture(wetUpload, N, N, THREE_.RedFormat, THREE_.UnsignedByteType);
  wetTex.colorSpace = THREE_.NoColorSpace;
  wetTex.flipY = false;
  wetTex.unpackAlignment = 1; // Critical: N=129 is not divisible by 4
  wetTex.minFilter = wetTex.magFilter = THREE_.LinearFilter;
  wetTex.generateMipmaps = false;

  // Checkpointed deterministic fixed-step simulation (Issue 5)
  const dt = 1 / fps;
  let currentStep = 0;
  let lastUploadedStep = -1;
  const checkpoints = new Map([[0, Float32Array.from(initialState)]]);

  function stepOnce(stepIdx) {
    const tStep = stepIdx * dt;
    const intensity = rainTimeline(tStep, timeline);
    const isRaining = intensity > 0.3;
    const target = isRaining ? 0.92 : 0.0;
    const rate = isRaining ? 0.8 * intensity : 0.012;
    const alpha = Math.min(1, rate * dt);
    for (let k = 0; k < cellCount; k++) {
      const bankFloor = distWater && distWater[k] < bankWidth ? bankWetness : 0;
      wetness[k] = Math.max(bankFloor, wetness[k] + (target - wetness[k]) * alpha);
    }
  }

  function seekToStep(targetStep) {
    const stepTarget = Math.max(0, Math.round(targetStep));
    if (stepTarget === currentStep) return;

    if (stepTarget < currentStep) {
      // Find latest checkpoint <= stepTarget
      const cpStep = Math.floor(stepTarget / checkpointInterval) * checkpointInterval;
      let restoreStep = 0;
      for (let s = cpStep; s >= 0; s -= checkpointInterval) {
        if (checkpoints.has(s)) {
          restoreStep = s;
          break;
        }
      }
      wetness.set(checkpoints.get(restoreStep));
      currentStep = restoreStep;
    }

    while (currentStep < stepTarget) {
      stepOnce(currentStep);
      currentStep++;
      if (currentStep % checkpointInterval === 0 && !checkpoints.has(currentStep)) {
        checkpoints.set(currentStep, Float32Array.from(wetness));
      }
    }
  }

  function syncTexture() {
    if (lastUploadedStep === currentStep) return;
    let changed = lastUploadedStep === -1;
    for (let k = 0; k < cellCount; k++) {
      const qByte = Math.round(255 * clamp(wetness[k], 0, 1));
      if (wetUpload[k] !== qByte) {
        wetUpload[k] = qByte;
        changed = true;
      }
    }
    if (changed) wetTex.needsUpdate = true;
    lastUploadedStep = currentStep;
  }

  // Initial upload for step 0
  syncTexture();

  const wNorm = Math.hypot(windDir[0], windDir[1]) || 1;
  const wx = windDir[0] / wNorm;
  const wz = windDir[1] / wNorm;
  const tilt = new THREE_.Quaternion();
  const base = new THREE_.Vector3();
  const m4 = new THREE_.Matrix4();
  const scaleV = new THREE_.Vector3();
  const axis = new THREE_.Vector3(-wz, 0, wx).normalize();
  const state = { rainIntensity: 0 };
  const halfSpan = plot * 0.6;
  const fullSpan = plot * 1.2;

  function wrapCoord(v) {
    return ((((v + halfSpan) % fullSpan) + fullSpan) % fullSpan) - halfSpan;
  }

  function update(t, _dtUnused, frameIndex = Math.round(t * fps)) {
    seekToStep(frameIndex);
    syncTexture();

    const fade = clamp(rainTimeline(t, timeline), 0, 1);
    state.rainIntensity = fade;
    mesh.count = fade > 0.02 ? Math.max(1, Math.round(drops * fade)) : 0;
    tilt.setFromAxisAngle(axis, Math.atan2(windSpeed, vFall));

    for (let i = 0; i < mesh.count; i++) {
      const phase = (t + births[i]) % fallTime;
      const dxWind = wx * windSpeed * phase;
      const dzWind = wz * windSpeed * phase;
      base.set(wrapCoord(xs[i] + dxWind), fallHeight - phase * vFall, wrapCoord(zs[i] + dzWind));
      scaleV.setScalar(0.7 + 0.6 * (((Math.imul(i, 2654435761) >>> 8) & 255) / 255));
      m4.compose(base, tilt, scaleV);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mat.opacity = 0.42 * fade;
  }

  return {
    mesh,
    update,
    state,
    wetness,
    wetUpload,
    wetTex,
    dispose() {
      geo.dispose();
      mat.dispose();
      wetTex.dispose();
    },
  };
}

````
