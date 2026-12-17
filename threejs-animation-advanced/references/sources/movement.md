# 3D movement and contact — practical implementation guide

**Revision 2 · Companion to the generalized procedural Three.js framework**

## 0. Scope, authority and status

This replaces the short `3d-movement.md` source reference, not the existing rig code. It combines the original shot/rig instructions with a source-level review of the skill's packaged movement system and a tested, optional set of movement helpers. Its purpose is to make authored movement **believable, contact-aware, frame-seekable and reusable** without external models, motion-capture assets or object-specific motion engines.

Use the three primary guides for their respective responsibilities: `Generalized-Procedural-3D-Framework-Research-Guide-Deduplicated.pdf` (architecture, especially chapter 16), `Threejs-Skill-Supplementary-Implementation-Guide-Deduplicated.pdf` (technical algorithms), and `Advanced-Visual-Quality-and-GPU-Rendering-Guide-Revised.pdf` (rendering). This document supplies the staging and practical movement recipes, not a competing skeletal or physics architecture. Their corrected shared timeline, mesh, resource and validation contracts govern integration. Use the actual installed Three.js API, not assumptions about a future version.

| Status label | Meaning |
|---|---|
| Existing | Confirmed in the supplied skill ZIP (`threejs-toon-animation rzip.zip`) |
| Tested reference | New optional JS helpers tested in Node against the bundled Three.js r160 and `human-motion.mjs` |
| Extension | Proposed design or recipe requiring integration and further tests; not already provided by the rig |

**Do not replace working movement with untested code.** The existing skill ZIP is unchanged. The optional helpers are a reference implementation; they do not implement a complete automatic locomotion controller, a full-body dynamics solver, skinned character generator or collision engine. The original workspace motion-test file and comparison videos are referenced by the source document but are not present in the supplied ZIP. The packaged browser checker was inspected, not executed here.

## 1. Start with the motion brief

Before building an animation, specify these five things:

1. **Intent and timing:** What moves, why, and when? Use a sequence of anticipation, movement, contact, response and recovery where appropriate. Give each beat an integer frame interval `[start, end)`; the final endpoint can be sampled separately for QA.
2. **Trajectory:** Author the root or carrier path, orientation, acceleration, and any moving support or prop. Record length units and scale. An animation loop has periodic pose *and* consistent contact/root displacement, not merely matching keyframes.
3. **Contacts:** Identify which endpoint must remain fixed relative to which surface, when it attaches and detaches, and what local anchor and orientation it uses.
4. **Reach and balance:** Confirm the planned pose is feasible for the actual rig proportions. Stage the body first; do not stretch limbs or silently slide a planted endpoint to solve an impossible shot.
5. **Look and review:** Pose readable silhouettes, preserve the intended camera, check contact in close/side views, and review at playback speed. A numeric pass establishes geometry/contact properties, not that movement looks natural.

The motion system should reuse mathematical trajectories, joints, constraints and layers for different humanoids, animals and articulated machines. Action-specific scene code describes timings, targets and the desired movement; it should not duplicate IK, interpolation or contact logic.

## 2. Existing rig — exact usage and limitations

### 2.1 Source inventory

Paths are relative to the extracted `threejs-toon-animation/` directory.

| File | Role |
|---|---|
| `assets/vendor/human-motion.mjs` | Analytic two-bone solver, foot-support sampling, walk/reach drivers and rigid-segment human rig |
| `assets/vendor/shot-motion.mjs` | Frame-based camera tracks, analytic spring offset and sway |
| `assets/examples/weather-station/scene.js` | Complete runnable example of walking, stationary foot plants, a moving grip and numeric contact probes |
| `references/movement.md` | Skill-level movement instructions (includes design ideas, not all implemented in JS) |
| `references/sources/3d-movement.md` | Original short movement source guide |
| `scripts/contact-check.cjs` | Browser-based numeric regression checker |
| `scripts/render.cjs` | Existing offline frame capture pipeline |

The packaged module exports `smoothStep`, `solveTwoBone`, `sampleFoot`, `walkPose`, `reachWeight`, and `createHumanRig`. It currently drives independent rigid segment meshes, not `SkinnedMesh` bones. The `head` is a child of the torso; the torso, upper/lower limbs and endpoint meshes are children of `root`. Upper and lower segments are centered, one unit long along local Y before scaling. Bind `side: -1` for left and `side: 1` for right.

```js
import { createHumanRig, sampleFoot, walkPose, reachWeight }
  from './human-motion.mjs';

const rig = createHumanRig(THREE, { root, torso, head, arms, legs, profile });
// legs: [{ side:-1, upper, lower, foot }, { side:1, ... }]
// arms: [{ side:-1, upper, lower, hand }, { side:1, ... }]
```

Example profile from the packaged weather-station scene (lengths in scene units, approximately metres in that scene):

```js
const profile = {
  forward: new THREE.Vector3(0,0,-1), lateral: new THREE.Vector3(1,0,0),
  hipHeight: .77, hipWidth: .105, shoulderHeight: .39, shoulderWidth: .18,
  footWidth: .11, ankleHeight: .075, thighLength: .39, shinLength: .38,
  upperArmLength: .31, forearmLength: .29,
  shoeOffset: new THREE.Vector3(0,-.02,-.055),
  armForward: .03, armDrop: .53, stride: .46, liftHeight: .095,
};
```

Use an orthonormal forward/lateral basis in the local XZ plane and local +Y as up. Keep the root and its parents rigid with unit scale when using the current rig and physical-distance thresholds; use profile dimensions to change character size. Nonuniform scale/shear invalidates several distance and rotation assumptions. Width fields are offsets from the centerline (half-widths), not full body widths. `shoulderHeight` is relative to the torso origin at the pelvis, not world height. `shoeOffset` is a root-local visual offset from the solved ankle, not a foot-oriented sole offset.

### 2.2 Exact coordinate and argument contracts

| Input/output | Space and behavior |
|---|---|
| `root.position`, `root.quaternion` | Parent-local, staged by caller for the requested time |
| `footTargets.left/right` | World-space ankle points; converted inside `pose` |
| `handTargets.left/right` | **Root-local** free hand targets, not world space |
| `reach.point` | Local point on `reach.object`; converted to world then root-local |
| `reach.weight` | 0..1 position blend; one optional reach object for one side |
| `pelvisY`, `torsoForward`, `pitch` | Root-local pelvis height, forward offset and pitch in radians |
| `walkPose(cycles, weight)` | Cycles, not seconds or radians; produces bob/lean and procedural phase |
| `rig.controls` | Live root-local joint positions and `legClamped`/`armClamped` flags; clone when recording |

