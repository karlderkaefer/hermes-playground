'use strict';

const rules = globalThis.KeepGame;
const { width, height, keep, buildings, waves, index } = rules;
const board = document.querySelector('#board');
const palette = document.querySelector('#palette');
const stock = document.querySelector('#stock');
const battle = document.querySelector('#battle');
const status = document.querySelector('#status');
const waveButton = document.querySelector('#wave');
const waveLabel = document.querySelector('#wave-label');
const restartButton = document.querySelector('#restart');
const icons = {
  wood: '<path d="M5 8h13a3 3 0 0 1 0 6H5"/><circle cx="5" cy="11" r="3"/><path d="M5 11h.01M10 11h7"/>',
  stone: '<path d="m2 13 3-7 6-3 6 4 1 6-5 4H6Z"/><path d="m5 6 4 4 8-3m-8 3-3 7"/>',
  food: '<path d="M10 18V3m0 7Q5 10 5 5q5 0 5 5Zm0 5q5 0 5-5-5 0-5 5ZM10 7q5 0 5-5-5 0-5 5Z"/>',
  farm: '<path d="m2 9 8-6 8 6M4 8v9h12V8m-9 9v-6h6v6m-6-6 6 6m0-6-6 6"/>',
  lumber: '<path d="M6 17v-3m-4 0h8L8 10h2L6 3l-4 7h2Zm9 3 5-9m-4-2 2-3 5 3-2 3Z"/>',
  quarry: '<path d="m2 17 2-5 5-1 4 6Zm8-5 5-8m-4-2q5 0 7 6M4 12l3 5"/>',
  wall: '<path d="M2 5h16v12H2Zm0 6h16M7 5v6m6 0v6"/>',
  tower: '<path d="M5 3v4h10V3m-5 0v4M3 3h14v5l-3 3 1 6H5l1-6-3-3Zm7 9v2"/>',
  wave: '<path d="M6 18V3m0 1q3-2 6 0t6 0v8q-3 2-6 0t-6 0"/>',
  restart: '<path d="M3 4v5h5M3 9a7 7 0 1 1 1 6"/>',
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[name]}</svg>`;
}

waveButton.insertAdjacentHTML('afterbegin', icon('wave'));
restartButton.insertAdjacentHTML('afterbegin', icon('restart'));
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
  button.innerHTML = `<span class="mark ${type}">${icon(type)}</span><span>${spec.label}<small>${cost} · ${details[type]}</small></span>`;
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
    const previous = game.tiles[tile];
    game.event = rules.build(game, selected, tile % width, Math.floor(tile / width));
    render();
    if (game.tiles[tile] !== previous) showEffect(tile, 'placed');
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

function showEffect(tile, effect) {
  const flash = document.createElement('span');
  flash.className = `cell-effect ${effect}`;
  flash.setAttribute('aria-hidden', 'true');
  flash.addEventListener('animationend', () => flash.remove(), { once: true });
  cells[tile].append(flash);
}

function render() {
  const rate = rules.income(game);
  stock.innerHTML = Object.entries(game.stock).map(([resource, amount]) =>
    `<span class="${resource}">${icon(resource)} ${resource} <strong>${amount}</strong> <small>+${rate[resource]}/s</small></span>`).join('');
  const active = waves[game.wave - 1];
  const remaining = active ? active.count - game.spawned + game.enemies.length : 0;
  battle.textContent = `Keep ${game.keepHp}/${rules.maxKeep} HP · Wave ${game.wave}/${waves.length}${game.phase === 'attack' ? ` · ${remaining} left` : ''}`;
  if (status.textContent !== game.event) status.textContent = game.event;
  waveButton.disabled = game.phase !== 'ready';
  waveLabel.textContent = {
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
    button.innerHTML = `${isKeep ? '✦' : building ? icon(building.type) : gate || ''}${health}${enemies.length ? `<span class="enemy">×${enemies.length} <small>${enemies[0].hp}hp</small></span>` : ''}`;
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
  const hits = new Set();
  rules.tick(game, tile => hits.add(tile));
  render();
  for (const tile of hits) showEffect(tile, 'hit');
}, 1000);
render();
