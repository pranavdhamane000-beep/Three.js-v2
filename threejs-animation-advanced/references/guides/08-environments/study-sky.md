[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Sun, sky, environment and shadows

**Guide 08** · Corrected PDF 87–88 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_08_forest_stream.mjs` · lines 1477–1570. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Companion reading**  
[Outdoor light, clouds, shadows and atmosphere](sky.md)

**Names in this excerpt**  
`createSkyAndLights`

---

````js
// ---------------------------------------------------------------------------
// 10.8 env-sky — Sun, Sky Dome, PMREM, Fog, Light-Space Shadow Fitting
// ---------------------------------------------------------------------------

export function createSkyAndLights(
  THREE_,
  renderer,
  scene,
  {
    SkyClass = null,
    elevation = 18,
    azimuth = 235,
    turbidity = 8,
    rayleigh = 1.7,
    mieCoefficient = 0.005,
    mieDirectionalG = 0.8,
    sunIntensity = 2.2,
    hemiIntensity = 0.55,
    fogNear = 40,
    fogFar = 160,
  } = {}
) {
  let sky = null;
  let envRT = null;
  const e = THREE_.MathUtils.degToRad(elevation);
  const a = THREE_.MathUtils.degToRad(azimuth);
  const sunDir = new THREE_.Vector3().setFromSphericalCoords(1, Math.PI / 2 - e, a);

  if (SkyClass) {
    sky = new SkyClass();
    sky.scale.setScalar(2000);
    const u = sky.material.uniforms;
    u.turbidity.value = turbidity;
    u.rayleigh.value = rayleigh;
    u.mieCoefficient.value = mieCoefficient;
    u.mieDirectionalG.value = mieDirectionalG;
    u.sunPosition.value.copy(sunDir);
    scene.add(sky);

    if (renderer && typeof THREE_.PMREMGenerator === 'function') {
      const pmrem = new THREE_.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(sky);
      scene.environment = envRT.texture;
      pmrem.dispose();
    }
  }

  const sun = new THREE_.DirectionalLight(0xffffff, sunIntensity);
  sun.position.copy(sunDir).multiplyScalar(60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const hemi = new THREE_.HemisphereLight(0xbfd6e4, 0x54483a, hemiIntensity);
  scene.add(hemi);
  scene.fog = new THREE_.Fog(0xc7d5cd, fogNear, fogFar);

  function fitShadow(box) {
    const c = sun.shadow.camera;
    const center = new THREE_.Vector3();
    const half = new THREE_.Vector3();
    box.getCenter(center);
    box.getSize(half).multiplyScalar(0.5);
    // Symmetric light-space frustum around sun.target.position
    const r = Math.hypot(half.x, half.y, half.z);
    c.left = -r;
    c.right = r;
    c.top = r;
    c.bottom = -r;
    c.near = 0.5;
    c.far = 200;
    sun.target.position.copy(center);
    sun.position.copy(center).addScaledVector(sunDir, 60);
    c.updateProjectionMatrix();
  }

  return {
    sky,
    sun,
    hemi,
    sunDir,
    fitShadow,
    dispose() {
      if (envRT) envRT.dispose();
      scene.fog = null;
      if (sky) scene.remove(sky);
      scene.remove(sun, sun.target, hemi);
    },
  };
}

````
