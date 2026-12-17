[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Clip building, blending and mixer integrity

**Guide 06** · Corrected PDF 14–17 · Original pages 19–22 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

## 6   Clips, Mixer and Blending

### 6.1  A. Choice

Use the action layer when states must blend (idle-walk-run), loop, or play once and hold. Avoid it when a channel is procedural - double ownership causes pops. For this volume's worked example the locomotion is procedural and only the grasp finger curl uses a one-shot action; that mix is chosen deliberately and the ownership table says so.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 14 -->

#### Original Guide Page 20

### 6.2  B-C. The corrected clip builder and verified action API

The verified action API (02 p. 33 / att. 18): clipAction caches one action per (clip, root) pair; fadeIn / fadeOut / crossFadeTo(action, duration, warp) fade between actions, with warp = true synchronizing time scales so a walk and a run with different cadences stay in step; syncWith binds two actions to the same normalized time; setLoop(LoopOnce) + clampWhenFinished = true holds a one-shot on its final frame (without it the action stops and the pose snaps back to bind); subclip(source, name, startFrame, endFrame, fps) extracts windows; makeClipAdditive(target, referenceFrame, referenceClip, fps) subtracts a reference pose to make an additive layer for AnimationClip.blendMode = AdditiveAnimationBlendMode. AnimationUtils has no mergeClips - the documented trio is subclip, makeClipAdditive and convertArray (02 p. 31 / att. 16, correction retained). mixer.update takes seconds - feed it the fixed frame duration, never a wall-clock delta (02 p. 33 / att. 18).

buildClip - corrected declarative builder (mismatch of 02 p. 37 fixed per \[2\])

````js
import * as THREE from 'three';
// spec: { boneName: { position: [[t, x, y, z], ...],
//                     quaternion: [[t, x, y, z, w], ...] },
//          morphs: { targetIndexOrName: [[t, w], ...] } }
// times are SECONDS. morph keys become indexed influence tracks, which
// PropertyBinding resolves to ArrayElement bindings (verified [2]).
export function buildClip(name, spec, duration = -1) {
  const tracks = [];
  for (const [node, props] of Object.entries(spec)) {
    for (const [prop, keys] of Object.entries(props)) {
      const times = keys.map((k) => k[0]);
      const values = keys.flatMap((k) => k.slice(1));
      if (prop === 'quaternion') {
        tracks.push(new THREE.QuaternionKeyframeTrack(`${node}.quaternion`, times, values));
      } else if (prop === 'morph') {
        for (const [target, mk] of Object.entries(keys)) {
          tracks.push(new THREE.NumberKeyframeTrack(
            `${node ? node + '.' : ''}morphTargetInfluences[${target}]`,
            mk.map((k) => k[0]), mk.map((k) => k[1])));
        }
      } else {
        tracks.push(new THREE.VectorKeyframeTrack(`${node}.${prop}`, times, values));
      }
    }
  }
  return new THREE.AnimationClip(name, duration, tracks);
}
// Walk-to-run blend with cadence sync (02 p. 33 / att. 18).
export function blendWalkRun(mixer, walkClip, runClip, duration = 0.4) {
  const walk = mixer.clipAction(walkClip);   // cached per clip + root
  const run = mixer.clipAction(runClip);
  walk.play(); run.play(); run.enabled = true;
  walk.crossFadeTo(run, duration, true);     // warp = true syncs cadence
  return { walk, run };
}
// Additive breathing layer (02 p. 33 / att. 18).
export function additiveLayer(mixer, baseClip, breatheClip) {
  THREE.AnimationUtils.makeClipAdditive(breatheClip, 0, breatheClip, 30);
  breatheClip.blendMode = THREE.AdditiveAnimationBlendMode;
  mixer.clipAction(baseClip).play();
  const layer = mixer.clipAction(breatheClip); layer.play();
  return layer;
}
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 15 -->

#### Original Guide Page 21

### 6.3  D. Clip and mixer integrity checks

The validation module from 02 pp. 55-57 (att. 26-28) is carried over as the specification for clip hygiene, with its corrected contract: update root.updateMatrixWorld(true) immediately after each mixer.update and before traversal; validate all key times (including the first), value sizes, finite values and quaternion norms; use C3's absolute sampling for random access - the soak below is sequential, not a random-access implementation. Evidence status: the fixtures (AT-V3: injected decreasing-time track and NaN value must be caught; AT-V4: 240-frame soak of a walk-run blend with zero non-finite matrices) are recorded in the source guide; not re-executed here.

validation.mjs - clip integrity and sequential soak (02 pp. 55-56 / att. 26-27)

````js
import * as THREE from 'three';
export function validateClip(clip) {
  const problems = [];
  for (const track of clip.tracks) {
    if (track.times.length === 0) {
      problems.push(track.name + ': empty track'); continue;
    }
    for (let i = 1; i < track.times.length; i++) {
      if (!(track.times[i] > track.times[i - 1])) {
        problems.push(track.name + ': times not strictly increasing at key ' + i);
        break;
      }
    }
    for (let i = 0; i < track.values.length; i++) {
      if (!Number.isFinite(track.values[i])) {
        problems.push(track.name + ': non-finite value at ' + i); break;
      }
    }
    if (track instanceof THREE.QuaternionKeyframeTrack) {
      for (let i = 0; i < track.values.length; i += 4) {
        const len = Math.hypot(track.values[i], track.values[i + 1],
                               track.values[i + 2], track.values[i + 3]);
        if (Math.abs(len - 1) > 1e-4) {
          problems.push(track.name + ': unnormalized quaternion at key ' + i / 4);
          break;
        }
      }
    }
  }
  return { ok: problems.length === 0, problems };
}
export function soakMixer(mixer, root, frames = 240, dt = 1 / 60) {
  const problems = [];
  for (let f = 0; f < frames; f++) {
    mixer.update(dt);
    root.updateMatrixWorld(true);            // corrected contract: before traversal
    root.traverse((o) => {
      if (o.matrixWorld.elements.some((e) => !Number.isFinite(e))) {
        problems.push('non-finite matrix: ' + (o.name || o.uuid) + ' @ ' + f);
      }
    });
    if (problems.length) break;
  }
  return { ok: problems.length === 0, problems };
}
````

### 6.4  E. Edge cases

• LoopOnce without clampWhenFinished = true snaps the object back to the bind pose when the action stops

(02 p. 34 / att. 17).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 16 -->

#### Original Guide Page 22

• Track times must be strictly increasing and finite - AnimationMixer does not enforce it; validateClip does

(02 p. 34 / att. 17).

• Fades are stateful: a crossfade interrupted by a seek needs the C3 reset/replay policy, not mixer.setTime

alone (01 p. 54 / att. 4).

• Additive layers must have pose deltas bounded (AT-A5: max vertex displacement below a scene budget) and

disabling the layer must restore the base pose exactly.

• Retargeting between rigs uses SkeletonUtils.retarget / retargetClip with name-mapped bones \[6\]; bind poses

must match in scale (metres) or the retarget stretches limbs.

### 6.5  F. Extraction

Signature: buildClip(name, spec) with morph keys expanded to indexed influence tracks. Rules: one-shot = LoopOnce + clampWhenFinished; cadence mismatch = crossFadeTo warp; breathing = makeClipAdditive; validate every clip before mixer use; soak the mixer with updateMatrixWorld between update and traversal. Sources: \[1\], \[3\], 02 pp. 31-35, 55-57 (att. 16-20, 26-28).
