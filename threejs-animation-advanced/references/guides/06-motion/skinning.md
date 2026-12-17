[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Skeletons, skin weights and morph targets

**Guide 06** · Corrected PDF 11–14 · Original pages 16–19 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[04 · mesh data](../04-geometry/mesh-data.md) · [04 · deformation](../04-geometry/deformation.md) · [04 · normals](../04-geometry/normals.md) · [05 · maps](../05-materials/maps.md) · [06 · biomechanics](biomechanics.md) · [06 · locomotion](locomotion.md) · [06 · IK](ik.md) · [06 · door](door.md)

---

## 5   Skeletons, Skinning and Morph Targets

### 5.1  A. When to choose what

A skinned mesh is the right tool whenever a surface must bend continuously around a moving skeleton (torso, limbs, cloth-like overlays). Rigid segmented figures (box robots) need no skinning - parented Object3D limbs are simpler and cheaper. Morph targets are the right tool for localized shape change that a skeleton cannot express economically: blinks, brow shapes, jaw opening, squash-and-stretch on a ball. A brief saying "character" defaults to skinned capsules (C10.2 proportions) + 4-6 facial morphs; a brief saying "creature with tentacles" maps to FABRIK chains (C7.4) over a lightly skinned mesh.

### 5.2  B. Linear blend skinning: the math and the r187 objects

Linear blend skinning (LBS) stores, per vertex, up to four bone indices and weights. The skinned position is the weighted sum of the vertex transformed by each bone's current global matrix times that bone's inverse bind matrix:

v' = ( sumi wi Mi Bi -1 ) v , with sumi wi = 1 ,

where Mi is bone i's current world matrix and Bi -1 its inverse bind matrix (the world matrix the bone had at bind

pose). In three.js the geometry carries skinIndex (Uint16BufferAttribute, itemSize 4) and skinWeight (Float32BufferAttribute, itemSize 4); the Skeleton holds bones plus precomputed boneInverses; SkinnedMesh.bind(skeleton, bindMatrix?) attaches them, using the mesh's world matrix as bind matrix when omitted, with bindMode 'attached' keeping the mesh under its bones' transform \[4\]. Two API facts verified for r187 (also flagged by Guide 02 as corrections found during its own verification, 02 p. 31 / att. 16): normalizeSkinWeights() is a SkinnedMesh method, not a BufferGeometry method \[4\]; and the per-vertex CPU helper is applyBoneTransform(index, target) - the old boneTransform name was renamed in r151 \[4\].

Bones are ordinary Object3D-derived nodes; the Skeleton computes inverse bind matrices from the bones' world matrices at construction time \[4\]. Therefore bones must be posed in their rest position with updateMatrixWorld() before new THREE.Skeleton(bones). Re-binding after posing is a bug, not a fix (02 p. 34 / att. 17).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 11 -->

#### Original Guide Page 17

### 5.3  C. Auto-skinning by distance falloff, and binding

Code-generated characters have no painted weights. The proven approximation (02 p. 31-32 / att. 16-17, retained here with attribution) treats each bone segment as a capsule: a vertex's weight for a segment falls off with distance to that segment, w = 1 / max(d, 1e-4)falloff, the four nearest segments win, and weights are

normalized during generation and again after binding. Falloff exponent 2 is the default; higher values tighten influence toward the nearest bone (crisper joints, more risk of creasing). The listing below is the source guide's implementation, lightly commented; evidence status: documented as verified in Guide 02 (AT-A1/AT-A2 acceptance tests, 02 p. 35 / att. 20); author-executed there, not re-executed here.

animation.mjs - distance-based auto-skinning and binding (from 02 pp. 31-32 / att. 16-17)

