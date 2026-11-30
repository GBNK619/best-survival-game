// The wanderer: movement, gathering, and eating. Gathering is a mouse click on
// a nearby resource; the player must stand close enough to reach it.
import { CONFIG } from './config.js';
import { addItem } from './inventory.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    facing: -Math.PI / 2,
    health: CONFIG.maxHealth,
    hunger: CONFIG.maxHunger,
    gatherTimer: 0,
    hurtTimer: 0,
    moving: false,
  };
}

export function updatePlayer(state, input, dt) {
  const player = state.player;
  let dx = 0;
  let dy = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) dy -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) dy += 1;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) dx -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) dx += 1;
  player.moving = dx !== 0 || dy !== 0;
  if (player.moving) {
    const len = Math.sqrt(dx * dx + dy * dy);
    player.x += (dx / len) * CONFIG.playerSpeed * dt;
    player.y += (dy / len) * CONFIG.playerSpeed * dt;
    player.facing = Math.atan2(dy, dx);
  }
  player.x = Math.max(24, Math.min(CONFIG.worldWidth - 24, player.x));
  player.y = Math.max(24, Math.min(CONFIG.worldHeight - 24, player.y));
  player.gatherTimer = Math.max(0, player.gatherTimer - dt);
  player.hurtTimer = Math.max(0, player.hurtTimer - dt);

  // Hunger drains steadily; an empty belly starts eating health instead.
  player.hunger = Math.max(0, player.hunger - CONFIG.hungerDrainPerSecond * dt);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - CONFIG.starveDamagePerSecond * dt);
  }
}

// Eat one berry: restores hunger and a little health.
export function eatBerry(state) {
  const player = state.player;
  if (state.inventory.berries <= 0) return 'no-berries';
  if (player.hunger >= CONFIG.maxHunger && player.health >= CONFIG.maxHealth) return 'full';
  state.inventory.berries -= 1;
  player.hunger = Math.min(CONFIG.maxHunger, player.hunger + CONFIG.berryHunger);
  player.health = Math.min(CONFIG.maxHealth, player.health + CONFIG.berryHealth);
  addFloater(state, player.x, player.y - 30, '+berry', '#ffb347');
  return 'ate';
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1.2 });
}

// Click a resource to gather it. Returns a short note for the HUD hint line.
export function gatherAt(state, worldX, worldY) {
  const player = state.player;
  if (player.gatherTimer > 0) return null;
  const dx = worldX - player.x;
  const dy = worldY - player.y;
  if (Math.sqrt(dx * dx + dy * dy) > CONFIG.gatherRange) return 'too-far';
  const candidates = [];
  const consider = (thing, kind) => {
    const tdx = thing.x - worldX;
    const tdy = thing.y - worldY;
    const d = Math.sqrt(tdx * tdx + tdy * tdy);
    if (d < 46) candidates.push({ thing, kind, d });
  };
  for (const tree of state.world.trees) if (!tree.gone) consider(tree, 'wood');
  for (const rock of state.world.rocks) if (!rock.gone) consider(rock, 'stone');
  for (const bush of state.world.bushes) if (bush.berries) consider(bush, 'berries');
  if (candidates.length === 0) return 'nothing';
  candidates.sort((a, b) => a.d - b.d);
  const { thing, kind } = candidates[0];
  player.gatherTimer = CONFIG.gatherCooldown;
  if (kind === 'wood') {
    thing.hits += 1;
    addItem(state.inventory, 'wood', CONFIG.woodPerHit);
    addFloater(state, thing.x, thing.y - 40, `+${CONFIG.woodPerHit} wood`, '#e8b34b');
    if (thing.hits >= CONFIG.treeHits) thing.gone = true;
    return 'wood';
  }
  if (kind === 'stone') {
    thing.hits += 1;
    addItem(state.inventory, 'stone', CONFIG.stonePerHit);
    addFloater(state, thing.x, thing.y - 30, `+${CONFIG.stonePerHit} stone`, '#cfd6dd');
    if (thing.hits >= CONFIG.rockHits) thing.gone = true;
    return 'stone';
  }
  thing.berries = false;
  thing.regrowIn = CONFIG.bushRegrowSeconds;
  addItem(state.inventory, 'berries', CONFIG.berriesPerBush);
  addFloater(state, thing.x, thing.y - 30, `+${CONFIG.berriesPerBush} berries`, '#ff7a7a');
  return 'berries';
}
