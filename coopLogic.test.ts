import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateChickenName,
  formatFileSize,
  getFileCategory,
  getSoundBurstTheme,
  calculateEggGain,
  getFeatherDescription,
  checkChickenOnline,
  formatVoiceDuration,
  toggleMessageReaction,
  CHICKEN_REACTIONS,
} from './coopLogic';
import { generateMelodyWavDataUrl } from './fileDownloader';

test('generateChickenName returns non-empty formatted title and surname', () => {
  const name = generateChickenName();
  assert.ok(name.length > 5);
  assert.ok(name.includes(' '));
});

test('formatFileSize formats byte units accurately', () => {
  assert.equal(formatFileSize(0), '0 B');
  assert.equal(formatFileSize(500), '500 B');
  assert.equal(formatFileSize(1024), '1.0 KB');
  assert.equal(formatFileSize(1048576), '1.0 MB');
  assert.equal(formatFileSize(2621440), '2.5 MB');
});

test('getFileCategory classifies mime types and file extensions', () => {
  assert.equal(getFileCategory('image/png', 'rooster.png'), 'image');
  assert.equal(getFileCategory('audio/mpeg', 'song.mp3'), 'audio');
  assert.equal(getFileCategory('application/pdf', 'rules.pdf'), 'document');
  assert.equal(getFileCategory('application/zip', 'files.zip'), 'archive');
  assert.equal(getFileCategory('application/octet-stream', 'seeds.txt'), 'document');
});

test('getSoundBurstTheme returns valid theme styling and sound triggers', () => {
  const bawkTheme = getSoundBurstTheme('BAWK!');
  assert.equal(bawkTheme.bg, '#FF4757');
  assert.equal(bawkTheme.soundName, 'bawk');

  const cluckTheme = getSoundBurstTheme('CLUCK');
  assert.equal(cluckTheme.bg, '#8E44AD');
  assert.equal(cluckTheme.soundName, 'cluck');
});

test('calculateEggGain awards correct points for actions', () => {
  assert.equal(calculateEggGain('upload'), 3);
  assert.equal(calculateEggGain('chat'), 2);
  assert.equal(calculateEggGain('reaction'), 1);
});

test('getFeatherDescription returns description with feather name', () => {
  assert.equal(getFeatherDescription('butter'), 'Butter feathers · fresh hatchling');
  assert.equal(getFeatherDescription('blush'), 'Blush feathers · fresh hatchling');
});

test('checkChickenOnline correctly evaluates active window', () => {
  const now = Date.now();
  assert.equal(checkChickenOnline(now - 10000, 60000), true);
  assert.equal(checkChickenOnline(now - 70000, 60000), false);
});

test('generateMelodyWavDataUrl creates valid WAV header data uri', () => {
  const uri = generateMelodyWavDataUrl();
  assert.ok(uri.startsWith('data:audio/wav;base64,'));
  const b64 = uri.replace('data:audio/wav;base64,', '');
  const buffer = Buffer.from(b64, 'base64');
  assert.equal(buffer.subarray(0, 4).toString(), 'RIFF');
  assert.equal(buffer.subarray(8, 12).toString(), 'WAVE');
  assert.ok(buffer.length > 1000);
});

test('formatVoiceDuration formats seconds, minutes, and hours clearly', () => {
  assert.equal(formatVoiceDuration(0), '0s');
  assert.equal(formatVoiceDuration(14200), '14s');
  assert.equal(formatVoiceDuration(65000), '1m 05s');
  assert.equal(formatVoiceDuration(3661000), '1h 01m 01s');
});

test('toggleMessageReaction adds, deduplicates, and removes chicken icon reactions', () => {
  assert.ok(CHICKEN_REACTIONS.includes('🐔'));
  const r1 = toggleMessageReaction(undefined, '🐔', 'c1');
  assert.deepEqual(r1, { '🐔': ['c1'] });
  const r2 = toggleMessageReaction(r1, '🐔', 'c2');
  assert.deepEqual(r2, { '🐔': ['c1', 'c2'] });
  const r3 = toggleMessageReaction(r2, '🐔', 'c1');
  assert.deepEqual(r3, { '🐔': ['c2'] });
  const r4 = toggleMessageReaction(r3, '🐔', 'c2');
  assert.deepEqual(r4, {});
});
