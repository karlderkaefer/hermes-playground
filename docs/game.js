(function (root) {
  'use strict';

  const width = 9;
  const height = 7;
  const keep = { x: 4, y: 3 };
  const maxKeep = 30;
  const cap = 80;
  const buildings = {
    farm: { label: 'Farm', cost: { wood: 12 }, income: 'food', hp: 4, mark: '▰' },
    lumber: { label: 'Woodcamp', cost: { wood: 10, food: 6 }, income: 'wood', hp: 4, mark: '♠' },
    quarry: { label: 'Quarry', cost: { wood: 14, food: 6 }, income: 'stone', hp: 4, mark: '◆' },
    wall: { label: 'Wall', cost: { stone: 6 }, hp: 12, mark: '▦' },
    tower: { label: 'Archer tower', cost: { wood: 16, stone: 10 }, hp: 8, mark: '▲' },
  };
  const waves = [
    { count: 4, hp: 4, damage: 1, interval: 3, gates: [[0, 3]] },
    { count: 6, hp: 6, damage: 2, interval: 3, gates: [[0, 3], [8, 3]] },
    { count: 8, hp: 8, damage: 2, interval: 2, gates: [[4, 0], [4, 6], [0, 3], [8, 3]] },
    { count: 12, hp: 10, damage: 3, interval: 2, gates: [[0, 3], [8, 3], [4, 0], [4, 6]] },
  ];
  const index = (x, y) => y * width + x;
  const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

  function createGame() {
    return {
      tiles: Array(width * height).fill(null), stock: { wood: 40, stone: 24, food: 14 },
      keepHp: maxKeep, enemies: [], wave: 0, spawned: 0, elapsed: 0, phase: 'ready',
      event: 'Build your defenses, then call the first wave.',
    };
  }

  function build(game, type, x, y) {
    const spec = Object.hasOwn(buildings, type) ? buildings[type] : null;
    if (!spec || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= width || y >= height) {
      return 'Choose a building and a tile on the map.';
    }
    if (game.phase === 'won' || game.phase === 'lost') return 'Restart to build again.';
    const tile = index(x, y);
    if (distance({ x, y }, keep) === 0 || game.tiles[tile] || game.enemies.some(enemy => enemy.x === x && enemy.y === y)) {
      return 'That tile is occupied.';
    }
    const cost = Object.entries(spec.cost);
    if (cost.some(([resource, amount]) => game.stock[resource] < amount)) return 'You need more resources.';
    for (const [resource, amount] of cost) game.stock[resource] -= amount;
    game.tiles[tile] = { type, x, y, hp: spec.hp };
    return `Built ${spec.label.toLowerCase()}.`;
  }

  function income(game) {
    const rate = { wood: 1, stone: 1, food: 1 };
    for (const tile of game.tiles) {
      if (tile && buildings[tile.type].income) rate[buildings[tile.type].income] += 2;
    }
    return rate;
  }

  function startWave(game) {
    if (game.phase !== 'ready') return false;
    game.phase = 'attack';
    game.wave += 1;
    game.elapsed = 0;
    game.spawned = 0;
    game.event = `Wave ${game.wave} has begun.`;
    return true;
  }

  function tick(game, onHit) {
    if (game.phase === 'won' || game.phase === 'lost') return;
    for (const [resource, amount] of Object.entries(income(game))) {
      game.stock[resource] = Math.min(cap, game.stock[resource] + amount);
    }
    if (game.phase !== 'attack') return;

    const wave = waves[game.wave - 1];
    if (game.spawned < wave.count && game.elapsed % wave.interval === 0) {
      const [x, y] = wave.gates[game.spawned % wave.gates.length];
      game.enemies.push({ x, y, hp: wave.hp, entering: true });
      game.spawned += 1;
    }
    game.elapsed += 1;

    for (const tower of game.tiles) {
      if (!tower || tower.type !== 'tower' || game.stock.food < 1) continue;
      const target = game.enemies.find(enemy => enemy.hp > 0 && distance(tower, enemy) <= 2);
      if (!target) continue;
      game.stock.food -= 1;
      target.hp -= 2;
      onHit?.(index(target.x, target.y));
    }
    game.enemies = game.enemies.filter(enemy => enemy.hp > 0);
    for (const enemy of game.enemies) {
      const x = enemy.entering ? enemy.x : enemy.x + Math.sign(keep.x - enemy.x);
      const y = enemy.entering || x !== enemy.x ? enemy.y : enemy.y + Math.sign(keep.y - enemy.y);
      if (x === keep.x && y === keep.y) {
        enemy.hp = 0;
        game.keepHp = Math.max(0, game.keepHp - wave.damage);
        onHit?.(index(x, y));
        if (game.keepHp === 0) {
          game.phase = 'lost';
          game.event = 'The keep has fallen. Restart to try again.';
          break;
        }
        continue;
      }
      const tile = index(x, y);
      const blocker = game.tiles[tile];
      if (blocker) {
        blocker.hp -= wave.damage;
        if (blocker.hp <= 0) game.tiles[tile] = null;
        onHit?.(tile);
      } else {
        Object.assign(enemy, { x, y, entering: false });
      }
    }
    game.enemies = game.enemies.filter(enemy => enemy.hp > 0);
    if (game.phase === 'attack' && game.spawned === wave.count && game.enemies.length === 0) {
      game.phase = game.wave === waves.length ? 'won' : 'ready';
      game.event = game.phase === 'won' ? 'Victory! The keep stands.' : `Wave ${game.wave} cleared. Prepare for the next assault.`;
    }
  }

  const api = { width, height, keep, maxKeep, cap, buildings, waves, index, createGame, build, income, startWave, tick };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.KeepGame = api;
})(globalThis);
