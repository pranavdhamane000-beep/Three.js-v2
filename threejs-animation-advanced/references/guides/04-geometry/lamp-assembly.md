[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Lamp pivots, cable routing, propagation and close-ups

**Guide 04** · Corrected PDF 36–40 · Original pages 41–45 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Texel density, screen error and lamp profiles](study-density.md)

**Related topics**  
[04 · lamp](lamp.md) · [05 · metals](../05-materials/metals.md) · [07 · lighting](../07-cinematography/lighting.md)

---

### 10.5 Parts, pivots, cable and the scene

Part builders consume a material table (owned by scene.mjs) so assembly.mjs stays renderer-free and respects the CPU/GPU boundary of Section 4.4. The pivot assembly is the one joint template the whole lamp reuses - shank along the joint axis Z, hex head and nut on both sides, washer between:

````js
// lamp/assembly.mjs continued - part builders, cable, hierarchy builder.
import * as THREE from 'three';
import { DIM, POSE, LOD } from './params.mjs';
import { shadeWallProfile, shadeCapProfile, baseProfile } from './profiles.mjs';
function lathe(points, segments) {
  return new THREE.LatheGeometry(points, segments); // reverse points if inside-out
}
export function pivotAssembly(mats, bolt = DIM.bolt) {
  const g = new THREE.Group();
  const shank = new THREE.Mesh(
    new THREE.CylinderGeometry(bolt.r, bolt.r, bolt.shankLen, LOD.bolt),
    mats.darkMetal);
  shank.rotation.x = Math.PI / 2;                  // shank along the joint axis Z
  const headGeo = new THREE.CylinderGeometry(bolt.headR, bolt.headR,
                                             bolt.headH, 6);
  const head = new THREE.Mesh(headGeo, mats.metal);
  head.rotation.x = Math.PI / 2;
  head.position.z = bolt.shankLen / 2;             // hex head, 6 facets on purpose
  const washer = new THREE.Mesh(
    new THREE.CylinderGeometry(bolt.headR * 0.9, bolt.headR * 0.9, 0.0012, 16),
    mats.metal);
  washer.rotation.x = Math.PI / 2;
  washer.position.z = bolt.shankLen / 2 - bolt.headH - 0.0006;
  const nut = new THREE.Mesh(headGeo, mats.metal);
  nut.rotation.x = Math.PI / 2;
  nut.position.z = -bolt.shankLen / 2;
````

#### Original Guide Page 42

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 38 -->

````js
  g.add(shank, head, washer, nut);
  return g;
}
export function armMesh(r, len, mats) {
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, LOD.arm), mats.metal);
}
export function shadeMeshes(mats, lod = LOD) {
  const lodObj = new THREE.LOD();
  const hi = new THREE.Group();
  hi.add(new THREE.Mesh(lathe(shadeWallProfile(), lod.shadeHero), mats.enamel),
         new THREE.Mesh(lathe(shadeCapProfile(), lod.shadeHero), mats.enamel));
  const lo = new THREE.Group();
  lo.add(new THREE.Mesh(lathe(shadeWallProfile(), lod.shadeFar), mats.enamel),
         new THREE.Mesh(lathe(shadeCapProfile(), lod.shadeFar), mats.enamel));
  lodObj.addLevel(hi, 0);          // switch distance from Table 9-1: 1.2 m
  lodObj.addLevel(lo, 1.2);
  lodObj.position.y = -DIM.neck.length - DIM.gaps.armShade;
  return lodObj;
}
export function cableMesh(mats, derived) {
  const { elbow: E, neck: N } = derived;
  const pts = [
    new THREE.Vector3(0.072, 0.020, -0.040),       // grommet on the base rear
    new THREE.Vector3(0.090, 0.004, -0.020),       // exits under the base roll
    new THREE.Vector3(E.x * 0.55, 0.003, 0),       // floor run toward the elbow
    new THREE.Vector3(E.x, E.y + 0.01, 0.035),     // rises, hugging arm plane +Z
    new THREE.Vector3(E.x, E.y + 0.06, 0.035),     // slack loop above the elbow
    new THREE.Vector3(N.x, N.y + 0.01, 0.030),     // to the neck
    new THREE.Vector3(N.x, N.y - 0.012, 0.020),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  return new THREE.Mesh(
    new THREE.TubeGeometry(curve, DIM.cable.segments, DIM.cable.radius,
                           DIM.cable.radial, false), mats.rubber);
}
export function buildLamp(mats) {
  const root = new THREE.Group();
  const derived = computeDerived(POSE);            // pure math first (Listing 10-3)
  const base = new THREE.Mesh(lathe(baseProfile(), 48), mats.metal);
  const riser = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.riser.radius, DIM.riser.radius,
                               DIM.riser.height, 24), mats.metal);
  riser.position.y = DIM.base.height + DIM.riser.height / 2;
  root.add(base, riser);
  const shoulder = new THREE.Group();              // joint axis Z at (0, 0.052, 0)
  shoulder.position.set(0, DIM.base.height + DIM.riser.height, 0);
  shoulder.rotation.z = -rad(POSE.shoulderDeg);
  shoulder.add(armMesh(DIM.lower.radius, DIM.lower.length, mats),
               pivotAssembly(mats));
  const elbow = new THREE.Group();
  elbow.position.y = DIM.lower.length;
  elbow.rotation.z = -rad(POSE.elbowDeg);
  elbow.add(armMesh(DIM.upper.radius, DIM.upper.length, mats),
            pivotAssembly(mats));
  const neck = new THREE.Group();
  neck.position.y = DIM.upper.length;
  neck.rotation.z = -rad(POSE.neckDeg);
  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(DIM.neck.radius, DIM.neck.radius,
                               DIM.neck.length, 16), mats.metal);
  neckMesh.position.y = -DIM.neck.length / 2;
  neck.add(neckMesh, shadeMeshes(mats));
  shoulder.add(elbow); elbow.add(neck);
  root.add(shoulder, cableMesh(mats, derived));    // cable from derived pose
  return { root, shoulder, elbow, neck, derived };
}
````