````js
import * as THREE from 'three';
// bones: [{ bone: THREE.Bone, start: Vector3, end: Vector3 }] in mesh
// space; segments approximate capsule volumes for weight falloff.
export function autoSkin(geometry, segments, { falloff = 2 } = {}) {
  const pos = geometry.attributes.position;
  const skinIndex = new Uint16Array(pos.count * 4);
  const skinWeight = new Float32Array(pos.count * 4);
  const v = new THREE.Vector3(), pa = new THREE.Vector3(), pb = new THREE.Vector3();
  const d = [];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    d.length = 0;
    for (let si = 0; si < segments.length; si++) {
      const s = segments[si];
      pa.subVectors(s.end, s.start);                 // segment axis
      const t = THREE.MathUtils.clamp(
        pa.clone().subVectors(v, s.start).dot(pa) / pa.lengthSq(), 0, 1);
      pb.copy(s.start).addScaledVector(pa, t);      // closest point on segment
      d.push({ idx: si, dist: v.distanceTo(pb) });
    }
    d.sort((a, b) => a.dist - b.dist);
    let sum = 0;
    for (let k = 0; k < 4 && k < d.length; k++) {
      const w = 1 / Math.pow(Math.max(d[k].dist, 1e-4), falloff);
      skinIndex[i * 4 + k] = d[k].idx;              // index INTO the bones array
      skinWeight[i * 4 + k] = w;
      sum += w;
    }
    for (let k = 0; k < 4; k++) skinWeight[i * 4 + k] /= sum || 1;
  }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
  return geometry;
}
export function bindRig(mesh, bones) {
  const skeleton = new THREE.Skeleton(bones);   // boneInverses from REST pose
  mesh.add(bones[0]);                           // root bone under the mesh
  mesh.bind(skeleton);                          // bindMatrix = world matrix
  mesh.normalizeSkinWeights();                  // SkinnedMesh method (r151+) [4]
  return skeleton;
}
````

Skinning acceptance checks (V5.4 + AT-A1/A2)

Weights normalized (sum 1 within 1e-4, no NaN, V5.4 of 01 p. 69 / att. 12); every bone referenced by at least one vertex (warning otherwise); boneInverses computed at bind pose; applyBoneTransform(0, v) returns the bind pose for identity bone matrices (AT-A1); rotating the forearm 90 deg lands weight-1 vertices within 1e-6 of the analytic rotation (AT-A2, 02 p. 35 / att. 20). Non-unit weights shrink the mesh toward the origin - visible as a whole-body "vacuum" during motion.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 12 -->

#### Original Guide Page 18

### 5.4  D. Morph targets

D.1 Storage and the verified workflow

Morph targets are parallel position (optionally normal) attribute arrays: geometry.morphAttributes.position is an array of BufferAttributes; morphTargetsRelative decides whether entries hold absolute positions (false, default) or offsets (true) \[5\]. The mesh exposes morphTargetInfluences (one weight per target) and morphTargetDictionary (name to index) once updateMorphTargets() has run \[5\]. Creating a target in code is a clone-and-offset of the base positions into deltas, pushed with morphTargetsRelative = true (02 p. 32 / att. 17).

animation.mjs - morph target creation (from 02 p. 32 / att. 17, attribution retained)

````js
export function addMorphTarget(mesh, name, offsetFn) {
  const geometry = mesh.geometry;
  const base = geometry.attributes.position;
  const deltas = new Float32Array(base.array.length);
  const v = new THREE.Vector3();
  for (let i = 0; i < base.count; i++) {
    v.fromBufferAttribute(base, i);
    offsetFn(i, v);                               // mutate v into the pose
    deltas[i * 3]     = v.x - base.getX(i);       // relative offsets
    deltas[i * 3 + 1] = v.y - base.getY(i);
    deltas[i * 3 + 2] = v.z - base.getZ(i);
  }
  geometry.morphTargetsRelative = true;
  (geometry.morphAttributes.position ??= []).push(
    Object.assign(new THREE.BufferAttribute(deltas, 3), { name }));
  mesh.updateMorphTargets();   // rebuilds influences + dictionary (verified [5])
}
````