`pose()` resets torso position and pitch and the gripping hand quaternion, but does not set foot orientation. Untracked legs use procedural swing, not guaranteed ground contact. `solveTwoBone()` preserves the segment lengths and reports clamping; the current rig fixes maximum bend at 2.75 radians for arms and legs. It does not expose per-axis joint limits, full-body balance, per-foot surface orientation or multiple simultaneous object grips. It assumes positive bone lengths; guard invalid profile data before invoking it. The new recipes below explicitly distinguish compatible staging from changes that need a rig adapter.

### 2.3 Original walking and reaching recipes — preserve

```js
// t is seconds sampled from the shot. The root path is staged by the scene.
const onTread = at => treadAt(at).localToWorld(new THREE.Vector3(.05, ankleHeight, .12));
const onFloor = () => new THREE.Vector3(1.2, floorY + ankleHeight, .12);
const right = sampleFoot(t, onTread,
  [{ lift: 1, land: 1.45, support: onFloor }], .13);
rig.pose({ walk: walkPose(t * 1.6, 1), footTargets: { right } });
```

Each support returns a **fresh** world-space ankle vector at the requested time; the moving support must be evaluated at that time, not at the last rendered frame. Stage both feet for load-bearing walking, otherwise the free procedural swing can slide. The `treadAt(at)` example is schematic: implement it as an isolated time sample or compute the tread matrix analytically, rather than corrupting the current scene by seeking it during the IK solve.

```js
const gripTiming = { start: 2, grasp: 2.4, release: 3.7, end: 4 };
rig.pose({ reach: {
  side: 'right', object: handle, point: new THREE.Vector3(0, 0, 0),
  weight: reachWeight(t, gripTiming),
} });
```

Stage the prop before `pose()` and update its world matrix. Use `start < grasp <= release < end` to avoid division by zero in the original weight helper. Blend toward the target during approach, hold weight 1 during the contact, then blend out. The current orientation blend follows the prop's quaternion; arbitrary palm alignment needs the bind-offset recipe in §8. Preserve walking and reach in the **same** `rig.pose()` call when combined; a second call with defaults overwrites the previous leg pose.

## 3. Deterministic frame evaluation and motion layers

Use one time source: `t = frame / fps`. The same requested frame must produce the same pose after sequential playback, backwards seeking, or a fresh scene setup. Do not integrate spring state, root velocity, gait or timers using elapsed wall-clock time inside the render function. Stateful physical motion is allowed only with fixed-step replay or a cached state at the requested tick. The shared timeline owns the evaluation order.

```js
function stage(frame) {
  const t = frame / fps;
  // 1. Sample support/prop animation and root trajectory; reset authored channels.
  poseEnvironmentAt(t);
  poseRootAt(t);
  root.updateWorldMatrix(true, false);
  // 2. Evaluate FK, action layers, contact targets and feasible pelvis height.
  // 3. Apply final IK once (existing rigid rig or a skeletal adapter).
  const result = stageCharacterAt(t); // see §6 for a concrete staging pattern
  // 4. Apply endpoint orientation (if supported), secondary pose, face and camera.
  // Do not overwrite locked channels or move the root after the solve.
  root.updateWorldMatrix(true, true);
  return { t, result };
}
```

Names in this staging skeleton are **scene callbacks**, not existing API exports. Keep `stage(frame)` independent of rendering. Render only after all animation, camera and world matrices are final. A character's root on a moving platform can be derived from platform-local root keys plus the sampled platform world matrix; apply support motion once, not both to root and to an already world-space target.

Use absolute mixer sampling per the primary guide (e.g. `mixer.timeScale = 1; mixer.setTime(t)`, reset actions and blend state deterministically when required). Do not set `timeScale=0` and then expect `setTime(t)` to advance clips. Use mixers or procedural drivers on distinct declared channels; determine a single owner of each bone transform per stage. For rigid hierarchies and skinned meshes alike, compose local joint transforms parent-first before world-space IK. Apply visual-only head movement after contact only if it cannot alter the solved chains.

## 4. Contact tracks: moving surfaces without sliding

### 4.1 General contact representation (extension contract)

The unified contact abstraction applies to a foot, hand, wheel/roller contact reference, articulated tool or any constrained endpoint. Rolling constraints need separate rolling/no-slip rules; do not incorrectly lock a rotating wheel's material point throughout the roll.

```js
// Runtime contact instance; persist generator IDs and numeric parameters,
// not arbitrary JS callbacks, in the framework's serialized scene data.
const contact = {
  endpointId: 'rightFoot', supportId: 'platform',
  anchorLocal: [0.05, 0.075, 0.12],
  orientationLocal: [0,0,0,1],  // quaternion xyzw, if orientation is constrained
  attachFrame: 36, detachFrame: 90,
  lockPosition: true, lockOrientation: true,
  priority: 100, tolerance: { position: .005, angleRad: .0873 },
};
```

A planted target is `p_world(t) = M_support(t) * p_local`, with a constant `p_local` during the hold. For a rigid support, `q_world(t) = q_support(t) * q_local`. A stationary floor is simply a support with an unchanging matrix. The IK adapter computes the target in root or parent space using the inverse transform appropriate to its solver. For a hard contact do not interpolate the anchor itself. An authored release changes the phase before moving the endpoint. Use explicit attachment IDs and states; do not infer attachment from foot height alone.

### 4.2 Swing trajectory with moving-support boundary velocities

Existing `sampleFoot` uses smoothStep interpolation plus `height*sin²(πu)`. This is adequate for many staged shots, but it has zero swing velocity at both endpoints. A moving support generally has nonzero velocity at release/landing, so that creates a velocity discontinuity.

The tested optional `sampleContact()` in Appendix A uses a cubic Hermite trajectory with endpoint positions `P0`, `P1`, velocities `V0`, `V1`, duration `D`, and normalized phase `u=(t-lift)/D`:

```text
P(u) = (2u³-3u²+1)P0 + (u³-2u²+u)D V0
     + (-2u³+3u²)P1 + (u³-u²)D V1
     + Y * H * 16u²(1-u)²
```

The lift term is zero with zero derivative at both ends, and reaches `H` at midphase. Velocity is continuous for smooth moving supports with accurate derivatives. Acceleration need not be continuous. The curve can overshoot in high-speed cases; sample the arc and check obstacle/ground clearance. A fast or curved support must be evaluated at the actual release and landing time, with an analytic velocity or a valid centered finite difference (support defined on both sides of the sample). At a support velocity discontinuity use an explicitly authored impact/release instead. Do not treat this trajectory as a collision solver.

