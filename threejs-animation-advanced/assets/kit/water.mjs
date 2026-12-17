import * as T from 'three';
import { depthTexture } from './terrain.mjs';

const toTexture = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const up = new T.Vector3(0, 1, 0);

/**
 * Named water style presets matching the 4 reference water shaders:
 * 0 = calm pool, 1 = lake, 2 = flowing river, 3 = ocean waves & breakers.
 */
export const WATER_PRESETS = Object.freeze({
  pool: Object.freeze({ style: 0, shallow: 0xb49e77, deep: 0x658d86 }),
  lake: Object.freeze({ style: 1, shallow: 0x7da297, deep: 0x19566a }),
  river: Object.freeze({ style: 2, shallow: 0x789681, deep: 0x246b72 }),
  sea: Object.freeze({ style: 3, shallow: 0x57a1a0, deep: 0x17465d }),
});

const waves = `
uniform float time;
uniform float waterLevel;
uniform sampler2D bedHeight;
uniform vec4 bedArea;
float bedDepth(vec2 point) {
  vec2 uv = (point - bedArea.xy) / (bedArea.zw - bedArea.xy);
  if (any(lessThan(uv,vec2(0.0))) || any(greaterThan(uv,vec2(1.0)))) {
    #if WATER_STYLE == 3
      return 19.0 + waterLevel;
    #else
      return -1.0;
    #endif
  }
  return waterLevel - texture2D(bedHeight,uv).r;
}
vec3 wave(vec2 p, vec2 k, float amplitude, float speed) {
  float phase = dot(p,k)-time*speed;
  return vec3(amplitude*sin(phase),amplitude*k*cos(phase));
}
vec3 waterWaves(vec2 p) {
  #if WATER_STYLE == 0
    return wave(p,vec2(1.61,1.25),.010,2.15)+wave(p,vec2(-2.8,2.4),.0055,2.96);
  #elif WATER_STYLE == 1
    return wave(p,vec2(1.11,1.67),.017,2.85)+wave(p,vec2(-2.52,2.19),.007,3.21);
  #elif WATER_STYLE == 2
    return wave(p,vec2(.86,1.65),.027,5.1)+wave(p,vec2(-1.78,2.45),.016,6.95)
      + wave(p,vec2(2.74,4.13),.008,9.25);
  #else
    return wave(p,vec2(.077,.66),.31,2.62)+wave(p,vec2(.39,.92),.19,3.15)
      + wave(p,vec2(-.62,.83),.11,3.28)+wave(p,vec2(.42,1.83),.058,4.41)
      + wave(p,vec2(-1.25,2.7),.031,5.47);
  #endif
}
float shoreAmplitude(float depth) {
  #if WATER_STYLE == 3
    return mix(.30,1.0,smoothstep(.04,2.0,depth));
  #else
    return mix(.52,1.0,smoothstep(.02,.75,depth));
  #endif
}
`;

const vertexShader = `
uniform mat4 textureMatrix;
varying vec4 vMirror;
varying vec3 vWorld;
${waves}
#include <fog_pars_vertex>
void main() {
  vec4 world = modelMatrix*vec4(position,1.0);
  vec2 p = world.xz;
  float depth = bedDepth(p);
  vec3 heights = waterWaves(p);
  vMirror = textureMatrix*vec4(world.x,waterLevel,world.z,1.);
  world.y += heights.x*shoreAmplitude(depth);
  vWorld = world.xyz;
  vec4 mvPosition = viewMatrix*world;
  gl_Position = projectionMatrix*mvPosition;
  #include <fog_vertex>
}
`;

