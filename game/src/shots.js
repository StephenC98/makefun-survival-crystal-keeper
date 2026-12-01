// Screenshot scenes (?shot=day|night|storm|dawn): each starts a real run, sets the hour, the satchel and a few
// structures and creatures through the game's own systems, plays a moment of it, then holds the frame.

import { TILE, BUILDS, CAMPFIRE } from './config.js';
import { startRun, updateGame } from './game.js';
import { setObject } from './world.js';
import { spawnEnemy } from './enemies.js';
import { swing } from './player.js';
import { updateCamera } from './renderer.js';
import { toast } from './messages.js';

function clearArea(game, x, y, radius) {
  const c0 = Math.floor(x / TILE);
  const r0 = Math.floor(y / TILE);
  for (let r = r0 - radius; r <= r0 + radius; r++)
    for (let c = c0 - radius; c <= c0 + radius; c++) if (game.world.objects[r * game.world.cols + c]) setObject(game.world, c, r, null);
}

function put(game, type, c, r, extra = {}) {
  const spec = BUILDS[type];
  const s = { type, c, r, hp: spec.hp, maxHp: spec.hp, flash: 0, fuel: type === 'campfire' ? CAMPFIRE.fuelStart : 0, zap: 0.5, frame: 0, ...extra };
  setObject(game.world, c, r, s);
  game.world.structures.push(s);
  game.stats.built++;
  return s;
}

function node(game, type, c, r, variant = 0) {
  setObject(game.world, c, r, { type, c, r, hp: type === 'tree' ? 4 : 6, maxHp: type === 'tree' ? 4 : 6, depleted: false, regrow: 0, variant, flash: 0, frame: c % 3 });
}

/** Points the cursor at a world point; the camera leans toward the cursor, so settle the two together. */
function aimAt(game, wx, wy) {
  for (let i = 0; i < 12; i++) {
    game.input.mouse.x = wx - game.cam.x;
    game.input.mouse.y = wy - game.cam.y;
    updateCamera(game, 0, true);
  }
  game.input.mouse.x = wx - game.cam.x;
  game.input.mouse.y = wy - game.cam.y;
  game.input.mouse.inside = true;
}

function run(game, seconds) {
  const steps = Math.round(seconds * 30);
  for (let i = 0; i < steps; i++) updateGame(game, 1 / 30);
}