```js
import { localAnchor, sampleContact, validateTrack } from './movement-helpers.mjs';
const tread = localAnchor('tread-7', new THREE.Vector3(.05, ankleHeight,.12),
  t => treadWorldMatrixAt(t)); // pure matrix evaluator, includes parents
const floor = { id:'floor', point: () => new THREE.Vector3(1.2,floorY+ankleHeight,.12),
  velocity: () => new THREE.Vector3() };
const steps = [{ lift:1, land:1.45, anchor:floor, height:.13 }];
validateTrack(tread,steps); // once during build
const sampled = sampleContact(tread,steps,t);
// sampled.position is world-space; sampled.phase is 'plant' or 'swing'.
// sampled.anchor identifies the current support during a plant.
```

No `THREE` dependency is imported by the helper; it uses the vector and matrix instances provided by the scene. It clones callbacks' output and does not modify the support object. Use the original `sampleFoot` when its behavior is sufficient; migrate one scene at a time rather than changing all motion trajectories globally.

## 5. Reach, IK and body placement

### 5.1 Analytic two-bone geometry and bend limits

For a two-segment chain with start `S`, target `T`, upper/lower lengths `a,b`, distance `d=|T-S|`, unit axis `e=(T-S)/d`, and unit bend direction `p` perpendicular to `e`:

```text
x = (a²-b²+d²)/(2d)
h = sqrt(max(0,a²-x²))
joint = S + x e + h p
end   = S + d e
bend  = acos(clamp((d²-a²-b²)/(2ab), -1, 1))
```

Bend is zero when the limb is straight. Reach with a bend interval `[βmin, βmax]` is bounded by `dmin = sqrt(a²+b²+2ab cos βmax)`, `dmax = sqrt(a²+b²+2ab cos βmin)`. Validate positive lengths and `0 <= βmin < βmax <= π`; keep a small relative margin from the straight singularity. The existing solver uses this geometry, clamps distance and projects the supplied pole onto the normal plane of the target axis. If the pole and axis align, it chooses the coordinate axis least aligned with the target as a deterministic fallback. This fallback can still flip at the boundary between choices, so use a well-conditioned authored pole or a baked reference plane through singular poses. Never rely on the previous displayed frame to choose a plane in a seekable pipeline.

The existing rig does not enforce twist, hip/shoulder cones or hinge axes. For a hinge, constrain the bend plane to the bind-space hinge plane; for a ball joint, decompose parent-local rotation into swing and twist, clamp the allowed cone and twist interval, and re-evaluate endpoint residual. Do not call an unconstrained IK solve after final joint-limit enforcement and thereby undo the limit. Use a constrained solver/iteration for true hard limits; report infeasible targets. Longer chains should reuse the architecture guide's CCD/FABRIK or an appropriate constrained chain implementation, not a separate solver for every body type. FABRIK preserves segment distances but does not enforce limits by itself; apply local limits during the forward/backward iterations and check residual, max iterations and convergence.

### 5.2 Feasible pelvis height for both legs (tested helper)

Avoid foot slide by adjusting the pelvis *before* IK. Given root-local ankle `A`, hip offset `O` relative to pelvis and horizontal distance `r = hypot(A.x-O.x, A.z-O.z)`, the positive vertical distance between hip and ankle must fit the reachable length interval. With pelvis above the ankle:

```text
lo = A.y - O.y + sqrt(max(0,dmin²-r²))
hi = A.y - O.y + sqrt(max(0,dmax²-r²))
```

If `r>dmax`, no vertical adjustment can help. Intersect all legs' `[lo,hi]`, then choose the desired height clamped to that intersection. Include a small margin. If the intersection is empty, adjust the root path, stride, anchors or timing; do not silently break a hard contact. This formula is a limited one-dimensional feasibility solve, not full-body balance or slope-aware hip rotation. It assumes root-local vertical offsets and pelvis above the ankles. Optional `pelvisHeight()` returns `{ok,height,interval}` or an explicit reason; it works with the existing `rig.pose({pelvisY})` argument. The current rig uses `maxBend=2.75`; do not request limits inconsistent with the underlying solver. Clamp all corrections to artistic and biomechanical ranges, and review transition continuity if the active bound changes.

For hands, use the same reach check at the shoulder against the desired world grip converted to the chain space. Move the root/torso or release the grip if unreachable. Do not accept `clamped=true` for a required contact, even if the rendered hand appears close.

## 6. Root motion, locomotion and weight transfer

### 6.1 Plan stride from distance, not a clock

For planar path `R(t)`, let `s(t)` be accumulated horizontal arc length. A same-foot stride length `L` gives gait cycles `s(t)/L`, step length approximately `L/2` for symmetric biped walking. A stationary root therefore stops advancing the distance phase. The approximate cycle frequency is `speed/L`. Use a fixed baked sampling grid (`distanceTable()` / `distanceAt()` in Appendix A) for curved paths, or an exact analytic path length where available. For curved paths, choose a local tangent from the planned path, stage heading separately, and plant each foot using the future stance center transformed by that heading. Freeze the anchor at touchdown, not every frame. Turning in place has zero translation, so it requires an authored turn phase and contact schedule rather than this distance phase alone.

A simple alternating gait uses phase offsets 0 and 0.5 for left/right; walking stance occupies roughly 55–70% of a cycle as an initial artistic choice, while running can introduce an aerial phase. These are tuning ranges, not universal gait requirements. Explicit contact events govern the legs, not the decorative bob phase. Shorten strides on sharp turns or at low speed. Start with weight shifted toward the supporting leg before lifting the other, and end on a planted stance with a deceleration and settle. Ensure the final step lands where the final root position permits both feet to rest. Avoid spinning a locked foot with a turning root.

### 6.2 Complete compatible staging example (tested numerical pattern)

This example assumes a unit-scale Y-up rig with the `profile` axes from §2, a flat floor at world Y=0 and no support motion. The test uses hip height `.68`, other leg lengths `.39/.38`, and a 0.8-unit path over three seconds. The helper clips a requested pelvis height to a feasible interval. Build the tracks once; sample them for every frame. The example is a small authored walk, not an automatic terrain/path planner.

