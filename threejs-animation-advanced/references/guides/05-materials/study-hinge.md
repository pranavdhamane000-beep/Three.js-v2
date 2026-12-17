[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Hinge field, aging and sample verification

**Guide 05** · Corrected PDF 59–62 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`hinge_calc.mjs` · lines 150–328. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Companion reading**  
[Wear causes, masks, linked channels and aging over time](aging.md) · [Painted steel hinge, field model, map baking and binding](hinge.md) · [Layer calculation, lighting comparisons and rope example](hinge-lighting.md) · [Brushed metal and chipped painted steel](brushed-metal.md)

**Names in this excerpt**  
`PAINT`, `OXIDE`, `STREAK`, `IRON_F0`, `HINGE_PARAMS`, `doseChip`, `doseOxide`, `doseTouch`, `evaluateHingeSample`, `quantizeORM`

---

````js
// ---------------------------------------------------------------------------
// 5. Painted Steel Hinge Field Model (G05-06.2 & G05-06.3)
// ---------------------------------------------------------------------------
export const PAINT = hexToLinear(0x4a5a70);
export const OXIDE = hexToLinear(0x8a5a34);
export const STREAK = hexToLinear(0x3c4454);
export const IRON_F0 = [0.77, 0.78, 0.78];

export const HINGE_PARAMS = {
  age: 1.0,
  roughPaint: 0.42,
  roughSubstrate: 0.24,
  roughOxide: 0.78,
  roughPolish: 0.14,
  falloffMm: 6,
  chipGate: [0.48, 0.58],
  oxideGate: [0.45, 0.75],
  streakGate: [0.55, 0.85],
  rimTexels: 3,
};

export const doseChip = (a) => smoothstep(0.35, 0.9, a);
export const doseOxide = (a) => smoothstep(0.45, 1.0, a);
export const doseTouch = (a) => smoothstep(0.0, 0.5, a) * 0.75 + 0.25 * a;

/**
 * Evaluates the hinge field at (u, v) and regionFields.
 * Optional `fbmOverrides` allows testing downstream math with fixed fBm inputs.
 * Optional `useDoseTouch` fixes the Listing 6-1 bug where polish/streaks ignore age.
 */
export function evaluateHingeSample(
  u,
  v,
  regionFields,
  P = HINGE_PARAMS,
  { fbmOverrides = null, useDoseTouch = false } = {}
) {
  const { edgeN, curv, acc, moist, graze, touch, pivot } = regionFields;
  const age = P.age;

  const fbmChip =
    fbmOverrides?.fbmChip ?? seamlessFbm(u * 8, v * 8, STREAM.chip, 8, 5);
  const fbmOx =
    fbmOverrides?.fbmOx ?? seamlessFbm(u * 6, v * 6, STREAM.oxide, 6, 4);
  const fbmStreak =
    fbmOverrides?.fbmStreak ??
    seamlessFbm(u * 3, v * 24, STREAM.streak, 24, 4);
  const fbmGrain =
    fbmOverrides?.fbmGrain ??
    seamlessFbm(u * 40, v * 40, STREAM.grain, 40, 3);

  const edgeMask = 1 - smoothstep(0, 1, edgeN);
  const gateChip = smoothstep(P.chipGate[0], P.chipGate[1], fbmChip);
  const chip = Math.min(
    1,
    edgeMask *
      (0.35 + 0.65 * gateChip) *
      (0.6 + 0.4 * curv) *
      acc *
      doseChip(age)
  );
  const oxide =
    smoothstep(P.oxideGate[0], P.oxideGate[1], fbmOx) * moist * doseOxide(age);
  const touchScale = useDoseTouch ? doseTouch(age) : 1.0;
  const streaks =
    smoothstep(P.streakGate[0], P.streakGate[1], fbmStreak) *
    (1 - graze) *
    (0.4 + 0.6 * touch) *
    touchScale;
  const polish = smoothstep(0.6, 0.95, touch) * pivot * touchScale;

  let rough = P.roughPaint;
  rough = lerp(rough, P.roughSubstrate, chip);
  rough = lerp(rough, P.roughOxide, oxide);
  rough = lerp(rough, P.roughPolish, polish);

  const metal = chip;
  const ao = 0.55 + 0.45 * (1 - moist * 0.6);

  let albedo = PAINT.map((c, i) => lerp(c, OXIDE[i], oxide));
  albedo = albedo.map((c, i) => lerp(c, STREAK[i], streaks * 0.35));
  albedo = albedo.map((c, i) => lerp(c, IRON_F0[i], chip));
  const height = fbmGrain * 0.5 + chip * 0.5;

  return {
    fbm: { fbmChip, fbmOx, fbmStreak, fbmGrain },
    masks: { edgeMask, gateChip, chip, oxide, streaks, polish },
    albedo,
    albedoLuminance: luminance(albedo),
    rough,
    metal,
    ao,
    height,
  };
}

export function quantizeORM(ao, rough, metal) {
  const r = Math.round(Math.min(1, Math.max(0, ao)) * 255);
  const g = Math.round(Math.min(1, Math.max(0, rough)) * 255);
  const b = Math.round(Math.min(1, Math.max(0, metal)) * 255);
  const decoded = [r / 255, g / 255, b / 255];
  const maxErr = Math.max(
    Math.abs(decoded[0] - ao),
    Math.abs(decoded[1] - rough),
    Math.abs(decoded[2] - metal)
  );
  return { u8: [r, g, b], decoded, maxErr };
}

// ---------------------------------------------------------------------------
// 6. Self-test / CLI Verification Runner
// ---------------------------------------------------------------------------
if (typeof process !== 'undefined' && process.argv?.[1] && import.meta.url === `file://${process.argv[1]}`) {
  console.log("=== Guide 05 Deterministic Verification (hinge_calc.mjs) ===");
  console.log("Photometry:");
  console.log("  100 cd @ 2m:", illuminanceFromCandela(100, 2).toFixed(2), "lx");
  console.log("  100 cd @ 4m:", illuminanceFromCandela(100, 4).toFixed(2), "lx");
  console.log("  500 lm isotropic:", candelaFromLumens(500).toFixed(2), "cd");
  console.log("  18% gray sRGB:", linearToSrgb(0.18).toFixed(4));
  console.log("  12m @ 2048px:", shadowTexelMm(12, 2048).toFixed(2), "mm/texel");
  console.log("  1024px / 88mm:", texelsPerMm(1024, 88).toFixed(2), "texels/mm");

  console.log("\nFresnel:");
  console.log("  Glass n=1.5 F0:", dielectricF0(1.5).toFixed(4));
  for (const deg of [0, 18.4, 30, 60, 80]) {
    console.log(
      `  Dielectric F(${deg}deg):`,
      schlickFresnel(0.04, deg).toFixed(4),
      "| Iron:",
      schlickFresnelRGB(IRON_F0, deg).map((v) => v.toFixed(4))
    );
  }

  const rf = {
    edgeN: 2.6 / 6.0,
    curv: 0.42,
    acc: 0.86,
    moist: 0.78,
    graze: 0.31,
    touch: 0.75,
    pivot: 0.5,
  };
  const u = 0.04167,
    v = 0.0625;

  console.log("\nSample Point (Listing 1-3 + 6-1 exact fBm):");
  const exact = evaluateHingeSample(u, v, rf);
  console.log("  fBm:", exact.fbm);
  console.log("  masks:", exact.masks);
  console.log("  rough:", exact.rough.toFixed(4), "ao:", exact.ao.toFixed(4));

  console.log("\nSample Point (using Guide 05 stated fBm 0.5096, 0.5928, 0.7022):");
  const stated = evaluateHingeSample(u, v, rf, HINGE_PARAMS, {
    fbmOverrides: { fbmChip: 0.5096, fbmOx: 0.5928, fbmStreak: 0.7022 },
  });
  console.log("  masks:", {
    edgeMask: stated.masks.edgeMask.toFixed(4),
    gateChip: stated.masks.gateChip.toFixed(4),
    chip: stated.masks.chip.toFixed(4),
    oxide: stated.masks.oxide.toFixed(4),
    streaks: stated.masks.streaks.toFixed(4),
    polish: stated.masks.polish.toFixed(4),
  });
  console.log(
    "  rough:",
    stated.rough.toFixed(4),
    "metal:",
    stated.metal.toFixed(4),
    "ao:",
    stated.ao.toFixed(4)
  );
  console.log(
    "  albedo:",
    stated.albedo.map((c) => c.toFixed(4)),
    "lum:",
    stated.albedoLuminance.toFixed(4)
  );
  console.log("  ORM:", quantizeORM(stated.ao, stated.rough, stated.metal));
}
````