Listing 10-5. assembly.mjs part 2: parts, pivot assembly, cable and hierarchy (complete; rad comes from Listing 10-3 in the same

module).

#### Original Guide Page 43

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 39 -->

The cable is deliberately derived, not hand-placed: its control points are functions of derived.elbow and derived.neck, so it follows any pose or dimension change with zero re-authoring; centripetal CatmullRom avoids cusps in the slack loop; and the floor run sag comes from the control point heights (0.003-0.004 m), not from gravity simulation - deterministic by construction. For an animated lamp, rebuild the cable per pose keyframe or attach segments to parts; both stay deterministic under the Chapter 1 contract.

````js
// lamp/inspect.mjs - aspect-aware framing + six-angle contact sheet.
// Framing per the corrected contract (sources 01 s17.2): r/sin(theta), all 8
// corners inside frustum via fill factor; aspect matched to SHOT by scene.mjs.
import * as THREE from 'three';
export function frameObject(camera, center, radius, dir, fill = 0.9) {
  const tanY = Math.tan((camera.fov * Math.PI) / 360);
  const tanX = camera.aspect * tanY;
  const theta = Math.atan(fill * Math.min(tanX, tanY));
  const d = radius / Math.sin(theta);              // d >= r/sin(theta)
  camera.position.copy(center)
    .addScaledVector(dir.clone().normalize(), d);
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  return d;                                        // callers may clamp to near/far
}
const VIEWS = [
  ['front', 0, 0.05, 1], ['three-quarter', 1, 0.45, 1], ['side', 1, 0.05, 0],
  ['back', 0, 0.05, -1], ['top', 0, 1, 0.001], ['close-rim', null],
];
export function contactSheet(renderer, scene, camera, subject, outSize = 512) {
  const sheet = document.createElement('canvas');
  sheet.width = outSize * 3;
  sheet.height = outSize * 2;
  const ctx = sheet.getContext('2d');
  for (let i = 0; i < VIEWS.length; i++) {
    const [name, ...dirArr] = VIEWS[i];
    if (dirArr[0] !== null) {
      frameObject(camera, subject.center, subject.radius,
                  new THREE.Vector3(...dirArr));
    } else {   // close detail: the shade rim, radius 0.055, per Table 9-1
      frameObject(camera, subject.close, 0.055, new THREE.Vector3(0.6, 0.1, 1),
                  0.95);
    }
    renderer.render(scene, camera);
    const ix = i % 3, iy = Math.floor(i / 3);
    ctx.drawImage(renderer.domElement, ix * outSize, iy * outSize, outSize,
                  outSize);
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px monospace';
    ctx.fillText(name, ix * outSize + 8, iy * outSize + 20);
  }
  return sheet.toDataURL('image/png');   // tiles are squashed frames: QA sheet
}
````

Listing 10-6. inspect.mjs (complete for its scope; the close view frames the rim at the hero distance the Section 9.3 numbers assume).