```js
import { smoother, distanceTable, distanceAt, validateTrack, sampleContact, pelvisHeight }
  from './movement-helpers.mjs';
const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const path = t => V(0,0,-.8*smoother(t/3));
const pathDistances = distanceTable(path,0,4,240);
function makeTrack(side) {
  const fixedAt = (t,id) => {
    const p = path(t).add(V(side*profile.footWidth,profile.ankleHeight,0));
    return {id,point:()=>p.clone(),velocity:()=>V()};
  };
  const initial = fixedAt(0,`initial${side}`);
  const lands = side<0 ? [.95,1.95,2.95] : [.45,1.45,2.45,3.45];
  const steps = lands.map((land,i)=>({lift:land-.36,land,
    anchor:fixedAt(Math.min(3,land+.22),`${side}:${i}`),height:.07}));
  validateTrack(initial,steps);
  return {initial,steps};
}
const tracks = {left:makeTrack(-1),right:makeTrack(1)};
function stageWalk(frame) {
  const t=frame/30;
  root.position.copy(path(t)); root.quaternion.identity();
  root.updateWorldMatrix(true,false);
  const samples = Object.fromEntries(Object.entries(tracks).map(([k,v])=>
    [k,sampleContact(v.initial,v.steps,t)]));
  const footTargets=Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,v.position]));
  const weight=smoother(t/.4)*(1-smoother((t-2.8)/.65));
  const walk=walkPose(distanceAt(pathDistances,t)/profile.stride,weight);
  const legsForHeight=[-1,1].map(side=>({
    ankle:root.worldToLocal(footTargets[side<0?'left':'right'].clone()),
    hipOffset:profile.lateral.clone().multiplyScalar(side*profile.hipWidth),
    upper:profile.thighLength,lower:profile.shinLength,
  }));
  const h=pelvisHeight(profile.hipHeight+walk.bob,legsForHeight);
  if(!h.ok)throw Error(`Infeasible pose at frame ${frame}: ${h.reason}`);
  const controls=rig.pose({walk,pelvisY:h.height,footTargets});
  root.updateWorldMatrix(true,true);
  return {t,samples,controls};
}
```

The accompanying test evaluated this pattern at every frame 0–120, verified both ankle targets, fixed segment lengths and absence of leg clamping. This is a numerical result, not a rendered visual-quality approval. Change stride and step timings together for a different path length, character size or pace. For running, generate appropriate swing heights, contact/aerial intervals, stronger acceleration and landing absorption; do not just increase the playback rate of a slow walking pose. For a step-up, choose a new support anchor at the correct height, add enough swing clearance, and recheck pelvis feasibility through the transition.

### 6.3 Balance and weight transfer (tested diagnostic, extension for control)

Estimate the center of mass `C = sum(m_i * c_i) / sum(m_i)` from configurable segment masses and centers transformed into world space. Use authored approximate masses for stylized characters; uniform mass per mesh or mesh vertex count is not a reliable mass model. For static level-ground support, project C and the actual supporting sole contact patches into XZ, form their convex hull and compute signed distance to its boundary. The `supportMargin()` helper gives a positive margin inside, negative outside, zero on an edge, and distinguishes point/line support and airborne state. For a slow weight shift, place the pelvis/torso so projected C moves toward the next supporting foot before the other lifts. Keep the center within a reasonable support margin for static poses; do not blindly move the root if it invalidates foot/hand reach.

This is a **quasi-static diagnostic**, not a dynamic balance controller: running, falling, jumping, steep terrain, acceleration, moving supports and hand-supported climbing need force/dynamics-aware treatment. The simple inverted-pendulum capture point `x_capture = x_com + v_com / sqrt(g/h)` (flat ground, constant COM height `h`, no angular momentum/contact complications) can inform an approximate next-step target, not guarantee stability. Use the shared physics/constraint layer for real dynamics. Do not require COM projection inside the support hull during aerial phases. If no support exists, model the root flight with the shared physics or an authored ballistic trajectory and plan landing, rather than fabricating a floor plant.

## 7. Uneven ground, foot orientation and collision clearance

**Extension:** implement a `querySupport(position, time)` adapter returning a support ID, hit point, normal, transform and valid contact patch. A heightfield can sample its procedural height and gradient; arbitrary terrain can use raycasting/BVH. Sample at intended touchdown, not merely at current ankle position. Reject back-facing/too-steep hits or narrow ledges according to the rig's allowed slope and actual sole size. For a box/step, test toe/heel and side support samples; a single ankle ray cannot detect overhang or edge clipping. A moving surface anchor is captured in its local space after evaluating its transform at touchdown. Use multiple trajectory clearance samples (or swept volume) to reject a foot swing penetrating steps or adjacent props. If a collision cannot be resolved while satisfying a hard contact, restage or change the event schedule.

A robust orientation aligns local +Y to the surface normal and projects the desired heading onto the tangent plane. The tested `contactOrientation(THREE, normal, heading)` forms a right-handed basis `x=y×z`, `y=normal`, `z=projectedHeading`, with a deterministic fallback when the heading is parallel to the normal. For a model using another forward/up convention, multiply by a fixed bind correction. Freeze the support-local orientation during a plant; slerp from/to that orientation during swing, preserving the authored toe-off/heel-strike. For parent rotation `q_parent`, set `q_local = inverse(q_parent) * q_world`. The actual foot mesh should satisfy `ankleWorld = footOriginWorld + rotate(q_world, ankleOffsetLocal)`. Equivalently, derive origin by subtracting the rotated offset from the ankle target. Do not add a root-space shoe offset and then rotate it as if it were a foot-local offset. The current rigid rig only sets foot positions; add a foot orientation/offset adapter after the solve or extend the rig contract with explicit foot bind transforms. Reset the foot quaternion every evaluation. The helper itself is tested; this complete foot mesh adapter remains an integration task.

For arbitrary motion, model conservative colliders (limb capsules, torso sphere/box, foot sole box) and test likely nearby obstacles using the geometry/physics query layer. Check a sweep between samples for fast motion; an endpoint-only test can miss tunneling. Do not feed uncontrolled collision impulses into a deterministic authored IK pose. Solve collision avoidance in the plan, then recompute contacts; for actual dynamic collisions, use fixed-step physics and replay. Specify collision masks (e.g. the two adjacent bones sharing a joint are expected to touch). Do not let a generic penetration test reject intentional grip/sole contacts; test their allowed surface alignment and depth separately.

## 8. Reaching, grip orientation and multiple contacts

