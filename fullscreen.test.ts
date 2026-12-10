import test from 'node:test';
import assert from 'node:assert/strict';
import { computeNextFullscreenAction } from './fullscreen';

test('computeNextFullscreenAction requests native fullscreen when supported and inactive', () => {
  assert.deepEqual(computeNextFullscreenAction(false, false, true), {
    action: 'request_native',
    nextFallback: false,
  });
});

test('computeNextFullscreenAction exits native fullscreen when currently native', () => {
  assert.deepEqual(computeNextFullscreenAction(true, false, true), {
    action: 'exit_native',
    nextFallback: false,
  });
});

test('computeNextFullscreenAction toggles fallback cleanly when native is unavailable or fallback is active', () => {
  assert.deepEqual(computeNextFullscreenAction(false, false, false), {
    action: 'toggle_fallback',
    nextFallback: true,
  });
  assert.deepEqual(computeNextFullscreenAction(false, true, true), {
    action: 'toggle_fallback',
    nextFallback: false,
  });
});
