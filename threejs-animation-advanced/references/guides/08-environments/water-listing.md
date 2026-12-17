[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Stream surface and foam listing

**Guide 08** · Corrected PDF 34–36 · Original pages 43–45 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Analytic stream, shoreline and foam](study-water.md)

---

### 10.4 env-water.mjs - stream surface and foam

Adapted from Guide 03’s verified shoreTexture/makeWater (03, pp. 24-25, 39-40 / att. 30-31, 40) with two declared extensions for a stream: the signed distance function is the interpolated depth field d(x, z) = waterLevel - terrain(x, z), and the foam stripe advects along the stem’s dominant flow direction instead of a fixed diagonal. The depth-field sampling reuses env-terrain’s bilinear pattern; bounds are the bounding box of positive depth.

#### Original Guide Page 44

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 43 -->

````js
// env-water.mjs - stream water (adapted from 03, att. 30-31; author changes
// marked). Requires env-terrain bilinear sampling passed as sampleH.
import { smoothstep } from './env-noise.mjs';
export function waveSurface(x, z, t, waves) {   // verified core (03, att. 30)
  let h = 0, dx = 0, dz = 0;
  for (const { amp, k, dir, omega, phase = 0 } of waves) {
    const a = k * (dir[0] * x + dir[1] * z) - omega * t + phase;
    h += amp * Math.sin(a);
    dx += amp * k * dir[0] * Math.cos(a);
    dz += amp * k * dir[1] * Math.cos(a);
  }
  const n = Math.hypot(dx, 1, dz);
  return { h, normal: [-dx / n, 1 / n, -dz / n] };
}
function insert(source, token, extra) {
  if (!source.includes(token)) throw Error('missing shader token ' + token);
  return source.replace(token, token + '\n' + extra);
}
export function makeStreamWater(THREE_, { sampleH, domain, waves,
    flowDir = [1, 0], foamWidth = 0.6, size = 256, segments = 96,
    color = 0x2a6d7d, foamColor = 0xe2f5ec } = {}) {
  const [x0, z0, x1, z1] = domain;
  const depthAt = (x, z) => -sampleH(x, z);     // d = waterLevel - terrain
  const data = new Uint8Array(size * size * 4); // R foam falloff, G water flag
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = x0 + (i + 0.5) / size * (x1 - x0);
    const z = z0 + (j + 0.5) / size * (z1 - z0);
    const d = depthAt(x, z);                    // positive = water (03 rule)
    const k = 4 * (j * size + i);
    data[k] = Math.round(255 * (d >= 0 ? 1 - smoothstep(0, foamWidth, d) : 0));
    data[k + 1] = d >= 0 ? 255 : 0;
    data[k + 3] = 255;
  }
  const mask = new THREE_.DataTexture(data, size, size, THREE_.RGBAFormat);
  mask.colorSpace = THREE_.NoColorSpace;
  mask.minFilter = mask.magFilter = THREE_.LinearFilter;
  mask.generateMipmaps = false; mask.needsUpdate = true;
  const g = new THREE_.PlaneGeometry(x1 - x0, z1 - z0, segments, segments);
  g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const time = { value: 0 };
  const m = new THREE_.MeshStandardMaterial({ color, roughness: 0.28,
    metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { shore: { value: mask }, waterTime: time,
      bounds: { value: new THREE_.Vector4(x0, z0, x1, z1) },
      foamTint: { value: new THREE_.Color(foamColor) },
      flowDir: { value: new THREE_.Vector2(...flowDir).normalize() } });
    s.vertexShader = 'varying vec2 waterXZ;\n' + s.vertexShader;
    s.vertexShader = insert(s.vertexShader, '#include <begin_vertex>',
      'waterXZ = position.xz;');
    s.fragmentShader = `varying vec2 waterXZ;
      uniform sampler2D shore; uniform float waterTime;
      uniform vec4 bounds; uniform vec3 foamTint; uniform vec2 flowDir;\n`
````

#### Original Guide Page 45

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 44 -->

````js
      + s.fragmentShader;
    // ADAPTATION (03 att. 31): foam stripe advects along the stream flow
    // direction with the local wave time, instead of a fixed diagonal phase.
    s.fragmentShader = insert(s.fragmentShader, '#include <color_fragment>', `
      vec2 suv = (waterXZ - bounds.xy) / (bounds.zw - bounds.xy);
      vec2 shoreData = texture2D(shore, suv).rg;
      vec2 adv = waterXZ - flowDir * waterTime * 1.2;
      float rip = 0.5 + 0.5 * sin(adv.x * 14.0 + adv.y * 9.0 - waterTime * 2.0);
      float foam = shoreData.r * smoothstep(0.25, 0.75, rip)
                 * step(0.5, shoreData.g);
      diffuseColor.rgb = mix(diffuseColor.rgb, foamTint, foam);`);
  };
  m.customProgramCacheKey = () => 'stream-water-foam-v2';
  const mesh = new THREE_.Mesh(g, m);
  mesh.castShadow = false; mesh.receiveShadow = true;
  const p = g.attributes.position, n = g.attributes.normal;
  function update(t) {
    time.value = t;
    for (let i = 0; i < p.count; i++) {
      const v = waveSurface(p.getX(i), p.getZ(i), t, waves);
      p.setY(i, v.h); n.setXYZ(i, ...v.normal);
    }
    p.needsUpdate = n.needsUpdate = true;
    g.computeBoundingSphere(); g.computeBoundingBox();
  }
  update(0);
  return { mesh, update,
    dispose() { g.dispose(); m.dispose(); mask.dispose(); } };
}
````

Listing 10. env-water.mjs - complete (03 recipe + declared stream adaptations). (continued over 2 cards)
