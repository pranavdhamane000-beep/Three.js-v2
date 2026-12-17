[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Color, luminance, photometry, Fresnel and noise

**Guide 05** · Corrected PDF 57–59 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`hinge_calc.mjs` · lines 1–149. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Companion reading**  
[Seeded seamless noise and fractal fields](noise.md) · [Height fields, normal maps, tangents, blur and ORM packing](maps.md) · [Color spaces, DataTexture and material selection](color.md) · [Photometry, environment lighting, shadows, exposure and roughness](lighting.md) · [Optical constants, metals, corrosion, paint and clearcoat](metals.md) · [Glass, plastics, porous stone, wood, cloth and skin](dielectrics.md) · [Woven fabric, thick glass and translucent skin](fabric-glass-skin.md)

**Names in this excerpt**  
`srgbToLinear`, `linearToSrgb`, `hexToLinear`, `encodeSrgbUint8`, `encodeSqrtUint8`, `luminance`, `illuminanceFromCandela`, `candelaFromLumens`, `lambertRadiance`, `texelsPerMm`, `shadowTexelMm`, `dielectricF0`, `schlickFresnel`, `schlickFresnelRGB`, `STREAM`, `hash2`, `smoothstep`, `lerp`, `valueNoise2`, `periodicNoise2`, `seamlessFbm`

---

## Appendix C — Corrected Reference Source Module: hinge_calc.mjs

Verified with node --check  (Node.js v18.20.4). Delivered alongside this guide in src/hinge_calc.mjs .

````js
/**
 * hinge_calc.mjs
 * Reconstructed deterministic calculation module for Guide 05 (Material Realism),
 * replacing the missing `hinge_calc.py` referenced on pp. 16, 19-20, 39, 41, 48.
 *
 * Units: metres, radians, seconds, linear-sRGB (IEC 61966-2-1).
 */

// ---------------------------------------------------------------------------
// 1. Color Space & Luminance (IEC 61966-2-1)
// ---------------------------------------------------------------------------
export function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function linearToSrgb(c) {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308
    ? clamped * 12.92
    : 1.055 * clamped ** (1 / 2.4) - 0.055;
}

export function hexToLinear(hex) {
  const r = ((hex >> 16) & 0xff) / 255;
  const g = ((hex >> 8) & 0xff) / 255;
  const b = (hex & 0xff) / 255;
  return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
}

export function encodeSrgbUint8(rgbLinear) {
  return rgbLinear.map((c) => Math.round(linearToSrgb(c) * 255));
}

export function encodeSqrtUint8(rgbLinear) {
  return rgbLinear.map((c) =>
    Math.round(Math.sqrt(Math.max(0, Math.min(1, c))) * 255)
  );
}

// Rec.709 / sRGB linear luminance
export function luminance(rgbLinear) {
  return 0.2126 * rgbLinear[0] + 0.7152 * rgbLinear[1] + 0.0722 * rgbLinear[2];
}

// ---------------------------------------------------------------------------
// 2. Photometry & Texel Budgets
// ---------------------------------------------------------------------------
export function illuminanceFromCandela(candela, distanceM, cosTheta = 1.0) {
  return (candela * Math.max(0, cosTheta)) / (distanceM * distanceM);
}

export function candelaFromLumens(lumens) {
  return lumens / (4 * Math.PI);
}

export function lambertRadiance(irradiance, albedoLinear) {
  return albedoLinear.map((c) => (irradiance * c) / Math.PI);
}

export function texelsPerMm(textureWidthPx, objectWidthMm) {
  return textureWidthPx / objectWidthMm;
}

export function shadowTexelMm(fittedWidthM, mapSizePx) {
  return (fittedWidthM * 1000) / mapSizePx;
}

// ---------------------------------------------------------------------------
// 3. Fresnel (Dielectric F0 & Schlick Approximation)
// ---------------------------------------------------------------------------
export function dielectricF0(ior) {
  const k = (ior - 1) / (ior + 1);
  return k * k;
}

export function schlickFresnel(f0, angleDeg) {
  const cosTheta = Math.cos((angleDeg * Math.PI) / 180);
  const oneMinusCos = Math.max(0, 1 - cosTheta);
  return f0 + (1 - f0) * oneMinusCos ** 5;
}

export function schlickFresnelRGB(f0Rgb, angleDeg) {
  return f0Rgb.map((f0) => schlickFresnel(f0, angleDeg));
}

// ---------------------------------------------------------------------------
// 4. Deterministic Noise (Listings 1-3 & 6-1)
// ---------------------------------------------------------------------------
export const STREAM = { chip: 11, oxide: 23, streak: 37, grain: 41 };

export function hash2(xi, yi, seed) {
  let h =
    (Math.imul(xi, 374761393) +
      Math.imul(yi, 668265263) +
      Math.imul(seed, 1013904223)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const smooth = (t) => t * t * (3 - 2 * t);

export function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function lerp(a, b, t) {
  return a * (1 - t) + b * t;
}

export function valueNoise2(x, y, seed = 0) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const u = smooth(x - xi),
    v = smooth(y - yi);
  const a = hash2(xi, yi, seed),
    b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed),
    d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function periodicNoise2(x, y, seed, period) {
  const wrap = (i) => ((i % period) + period) % period;
  const h = (a, b) => hash2(wrap(a), wrap(b), seed);
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const u = smooth(x - xi),
    v = smooth(y - yi);
  const a = h(xi, yi),
    b = h(xi + 1, yi),
    c = h(xi, yi + 1),
    d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function seamlessFbm(x, y, seed = 0, period = 8, octaves = 5, gain = 0.5) {
  let sum = 0,
    norm = 0;
  for (let o = 0; o < octaves; o++) {
    const f = 2 ** o,
      a = gain ** o;
    sum += a * periodicNoise2(x * f, y * f, seed + o * 101, period * f);
    norm += a;
  }
  return sum / norm;
}

````
