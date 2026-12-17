import * as T from 'three';

/**
 * Create a standardized WebGL2 Three.js renderer with soft PCF shadows, ACES Filmic tone mapping, and sRGB output.
 * @param {HTMLCanvasElement} canvas
 * @param {number} width
 * @param {number} height
 * @param {{ antialias?: boolean, alpha?: boolean, preserveDrawingBuffer?: boolean, pixelRatio?: number, toneMapping?: T.ToneMapping, exposure?: number }} [options]
 * @returns {T.WebGLRenderer}
 */
export function createRenderer(canvas, width, height, options = {}) {
  const {
    antialias = true,
    alpha = false,
    preserveDrawingBuffer = true,
    pixelRatio = 1,
    toneMapping = T.ACESFilmicToneMapping,
    exposure = 1.05,
  } = options;

  const renderer = new T.WebGLRenderer({
    canvas,
    antialias,
    alpha,
    preserveDrawingBuffer,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = toneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = T.SRGBColorSpace;
  return renderer;
}

/**
 * Dispose all geometries, materials, textures, and InstancedMeshes owned by a Three.js Scene.
 * @param {T.Scene} scene
 */
export function disposeScene(scene) {
  const geometry = new Set();
  const materials = new Set();
  const textures = new Set();
  scene.traverse((o) => {
    if (o.geometry) geometry.add(o.geometry);
    if (o.material) for (const m of [].concat(o.material)) materials.add(m);
    if (o.customDepthMaterial) materials.add(o.customDepthMaterial);
    if (o.isInstancedMesh) o.dispose();
  });
  for (const g of geometry) g.dispose();
  for (const mat of materials) {
    for (const value of Object.values(mat)) {
      if (value?.isTexture) textures.add(value);
    }
    mat.dispose();
  }
  for (const texture of textures) texture.dispose();
}
