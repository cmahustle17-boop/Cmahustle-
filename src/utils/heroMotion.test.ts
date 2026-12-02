import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMotionReelFrame,
  easeOutCubic,
  HERO_MOTION_SCENE_DURATION_MS,
  HERO_MOTION_SCENES,
  seekSceneElapsedMs,
} from './heroMotion';

test('HERO_MOTION_SCENES defines four ordered scenes', () => {
  assert.equal(HERO_MOTION_SCENES.length, 4);
  assert.deepEqual(
    HERO_MOTION_SCENES.map((s) => s.id),
    ['syllabus', 'practice', 'ai-tutor', 'leaderboard'],
  );
});

test('computeMotionReelFrame wraps cleanly across cycle boundaries', () => {
  const totalMs = HERO_MOTION_SCENE_DURATION_MS * HERO_MOTION_SCENES.length;

  const start = computeMotionReelFrame(0);
  assert.equal(start.sceneIndex, 0);
  assert.equal(start.sceneProgress, 0);
  assert.equal(start.activeScene.id, 'syllabus');

  const second = computeMotionReelFrame(HERO_MOTION_SCENE_DURATION_MS + 900);
  assert.equal(second.sceneIndex, 1);
  assert.equal(second.activeScene.id, 'practice');
  assert.ok(second.sceneProgress > 0.19 && second.sceneProgress < 0.21);

  const wrapped = computeMotionReelFrame(totalMs + HERO_MOTION_SCENE_DURATION_MS * 2);
  assert.equal(wrapped.sceneIndex, 2);
  assert.equal(wrapped.activeScene.id, 'ai-tutor');
});

test('seekSceneElapsedMs clamps index and targets scene start', () => {
  assert.equal(seekSceneElapsedMs(-3), 0);
  assert.equal(seekSceneElapsedMs(2), HERO_MOTION_SCENE_DURATION_MS * 2);
  assert.equal(seekSceneElapsedMs(99), HERO_MOTION_SCENE_DURATION_MS * 3);

  const frame = computeMotionReelFrame(seekSceneElapsedMs(3));
  assert.equal(frame.sceneIndex, 3);
  assert.equal(frame.sceneProgress, 0);
  assert.equal(frame.activeScene.id, 'leaderboard');
});

test('easeOutCubic clamps output within [0, 1]', () => {
  assert.equal(easeOutCubic(-1), 0);
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.equal(easeOutCubic(2), 1);
  assert.ok(easeOutCubic(0.5) > 0.8);
});
