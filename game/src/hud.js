// The heads-up display, in the same pixel art as the world: health and hunger bars, the day clock and score,
// the five-slot satchel with what a right click will do, banner messages and arrows toward unseen threats.

import { SCREEN_W, SCREEN_H, PLAYER, ITEMS, BUILDS, FOOD, REGIONS } from './config.js';
import { SPRITES } from './sprites.js';
import { drawText } from './font.js';
import { formatClock, isNight } from './daynight.js';
import { blade, nextBlade, costText, canAfford } from './inventory.js';
import { regionIndexAt } from './world.js';
import { weatherName } from './weather.js';

export function panel(ctx, x, y, w, h, { fill = 'rgba(26, 18, 36, 0.84)', edge = '#5a4470', light = '#8a6aa8' } = {}) {
  ctx.fillStyle = '#0e0a14';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = edge;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = light;
  ctx.fillRect(x + 2, y + 2, w - 4, 2);
}

function icon(ctx, name, x, y, size = 20) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(SPRITES.icons[name], Math.round(x), Math.round(y), size, size);
}

function statBar(ctx, x, y, w, frac, color, dark, label) {
  ctx.fillStyle = '#0e0a14';
  ctx.fillRect(x - 2, y - 2, w + 4, 18);
  ctx.fillStyle = dark;
  ctx.fillRect(x, y, w, 14);
  const fw = Math.round(w * Math.max(0, Math.min(1, frac)));
  ctx.fillStyle = color;
  ctx.fillRect(x, y, fw, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(x, y, fw, 3);
  for (let i = 1; i < 10; i++) {
    ctx.fillStyle = 'rgba(14,10,20,0.35)';
    ctx.fillRect(x + Math.round((w * i) / 10), y, 2, 14);
  }
  drawText(ctx, label, x + w - 4, y + 2, { align: 'right', scale: 2, color: '#fff6d6' });
}

function slotAction(game) {
  const inv = game.inv;
  switch (ITEMS[inv.selected].id) {
    case 'wood':
      return { text: `RIGHT CLICK: BUILD WALL (${costText(BUILDS.wall.cost)})`, ok: canAfford(inv, BUILDS.wall.cost) };
    case 'stone':
      return { text: `RIGHT CLICK: BUILD CAMPFIRE (${costText(BUILDS.campfire.cost)})`, ok: canAfford(inv, BUILDS.campfire.cost) };
    case 'berry':
      return { text: `RIGHT CLICK: EAT BERRIES (+${FOOD.berryHunger} FOOD)`, ok: inv.counts.berry > 0 };
    case 'crystal':
      return { text: `RIGHT CLICK: BUILD CRYSTAL WARD (${costText(BUILDS.ward.cost)})`, ok: canAfford(inv, BUILDS.ward.cost) };
    default: {
      const next = nextBlade(inv);
      if (!next) return { text: `${blade(inv).label} - THE FINEST BLADE`, ok: true };
      return { text: `RIGHT CLICK: FORGE ${next.label} (${costText(next.cost)})`, ok: canAfford(inv, next.cost) };
    }
  }
}

function drawSatchel(ctx, game, time) {
  const size = 56;
  const gap = 8;
  const total = ITEMS.length * size + (ITEMS.length - 1) * gap;
  const x0 = Math.round(SCREEN_W / 2 - total / 2);
  const y0 = SCREEN_H - size - 14;
  panel(ctx, x0 - 10, y0 - 10, total + 20, size + 20, { fill: 'rgba(26, 18, 36, 0.78)' });
  ITEMS.forEach((item, i) => {
    const x = x0 + i * (size + gap);
    const selected = game.inv.selected === i;
    const y = y0 - (selected ? 4 : 0);
    ctx.fillStyle = selected ? '#ffd34d' : '#3a2b45';
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = selected ? '#4a3560' : '#21182c';
    ctx.fillRect(x + 3, y + 3, size - 6, size - 6);
    let name = item.id;
    if (item.id === 'blade') name = ['club', 'stoneBlade', 'crystalBlade'][game.inv.bladeLevel];
    const count = item.id === 'blade' ? null : game.inv.counts[item.id];
    if (count === 0) ctx.globalAlpha = 0.35;
    icon(ctx, name, x + 8, y + 8, 40);
    ctx.globalAlpha = 1;
    drawText(ctx, String(i + 1), x + 6, y + 5, { scale: 2, color: selected ? '#ffd34d' : '#b8a8c8' });
    if (count !== null) drawText(ctx, String(count), x + size - 5, y + size - 15, { scale: 2, align: 'right', color: '#fff6d6' });
    else drawText(ctx, `LV${game.inv.bladeLevel + 1}`, x + size - 5, y + size - 15, { scale: 2, align: 'right', color: '#bff8ff' });
  });
  const action = slotAction(game);
  const label = `${ITEMS[game.inv.selected].name}: ${action.text}`;
  drawText(ctx, label, SCREEN_W / 2, y0 - 32, { scale: 2, align: 'center', color: action.ok ? '#fff6d6' : '#ff9aa8' });
}

function drawThreatArrows(ctx, game, cam, time) {
  for (const e of game.enemies) {
    const x = e.x - cam.x;
    const y = e.y - 20 - cam.y;
    if (x > 0 && y > 0 && x < SCREEN_W && y < SCREEN_H) continue;
    const dist = Math.hypot(e.x - game.player.x, e.y - game.player.y);
    if (dist > 900) continue;
    const cx = SCREEN_W / 2;
    const cy = SCREEN_H / 2;
    const a = Math.atan2(y - cy, x - cx);
    const ex = Math.max(28, Math.min(SCREEN_W - 28, cx + Math.cos(a) * 1000));
    const ey = Math.max(96, Math.min(SCREEN_H - 110, cy + Math.sin(a) * 1000));
    const pulse = 0.6 + Math.sin(time * 8) * 0.3;
    ctx.save();
    ctx.translate(Math.round(ex), Math.round(ey));
    ctx.rotate(a);
    ctx.globalAlpha = pulse * (1 - Math.min(0.6, dist / 1500));
    ctx.fillStyle = e.type === 'wisp' ? '#c9b6ff' : '#ff4a6a';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -10);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-8, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function drawHud(ctx, game, cam, time) {
  const p = game.player;
  // health and hunger
  panel(ctx, 12, 12, 284, 70);
  icon(ctx, 'heart', 22, 22, 24);
  statBar(ctx, 54, 26, 228, p.health / PLAYER.maxHealth, p.health < 30 ? '#ff4a5a' : '#e8334f', '#4a1a26', `${Math.ceil(p.health)}`);
  icon(ctx, 'food', 22, 50, 24);
  statBar(ctx, 54, 54, 228, p.hunger / PLAYER.maxHunger, p.hunger < 25 ? '#ffb347' : '#e88a2a', '#4a2c14', `${Math.ceil(p.hunger)}`);

  // clock, day, score
  const night = isNight(game.clock.hour);
  panel(ctx, SCREEN_W - 252, 12, 240, 70);
  icon(ctx, night ? 'moon' : 'sun', SCREEN_W - 242, 22, 28);
  drawText(ctx, `DAY ${game.clock.day}`, SCREEN_W - 204, 22, { scale: 3, color: night ? '#c8d4ff' : '#ffd34d' });
  drawText(ctx, formatClock(game.clock.hour), SCREEN_W - 24, 22, { scale: 3, align: 'right', color: '#fff6d6' });
  drawText(ctx, `SCORE ${Math.floor(game.stats.score)}`, SCREEN_W - 242, 56, { scale: 2, color: '#fff6d6' });
  icon(ctx, 'crystal', SCREEN_W - 92, 52, 16);
  drawText(ctx, `${game.stats.crystals}`, SCREEN_W - 74, 56, { scale: 2, color: '#7dffb0' });
  icon(ctx, 'skull', SCREEN_W - 52, 52, 16);
  drawText(ctx, `${game.stats.kills}`, SCREEN_W - 34, 56, { scale: 2, color: '#ffb3c0' });

  // where you are, and the sky
  const region = REGIONS[regionIndexAt(p.x)].name;
  const weather = game.weather.storm ? ` - ${weatherName(game.weather)}` : '';
  drawText(ctx, region + weather, 22, 92, { scale: 2, color: '#d8c8e8' });
  if (p.warmth) drawText(ctx, 'WARM BY THE FIRE +HP', 22, 108, { scale: 2, color: '#ffcf6b' });
  if (p.hunger <= 0) drawText(ctx, 'STARVING! EAT BERRIES (SLOT 3)', 22, 124, { scale: 2, color: '#ff6a6a' });

  drawThreatArrows(ctx, game, cam, time);
  drawSatchel(ctx, game, time);

  // banners
  game.toasts.forEach((t, i) => {
    ctx.globalAlpha = Math.min(1, t.life / 0.5);
    drawText(ctx, t.text, SCREEN_W / 2, 150 + i * 26, { scale: 3, align: 'center', color: t.color });
  });
  ctx.globalAlpha = 1;

  if (game.stats.time < 30 && !game.shot && game.mode === 'play') {
    drawText(ctx, 'WASD MOVE - LEFT CLICK GATHER/ATTACK - RIGHT CLICK BUILD/USE - 1-5 SLOT - P PAUSE - M MUTE', SCREEN_W / 2, SCREEN_H - 140, {
      scale: 2,
      align: 'center',
      color: '#b8a8c8',
    });
  }

  // a red edge when badly hurt
  if (p.health < 30) {
    const a = (0.25 + Math.sin(time * 6) * 0.1) * (1 - p.health / 30);
    ctx.fillStyle = `rgba(200, 20, 40, ${a.toFixed(3)})`;
    ctx.fillRect(0, 0, SCREEN_W, 10);
    ctx.fillRect(0, SCREEN_H - 10, SCREEN_W, 10);
    ctx.fillRect(0, 0, 10, SCREEN_H);
    ctx.fillRect(SCREEN_W - 10, 0, 10, SCREEN_H);
  }
}