D.2 Track-name binding: resolving the pp. 36-37 mismatch

Guide 02 contains two adjacent statements that must be reconciled before use. Page 36 (att. 18) animates an indexed track: NumberKeyframeTrack('.morphTargetInfluences\[0\]', \[0, 0.5, 1.0\], \[0, 1, 0\]). Page 37 (att. 19) ships a generic clip builder whose morph branch creates a track named \`${node}.morph\` - a property that does not exist on any three.js object. Verified against the r187 PropertyBinding source \[2\]:

• Indexed form '.morphTargetInfluences\[0\]' - parseTrackName extracts propertyName =

morphTargetInfluences and propertyIndex = '0'; bind() special-cases the property name, requires targetObject.geometry with morphAttributes, and even resolves a NAME through morphTargetDictionary when the index is not numeric ('.morphTargetInfluences\[smile\]' works); the binding type is ArrayElement - one scalar per key. This is the precise form; use it.

• Flat form 'nodeName.morphTargetInfluences' - no propertyIndex, so bind() sees an array property and

selects the EntireArray binding: each keyframe carries ALL influence values interleaved (the form the glTF loader emits). Use it when mirroring glTF-style clips.

• The '${node}.morph' form is broken - PropertyBinding resolves nodeProperty = targetObject\['morph'\],

which is undefined, and bind() fails with "Trying to update property ... but it wasn't found" \[2\]. The fix in the corrected builder (C6.2) maps the 'morph' key to one indexed NumberKeyframeTrack per target index.

Both verified forms bind through the same machinery, so a single clip may mix them; the indexed form is preferred for authoring precision. Morph influences may also be driven procedurally - the worked example writes morphTargetInfluences directly in stage 3 and skips tracks for the face (C12.5, C14.5), which is legal because the face channel is then owned by the driver stage and no clip writes it (Table 2-1).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 13 -->

#### Original Guide Page 19

D.3 Morph + skinning interaction

Morph targets are applied before skinning in the vertex pipeline, so morph deltas are authored in bind space (02 p. 34 / att. 17). A blink morph authored at bind pose therefore stays correct on any facial pose, but a morph intended to correct a bent-limb silhouette must be authored against that bent pose and blended on top (corrective morphs, C12.6). Check with a bent arm plus a flex morph in the acceptance scene (AT-A3).

### 5.5  E. Symptom table for this chapter

| Symptom | Likely cause | First diagnostic |
| --- | --- | --- |
| Mesh collapses toward a point when animated | weights not normalized (V5.4) | sum four weights per vertex; call normalizeSkinWeights() |
| Mesh glued to bind pose | bones not in rest pose at Skeleton construction, or bind() after posing | rebuild with updateMatrixWorld() at rest; never re-bind |
| One limb unaffected | bone index out of range or unused bone | V5.4 "every bone used" check; skinIndex &lt; bone count |
| Morph does nothing | track name unbindable ('Node.morph'), or updateMorphTargets not called | inspect mixer existing bindings; use indexed form \[2\] |
| Morph twice as strong as authored | absolute-position morphs with morphTargetsRelative = true (delta + base applied) | set morphTargetsRelative to match the authored arrays |

Table 5-1. Skinning and morph symptoms (details and remedies: C16.1).

### 5.6  F. Extraction

Signatures: autoSkin(geometry, segments, {falloff}) -&gt; geometry; bindRig(mesh, bones) -&gt; Skeleton; addMorphTarget(mesh,

name, offsetFn); morphTrack(indexOrName, keys) -&gt;

NumberKeyframeTrack('.morphTargetInfluences\[i\]'). Rules: rest pose before Skeleton; normalize twice; indexed influence tracks only; deltas relative. Sources: \[4\], \[5\], \[2\], 02 pp. 31-35 (att. 16-20), 01 p. 68 (att. 12).
