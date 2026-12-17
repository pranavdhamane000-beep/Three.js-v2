[Package index](index-human-19-21.md) · [Motion interface](interface-human-19-21.md)

# Integrating construction, motion and skinning

**Where to find the revisions**

| Correction | Read |
| --- | --- |
| Version mapping and left/right conventions | [Rig conversion](construction-integration.md) and the [shared interface](interface-human-19-21.md) |
| Forward kinematics and soft reach | [19.1](19-full-body-ik/kinematic-chain.md) and [19.2](19-full-body-ik/limb-solvers.md) |
| Current-error updates and projected priorities | [19.3](19-full-body-ik/jacobian-solvers.md) and [19.4](19-full-body-ik/multi-effector-ik.md) |
| Contact handoff, balance and torso reach | [19.5](19-full-body-ik/contacts.md), [19.6](19-full-body-ik/balance-control.md) and [19.7](19-full-body-ik/solver-study.md) |
| Segment inertia and per-foot impulse | [20.1](20-biomechanics/segment-mechanics.md) and [20.2](20-biomechanics/forces-and-weight.md) |
| Curve endpoints, seeded variation and recovery | [20.4](20-biomechanics/trajectory-design.md), [20.5](20-biomechanics/movement-quality.md) and [20.6](20-biomechanics/dynamic-recovery.md) |
| Stance duration, foot articulation and stair geometry | [21.1](21-locomotion/gait-and-phase.md), [21.3](21-locomotion/foot-roll-and-lock.md) and [21.4](21-locomotion/terrain-and-stairs.md) |
| Sampling and timed route | [21.8](21-locomotion/deterministic-evaluation.md) and [21.9](21-locomotion/locomotion-study.md) |

## Revision scope

This edition revises the educational text and listings. The central example is kinematic. Its diagnostics are calculated for a pose when used, never pre-certified. No animation, benchmark, solver result or publication audit is claimed. The analytic model omits soft-tissue deformation, inverse dynamics, general collision response and clinical joint envelopes. Treat footprint placement, recovery budgets and style curves as controls. A failure to reach is useful output.

## Importing legacy construction data

Read the [v1 field mapping and interchange rules](construction-integration.md) before using an earlier skeleton. Use the [construction interface](interface-human-14-18.md) to pass bind data and the solved pose between stages.

## Example builder

Treat the two JSON blocks in [§5](interface-human-19-21.md) as data, one at a time. The following module expands **only the two example conventions** and other bodies with the same topology. Do not run it over a rig with measured bind axes. World Z is forward. Hinge axes lie along local X. The foot carries the ball, the toe carries its tip. Freezing a zero-range joint is a deliberate restriction of this teaching model.

```js
// rig.js
export function makeSpec(input) {
  const m = input.measurements, I = [0,0,0,1], h = Math.SQRT1_2;
  const hip = m.thighM + m.shankM + m.ankleToSoleM;
  const shoulder = m.shoulderHeightM, chest = hip + .30;
  const ball = m.footLengthM * m.ballFractionOfFoot - m.heelBackM;
  const joints = [], markers = {};
  // Intervals in pitch (X), roll (Z), twist (Y) order.
  function joint(id,parent,t,q=I,limits=[0,0,0,0,0,0]) {
    joints.push({id,parent,restTranslation:t,restQuaternion:[...q],
      translational:id==='root'||id==='pelvis',
      limitsRad:limits.map(x=>x*Math.PI/180)});
  }
  joint('root',null,[0,0,0]);
  joint('pelvis','root',[0,hip,0],I,[-30,30,-20,20,-40,40]);
  joint('spine','pelvis',[0,.12,0],I,[-30,60,-30,30,-35,35]);
  joint('chest','spine',[0,.18,0],I,[-25,45,-25,25,-30,30]);
  joint('neck','chest',[0,shoulder+.02275-chest,0],I,[-45,45,-40,40,-75,75]);
  joint('head','neck',[0,m.neckLengthM,0]);
  for (const side of ['L','R']) {
    const s = side==='L'?1:-1, id = x=>x+'.'+side;
    const lateral = [0,0,-s*h,h], down = [0,0,1,0];
    joint(id('clavicle'),'chest',[s*.035,shoulder-chest,0],lateral);
    joint(id('upperArm'),id('clavicle'),[0,m.shoulderHalfWidthM-.035,0],
          lateral,[-60,185,...(s===1?[-15,175]:[-175,15]),-95,95]);
    joint(id('forearm'),id('upperArm'),[0,m.upperArmM,0],I,[0,150,0,0,-90,90]);
    joint(id('hand'),id('forearm'),[0,m.forearmM,0],I,[-70,80,-25,25,-45,45]);
    joint(id('thigh'),'pelvis',[s*m.hipHalfWidthM,0,0],down,
          [-25,125,...(s===1?[-25,60]:[-60,25]),-50,50]);
    joint(id('shin'),id('thigh'),[0,m.thighM,0],I,[-155,0,0,0,0,0]);
    joint(id('foot'),id('shin'),[0,m.shankM,0],[h,0,0,h],[-55,25,-25,25,-25,25]);
    joint(id('toe'),id('foot'),[0,ball,-m.ankleToSoleM],I,[-60,55,0,0,0,0]);
    markers[id('heel')] = {joint:id('foot'),offset:[0,-m.heelBackM,-m.ankleToSoleM]};
    markers[id('ball')] = {joint:id('foot'),offset:[0,ball,-m.ankleToSoleM]};
    markers[id('toe')] = {joint:id('toe'),offset:[0,m.footLengthM-m.heelBackM-ball,0]};
    markers[id('palm')] = {joint:id('hand'),offset:[0,m.handLengthM*m.palmCenterFractionOfHand,0],
                            normal:[s,0,0]};
  }
  return {...input,specVersion:'2.0.0',units:{...input.units,time:'s'},joints,markers,
    landmarks:{...input.landmarks,hipJointHeightM:hip,legLengthHipToAnkleM:hip-m.ankleToSoleM,
      reachToPalmCenterM:m.upperArmM+m.forearmM+m.handLengthM*m.palmCenterFractionOfHand}};
}
```

The chest spacing and neck offset are design choices. For markedly different torsos derive them from measured landmarks. The trajectory root is external to the interval clamp. The locked example clavicles and head are carried by their parents.

## Listing map and limits

Use the module names in the fenced listings as sibling ES modules with three@0.187.0. No runtime library is bundled. Read [19.1](19-full-body-ik/kinematic-chain.md), [19.2](19-full-body-ik/limb-solvers.md) and [21.8](21-locomotion/deterministic-evaluation.md) for the leg route. [21.9](21-locomotion/locomotion-study.md) constructs the input. [19.4](19-full-body-ik/multi-effector-ik.md) is a separate differential method for additional tasks. [19.7](19-full-body-ik/solver-study.md) illustrates the reach decision. [20.7](20-biomechanics/biomechanics-study.md) is the comparison of timings, not a force simulation. Local examples elsewhere illustrate alternatives, not additional writers for the same channels.
