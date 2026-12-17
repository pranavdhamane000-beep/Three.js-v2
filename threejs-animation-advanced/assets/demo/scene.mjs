import * as THREE from 'three';

export const FPS = 30;
export const FRAME_COUNT = 180;
export const UPPER_LENGTH = 1.68;
export const FOREARM_LENGTH = 1.55;
export const ATTACH_FRAME = 48;
export const RELEASE_FRAME = 111;

const SHOULDER = new THREE.Vector3(-1.42, 1.12, 0);
const REST = new THREE.Vector3(-0.73, 1.48, 0.72);
const UP = new THREE.Vector3(0, 1, 0);
const POLE = new THREE.Vector3(0, 1, 0.25);
const ANCHOR = new THREE.Vector3(0.23, 0.39, 0);
const AXES = [new THREE.Vector3(1, 0, 0), UP, new THREE.Vector3(0, 0, 1)];

function smooth(t) {
  const u = THREE.MathUtils.clamp(t, 0, 1);
  return u ** 3 * (10 - 15 * u + 6 * u ** 2);
}

// All points and the pole direction are in the same coordinate space.
function solveArm(target) {
  const axis = target.clone().sub(SHOULDER);
  const distance = axis.length();
  const limit = THREE.MathUtils.clamp(
    distance,
    Math.abs(UPPER_LENGTH - FOREARM_LENGTH) + 1e-5,
    UPPER_LENGTH + FOREARM_LENGTH - 1e-5,
  );
  if (distance > 1e-9) axis.divideScalar(distance);
  else axis.set(1, 0, 0);

  const bend = POLE.clone().addScaledVector(axis, -POLE.dot(axis));
  if (bend.lengthSq() < 1e-10) {
    const alternate = AXES.reduce((best, candidate) =>
      Math.abs(axis.dot(candidate)) < Math.abs(axis.dot(best)) ? candidate : best);
    bend.copy(alternate).addScaledVector(axis, -alternate.dot(axis));
  }
  bend.normalize();

  const along = (UPPER_LENGTH ** 2 - FOREARM_LENGTH ** 2 + limit ** 2) / (2 * limit);
  const height = Math.sqrt(Math.max(0, UPPER_LENGTH ** 2 - along ** 2));
  return {
    elbow: SHOULDER.clone().addScaledVector(axis, along).addScaledVector(bend, height),
    wrist: SHOULDER.clone().addScaledVector(axis, limit),
    clamped: distance !== limit,
  };
}

function orientSegment(group, start, end) {
  group.position.copy(start);
  group.quaternion.setFromUnitVectors(UP, end.clone().sub(start).normalize());
}