Define a grip as a prop-local contact transform, not simply its center. Position the desired palm or tool mount using the contact transform, and derive the wrist/end-effector target from the bind offset. If `M_grip` is the desired world frame of the palm contact and `M_wristToPalm` maps palm-local coordinates into wrist-local coordinates, then `M_wristWorld = M_grip * inverse(M_wristToPalm)` for rigid transforms. Decompose into desired wrist position and quaternion, convert to the rig parent-local space, solve reach and blend orientation with quaternion slerp in the correct local space. Keep hard holds at full weight. Position and angular residuals must both pass; a correct wrist point can still have a visibly twisted hand.

For two-handed props, designate exactly one owner of the prop trajectory: either the scene/physics owns it and both hands follow, or a primary hand drives it with a fixed bind transform and the secondary hand follows the resulting prop. Never solve each hand as an independent prop driver. The existing rig accepts one `reach` at a time; simultaneous position targets can be supplied through `handTargets` in root space, but simultaneous orientation locking requires a new adapter. If multiple contacts are inconsistent, use an explicit priority policy (e.g. stance support before optional reach), solve body placement or release the lower-priority contact. Do not average two incompatible world target positions and call both contacts satisfied.

**Generalized constraint loop design:** sample all desired targets; choose body/root correction within limits; solve higher priority chains; solve lower priority chains without changing locked channels; measure all residuals; repeat with a bounded iteration count if body placement changes. Return `{converged, residuals, clamped, conflicts}`. A sequential pass is not a guarantee of global convergence. For a complex closed-chain mechanism, use an appropriate constraint solver; apply FK after constraints and verify every loop closure. This is a proposed integration contract, not a tested multi-contact solver.

## 9. Transitions, natural movement and secondary motion

### 9.1 Motion transitions

Use phase events and absolute-time blend weights, not switches in pose. Cubic smoothstep `3u²-2u³` gives zero first derivative at the endpoints; quintic smootherstep `6u⁵-15u⁴+10u³` also has zero second derivative there. Choose an interval appropriate to the action. Blend translation linearly or using authored cubic curves; blend unit quaternions by shortest-arc slerp (normalize and use consistent quaternion signs). Do not interpolate raw Euler angles across the ±π seam. For example:

```js
const w = smoother((t-transitionStart)/transitionDuration); // duration > 0
const localPos = poseA.position.clone().lerp(poseB.position,w);
const localQ = poseA.quaternion.clone().slerp(poseB.quaternion,w).normalize();
```

For additive joint rotations, record a reference pose `q_ref`, compute `delta = inverse(q_ref) * q_layer`, and compose `q_out = q_base * slerp(identity,delta,w)` in the declared local frame. Layer order matters. Blend movement phases using contact correspondence, not simply time-normalized clip blends that drag feet. During a shared plant, retain the anchor and solve IK *after* the FK blend. If clips disagree on the support, insert a transition step or release event. Retarget the root path and footfalls together; scaling playback speed alone changes physical velocity and acceleration. For idle to walk, anticipate and move weight to stance; for walk to idle, brake, complete a final step, then settle; for a turn, allow planted-foot rotation only as a deliberate pivot constraint or lift/replant. For a jump, separate push-off, flight, impact, recovery; for a reach, separate anticipation, approach, hold, release and recovery.

### 9.2 Motion quality beyond endpoint correctness

Use editable channel curves rather than unrelated oscillations. Pelvis follows the support and speed; torso inclines in the intended travel/force direction; shoulder and arm counter-swing follow locomotion phase; head and gaze often lead a turn; follow-through trails the main action. Add settle/overshoot where physically plausible. Use small amplitude and distance-dependent weights so idle poses do not jitter. The packaged `shot-motion.mjs` supplies analytic `springOffset(seconds,{amplitude,frequency,damping})` and `sway(seconds,{amplitude,frequency,phase})`; these are deterministic as functions of time and suitable for optional secondary offsets. The existing spring helper is a damped sinusoid starting at zero, not a general physical spring integrator. Avoid applying offsets to a locked endpoint or its ancestors after IK. If torso/head motion changes shoulder position, it must be sampled before the reach solve. Apply additive layers to noncontact joints or re-solve contacts afterward.

Viseme or facial morph schedules, blinking and gaze cues can be authored as timed data and sampled with a deterministic seed where randomness is needed. Keep them optional for distant characters. Preserve the existing morph/skeletal system from the primary guides instead of inventing a second face-animation framework.

## 10. Generalized rigs and retargeting (integration design)

Define an adapter for each representation, not an engine for each action:

```js
// Proposed contract, not a current export.
const rigDefinition = {
  id: 'rig-v1', unit: 'm',
  joints: [/* {id,parentId,bindLocal,limits,semanticRole} */],
  chains: [/* {id,jointIds,endpointId,poleLocal,solver,limits} */],
  endpoints: [/* {id,jointId,bindOffset,positionWeight,orientationWeight} */],
  // optional mesh skin/morph bindings, collision proxies, mass properties
};
// A rig adapter maps solved joint transforms to rigid segments or bones.
```

Use parent-local bind transforms and semantic joint IDs. A rigid segment adapter can use the existing centered-Y convention. For a skeletal mesh, apply parent-local bone rotations derived from solved world joint directions and authored bind axes, update hierarchy matrices, and let the existing skinning system deform geometry. Do not assign world quaternions directly to nested bones. Preserve bind-pose transforms, bone inverses, skin indices/weights, and mesh-local versus skeleton-world coordinate conventions per the primary guide. For joints with twist ambiguity use a bind-frame correction and stable pole. The same endpoint targets/constraints should be usable by either adapter; a skinned mesh and a rigid limb may need different bind offsets.

For retargeting, map semantic joints rather than numeric indices; preserve local rotation deltas relative to each rig's bind pose (`q_target = q_targetBind * q_mappedDelta`, where the delta is transformed between source and target joint bases). Recalculate segment lengths, pole axes, foot widths, rest heights and endpoint offsets. Scale unconstrained root translation or authored stride by a meaningful leg-length ratio as a starting point, but keep real world support and grip targets fixed. Then solve contacts with target rig limits and inspect residuals. Do not scale a stair height because a character is shorter; change the step plan or use another action. For different limb topology, map only meaningful channels and generate a new contact plan. A quadruped, hexapod or articulated mechanism has different chain layout and contact schedules but can share trajectory, anchor, chain, validation and adapter primitives.

## 11. Numeric and visual acceptance

### 11.1 Keep the existing browser checker

From the extracted skill root, with the existing renderer dependencies installed:

```sh
node scripts/contact-check.cjs --scene assets/examples/weather-station --frames 0-120 --fps 30 --report contact.json
```