const fragmentShader = `
uniform sampler2D mirrorMap;
uniform sampler2D panorama;
uniform vec3 sunDir;
uniform vec3 sunTint;
uniform vec3 deepColor;
uniform vec3 shallowColor;
varying vec4 vMirror;
varying vec3 vWorld;
${waves}
#include <fog_pars_fragment>

float hash2(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);
}

void main() {
  vec2 p = vWorld.xz;
  float depth = bedDepth(p);
  float columnRaw = depth + (vWorld.y - waterLevel);
  if (columnRaw < -.031) discard;
  vec3 V = normalize(cameraPosition-vWorld);
  vec3 longWave = waterWaves(p);
  vec2 micro = wave(p,vec2(5.2,-2.25),.0035,5.72).yz+wave(p,vec2(-8.2,7.23),.0022,7.01).yz;
  float distanceToCamera = length(cameraPosition-vWorld);
  // Differentiate the same depth-damped height field as the vertex shader.
  float e=.10;
  vec2 dampGrad=vec2(shoreAmplitude(bedDepth(p+vec2(e,0.)))-shoreAmplitude(bedDepth(p-vec2(e,0.))),
                    shoreAmplitude(bedDepth(p+vec2(0.,e)))-shoreAmplitude(bedDepth(p-vec2(0.,e))))/(2.*e);
  vec2 gradient = longWave.yz*shoreAmplitude(depth)+longWave.x*dampGrad+micro*(1.0-smoothstep(16.,67.,distanceToCamera));
  #if WATER_STYLE == 3
    gradient *= 1.-.87*smoothstep(62.,630.,distanceToCamera);
  #endif
  vec3 normal = normalize(vec3(-gradient.x,1.0,-gradient.y));
  vec3 reflected = reflect(-V,normal);
  vec2 skyUV = vec2(atan(reflected.z,reflected.x)*.15915494+.5,asin(clamp(reflected.y,-1.,1.))*.31830989+.5);
  vec3 sky = texture2D(panorama,skyUV).rgb;

  vec2 UV = vMirror.xy/vMirror.w;
  vec2 margin = min(UV,1.-UV);
  float border = smoothstep(0.0,.075,min(margin.x,margin.y));
  #if WATER_STYLE == 3
    vec2 offset = vec2(.119,.078)*gradient;
  #else
    vec2 offset = vec2(.084,.049)*gradient;
  #endif
  vec3 mirror = texture2D(mirrorMap,clamp(UV+offset*border,.001,.999)).rgb;
  vec3 surface = mix(sky,mirror,border*.94);
  float facing = clamp(dot(normal,V),0.,1.);
  float fresnel = .020+.98*pow(1.-facing,5.);
  float column = max(0.,columnRaw);
  float bedFade = 1.-exp(-column*.78/max(.35,facing));
  vec3 body = mix(shallowColor,deepColor,bedFade);
  vec3 direction = normalize(sunDir+V);
  float specular = clamp(dot(normal,direction),0.,1.);
  float grain = noise2(p*.78-vec2(.12,.39)*time);
  float glint = pow(specular,350.)*(1.6+2.1*grain)+pow(specular,52.)*.057;
  vec2 bent = p + vec2(noise2(p*.84+vec2(.2,-.12)*time),noise2(p*.69+vec2(-.09,.2)*time))*.80;
  float stripe = sin(bent.x*5.9+bent.y*3.4-time*4.7)+.66*sin(bent.x*4.2-bent.y*5.4-time*4.9)
    + .34*sin(bent.x*7.1-bent.y*.85+time*3.74);
  float caustic = pow(max(0.,1.-abs(stripe)),11.)*(1.-smoothstep(.05,1.18,depth));
  float sediment=noise2(p*2.4)*.56+noise2(p*7.1)*.44;
  body *= .91 + .11*grain + .20*caustic + .23*(sediment-.5)*(1.-bedFade);
  float gloss = .06 + .94*fresnel;
  float foam = 0.;
  #if WATER_STYLE == 0
    gloss = .17+.83*fresnel;
    foam = (1.-smoothstep(.008,.07,depth))*.18*grain;
  #elif WATER_STYLE == 1
    gloss = .13+.87*fresnel;
  #elif WATER_STYLE == 2
    vec2 flow = p-vec2(.14,2.35)*time;
    float thread = noise2(flow*vec2(4.7,1.17))*.68+noise2(flow*vec2(1.27,.38))*.32;
    float turbulence = .85*(1.-smoothstep(.10,1.4,column))+gradient.x*gradient.x*12.;
    foam = smoothstep(.58,.85,thread+.17*grain)*clamp(turbulence,0.,.90);
    float sparkle = pow(specular,108.)*smoothstep(.54,.85,thread)*.22;
    glint += sparkle;
  #else
    vec2 stream = p-vec2(.265,2.36)*time;
    float clouds = noise2(stream*vec2(.37,.56))*.56+noise2(stream*vec2(1.17,1.48))*.44;
    float lace = noise2(stream*vec2(2.55,3.31)+vec2(2.*clouds,clouds));
    float shoal = 1.-smoothstep(.20,2.9,column);
    float breaker = smoothstep(.06,.30,longWave.x+clouds*.20);
    float reticulate = smoothstep(.32,.66,mix(lace,clouds,.37));
    float whitecaps = smoothstep(.37,.56,longWave.x)*smoothstep(.45,.72,clouds)*.62;
    foam = max(whitecaps,shoal*breaker*reticulate+.76*(1.-smoothstep(.02,.52,column))*reticulate);
    foam *= 1.-smoothstep(150.,540.,distanceToCamera);
    body *= .97 + .075*longWave.x;
  #endif
  vec3 color = mix(body,surface,gloss)+glint*sunTint;
  float foamShade = mix(.55,.82,clamp(normal.y*.82+dot(normal,sunDir)*.17,0.,1.));
  color = mix(color,vec3(.85,.94,.96)*foamShade,clamp(foam,0.,.96));
  gl_FragColor = vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

function waterGrid(settings) {
  const [x0, x1, z0, z1] = settings.bounds;
  const sea = settings.style === 3;
  const geo = new T.PlaneGeometry(x1 - x0, z1 - z0, sea ? 320 : 148, sea ? 310 : 196);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    if (sea) {
      const a = (2 * x) / (x1 - x0);
      const b = 0.5 - z / (z1 - z0);
      p.setXYZ(i, Math.sign(a) * Math.abs(a) ** 3.8 * (x1 - x0) * 0.5, 0, z1 - (z1 - z0) * b ** 3.85);
    } else {
      p.setXYZ(i, x + (x1 + x0) * 0.5, 0, z + (z0 + z1) * 0.5);
    }
  }
  geo.computeBoundingSphere();
  geo.boundingSphere.radius += 1.0;
  return geo;
}

/**
 * Add live planar-reflective, depth-aware water with wave normals, Fresnel, caustics, and foam.
 * Automatically adapts reflection render target aspect to the active camera.
 * @param {T.Scene} scene
 * @param {{ style?: number, bounds: [number, number, number, number], bed: (x: number, z: number) => number, bedArea: [number, number, number, number], shallow?: number, deep?: number, waterLevel?: number, aspect?: number }} settings
 * @param {{ sky: T.Texture, sunDirection: T.Vector3, sunColor: T.Color }} light
 * @param {{ reflectionWidth?: number }} [quality]
 * @returns {{ mesh: T.Mesh, render: (renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, time: number) => void, setLevel: (y: number) => void, dispose: () => void }}
 */
export function addWater(scene, settings, light, quality = { reflectionWidth: 810 }) {
  const style = settings.style ?? 1;
  const preset = Object.values(WATER_PRESETS).find((p) => p.style === style) ?? WATER_PRESETS.lake;
  const [x0, x1, z0, z1] = settings.bedArea;
  const initialAspect = settings.aspect ?? 9 / 16;
  const refW = quality.reflectionWidth ?? 810;
  let refH = Math.max(1, Math.round(refW / initialAspect));

  const reflection = new T.WebGLRenderTarget(refW, refH, {
    type: T.HalfFloatType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    colorSpace: T.LinearSRGBColorSpace,
  });

  const bed = depthTexture(settings.bed, settings.bedArea);
  const textureMatrix = new T.Matrix4();
  const uniforms = T.UniformsUtils.clone(T.UniformsLib.fog);
  Object.assign(uniforms, {
    mirrorMap: { value: reflection.texture },
    panorama: { value: light.sky },
    textureMatrix: { value: textureMatrix },
    bedHeight: { value: bed },
    bedArea: { value: new T.Vector4(x0, z0, x1, z1) },
    time: { value: 0 },
    waterLevel: { value: settings.waterLevel ?? 0 },
    sunDir: { value: light.sunDirection },
    sunTint: { value: light.sunColor },
    deepColor: { value: new T.Color(settings.deep ?? preset.deep) },
    shallowColor: { value: new T.Color(settings.shallow ?? preset.shallow) },
  });

  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    fog: true,
    defines: { WATER_STYLE: style },
  });

  const water = new T.Mesh(waterGrid({ ...settings, style }), material);
  water.frustumCulled = false;
  water.position.y = uniforms.waterLevel.value;
  scene.add(water);

  const mirrored = new T.PerspectiveCamera();
  const plane = new T.Plane();
  const clip = new T.Vector4();
  const far = new T.Vector4();
  const rotation = new T.Matrix4();
  const look = new T.Vector3();

  function setLevel(y) {
    uniforms.waterLevel.value = y;
    water.position.y = y;
  }

  function render(renderer, camera, time) {
    const camAspect = camera.aspect || initialAspect;
    const expectedH = Math.max(1, Math.round(refW / camAspect));
    if (expectedH !== refH) {
      refH = expectedH;
      reflection.setSize(refW, refH);
    }

    const h = uniforms.waterLevel.value;
    uniforms.time.value = time;
    camera.updateMatrixWorld();
    rotation.extractRotation(camera.matrixWorld);

    // Reflect camera across horizontal plane y = h.
    mirrored.position.set(camera.position.x, 2 * h - camera.position.y, camera.position.z);
    look.set(0, 0, -1).applyMatrix4(rotation).add(camera.position);
    look.y = 2 * h - look.y;
    mirrored.up.set(0, 1, 0).applyMatrix4(rotation).reflect(up);
    mirrored.lookAt(look);
    mirrored.far = camera.far;
    mirrored.updateMatrixWorld();
    mirrored.projectionMatrix.copy(camera.projectionMatrix);
    textureMatrix.copy(toTexture).multiply(mirrored.projectionMatrix).multiply(mirrored.matrixWorldInverse);

    plane.normal.copy(up);
    plane.constant = 0.025 - h;
    plane.applyMatrix4(mirrored.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const p = mirrored.projectionMatrix.elements;
    far.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    clip.multiplyScalar(2 / clip.dot(far));
    p[2] = clip.x;
    p[6] = clip.y;
    p[10] = 1 + clip.z;
    p[14] = clip.w;
    mirrored.projectionMatrixInverse.copy(mirrored.projectionMatrix).invert();

    const oldTarget = renderer.getRenderTarget();
    const oldShadow = renderer.shadowMap.autoUpdate;
    try {
      water.visible = false;
      renderer.setRenderTarget(reflection);
      renderer.render(scene, mirrored);
      renderer.setRenderTarget(oldTarget);
      renderer.shadowMap.autoUpdate = false;
      water.visible = true;
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(oldTarget);
      renderer.shadowMap.autoUpdate = oldShadow;
      water.visible = true;
    }
  }

  return {
    mesh: water,
    render,
    setLevel,
    dispose() {
      water.removeFromParent();
      water.geometry.dispose();
      material.dispose();
      reflection.dispose();
      bed.dispose();
    },
  };
}