const SCENES = {
  // late afternoon in the Frostfield: a walled camp, a hunter at the wall, a tree being chopped
  day(game) {
    const p = game.player;
    p.x = 560;
    p.y = 500;
    clearArea(game, p.x, p.y, 5);
    const pc = Math.floor(p.x / TILE);
    const pr = Math.floor(p.y / TILE);
    Object.assign(game.inv.counts, { wood: 14, stone: 9, berry: 6, crystal: 3 });
    game.inv.bladeLevel = 1;
    game.clock.hour = 16.4;
    game.clock.day = 2;
    game.stats.score = 412;
    game.stats.crystals = 3;
    game.stats.kills = 4;
    p.hunger = 71;
    p.health = 86;
    for (let r = pr - 3; r <= pr + 2; r++) put(game, 'wall', pc + 4, r, r === pr - 1 ? { hp: 34 } : {});
    put(game, 'wall', pc + 3, pr - 3);
    put(game, 'campfire', pc - 2, pr + 1);
    node(game, 'tree', pc + 1, pr - 2, 0);
    node(game, 'tree', pc - 4, pr - 3, 0);
    node(game, 'bush', pc - 4, pr + 2);
    node(game, 'rock', pc - 1, pr + 3, 0);
    setObject(game.world, pc + 2, pr + 4, { type: 'crystal', c: pc + 2, r: pr + 4, hp: 7, maxHp: 7, depleted: false, regrow: 0, variant: 0, flash: 0, frame: 1 });
    spawnEnemy(game, 'hunter', (pc + 6) * TILE, (pr - 0.6) * TILE).facing = -1;
    spawnEnemy(game, 'hunter', (pc + 9) * TILE, (pr + 3) * TILE).facing = -1;
    updateCamera(game, 0, true);
    aimAt(game, (pc + 1) * TILE + 16, (pr - 2) * TILE + 16);
    run(game, 0.2);
    for (let i = 0; i < 4; i++) {
      game.player.swingTimer = 0;
      swing(game);
      run(game, 0.12);
    }
    game.inv.selected = 0;
    aimAt(game, (pc + 3) * TILE + 16, (pr + 2) * TILE + 16);
    run(game, 0.35);
  },

  // the dead of night: firelight holds the hunters back, a ward strikes one, a wisp circles
  night(game) {
    const p = game.player;
    p.x = 420;
    p.y = 380;
    clearArea(game, p.x, p.y, 6);
    const pc = Math.floor(p.x / TILE);
    const pr = Math.floor(p.y / TILE);
    Object.assign(game.inv.counts, { wood: 6, stone: 4, berry: 2, crystal: 5 });
    game.inv.bladeLevel = 2;
    game.inv.selected = 3;
    game.clock.hour = 22.6;
    game.clock.day = 3;
    game.stats.score = 1288;
    game.stats.crystals = 9;
    game.stats.kills = 17;
    p.hunger = 38;
    p.health = 58;
    put(game, 'campfire', pc + 1, pr);
    for (const [dc, dr] of [[-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [3, -2], [-2, -1], [-2, 0], [-2, 1], [3, 2], [2, 2]]) put(game, 'wall', pc + dc, pr + dr);
    put(game, 'ward', pc + 4, pr - 1);
    node(game, 'tree', pc - 4, pr + 2, 0);
    node(game, 'tree', pc + 6, pr + 3, 0);
    spawnEnemy(game, 'hunter', (pc + 6) * TILE, (pr - 2) * TILE).facing = -1;
    spawnEnemy(game, 'hunter', (pc - 5) * TILE, (pr + 1) * TILE);
    spawnEnemy(game, 'hunter', (pc + 1) * TILE, (pr + 5) * TILE);
    spawnEnemy(game, 'wisp', (pc - 3) * TILE, (pr - 4) * TILE);
    updateCamera(game, 0, true);
    aimAt(game, (pc + 3) * TILE + 16, (pr + 1) * TILE + 16);
    run(game, 0.5);
    toast(game, 'NIGHT FALLS - THE SHADOW HUNTERS WAKE', '#ff8aa0', 4);
  },

  // dusk in the Ember Dunes: a sandstorm, the crystal blade against two hunters
  storm(game) {
    const p = game.player;
    p.x = 1500;
    p.y = 560;
    clearArea(game, p.x, p.y, 5);
    const pc = Math.floor(p.x / TILE);
    const pr = Math.floor(p.y / TILE);
    Object.assign(game.inv.counts, { wood: 9, stone: 12, berry: 4, crystal: 7 });
    game.inv.bladeLevel = 2;
    game.inv.selected = 4;
    game.clock.hour = 18.6;
    game.clock.day = 4;
    game.stats.score = 2140;
    game.stats.crystals = 16;
    game.stats.kills = 29;
    p.hunger = 55;
    p.health = 72;
    game.weather.forced = 0.85;
    put(game, 'campfire', pc - 3, pr + 2);
    put(game, 'wall', pc - 3, pr - 2);
    put(game, 'wall', pc - 2, pr - 2);
    put(game, 'ward', pc - 5, pr);
    setObject(game.world, pc + 1, pr - 3, { type: 'crystal', c: pc + 1, r: pr - 3, hp: 3, maxHp: 7, depleted: false, regrow: 0, variant: 1, flash: 0, frame: 2 });
    node(game, 'rock', pc + 4, pr + 3, 1);
    node(game, 'tree', pc - 6, pr - 3, 1);
    const a = spawnEnemy(game, 'hunter', p.x + 46, p.y + 6);
    a.facing = -1;
    spawnEnemy(game, 'hunter', p.x + 150, p.y - 80).facing = -1;
    spawnEnemy(game, 'wisp', p.x + 60, p.y + 120);
    updateCamera(game, 0, true);
    aimAt(game, p.x + 60, p.y - 10);
    run(game, 0.3);
    game.player.swingTimer = 0;
    swing(game);
    run(game, 0.06);
  },

  // dawn in the Ashlands: ash falling, crystals to pry loose, the last hunter fading in the light
  dawn(game) {
    const p = game.player;
    p.x = 2500;
    p.y = 420;
    clearArea(game, p.x, p.y, 5);
    const pc = Math.floor(p.x / TILE);
    const pr = Math.floor(p.y / TILE);
    Object.assign(game.inv.counts, { wood: 3, stone: 15, berry: 0, crystal: 11 });
    game.inv.bladeLevel = 2;
    game.inv.selected = 2;
    game.clock.hour = 6.4;
    game.clock.day = 5;
    game.stats.score = 3315;
    game.stats.crystals = 24;
    game.stats.kills = 41;
    p.hunger = 12;
    p.health = 44;
    game.weather.forced = 0.55;
    for (const [dc, dr, f] of [[2, -1, 0], [3, 1, 1], [-2, 2, 2]])
      setObject(game.world, pc + dc, pr + dr, { type: 'crystal', c: pc + dc, r: pr + dr, hp: dc === 2 ? 2 : 7, maxHp: 7, depleted: false, regrow: 0, variant: 2, flash: 0, frame: f });
    put(game, 'ward', pc - 3, pr - 1);
    put(game, 'campfire', pc - 1, pr + 3, { fuel: 12 });
    put(game, 'wall', pc + 5, pr - 2, { hp: 30 });
    put(game, 'wall', pc + 5, pr - 1);
    node(game, 'rock', pc - 4, pr + 2, 2);
    node(game, 'tree', pc + 1, pr - 4, 2);
    spawnEnemy(game, 'hunter', (pc + 7) * TILE, (pr - 1) * TILE).facing = -1;
    spawnEnemy(game, 'hunter', (pc - 7) * TILE, (pr + 3) * TILE);
    updateCamera(game, 0, true);
    aimAt(game, (pc + 2) * TILE + 16, (pr - 1) * TILE + 16);
    run(game, 0.2);
    for (let i = 0; i < 2; i++) {
      game.player.swingTimer = 0;
      swing(game);
      run(game, 0.15);
    }
    toast(game, 'DAWN OF DAY 5 - SURVIVED +150', '#ffd34d', 4);
    run(game, 0.1);
  },
};

export function setupShot(game, name) {
  const scene = SCENES[name];
  if (!scene) return;
  startRun(game, game.seed);
  game.shot = name;
  game.godMode = true;
  game.toasts = [];
  game.spawnTimer = 999;
  game.weather.forced = 0;
  scene(game);
  game.frozen = true;
  game.frozenTime = 1.3;
  window.__shotReady = true;
}
