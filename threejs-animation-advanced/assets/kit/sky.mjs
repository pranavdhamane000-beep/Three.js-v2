import * as T from 'three';
import { field, hash, ramp } from './fields.mjs';
import { mix } from './timeline.mjs';

/**
 * Curated atmosphere, sun, and fog presets extracted from reference clips.
 */
export const SKY_PRESETS = Object.freeze({
  daylight: Object.freeze({
    sun: [-0.47, 0.76, 0.447],
    sunColor: 0xffeed7,
    hemi: 0xc5e1ff,
    ground: 0x74825e,
    horizon: 0xc6dce5,
    zenith: 0x2e7bbf,
    glow: 0.19,
    cloudSeed: 111,
    clouds: 0.44,
    ambient: 0.75,
    environment: 0.63,
    intensity: 2.76,
    fog: [26, 385],
    shadow: 12,
    focus: 0,
    far: 1400,
    exposure: 1.05,
  }),
  desert: Object.freeze({
    sun: [-0.80, 0.31, 0.50],
    sunColor: 0xffdbac,
    hemi: 0xc7e0f0,
    ground: 0xa98b6c,
    horizon: 0xdfcdb5,
    zenith: 0x4287bc,
    glow: 0.24,
    cloudSeed: 69,
    clouds: 0.46,
    ambient: 0.63,
    environment: 0.52,
    intensity: 3.10,
    fog: [37, 240],
    shadow: 55,
    focus: -19,
    far: 600,
    exposure: 1.07,
  }),
  mountain: Object.freeze({
    sun: [-0.59, 0.66, 0.47],
    sunColor: 0xfff0dc,
    hemi: 0xcce6ff,
    ground: 0x6b7c5e,
    horizon: 0xbfd5e2,
    zenith: 0x3279be,
    glow: 0.19,
    cloudSeed: 21,
    clouds: 0.52,
    ambient: 0.66,
    environment: 0.67,
    intensity: 2.66,
    fog: [61, 278],
    shadow: 57,
    focus: -16,
    far: 750,
    exposure: 1.07,
  }),
  river: Object.freeze({
    sun: [-0.49, 0.82, -0.30],
    sunColor: 0xffeed7,
    hemi: 0xc5e1fa,
    ground: 0x6d865c,
    horizon: 0xc7dbe1,
    zenith: 0x3c84c2,
    glow: 0.21,
    cloudSeed: 155,
    clouds: 0.51,
    ambient: 0.72,
    environment: 0.65,
    intensity: 2.66,
    fog: [37, 192],
    shadow: 37,
    focus: -13,
    far: 550,
    exposure: 1.04,
  }),
  sea: Object.freeze({
    sun: [-0.43, 0.36, -0.82],
    sunColor: 0xffecd3,
    hemi: 0xc4dff3,
    ground: 0x74796f,
    horizon: 0xc5dce1,
    zenith: 0x3e81bb,
    glow: 0.31,
    cloudSeed: 287,
    clouds: 0.51,
    ambient: 0.73,
    environment: 0.67,
    intensity: 2.85,
    fog: [92, 4020],
    shadow: 52,
    focus: 9,
    far: 8500,
    exposure: 1.05,
  }),
});

function noise3(x, y, z, scale, seed) {
  const h = y * scale;
  const i = Math.floor(h);
  return mix(
    field(x * scale + i * 0.39, z * scale, seed + i),
    field(x * scale + (i + 1) * 0.39, z * scale, seed + i + 1),
    ramp(h - i, 0, 1)
  );
}

function cloudDensity(x, y, z, seed, covering) {
  const distort = field(x * 0.005, z * 0.004, seed + 31) - 0.5;
  const bank = field(x * 0.0028 + 0.57 * distort, z * 0.0036, seed + 4);
  const b = noise3(x, y, z, 0.014, seed + 42);
  const wisps = noise3(x, y, z, 0.034, seed + 123);
  const base = ramp(y, 68, 92);
  const top = 1 - ramp(y, 107 + 24 * bank, 162 + 32 * bank);
  const lobes = 0.64 * bank + 0.27 * b + 0.105 * wisps;
  return ramp(lobes, 0.727 - covering * 0.245, 0.862 - covering * 0.241) * base * top;
}

