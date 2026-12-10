import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { loadPersistedCoopState, savePersistedCoopState } from './serverPersistence';

test('savePersistedCoopState and loadPersistedCoopState roundtrip messages and egg counts', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bawk-persist-'));
  const filePath = path.join(tmpDir, 'coop-state.json');

  const sampleState = {
    savedAt: 1700000000000,
    flockEggs: { chicken_1: 24, chicken_2: 12 },
    knownMemberIds: ['chicken_1', 'chicken_2'],
    messages: [
      {
        id: 'msg_1',
        senderId: 'chicken_1',
        senderName: 'Biscuit Henny',
        senderFeathers: 'butter' as const,
        senderAccessory: 'crown' as const,
        isUser: true,
        timestamp: '10:00 AM',
        type: 'text' as const,
        content: 'Bawk club forever!',
        reactions: { '🐔': ['chicken_1', 'chicken_2'] },
      },
    ],
  };

  assert.equal(savePersistedCoopState(filePath, sampleState), true);
  const loaded = loadPersistedCoopState(filePath);
  assert.equal(loaded.messages.length, 1);
  assert.equal(loaded.messages[0].content, 'Bawk club forever!');
  assert.deepEqual(loaded.messages[0].reactions, { '🐔': ['chicken_1', 'chicken_2'] });
  assert.deepEqual(loaded.flockEggs, { chicken_1: 24, chicken_2: 12 });
  assert.deepEqual(loaded.knownMemberIds, ['chicken_1', 'chicken_2']);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('loadPersistedCoopState recovers gracefully on missing or corrupted file', () => {
  const missing = loadPersistedCoopState('/tmp/nonexistent-bawk-file-12345.json');
  assert.deepEqual(missing, { messages: [], flockEggs: {}, knownMemberIds: [], savedAt: 0 });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bawk-corrupt-'));
  const corruptPath = path.join(tmpDir, 'corrupt.json');
  fs.writeFileSync(corruptPath, '{bad json', 'utf-8');
  const recovered = loadPersistedCoopState(corruptPath);
  assert.deepEqual(recovered, { messages: [], flockEggs: {}, knownMemberIds: [], savedAt: 0 });
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
