'use strict';

const rules = globalThis.KeepGame;
const { width, height, keep, buildings, waves, index } = rules;
const board = document.querySelector('#board');
const palette = document.querySelector('#palette');
const stock = document.querySelector('#stock');
const battle = document.querySelector('#battle');
const status = document.querySelector('#status');
const waveButton = document.querySelector('#wave');
const restartButton = document.querySelector('#restart');
const gates = new Map([
  [index(0, 3), '›'], [index(8, 3), '‹'], [index(4, 0), '⌄'], [index(4, 6), '⌃'],
]);
let game = rules.createGame();
let selected = 'tower';
let cursor = index(keep.x, keep.y);

const details = { farm: '+2 food/s', lumber: '+2 wood/s', quarry: '+2 stone/s', wall: '12 HP', tower: '8 HP · range 2' };
const options = Object.entries(buildings).map(([type, spec]) => {
  const button = document.createElement('button');
  const cost = Object.entries(spec.cost).map(([resource, amount]) => `${amount} ${resource}`).join(' + ');
  button.type = 'button';
  button.innerHTML = `<span class="mark ${type}" aria-hidden="true">${spec.mark}</span><span>${spec.label}<small>${cost} · ${details[type]}</small></span>`;
  button.addEventListener('click', () => {
    selected = type;
    render();
  });
  palette.append(button);
  return [type, button];
});

const cells = Array.from({ length: width * height }, (_, tile) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.addEventListener('focus', () => {
    cells[cursor].tabIndex = -1;
    cursor = tile;
    button.tabIndex = 0;
  });
  button.addEventListener('click', () => {
    game.event = rules.build(game, selected, tile % width, Math.floor(tile / width));
    render();
  });
  board.append(button);
  return button;
});

board.addEventListener('keydown', event => {
  const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const offset = offsets[event.key];
  if (!offset) return;
  event.preventDefault();
  const x = Math.max(0, Math.min(width - 1, cursor % width + offset[0]));
  const y = Math.max(0, Math.min(height - 1, Math.floor(cursor / width) + offset[1]));
  cells[index(x, y)].focus();
});

function render() {
  const rate = rules.income(game);
  stock.innerHTML = Object.entries(game.stock).map(([resource, amount]) =>
    `<span>${resource} <strong>${amount}</strong> <small>+${rate[resource]}/s</small></span>`).join('');
  const active = waves[game.wave - 1];
  const remaining = active ? active.count - game.spawned + game.enemies.length : 0;
  battle.textContent = `Keep ${game.keepHp}/${rules.maxKeep} HP · Wave ${game.wave}/${waves.length}${game.phase === 'attack' ? ` · ${remaining} left` : ''}`;
  if (status.textContent !== game.event) status.textContent = game.event;
  waveButton.disabled = game.phase !== 'ready';
  waveButton.textContent = {
    ready: `Call wave ${game.wave + 1}`, attack: 'Wave in progress', won: 'Victory', lost: 'Defeat',
  }[game.phase];
  for (const [type, button] of options) button.setAttribute('aria-pressed', String(type === selected));

  cells.forEach((button, tile) => {
    const x = tile % width;
    const y = Math.floor(tile / width);
    const building = game.tiles[tile];
    const isKeep = x === keep.x && y === keep.y;
    const gate = gates.get(tile);
    const enemies = game.enemies.filter(enemy => enemy.x === x && enemy.y === y);
    const path = x === keep.x || y === keep.y;
    const label = isKeep ? `Keep, ${game.keepHp} HP` : building ? `${buildings[building.type].label}, ${building.hp} HP` : 'Empty';
    const enemyLabel = enemies.length ? `, ${enemies.length} Mirelings with ${enemies.map(enemy => enemy.hp).join(', ')} HP` : '';
    button.className = ['cell', path && 'path', gate && 'gate', isKeep && 'keep', building?.type].filter(Boolean).join(' ');
    const health = building ? `<span class="health" aria-hidden="true" style="width:${80 * building.hp / buildings[building.type].hp}%"></span>` : '';
    button.innerHTML = `${isKeep ? '✦' : building ? buildings[building.type].mark : gate || ''}${health}${enemies.length ? `<span class="enemy">×${enemies.length} <small>${enemies[0].hp}hp</small></span>` : ''}`;
    button.setAttribute('aria-label', `Column ${x + 1}, row ${y + 1}, ${label}${gate ? ', gate' : ''}${enemyLabel}`);
    button.tabIndex = tile === cursor ? 0 : -1;
  });
}

waveButton.addEventListener('click', () => {
  if (rules.startWave(game)) cells[cursor].focus();
  render();
});
restartButton.addEventListener('click', () => {
  game = rules.createGame();
  selected = 'tower';
  cursor = index(keep.x, keep.y);
  render();
});
setInterval(() => {
  rules.tick(game);
  render();
}, 1000);
render();
