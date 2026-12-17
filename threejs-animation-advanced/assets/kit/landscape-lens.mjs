import * as THREE from 'three';

const NEUTRAL_GRADE = {
  vignette: 0,
  highlightGlow: [0, 0, 0],
  contrast: 0,
  saturation: 1,
  warmSaturationReduction: 0,
  foliageGain: [1, 1, 1],
  skyTint: [0, 0, 0],
  skyDistance: [78, 120],
};

export const SUNSET_GRADE = {
  vignette: .065,
  highlightGlow: [.020, .016, .010],
  contrast: .16,
  saturation: 1.02,
  warmSaturationReduction: .17,
  foliageGain: [.85, .966, .45],
  skyTint: [.048, -.052, -.065],
  skyDistance: [78, 120],
};

/** Render a perspective scene to the canvas. Focus ranges are [sharp distance from focus, falloff distance]. */
export function createLandscapeLens(renderer, { width, height, blur = .012, farBlur = .34, grade: overrides } = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  width ??= size.x;
  height ??= size.y;
  const grade = { ...NEUTRAL_GRADE, ...overrides };
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    depthTexture: new THREE.DepthTexture(width, height, THREE.UnsignedIntType),
    samples: Math.min(4, renderer.capabilities.maxSamples),
  });
  const nearFocus = new THREE.Vector2();
  const farFocus = new THREE.Vector2();
  const focusDistance = { value: 2 };
  const clip = new THREE.Vector2();
  const post = new THREE.Scene();
  const material = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      sceneColor: { value: target.texture },
      sceneDepth: { value: target.depthTexture },
      pixel: { value: new THREE.Vector2(1 / width, 1 / height) },
      blurRadius: { value: height * blur },
      farBlur: { value: farBlur },
      focusDistance,
      nearFocus: { value: nearFocus },
      farFocus: { value: farFocus },
      vignette: { value: grade.vignette },
      highlightGlow: { value: new THREE.Vector3(...grade.highlightGlow) },
      contrast: { value: grade.contrast },
      saturation: { value: grade.saturation },
      warmSaturationReduction: { value: grade.warmSaturationReduction },
      foliageGain: { value: new THREE.Vector3(...grade.foliageGain) },
      skyTint: { value: new THREE.Vector3(...grade.skyTint) },
      skyDistance: { value: new THREE.Vector2(...grade.skyDistance) },
      clip: { value: clip },
    },
    vertexShader: /* glsl */ `
      varying vec2 uvScreen;
      void main() {
        uvScreen = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      #include <packing>
      uniform sampler2D sceneColor;
      uniform sampler2D sceneDepth;
      uniform vec2 pixel;
      uniform vec2 clip;
      uniform float blurRadius;
      uniform float focusDistance;
      uniform vec2 nearFocus, farFocus, skyDistance;
      uniform float farBlur, vignette, contrast, saturation, warmSaturationReduction;
      uniform vec3 highlightGlow, foliageGain, skyTint;
      varying vec2 uvScreen;

      float eyeDepth(vec2 uv) {
        return -perspectiveDepthToViewZ(texture2D(sceneDepth, uv).x, clip.x, clip.y);
      }

      float defocus(float z) {
        float d = z - focusDistance;
        return d < 0.0
          ? smoothstep(nearFocus.x, nearFocus.x + nearFocus.y, -d)
          : smoothstep(farFocus.x, farFocus.x + farFocus.y, d);
      }

      void main() {
        vec2 uv = uvScreen;
        float at = eyeDepth(uv);
        float blur = defocus(at);
        vec3 color = texture2D(sceneColor, uv).rgb;
        float radius = at > focusDistance ? blurRadius * farBlur : blurRadius;
        if (blur > .009 && radius > 0.0) {
          vec3 sum = color * 2.0;
          float weights = 2.0;
          for (int i = 0; i < 24; i++) {
            float p = float(i) + .5;
            float angle = p * 2.399963;
            vec2 direction = vec2(cos(angle), sin(angle)) * sqrt(p / 24.0);
            vec2 offset = uv + direction * pixel * radius * blur;
            float d = eyeDepth(offset);
            // Keep a sharp foreground edge from bleeding into the background.
            float cover = at > focusDistance
              ? smoothstep(.02, .53, defocus(d)) : 1.0;
            sum += texture2D(sceneColor, offset).rgb * cover;
            weights += cover;
          }
          color = sum / weights;
        }

        vec3 halation = vec3(0.0);
        for (int i = 0; i < 6; i++) {
          float a = float(i) * 1.047198;
          vec3 light = texture2D(sceneColor,
            uv + vec2(cos(a), sin(a)) * pixel * blurRadius * .46).rgb;
          halation += max(light - vec3(1.25), vec3(0.0)) / (1.0 + .25 * light);
        }
        vec2 center = uv * 2.0 - 1.0;
        color = (color + halation * highlightGlow) * (1.0 - vignette * dot(center, center));
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Grade display colors after tone mapping.
        vec3 rgb = gl_FragColor.rgb;
        float luma = dot(rgb, vec3(.2126, .7152, .0722));
        float foliage = smoothstep(.085, .235, rgb.g - rgb.b)
          * (1.0 - smoothstep(.073, .175, rgb.r - rgb.g));
        vec3 curve = rgb * rgb * (3.0 - 2.0 * rgb);
        rgb = mix(rgb, curve, contrast);
        // Adjust the saturation of warm surfaces and foliage independently.
        float warm = smoothstep(.14, .36, rgb.r - rgb.g);
        rgb = mix(vec3(luma), rgb, saturation - warmSaturationReduction * warm);
        rgb = mix(rgb, rgb * foliageGain, foliage);
        // Apply the sky tint only at the configured far distances.
        float sky = smoothstep(skyDistance.x, skyDistance.y, at);
        float shoulder = 1.0 - smoothstep(.84, 1.0, luma);
        rgb += sky * shoulder * skyTint;
        gl_FragColor.rgb = clamp(rgb, 0.0, 1.0);
      }
    `,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  screen.frustumCulled = false;
  post.add(screen);
  const view = new THREE.Camera();

  return {
    render(scene, camera, { distance, near = [.3, .8], far = [.4, 11] }) {
      clip.set(camera.near, camera.far);
      focusDistance.value = distance;
      nearFocus.set(...near);
      farFocus.set(...far);
      renderer.setRenderTarget(target);
      try {
        renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(null);
      }
      renderer.render(post, view);
    },
    resize(width, height) {
      target.setSize(width, height);
      material.uniforms.pixel.value.set(1 / width, 1 / height);
      material.uniforms.blurRadius.value = height * blur;
    },
    dispose() {
      target.dispose();
      material.dispose();
      screen.geometry.dispose();
    },
  };
}
