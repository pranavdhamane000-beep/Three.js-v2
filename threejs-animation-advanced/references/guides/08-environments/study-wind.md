[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Instance wind and shadows

**Guide 08** · Corrected PDF 82–84 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_08_forest_stream.mjs` · lines 1142–1287. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Companion reading**  
[Plant deformation, gusts, wind phases and shadow agreement](wind.md) · [Instanced wind and shadow listing](wind-listing.md)

**Names in this excerpt**  
`windOffset`, `installWind`

---

````js
// ---------------------------------------------------------------------------
// 10.6 env-wind — Instanced Wind with World-Space Gusts & Shadow Parity
// ---------------------------------------------------------------------------

export function windOffset(y, root, height, amp, omega, t, phase) {
  const u = Math.max(0, Math.min(1, (y - root) / height));
  const a = amp * Math.sin(omega * t + phase);
  return {
    offset: a * u * u,
    slope: y > root && y < root + height ? (2 * a * u) / height : 0,
  };
}

export function installWind(
  THREE_,
  mesh,
  { root = 0, height = 2.4, amp = 0.14, omega = 2, dir = [1, 0], phases, gustSeed = 17 } = {}
) {
  if (
    !mesh.isInstancedMesh ||
    Array.isArray(mesh.material) ||
    mesh.isSkinnedMesh ||
    Object.keys(mesh.geometry.morphAttributes).length ||
    !(height > 0) ||
    phases?.length !== mesh.instanceMatrix.count ||
    !Math.hypot(...dir)
  ) {
    throw new Error('wind contract');
  }
  const oldM = mesh.material;
  if (
    oldM.onBeforeCompile !== THREE_.Material.prototype.onBeforeCompile ||
    oldM.displacementMap ||
    oldM.alphaTest > 0 ||
    oldM.transparent ||
    oldM.normalMap
  ) {
    throw new Error('compose custom materials explicitly; opaque base only');
  }

  const g = mesh.geometry.clone();
  g.setAttribute('windPhase', new THREE_.InstancedBufferAttribute(Float32Array.from(phases), 1));
  const t = { value: 0 };
  const d = new THREE_.Vector2(...dir).normalize();
  const uniforms = {
    windT: t,
    windRoot: { value: root },
    windHeight: { value: height },
    windAmp: { value: amp },
    windOmega: { value: omega },
    windDir: { value: d },
    windGustSeed: { value: gustSeed },
  };

  const GUST_GLSL = `
    float gustHash(vec2 p) {
      vec2 k = floor(p) + windGustSeed;
      return fract(sin(k.x * 127.1 + k.y * 311.7) * 43758.5453);
    }
    float gust(vec2 wxz, float time) {
      vec2 p = wxz * 0.06 - windDir * time * 0.7;
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = gustHash(i), b = gustHash(i + vec2(1.0, 0.0));
      float c = gustHash(i + vec2(0.0, 1.0)), dd = gustHash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, dd, f.x), f.y);
    }`;

  function patch(m, normals) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader =
        `attribute float windPhase;
         uniform float windT, windRoot, windHeight, windAmp, windOmega;
         uniform vec2 windDir; uniform float windGustSeed;
         ${GUST_GLSL}
         vec2 wind(float y, vec2 wxz) {
           float u = clamp((y - windRoot) / windHeight, 0.0, 1.0);
           float gVal = gust(wxz, windT);
           float ampI = windAmp * (0.75 + 0.5 * gVal);
           float a = ampI * sin(windOmega * windT + windPhase);
           float deriv = (y > windRoot && y < windRoot + windHeight)
             ? 2.0 * a * u / windHeight : 0.0;
           return vec2(a * u * u, deriv);
         }\n` + s.vertexShader;

      const worldXZChunk = `
        #ifdef USE_INSTANCING
          vec2 windWXZ = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xz;
        #else
          vec2 windWXZ = (modelMatrix * vec4(position, 1.0)).xz;
        #endif`;

      if (normals) {
        s.vertexShader = insertShaderChunk(
          s.vertexShader,
          '#include <beginnormal_vertex>',
          `${worldXZChunk}
           vec2 wslope = wind(position.y, windWXZ);
           objectNormal.y -= wslope.y * dot(windDir, objectNormal.xz);
           objectNormal = normalize(objectNormal);`
        );
      }
      s.vertexShader = insertShaderChunk(
        s.vertexShader,
        '#include <begin_vertex>',
        `${normals ? '' : worldXZChunk}
         transformed.xz += windDir * wind(position.y, windWXZ).x;`
      );
    };
    m.customProgramCacheKey = () => `wind-v3-gust-${normals}`;
    return m;
  }

  const m = patch(oldM.clone(), true);
  const depth = patch(new THREE_.MeshDepthMaterial({ depthPacking: THREE_.RGBADepthPacking, side: m.side }), false);
  const point = patch(new THREE_.MeshDistanceMaterial({ side: m.side }), false);

  const oldG = mesh.geometry;
  const oldD = mesh.customDepthMaterial;
  const oldP = mesh.customDistanceMaterial;
  const oldCull = mesh.frustumCulled;
  mesh.geometry = g;
  mesh.material = m;
  mesh.customDepthMaterial = depth;
  mesh.customDistanceMaterial = point;
  mesh.frustumCulled = false;

  return {
    update(time) {
      t.value = time;
    },
    dispose() {
      mesh.geometry = oldG;
      mesh.material = oldM;
      mesh.customDepthMaterial = oldD;
      mesh.customDistanceMaterial = oldP;
      mesh.frustumCulled = oldCull;
      g.dispose();
      m.dispose();
      depth.dispose();
      point.dispose();
    },
  };
}

````
