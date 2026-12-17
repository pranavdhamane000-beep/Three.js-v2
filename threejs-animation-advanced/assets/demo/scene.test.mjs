import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ATTACH_FRAME, FRAME_COUNT, FOREARM_LENGTH, RELEASE_FRAME, UPPER_LENGTH, createAnimation,
} from './scene.mjs';

const TOLERANCE = 1e-9;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < TOLERANCE);
const pose = (sample) => [
  sample.phase, sample.clamped, ...sample.tipWorld, ...sample.elbow,
  ...sample.platformMatrix.elements,
];

test('each frame is reachable with fixed link lengths', (context) => {
  const animation = createAnimation();
  context.after(animation.dispose);
  for (let frame = 0; frame <= FRAME_COUNT; frame++) {
    const sample = animation.evaluateAtFrame(frame);
    assert.equal(sample.clamped, false, 'Unreachable frame ' + frame);
    near(sample.shoulder.distanceTo(sample.elbow), UPPER_LENGTH);
    near(sample.elbow.distanceTo(sample.tipWorld), FOREARM_LENGTH);
  }
});

test('the tip holds a fixed local anchor on the moving platform', (context) => {
  const animation = createAnimation();
  context.after(animation.dispose);
  const first = animation.evaluateAtFrame(ATTACH_FRAME);
  const last = animation.evaluateAtFrame(RELEASE_FRAME - 1);
  assert.ok(first.targetWorld.distanceTo(last.targetWorld) > 0.1);
  for (let frame = ATTACH_FRAME; frame < RELEASE_FRAME; frame++) {
    const sample = animation.evaluateAtFrame(frame);
    const local = sample.tipWorld.clone().applyMatrix4(sample.platformMatrix.clone().invert());
    assert.equal(sample.phase, 'Contact');
    near(local.distanceTo(sample.anchorLocal), 0);
  }
  assert.equal(animation.evaluateAtFrame(ATTACH_FRAME - 1).phase, 'Approach');
  assert.equal(animation.evaluateAtFrame(RELEASE_FRAME).phase, 'Release');
});

test('shuffled seeks and the loop seam reproduce the same poses', (context) => {
  const animation = createAnimation();
  context.after(animation.dispose);
  const chronological = Array.from({ length: FRAME_COUNT + 1 }, (_, frame) =>
    pose(animation.evaluateAtFrame(frame)));
  for (const frame of [FRAME_COUNT, 39, 105, 0, 111, 10, 160, 48, 39]) {
    assert.deepEqual(pose(animation.evaluateAtFrame(frame)), chronological[frame]);
  }
  assert.deepEqual(chronological[0], chronological[FRAME_COUNT]);
  for (const invalid of [-1, 1.5, NaN, FRAME_COUNT + 1]) {
    assert.throws(() => animation.evaluateAtFrame(invalid), RangeError);
  }
});
