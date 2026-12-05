'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../docs/game.js');

function finishWave(game) {
  assert.equal(rules.startWave(game), true);
  assert.equal(rules.startWave(game), false);
  for (let second = 0; second < 180 && game.phase === 'attack'; second += 1) rules.tick(game);
  assert.notEqual(game.phase, 'attack');
}

test('build costs, occupied tiles, invalid coordinates and insufficient stock', () => {
  const game = rules.createGame();
  assert.equal(rules.build(game, 'farm', 1, 1), 'Built farm.');
  assert.deepEqual(game.stock, { wood: 28, stone: 24, food: 14 });
  assert.equal(rules.build(game, 'wall', 1, 1), 'That tile is occupied.');
  assert.equal(rules.build(game, 'wall', 4, 3), 'That tile is occupied.');
  assert.equal(rules.build(game, 'wall', 9, 0), 'Choose a building and a tile on the map.');
  assert.equal(rules.build(game, 'toString', 0, 0), 'Choose a building and a tile on the map.');
  assert.equal(rules.build(game, 'wall', 1.5, 0), 'Choose a building and a tile on the map.');
  assert.equal(rules.build(game, 'tower', 2, 1), 'Built archer tower.');
  assert.equal(rules.build(game, 'tower', 3, 1), 'You need more resources.');
  assert.deepEqual(game.stock, { wood: 12, stone: 14, food: 14 });
  assert.equal(game.tiles[rules.index(3, 1)], null);
});

test('each resource building raises its income and storage is capped', () => {
  const game = rules.createGame();
  rules.build(game, 'farm', 0, 0);
  rules.build(game, 'lumber', 1, 0);
  rules.tick(game);
  assert.deepEqual(game.stock, { wood: 21, stone: 25, food: 11 });
  rules.build(game, 'quarry', 2, 0);
  rules.tick(game);
  assert.deepEqual(game.stock, { wood: 10, stone: 28, food: 8 });
  for (let second = 0; second < 100; second += 1) rules.tick(game);
  assert.deepEqual(game.stock, { wood: 80, stone: 80, food: 80 });
});

test('walls intercept gate spawns and towers spend food to kill them', () => {
  const game = rules.createGame();
  rules.build(game, 'wall', 0, 3);
  rules.build(game, 'tower', 1, 2);
  rules.startWave(game);
  rules.tick(game);
  assert.equal(game.enemies[0].hp, 2);
  assert.equal(game.enemies[0].entering, true);
  assert.equal(game.tiles[rules.index(0, 3)].hp, 11);
  assert.equal(game.stock.food, 14);
  rules.tick(game);
  assert.equal(game.enemies.length, 0);
  assert.equal(game.tiles[rules.index(0, 3)].hp, 11);
});

test('an undefended gate building is destroyed and enemies reach the keep', () => {
  const game = rules.createGame();
  rules.build(game, 'farm', 0, 3);
  finishWave(game);
  assert.equal(game.tiles[rules.index(0, 3)], null);
  assert.equal(rules.income(game).food, 1);
  assert.equal(game.keepHp, 26);
  assert.equal(game.phase, 'ready');
});

test('the undefended keep falls and a fresh game restores the initial state', () => {
  const game = rules.createGame();
  while (game.phase === 'ready') finishWave(game);
  assert.equal(game.phase, 'lost');
  assert.equal(game.wave, 3);
  assert.equal(game.keepHp, 0);
  assert.equal(rules.startWave(game), false);
  assert.equal(rules.build(game, 'farm', 0, 0), 'Restart to build again.');
  const stock = { ...game.stock };
  rules.tick(game);
  assert.deepEqual(game.stock, stock);
  const fresh = rules.createGame();
  assert.equal(fresh.keepHp, rules.maxKeep);
  assert.equal(fresh.phase, 'ready');
  assert.equal(fresh.wave, 0);
  assert.ok(fresh.tiles.every(tile => tile === null));
});

test('a buildable defense can win all four waves with the keep intact', () => {
  const game = rules.createGame();
  assert.equal(rules.build(game, 'farm', 0, 0), 'Built farm.');
  for (let second = 0; second < 150; second += 1) rules.tick(game);
  for (const [x, y] of [[3, 2], [5, 2], [3, 4], [5, 4], [4, 2]]) {
    assert.equal(rules.build(game, 'tower', x, y), 'Built archer tower.');
  }
  for (const [x, y] of [[3, 3], [5, 3], [4, 1], [4, 4]]) {
    assert.equal(rules.build(game, 'wall', x, y), 'Built wall.');
  }
  for (let wave = 0; wave < rules.waves.length; wave += 1) finishWave(game);
  assert.equal(game.phase, 'won');
  assert.equal(game.keepHp, rules.maxKeep);
  assert.equal(game.enemies.length, 0);
  assert.equal(rules.startWave(game), false);
});