export function createAnimation() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#17222c');
  scene.fog = new THREE.FogExp2('#17222c', 0.058);

  const paint = new THREE.MeshStandardMaterial({
    color: '#ef9b4d', metalness: 0.24, roughness: 0.34,
  });
  const chassis = new THREE.MeshStandardMaterial({
    color: '#263f4e', metalness: 0.4, roughness: 0.42,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: '#8da4ac', metalness: 0.45, roughness: 0.34,
  });
  const pad = new THREE.MeshStandardMaterial({ color: '#436474', roughness: 0.56 });
  const accent = new THREE.MeshStandardMaterial({
    color: '#57eaca', emissive: '#149a82', emissiveIntensity: 0.65, roughness: 0.32,
  });
  const ground = new THREE.MeshStandardMaterial({ color: '#263742', roughness: 0.97 });

  function mesh(parent, geometry, material, x, y, z, castsShadow = true) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.castShadow = castsShadow;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  const floor = mesh(scene, new THREE.PlaneGeometry(120, 120), ground, 0, -0.025, 0, false);
  floor.rotation.x = -Math.PI / 2;
  const grid = new THREE.GridHelper(18, 36, '#5d7680', '#3c4f58');
  scene.add(grid);

  mesh(scene, new THREE.CylinderGeometry(0.58, 0.68, 0.18, 48), chassis, SHOULDER.x, 0.09, 0);
  mesh(scene, new THREE.CylinderGeometry(0.49, 0.49, 0.1, 48), steel, SHOULDER.x, 0.22, 0);
  mesh(scene, new THREE.CylinderGeometry(0.23, 0.35, 0.78, 32), chassis, SHOULDER.x, 0.65, 0);
  mesh(scene, new THREE.TorusGeometry(0.44, 0.024, 10, 60), accent, SHOULDER.x, 0.28, 0)
    .rotation.x = Math.PI / 2;

  const upper = new THREE.Group();
  const forearm = new THREE.Group();
  scene.add(upper, forearm);

  const joint = new THREE.SphereGeometry(0.19, 24, 20);
  mesh(upper, joint, chassis, 0, 0, 0);
  mesh(forearm, joint, chassis, 0, 0, 0);
  mesh(upper, new THREE.CapsuleGeometry(0.133, UPPER_LENGTH - 0.37, 8, 18), paint,
    0, UPPER_LENGTH / 2, 0);
  mesh(forearm, new THREE.CapsuleGeometry(0.104, FOREARM_LENGTH - 0.34, 8, 18), paint,
    0, FOREARM_LENGTH / 2, 0);
  mesh(upper, new THREE.BoxGeometry(0.06, 0.83, 0.042), steel, 0.10, UPPER_LENGTH / 2, 0.082);
  mesh(forearm, new THREE.BoxGeometry(0.044, 0.72, 0.035), steel, 0.078, FOREARM_LENGTH / 2, 0.068);
  mesh(forearm, new THREE.CylinderGeometry(0.08, 0.11, 0.23, 20), chassis,
    0, FOREARM_LENGTH - 0.12, 0);
  const tip = mesh(forearm, new THREE.SphereGeometry(0.064, 20, 16), accent,
    0, FOREARM_LENGTH, 0);

  const platform = new THREE.Group();
  scene.add(platform);
  mesh(platform, new THREE.BoxGeometry(1.14, 0.18, 0.83), chassis, 0, 0.09, 0);
  mesh(platform, new THREE.BoxGeometry(1.02, 0.065, 0.72), pad, 0, 0.21, 0);
  const bumper = new THREE.BoxGeometry(0.12, 0.11, 0.855);
  for (const side of [-1, 1]) mesh(platform, bumper, steel, side * 0.52, 0.13, 0);
  mesh(platform, new THREE.CylinderGeometry(0.1, 0.13, 0.11, 24), chassis,
    ANCHOR.x, 0.295, ANCHOR.z);
  const marker = mesh(platform, new THREE.TorusGeometry(0.118, 0.019, 10, 48), accent,
    ANCHOR.x, ANCHOR.y, ANCHOR.z);
  marker.rotation.x = Math.PI / 2;

  scene.add(new THREE.HemisphereLight('#dcf3ff', '#435163', 2.0));
  const key = new THREE.DirectionalLight('#fff4df', 3.1);
  key.position.set(-2.8, 6, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.camera.top = 4;
  key.shadow.camera.far = 18;
  key.shadow.normalBias = 0.022;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#8bcfff', 2.5);
  rim.position.set(2, 4, -4);
  scene.add(rim);

  function evaluateAtFrame(frame) {
    if (!Number.isInteger(frame) || frame < 0 || frame > FRAME_COUNT) {
      throw new RangeError('Frame must be an integer between 0 and 180.');
    }

    const seconds = (frame % FRAME_COUNT) / FPS;
    const angle = Math.PI * 2 * seconds / (FRAME_COUNT / FPS);
    platform.position.set(1.14 + 0.28 * Math.sin(angle), 0.06 + 0.14 * (1 - Math.cos(angle)),
      -0.23 + 0.42 * Math.sin(angle + 0.4));
    platform.rotation.y = 0.68 * Math.sin(angle - 0.35);
    platform.updateWorldMatrix(true, false);

    const approach = smooth((frame - 12) / (ATTACH_FRAME - 12));
    const release = 1 - smooth((frame - RELEASE_FRAME) / (153 - RELEASE_FRAME));
    const targetWorld = platform.localToWorld(ANCHOR.clone());
    const { elbow, wrist, clamped } = solveArm(REST.clone().lerp(targetWorld, approach * release));

    orientSegment(upper, SHOULDER, elbow);
    orientSegment(forearm, elbow, wrist);
    scene.updateMatrixWorld(true);

    const tipWorld = tip.getWorldPosition(new THREE.Vector3());
    let phase = 'Rest';
    if (frame >= ATTACH_FRAME && frame < RELEASE_FRAME) phase = 'Contact';
    else if (frame > 12 && frame < ATTACH_FRAME) phase = 'Approach';
    else if (frame >= RELEASE_FRAME && frame < 153) phase = 'Release';
    return {
      phase, clamped, tipWorld, targetWorld,
      anchorLocal: ANCHOR.clone(), platformMatrix: platform.matrixWorld.clone(),
      shoulder: SHOULDER.clone(), elbow,
    };
  }

  function dispose() {
    const geometries = new Set();
    const materials = new Set();
    scene.traverse((object) => {
      if (object.geometry) geometries.add(object.geometry);
      for (const material of [object.material].flat()) {
        if (material) materials.add(material);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    key.shadow.dispose();
  }

  return { scene, evaluateAtFrame, dispose };
}