function panorama(settings, sunlight, quality) {
  const width = quality.skyWidth;
  const height = width / 2;
  const pixels = new Uint16Array(width * height * 4);
  const half = T.DataUtils.toHalfFloat;
  const horizon = new T.Color(settings.horizon);
  const high = new T.Color(settings.zenith);
  const ground = new T.Color(settings.ground);
  const sunColor = new T.Color(settings.sunColor);
  const cloudShade = new T.Color(settings.cloudShade ?? 0xffffff);
  const cloudLight = new T.Color(settings.cloudLight ?? 0xffffff);
  const cloudColor = new T.Color();
  const color = new T.Color();
  const seed = settings.cloudSeed;
  const xs = Float32Array.from({ length: width }, (_, i) => Math.cos(((i + 0.5) / width - 0.5) * Math.PI * 2));
  const zs = Float32Array.from({ length: width }, (_, i) => Math.sin(((i + 0.5) / width - 0.5) * Math.PI * 2));
  const samples = quality.skySamples;

  for (let j = 0; j < height; j++) {
    const altitude = ((j + 0.5) / height - 0.5) * Math.PI;
    const y = Math.sin(altitude);
    const horizontal = Math.cos(altitude);
    const skyMix = y > 0 ? 1 - Math.exp(-6.2 * y) : 1 - Math.exp(-4.0 * (-y));
    const near = 68 / Math.max(0.012, y);
    const far = Math.min(205 / Math.max(0.012, y), 4650);
    const step = Math.max(0, far - near) / samples;

    for (let i = 0; i < width; i++) {
      const x = horizontal * xs[i];
      const z = horizontal * zs[i];
      color.copy(horizon).lerp(y < 0 ? ground : high, skyMix);
      const sunDot = x * sunlight.x + y * sunlight.y + z * sunlight.z;
      const glow = Math.exp((sunDot - 1) * 16) * settings.glow
        + Math.exp((sunDot - 1) * 190) * (settings.sunHalo ?? 0);
      const disc = 12.0 * ramp(sunDot, 0.99988, 0.99997);
      let r = color.r + (glow + disc) * sunColor.r;
      let g = color.g + (glow + disc) * sunColor.g;
      let b = color.b + (glow + disc) * sunColor.b;

      if (y > 0.014 && step > 0 && settings.clouds > 0) {
        let transmittance = 1;
        let lit = 0;
        const offset = 0.11 + 0.78 * hash(i, j, seed + 174);
        for (let s = 0; s < samples && transmittance > 0.024; s++) {
          const t = near + (s + offset) * step;
          const X = x * t;
          const Y = y * t;
          const Z = z * t;
          const density = cloudDensity(X, Y, Z, seed, settings.clouds);
          if (density < 0.006) continue;
          const towardSun = cloudDensity(
            X + sunlight.x * 26,
            Y + sunlight.y * 26,
            Z + sunlight.z * 26,
            seed,
            settings.clouds
          );
          const illumination = 0.63 + 0.51 * Math.exp(-3.8 * towardSun) + 0.125 * ramp(Y, 100, 173);
          const alpha = 1 - Math.exp(-0.075 * density * step);
          lit += illumination * alpha * transmittance;
          transmittance *= 1 - alpha;
        }
        const fade = ramp(y, 0.022, 0.115);
        const opacity = (1 - transmittance) * fade;
        const warmth = ramp(sunDot, .65, 1) * (1 - .52 * skyMix);
        cloudColor.copy(cloudShade).lerp(cloudLight, warmth);
        r = r * (1 - opacity) + fade * lit * (0.94 + 0.06 * sunColor.r) * cloudColor.r;
        g = g * (1 - opacity) + fade * lit * (0.98 + 0.04 * sunColor.g) * cloudColor.g;
        b = b * (1 - opacity) + fade * lit * (1.02 + 0.035 * sunColor.b) * cloudColor.b;
      }

      const k = (j * width + i) * 4;
      pixels[k] = half(r);
      pixels[k + 1] = half(g);
      pixels[k + 2] = half(b);
      pixels[k + 3] = half(1);
    }
  }

  const texture = new T.DataTexture(pixels, width, height, T.RGBAFormat, T.HalfFloatType);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.wrapS = T.RepeatWrapping;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.colorSpace = T.LinearSRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generate volumetric HDR cloud sky, PMREM IBL environment, hemisphere light, shadow-casting sun, and fog.
 * @param {T.WebGLRenderer} renderer
 * @param {T.Scene} scene
 * @param {keyof typeof SKY_PRESETS | Partial<typeof SKY_PRESETS.daylight>} [settingsOrPreset='daylight']
 * @param {{ skyWidth?: number, skySamples?: number, shadowSize?: number }} [quality]
 * @returns {{ sky: T.DataTexture, sunDirection: T.Vector3, sunColor: T.Color, settings: typeof SKY_PRESETS.daylight, dispose: () => void }}
 */
export function lightLandscape(
  renderer,
  scene,
  settingsOrPreset = 'daylight',
  quality = { skyWidth: 1536, skySamples: 34, shadowSize: 2048 }
) {
  const base =
    typeof settingsOrPreset === 'string'
      ? SKY_PRESETS[settingsOrPreset] ?? SKY_PRESETS.daylight
      : { ...SKY_PRESETS.daylight, ...settingsOrPreset };
  const previous = {
    background: scene.background,
    environment: scene.environment,
    environmentIntensity: scene.environmentIntensity,
    fog: scene.fog,
    exposure: renderer.toneMappingExposure,
  };

  if (typeof settingsOrPreset === 'string' && !SKY_PRESETS[settingsOrPreset]) {
    throw new Error(`Unknown sky preset: ${settingsOrPreset}`);
  }

  if (base.exposure !== undefined) {
    renderer.toneMappingExposure = base.exposure;
  }

  const sunDirection = new T.Vector3(...base.sun).normalize();
  const sky = panorama(base, sunDirection, quality);
  scene.background = sky;

  const filter = new T.PMREMGenerator(renderer);
  const environment = filter.fromEquirectangular(sky);
  filter.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = base.environment;

  const fog = base.fogExp2
    ? new T.FogExp2(base.horizon, base.fogExp2)
    : new T.Fog(base.horizon, base.fog[0], base.fog[1]);
  scene.fog = fog;

  const hemiLight = new T.HemisphereLight(base.hemi, base.ground, base.ambient);
  scene.add(hemiLight);

  const sun = new T.DirectionalLight(base.sunColor, base.intensity);
  sun.position.copy(sunDirection).multiplyScalar(base.shadow * 1.85);
  sun.target.position.set(0, 0, base.focus);
  sun.position.add(sun.target.position);
  sun.castShadow = true;
  sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);

  const s = base.shadow;
  Object.assign(sun.shadow.camera, { left: -s, right: s, bottom: -s, top: s, near: 1, far: s * 4.2 });
  sun.shadow.normalBias = s * 0.0012;
  sun.shadow.bias = -0.00011;
  sun.shadow.radius = 2.3;
  scene.add(sun, sun.target);

  return {
    sky,
    sunDirection,
    sunColor: new T.Color(base.sunColor),
    settings: base,
    dispose() {
      if (scene.background === sky) scene.background = previous.background;
      if (scene.fog === fog) scene.fog = previous.fog;
      if (scene.environment === environment.texture) {
        scene.environment = previous.environment;
        scene.environmentIntensity = previous.environmentIntensity;
        if (renderer.toneMappingExposure === base.exposure) renderer.toneMappingExposure = previous.exposure;
      }
      scene.remove(hemiLight, sun, sun.target);
      environment.dispose();
      sky.dispose();
      sun.shadow.dispose();
      hemiLight.dispose();
      sun.dispose();
    },
  };
}
