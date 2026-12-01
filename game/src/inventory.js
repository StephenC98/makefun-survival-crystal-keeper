// The five-slot satchel: wood, stone, berries, crystal and the blade, which slot is chosen, and paying costs.

import { ITEMS, STACK_MAX, BLADE_LEVELS } from './config.js';

export function createInventory() {
  return { counts: { wood: 0, stone: 0, berry: 0, crystal: 0 }, bladeLevel: 0, selected: 0 };
}

/** Adds up to `n` of an item; returns how many fit. */
export function addItem(inv, id, n) {
  const room = STACK_MAX - inv.counts[id];
  const added = Math.max(0, Math.min(room, n));
  inv.counts[id] += added;
  return added;
}

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([id, n]) => inv.counts[id] >= n);
}

export function spend(inv, cost) {
  if (!canAfford(inv, cost)) return false;
  for (const [id, n] of Object.entries(cost)) inv.counts[id] -= n;
  return true;
}

export function selectedItem(inv) {
  return ITEMS[inv.selected].id;
}

export function selectSlot(inv, index) {
  inv.selected = (index + ITEMS.length) % ITEMS.length;
}

export function blade(inv) {
  return BLADE_LEVELS[inv.bladeLevel];
}

export function nextBlade(inv) {
  return BLADE_LEVELS[inv.bladeLevel + 1] ?? null;
}

export function costText(cost) {
  const names = { wood: 'WOOD', stone: 'STONE', crystal: 'CRYSTAL', berry: 'BERRY' };
  return Object.entries(cost)
    .map(([id, n]) => `${n} ${names[id]}`)
    .join(' + ');
}