The exact frame range should match the scene duration being reviewed. `--scene` points to the folder containing the scene's HTML entry point. The current checker expects `window.contactProbe(frame)` with `{frame,t,plantedY,feet:{left,right},grip:{weight,target,hand},limbs:[{name,length,expected}],clamped,ndc}`. Return plain numeric vectors and update world matrices (including camera) before projecting. Use `stage(frame)` without rendering to keep numeric checks inexpensive. `ndc` visible x/y range is [-1,1]; extend framing checks to z/behind-camera and bounds where needed. The checker exits nonzero for hard failures; quote its actual output and exit status. No visual claims based on numeric-only results.

Existing default thresholds in the inspected checker: stationary floor slip 0.02 world units/s, grip error 0.005 units at weight >=.999, limb stretch 0.0001 units, and planted height epsilon 0.000001 units. It counts solver clamps as failures and framing as a warning. These are scene-scale-specific and must be converted for other units. It checks consecutive sampled frames on a common flat `plantedY`, so it cannot distinguish a correct moving platform plant from world-space drift and may miss a planted foot at the wrong elevation. It also has no explicit surface/phase ID. Preserve it as a regression check for the original flat-floor case, and add the support-relative checks below rather than using it unchanged for every motion type.

### 11.2 Support-aware checker contract (new)

For each required contact record `{endpointId,supportId,phase,anchorId,weight,anchorLocal,supportWorldMatrix,actualWorld,desiredOrientation?,actualOrientation?}` at each integer frame. Clone live rig control vectors before returning. For a rigid support:

```js
const { residual, worldError } = contactError(actualWorld,anchorLocal,supportWorldMatrix);
// residual = inverse(supportWorldMatrix)*actualWorld - anchorLocal
// Compare only consecutive plant frames with the same endpoint/anchor/support.
const slip = residual.clone().sub(previousResidual).length() / dt;
const angle = 2*Math.acos(Math.min(1,Math.abs(qActual.dot(qDesired))));
```

Use normalized quaternions for the angular formula. `dt` comes from the actual sample time difference; do not report a velocity across a skipped sample or across a release. Residual slip measures drift relative to the support; also check absolute position error because a constant but wrong residual gives zero slip. Check the solved joint endpoint and the visual contact patch with its bind offset; the ankle may be correct while the shoe floats. For rolling/allowed tangential sliding, use the appropriate residual component and constraint semantics rather than a hard anchor test. `contactError()` is tested; integrating this richer probe into `contact-check.cjs` is still required. Use a separate new checker/profile until existing tests pass unchanged.

| Gate | Suggested starting criterion / required behavior |
|---|---|
| Finite state | All positions, matrices, quaternions, times and weights finite; quaternion norm near one; invalid profile/track rejected |
| Limb length | Relative length error <= 1e-4 for nonzero segment length (or scene-scale absolute tolerance); no unintended scale changes |
| Reach | No unexplained clamp on hard contacts; report requested distance, allowed interval, endpoint ID and frame |
| Hard-contact error | <= 0.005 m for typical human-scale grip/ankle in an illustrative metre-scale scene; tighten for close-up |
| Support-relative slip | <= 0.02 m/s on consecutive full-weight planted frames of the same anchor (initial regression value) |
| Orientation | <= 5° for rigid grip/sole holds as a starting tolerance; adapt to model/detail |
| Joint limits | Parent-local hinge/cone/twist limits respected; zero violations in constrained profile |
| Clearance | No unexpected sole/limb penetration; account for intended contact thickness and sweep checks |
| Continuity | Examine position, velocity and acceleration around starts, stops, phase changes; compare against authored bounds, not a universal speed threshold |
| Static support | COM margin acceptable for intended static poses; dynamic/airborne poses evaluated separately |
| Frame seek | Repeated and shuffled frames agree within CPU numerical tolerance; cached physics replay explicitly tested |
| Visual | Contact gaps, sliding, bend direction, weight shifts, silhouette, secondary movement, clipping and timing reviewed from actual renders |

Test all frames, not just selected stills, for numeric gates. Use a separate high-rate sample set for very fast contacts and collision/continuity checks. Record actual max errors, affected frame ranges and sample count, not only pass/fail. Add deliberately failing fixtures (unreachable targets, zero step duration, overlapping events, singular support matrix, wrong anchor and swapped joint limits). A physically impossible input should fail clearly rather than generate plausible-looking broken motion.

### 11.3 Original shot regressions — preserve original cameras and frame IDs

Both original scenes use 30 fps. The original 1080×1920 JPEGs are in each scene's `frames` directory (workspace source reference; not included in the supplied ZIP).

| Shot | Comparison range | Original camera |
|---|---|---|
| Escalator landing | Frames 246–305 (8.20–10.17 s), inspect 255, 270, 283, 298 | Existing landing camera tracks yellow tread at 38° FOV from 7.2 s until cut at 10.2 s |
| Cabin hatch | Frames 490–557 (16.33–18.57 s), inspect 498, 515, 535, 550 | Existing 40° hatch camera moves `[2.35,3.48,3.93]` to `[1.48,3.02,3.07]` over 14.7–19.45 s |

The original source reports before/after videos (original left, shared rig right) for escalator and cabin, and front/side grip stills for the cabin. Preserve them as visual regression references where available. It also reports a weather-station vignette staged with the public API and tuned shoulder height/contact points without changing the solver; the supplied ZIP contains the weather-station scene itself. The source's workspace command is `node --test Engine/human-motion.test.mjs`; the test file is not in the provided skill ZIP, so run it only in the original workspace if present. Do not replace this regression history with the new tests or claim those videos have been inspected in this revision.

Review each motion in the original camera, front and side views, and at playback speed. Inspect heel/toe contact, body weight, wrist orientation, elbows and knees, head direction, silhouette, camera framing and final pose. A visually clear anticipation and settle matter as much as mathematically smooth interpolation. Record the camera, frame, test report and what was actually observed.

## 12. Integration order and completion checklist

| Step | Work | Gate before proceeding |
|---|---|---|
| 1 | Keep existing rig, module names, scene entry points and frame capture. Baseline the weather-station and original workspace shots if available. | Original tests/checker and renders reproduced or unavailable status recorded |
| 2 | Add optional contact track, path distance, pelvis feasibility and support-relative diagnostic helpers. | Unit and shuffled-frame tests; no regression of legacy `sampleFoot` |
| 3 | Convert selected authored walk/reach scenes to explicit contact schedules and feasible root staging. | Both feet and moving grips measured; visual comparison; no silent clamp |
| 4 | Add terrain/foot orientation and hand-bind adapters, multi-contact priorities and collision-aware planning. | Slope, rotating platform, two-hand grip, reach failure and blocked-step tests |
| 5 | Integrate shared timeline, FK layers, constrained chains and skin/bone adapters. | Two rigs with differing topology/proportions; contact preserved across blending and seek |
| 6 | Add dynamic movement where needed via shared simulation; bake/replay fixed ticks. | Replay and collision tests; no frame-rate dependence |
| 7 | Final skill integration: update `references/movement.md`, `SKILL.md` usage routing and examples, then remove superseded duplicate snippets. | Installed version, browser/renderer capture, visual QA and actual tests pass |

