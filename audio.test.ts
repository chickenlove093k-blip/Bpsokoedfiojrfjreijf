import test from 'node:test';
import assert from 'node:assert/strict';
import { getVibrationPattern, shouldPlayFallbackButtonSound } from './audio';

test('getVibrationPattern returns tactile haptic patterns for button and chicken sounds', () => {
  assert.equal(getVibrationPattern('tap'), 15);
  assert.equal(getVibrationPattern('peck'), 12);
  assert.deepEqual(getVibrationPattern('bawk'), [24, 18, 34]);
  assert.deepEqual(getVibrationPattern('cluck'), [12, 16, 12]);
  assert.deepEqual(getVibrationPattern('honk'), [28, 14, 28]);
  assert.deepEqual(getVibrationPattern('egg'), [16, 12, 22]);
  assert.deepEqual(getVibrationPattern('upload'), [12, 14, 18, 14, 24]);
});

test('shouldPlayFallbackButtonSound skips duplicate sound when handler already played recently', () => {
  assert.equal(shouldPlayFallbackButtonSound(-1, 50), true);
  assert.equal(shouldPlayFallbackButtonSound(100, 140), false);
  assert.equal(shouldPlayFallbackButtonSound(100, 250), false);
  assert.equal(shouldPlayFallbackButtonSound(100, 251), true);
});
