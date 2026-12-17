// Grass-only adaptation of the supplied anime kit's anime-meadow.mjs.
import * as THREE from 'three';
import { field, randomFrom } from './fields.mjs';
import { mix } from './timeline.mjs';

const TURN = Math.PI * 2;

function grassGeometry(seed, bladeWidth) {
  const random = randomFrom(seed);
  const positions = [];
  const colors = [];
  const indices = [];

  for (let blade = 0; blade < 6; blade++) {
    const angle = (blade + random() * .8) * TURN / 6;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const height = mix(.14, .32, random());
    const reach = mix(.10, .24, random());
    const width = mix(.017, .03, random()) * bladeWidth;
    const offset = mix(.015, .08, random());
    const first = positions.length / 3;

    for (const [t, taper] of [[0, .57], [.35, 1], [.7, .63], [1, 0]]) {
      const distance = offset + reach * t * t;
      const y = height * t * (1.16 - .16 * t);
      const light = mix(.33, 1.27, Math.sqrt(t));
      for (const edge of t === 1 ? [0] : [-1, 1]) {
        positions.push(x * distance - z * edge * width * taper, y, z * distance + x * edge * width * taper);
        colors.push(light, light * mix(.95, 1, t), light * mix(.70, .95, 1 - t));
      }
    }
    indices.push(first, first + 1, first + 2, first + 1, first + 3, first + 2,
      first + 2, first + 3, first + 4, first + 3, first + 5, first + 4, first + 4, first + 5, first + 6);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function grassMaterial(wind) {
  const material = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide, roughness: 1, vertexColors: true,
    emissive: 0x22400b, emissiveIntensity: .27,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.meadowTime = wind;
    shader.vertexShader = 'uniform float meadowTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', /* glsl */ `
        #include <begin_vertex>
        vec2 root = instanceMatrix[3].xz;
        float gust = sin(dot(root, vec2(.56, .42)) - meadowTime * 1.8);
        float flutter = sin(dot(root, vec2(1.43, -1.79)) + meadowTime * 3.1);
        float flex = position.y * position.y;
        transformed.xz += flex * vec2(.34 * gust + .09 * flutter, .22 * gust);
      `,
    );
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', /* glsl */ `
      #include <normal_fragment_begin>
      vec3 up = normalize(viewMatrix[1].xyz);
      vec3 leafNormal = dot(normal, up) < 0.0 ? -normal : normal;
      normal = normalize(mix(leafNormal, up, .46));
    `);
  };
  return material;
}

export function addAnimeMeadowGrass(scene, { heightAt, coverage, seed, palette, patches, scale, bladeWidth = 1 }) {
  const random = randomFrom(seed);
  const wind = { value: 0 };
  const colors = palette.map(color => new THREE.Color(color));
  const capacity = patches.reduce((total, patch) => total + patch[4], 0);
  const mesh = new THREE.InstancedMesh(grassGeometry(seed + 13, bladeWidth), grassMaterial(wind), capacity);
  mesh.name = 'curved_meadow_grass';
  mesh.receiveShadow = true;
  const pose = new THREE.Object3D();
  let index = 0;

  for (const [minX, maxX, minZ, maxZ, count] of patches) {
    const end = index + count;
    for (let attempt = 0; index < end && attempt < count * 8; attempt++) {
      const x = mix(minX, maxX, random());
      const z = mix(minZ, maxZ, random());
      const patch = field(x * .61, z * .54, seed);
      if (random() >= coverage(x, z) * mix(.48, 1, patch)) continue;
      const size = scale * mix(.65, 1.20, random());
      const tone = mix(patch, random(), .48);
      pose.position.set(x, heightAt(x, z) - .01, z);
      pose.rotation.y = random() * TURN;
      pose.scale.set(size, size * mix(.74, 1.15, random()), size);
      pose.updateMatrix();
      mesh.setMatrixAt(index, pose.matrix);
      mesh.setColorAt(index, colors[Math.min(colors.length - 1, Math.floor(tone * colors.length))]);
      index++;
    }
  }

  mesh.count = index;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.boundingSphere.radius += .06;
  scene.add(mesh);
  return time => { wind.value = time; };
}