Do not implement all extensions as mandatory prerequisites for ordinary walking/reaching. Use the cleanest solver and rig method that passes all numerical and visual quality gates without sacrificing contact accuracy, silhouette, or visual polish. For each scene, author its intent, select an existing rig adapter, create support anchors, stage root motion, solve constraints, validate, render, and iterate. Only add a generalized primitive when the existing ones cannot express the desired movement. Preserve the documented pure-code asset policy and scene serialization requirements.

## Appendix A — Tested optional movement helpers

The following complete module is also supplied as `movement-helpers.mjs` in the optional reference package. Copy it beside `human-motion.mjs` when trialing these recipes. These helpers work with the supplied r160 objects and are independent of a GPU renderer. They do not modify the existing solver. Validate tracks once at construction; callbacks must be pure and return fresh or cloneable Three.js vectors. Inputs and outputs use the spaces documented above.

```js
// Reference helpers; use beside the existing human-motion.mjs, not instead of it.
const finite = v => Number.isFinite(v);
const vec = v => v && [v.x, v.y, v.z].every(finite);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const assert = (ok, message) => { if (!ok) throw new RangeError(message); };
export const smoother = x => { x = clamp(x, 0, 1); return x*x*x*(x*(6*x-15)+10); };

// Contact anchors return fresh WORLD vectors at any queried time.
// Optional velocity(t) returns world units/sec. The default estimates it.
function point(anchor, t) {
  const p = anchor.point(t);
  assert(vec(p), 'invalid anchor position');
  return p.clone();
}
function velocity(anchor, t, dt) {
  const v = anchor.velocity ? anchor.velocity(t) :
    point(anchor, t+dt).sub(point(anchor, t-dt)).multiplyScalar(0.5/dt);
  assert(vec(v), 'invalid anchor velocity');
  return v.clone();
}
export function validateTrack(initial, steps) {
  assert(typeof initial?.point === 'function', 'initial anchor required');
  let last = -Infinity;
  for (const s of steps) {
    assert(finite(s.lift) && finite(s.land) && s.lift >= last && s.land > s.lift,
      'steps must have positive duration and must not overlap');
    assert(typeof s.anchor?.point === 'function', 'landing anchor required');
    assert(finite(s.height) && s.height >= 0, 'invalid lift height');
    last = s.land;
  }
}
// Cubic Hermite swing matches position AND endpoint support velocity.
// Lift bump has zero first derivative at the endpoints. World Y is up.
export function sampleContact(initial, steps, t, dt=1e-4) {
  assert(finite(t) && finite(dt) && dt>0, 'invalid sampling time');
  let anchor = initial;
  for (const s of steps) {
    if (t < s.lift) break;
    if (t < s.land) {
      const D=s.land-s.lift, u=(t-s.lift)/D, u2=u*u, u3=u2*u;
      const p0=point(anchor,s.lift), p1=point(s.anchor,s.land);
      const v0=velocity(anchor,s.lift,dt), v1=velocity(s.anchor,s.land,dt);
      const p=p0.multiplyScalar(2*u3-3*u2+1)
        .addScaledVector(v0,(u3-2*u2+u)*D)
        .addScaledVector(p1,-2*u3+3*u2)
        .addScaledVector(v1,(u3-u2)*D);
      p.y += s.height*16*u2*(1-u)*(1-u);
      return { phase:'swing', weight:0, position:p, anchor:null };
    }
    anchor=s.anchor;
  }
  return {phase:'plant', weight:1, position:point(anchor,t), anchor};
}

// A support anchor is frozen in support-local space. matrixAt must be pure
// and include parents; no mutation of scene transforms during sampling.
export function localAnchor(id, localPoint, matrixAt) {
  const saved=localPoint.clone();
  return {id, point:t=>saved.clone().applyMatrix4(matrixAt(t))};
}

// Deterministic planar distance -> gait phase. Tables must use increasing
// times and nondecreasing cumulative distance. Author/bake once per path.
export function distanceTable(path, start, end, ticks) {
  assert(finite(start)&&finite(end)&&end>start&&Number.isInteger(ticks)&&ticks>0,
    'invalid path interval');
  let prev=path(start).clone(); assert(vec(prev), 'invalid root position');
  let distance=0; const table=[{t:start,distance:0}];
  for(let i=1;i<=ticks;i++) {
    const t=start+(end-start)*i/ticks, p=path(t).clone();
    assert(vec(p),'invalid root position');
    distance+=Math.hypot(p.x-prev.x,p.z-prev.z);
    table.push({t,distance}); prev=p;
  }
  return table;
}
export function distanceAt(table,t) {
  assert(finite(t)&&table.length>1,'invalid distance query');
  if(t<=table[0].t)return table[0].distance;
  if(t>=table.at(-1).t)return table.at(-1).distance;
  let lo=0,hi=table.length-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(table[m].t<=t)lo=m;else hi=m;}
  const a=table[lo],b=table[hi];
  return a.distance+(b.distance-a.distance)*(t-a.t)/(b.t-a.t);
}

// One-dimensional feasibility for a pelvis ABOVE the ankles. Coordinates
// are all root-local; hip offsets are relative to the pelvis. No rotation.
// Each leg has {ankle, hipOffset, upper, lower, minBend?, maxBend?}.
export function pelvisHeight(desired, legs, margin=1e-4) {
  assert(finite(desired)&&finite(margin)&&margin>0&&legs.length>0,'invalid pelvis request');
  let lo=-Infinity,hi=Infinity;
  for(const leg of legs){
    const {ankle:a,hipOffset:o,upper:A,lower:B,minBend=0,maxBend=2.75}=leg;
    assert(vec(a)&&vec(o)&&finite(A)&&finite(B)&&A>0&&B>0&&
      minBend>=0&&maxBend<=Math.PI&&minBend<maxBend,'invalid leg');
    const d2=b=>A*A+B*B+2*A*B*Math.cos(b);
    const minD=Math.sqrt(Math.max(0,d2(maxBend)))+margin;
    const maxD=Math.sqrt(Math.max(0,d2(minBend)))-margin;
    const r2=(a.x-o.x)**2+(a.z-o.z)**2;
    if(minD>maxD||r2>maxD*maxD) return {ok:false,reason:'horizontal reach or bend limits'};
    const base=a.y-o.y;
    lo=Math.max(lo,base+Math.sqrt(Math.max(0,minD*minD-r2)));
    hi=Math.min(hi,base+Math.sqrt(Math.max(0,maxD*maxD-r2)));
  }
  if(lo>hi)return {ok:false,reason:'no shared height',interval:[lo,hi]};
  return {ok:true,height:clamp(desired,lo,hi),interval:[lo,hi]};
}

// Construct an orientation for a model whose +Z is forward and +Y is up.
// Convert with a fixed bind correction for any other authored model axes.
export function contactOrientation(T, normal, heading) {
  assert(vec(normal)&&vec(heading)&&normal.lengthSq()>1e-12,'invalid contact normal');
  const y=normal.clone().normalize();
  let z=heading.clone().addScaledVector(y,-heading.dot(y));
  if(z.lengthSq()<1e-12){
    const axis=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)]
      .sort((a,b)=>Math.abs(a.dot(y))-Math.abs(b.dot(y)))[0];
    z=axis.addScaledVector(y,-axis.dot(y));
  }
  z.normalize(); const x=y.clone().cross(z).normalize();
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
}

// Compare actual endpoint in support-local coordinates, NOT world velocity.
// Rigid, unit-scale support assumed. Use world error if scaling is required.
export function contactError(actualWorld, anchorLocal, supportWorldMatrix) {
  assert(vec(actualWorld)&&vec(anchorLocal),'invalid contact sample');
  const det=supportWorldMatrix.determinant();
  assert(finite(det)&&Math.abs(det)>1e-10,'singular support transform');
  const local=actualWorld.clone().applyMatrix4(supportWorldMatrix.clone().invert());
  const expected=anchorLocal.clone().applyMatrix4(supportWorldMatrix);
  return {residual:local.sub(anchorLocal),worldError:actualWorld.distanceTo(expected)};
}

// Static balance diagnostic in world XZ. Input sole/contact polygon points
// should describe the actual support patches, not just ankle centers.
// Signed margin > 0 inside a nondegenerate hull; no support => null.
export function supportMargin(center, points) {
  assert(vec(center)&&points.every(vec),'invalid support geometry');
  if(!points.length)return {kind:'airborne',margin:null};
  const p=points.map(v=>[v.x,v.z]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const unique=p.filter((a,i)=>i===0||a[0]!==p[i-1][0]||a[1]!==p[i-1][1]);
  const c=[center.x,center.z], cross=(a,b,d)=>(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);
  const chain=arr=>{const h=[];for(const a of arr){while(h.length>1&&cross(h.at(-2),h.at(-1),a)<=0)h.pop();h.push(a);}return h;};
  const hull=unique.length===1?unique:[...chain(unique).slice(0,-1),...chain([...unique].reverse()).slice(0,-1)];
  const distance=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],d=dx*dx+dz*dz;
    const t=d?clamp(((c[0]-a[0])*dx+(c[1]-a[1])*dz)/d,0,1):0;
    return Math.hypot(c[0]-a[0]-t*dx,c[1]-a[1]-t*dz);};
  if(hull.length<3)return {kind:'degenerate',margin:-distance(hull[0],hull.at(-1)),hull};
  let inside=true,min=Infinity;
  for(let i=0;i<hull.length;i++){
    const a=hull[i],b=hull[(i+1)%hull.length];if(cross(a,b,c)<0)inside=false;
    min=Math.min(min,distance(a,b));
  }
  return {kind:'polygon',margin:inside?min:-min,hull};
}
```