````js
// lamp/scene.mjs - renderer, camera, lights, ground, materials.
// One color-conversion site (Ch. 1.4); aspect matched to SHOT; shadows soft.
import * as THREE from 'three';
import { SHOT } from './params.mjs';
export function createScene() {
  const renderer = new THREE.WebGLRenderer({
    antialias: true, preserveDrawingBuffer: true,   // needed for toDataURL
  });
  renderer.setSize(SHOT.width, SHOT.height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
````

#### Original Guide Page 44

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 40 -->

````js
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x20242a);
  const camera = new THREE.PerspectiveCamera(40, SHOT.width / SHOT.height,
                                             0.01, 20);
  scene.add(new THREE.HemisphereLight(0xdfe8f0, 0x30343a, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(1.5, 2.5, 1.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd0e0, 0.6);
  fill.position.set(-2, 1, 0.5);
  scene.add(fill);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const mats = {
    metal: new THREE.MeshStandardMaterial({ color: 0xd8dade, metalness: 0.85,
                                            roughness: 0.35 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x4a4f55,
                                                metalness: 0.9, roughness: 0.25 }),
    enamel: new THREE.MeshStandardMaterial({ color: 0x2f6f6a, metalness: 0.0,
                                             roughness: 0.4,
                                             side: THREE.DoubleSide }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x181a1c, metalness: 0.0,
                                             roughness: 0.7 }),
  };
  return { renderer, scene, camera, mats };
}
````

Listing 10-7. scene.mjs (complete; DoubleSide is an inspection-fixture safety net - a watertight shell does not need it).

````js
// lamp/main.mjs - entry point: build, validate gate, contact sheet, dolly.
import * as THREE from 'three';
import { SHOT, POSE } from './params.mjs';
import { buildLamp, tipOverCheck } from './assembly.mjs';
import { createScene } from './scene.mjs';
import { frameObject, contactSheet } from './inspect.mjs';
const { renderer, scene, camera, mats } = createScene();
const lamp = buildLamp(mats);
lamp.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
scene.add(lamp.root);
const box = new THREE.Box3().setFromObject(lamp.root);
const sphere = box.getBoundingSphere(new THREE.Sphere());
const check = tipOverCheck(lamp.derived);
if (!check.ok) throw new Error(check.note);        // acceptance gate pre-render
const subject = { center: sphere.center, radius: sphere.radius,
                  close: new THREE.Vector3(lamp.derived.neck.x,
                                           lamp.derived.neck.y - 0.12, 0) };
const sheetUrl = contactSheet(renderer, scene, camera, subject);
// Deterministic 150-frame dolly: front close -> three-quarter wide.
const d1 = new THREE.Vector3(0.15, 0.18, 1).normalize();
const d2 = new THREE.Vector3(1, 0.5, 1).normalize();
const span = SHOT.frameCount / SHOT.fps;
for (let frame = 0; frame < SHOT.frameCount; frame++) {
  const s = (frame / SHOT.fps) / span;             // Ch. 1: t = frame / fps
  const k = s * s * (3 - 2 * s);                   // smoothstep, no wall clock
  const dist = frameObject(camera, sphere.center, sphere.radius,
                           d1.clone().lerp(d2, k), 0.9 + 0.05 * k);
  renderer.render(scene, camera);
  // capture(renderer.domElement, `frame-${frame}.png`);  // per-shot pipeline
````

#### Original Guide Page 45

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 41 -->

````text
}
console.log('tip-over margin', check.margin.toFixed(3),
            '| contact sheet', sheetUrl.slice(0, 32) + '...');
````

Listing 10-8. main.mjs (complete; frame capture is the per-shot pipeline's job, noted as a comment because video encoding belongs to

the implementation phase).

The dolly crosses the shade's 1.2 m LOD threshold mid-move - deliberate, because it demonstrates the Section 9.3 warning: the switch is visible as a small pop. For delivery, either cut at the threshold or move the threshold below the closest dolly distance; the params file makes that a one-number edit.

### 10.6 What an arm-length change propagates

Set DIM.lower.length from 0.250 to 0.350 and re-run. computeDerived moves the elbow by L1 x (sin 35, cos 35) = (+0.0574, +0.0311) m and the neck to (+0.0276, +0.4387) m; tipOverCheck re-evaluates the neck against the 0.090 m base radius (margin +0.062 m, still stable); the cable control points of Listing 10-5 are functions of derived.elbow and derived.neck, so they move with the joints by construction; and the joint clearances (Table 10-1) are defined in joint frames, so they do not change at all. What must never be hardcoded is exactly this list: elbow offset, neck offset, cable points, and any world-space clearance. The propagation cost of a dimension change is one params edit plus one rebuild - that is the test of a good hierarchy.

### 10.7 What the close-up and the side view reveal

The close-up of the rim (Table 10-1's r = 0.055 at 0.4 m projects 204 px) exposes every shortcut: chord faceting on the rim if segments came from Table 9-1's far column; the cap inset gap reads as a dark line - correct, it is the parting line; a missing roll arc reads as a flat plate edge, instantly fake. It also judges the roll's own segments (N &gt;= 10 at 60-degree grazing, Section 9.3) and the bolt's hex facets (16 for the shank, 6 for the head - facets must stay visible on purpose). The side view exposes proportion and assembly: arm angles that make the shade crown the composition, the elbow bolt's alignment with the arm axis, and whether the cable's sag reads as slack rather than as a taut line; the top view reveals the concentric rings of base, riser and bolt axes - any millimetre of misalignment is obvious from exactly there. This is why the inspection sheet of Listing 10-5 renders front, three-quarter, side, back, top and close: each view has a job (Chapter 12.3).
