import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MINIGAMES_LIST,
  filterMinigames,
  evaluatePongScore,
  resolveOnlineMode,
  getGameMaxPlayers,
} from './minigames';
import { MINIGAME_CONFIGS, getMinigameConfig } from './minigameEngines';

test('MINIGAMES_LIST contains over 100 minigames', () => {
  assert.ok(MINIGAMES_LIST.length >= 100);
  const pong = MINIGAMES_LIST.find((g) => g.id === 'chicken_pong');
  assert.ok(pong);
  assert.equal(pong.isPlayableNow, true);

  const eggDrop = MINIGAMES_LIST.find((g) => g.id === 'egg_drop_catch');
  assert.ok(eggDrop);
  assert.equal(eggDrop.isPlayableNow, true);
});

test('filterMinigames correctly filters by search query and category', () => {
  const pongResults = filterMinigames(MINIGAMES_LIST, 'pong');
  assert.ok(pongResults.length >= 1);
  assert.equal(pongResults[0].id, 'chicken_pong');

  const arcadeResults = filterMinigames(MINIGAMES_LIST, '', 'arcade');
  assert.ok(arcadeResults.length > 5);
  arcadeResults.forEach((g) => {
    assert.equal(g.category, 'arcade');
  });

  const multiplayerResults = filterMinigames(MINIGAMES_LIST, '', 'multiplayer');
  assert.ok(multiplayerResults.length > 5);
});

test('evaluatePongScore evaluates game over threshold correctly', () => {
  assert.deepEqual(evaluatePongScore(3, 2, 5), { gameOver: false, winner: null });
  assert.deepEqual(evaluatePongScore(5, 2, 5), { gameOver: true, winner: 'player1' });
  assert.deepEqual(evaluatePongScore(4, 5, 5), { gameOver: true, winner: 'player2' });
});

test('resolveOnlineMode and getGameMaxPlayers support up to 24 players online', () => {
  const pong = MINIGAMES_LIST.find((g) => g.id === 'chicken_pong')!;
  const duel = MINIGAMES_LIST.find((g) => g.id === 'peck_duel')!;
  const eggDrop = MINIGAMES_LIST.find((g) => g.id === 'egg_drop_catch')!;
  const trivia = MINIGAMES_LIST.find((g) => g.id === 'coop_trivia_master')!;

  assert.equal(resolveOnlineMode(pong), 'pong');
  assert.equal(resolveOnlineMode(duel), 'reaction_duel');
  assert.equal(resolveOnlineMode(eggDrop), 'egg_drop');
  assert.equal(resolveOnlineMode(trivia), 'flock_trivia');
  assert.equal(getGameMaxPlayers(pong), 24);
  assert.equal(getGameMaxPlayers(trivia), 24);
});

test('every minigame in MINIGAMES_LIST has its own bespoke engine configuration', () => {
  const families = new Set<string>();
  const onlineModes = new Set<string>();
  for (const game of MINIGAMES_LIST) {
    assert.ok(MINIGAME_CONFIGS[game.id], `Missing config for ${game.id}`);
    const cfg = getMinigameConfig(game.id);
    families.add(cfg.family);
    onlineModes.add(resolveOnlineMode(game));
  }
  assert.ok(families.size >= 25, `Expected >=25 distinct solo engine families, got ${families.size}`);
  assert.ok(onlineModes.size >= 8, `Expected >=8 distinct online modes, got ${onlineModes.size}`);
});