## Appendix B — Reference tests and reproduction

The optional reference package contains `movement-helpers.mjs`, `movement-helpers.test.mjs`, `movement-test-results.txt` and `README.md`. The test imports `./three.mjs` and `./human-motion.mjs` (copy them from the original skill as described in the README, rather than fetching a new version). Run `node --test movement-helpers.test.mjs` in that folder. No browser, GPU, new package or external asset is required for these tests. In this review the actual modules were extracted unchanged from the supplied skill ZIP; the Node test runner returned exit status 0 (Node v22.16.0). All twelve tests passed:

| Test | Result |
|---|---|
| Existing two-bone solver: lengths, unreachable target, deterministic bend fallback | Pass |
| Existing moving-to-static `sampleFoot` support behavior | Pass |
| Track validation rejects zero-duration/overlapping steps | Pass |
| Hermite position and velocity match at moving/static contact boundaries | Pass |
| Contact sampling independent of seek order | Pass |
| Rotating/translating support: zero support-relative error; singular transform rejected | Pass |
| Gait distance phase stops with a stationary root | Pass |
| Pelvis height feasibility, incompatible reaches and two-leg clamp avoidance | Pass |
| Contact quaternion aligns slope normal and handles parallel heading | Pass |
| Original rig with two proportions and facing axes, fixed feet, moving grip and shuffled seeks | Pass |
| Static balance margin inside/outside/degenerate/airborne cases | Pass |
| Full flat-floor staged walk at all 121 frames, 0–120: targets, segment lengths and unclamped legs | Pass |

These results are numerical and limited to the stated fixture inputs. They are **not** proof of visual realism, general collision avoidance, constrained skeletal IK, dynamic balance, full-body multi-contact, r187 runtime compatibility or completion of the planned framework. Those remain implementation/acceptance tasks. The existing browser-based `contact-check.cjs` and original workspace visual regressions were not run as part of this revision. The new helpers have not been inserted into the actual skill ZIP.

### Source register

- Original user-provided `3d-movement.md`, including original shot ranges, motion API examples and workspace review history.
- Supplied `threejs-toon-animation rzip.zip`, inspected: `assets/vendor/human-motion.mjs`, `assets/vendor/shot-motion.mjs`, `assets/examples/weather-station/scene.js`, `references/movement.md`, `scripts/contact-check.cjs`, and `SKILL.md`. Three.js r160 extracted from `assets/vendor/three.module.js` used for tests.
- `threejs-procedural-architecture.md`, shared timeline, animation and physics principles. The two primary technical PDFs govern future integration and remain unchanged. The new mathematical recipes and test fixtures in this document are added engineering reference material, not claims that the original source already contained these implementations.
