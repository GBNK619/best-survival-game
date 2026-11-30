// The night threat: wolves that spawn at dusk, hunt the wanderer, and flee
// from campfire light. A scared wolf counts toward the score once per night.
import { CONFIG } from './config.js';
import { collideWalls, nearFire } from './build.js';

export function createWolves() {
  return { list: [], spawnedTonight: false };
}

function spawnWolves(state) {
  const wolves = state.wolves;
  for (let i = 0; i < CONFIG.wolfSpawnPerNight; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 520 + Math.random() * 160;
    wolves.list.push({
      x: state.player.x + Math.cos(angle) * dist,
      y: state.player.y + Math.sin(angle) * dist,
      biteTimer: 0,
      scared: false,
      howl: Math.random() * 6.28,
    });
  }
  wolves.spawnedTonight = true;
}

export function updateWolves(state, dt) {
  const wolves = state.wolves;
  const player = state.player;
  if (state.timeOfDay >= 0.5 && !wolves.spawnedTonight) spawnWolves(state);
  if (state.timeOfDay < 0.5) {
    wolves.list = [];
    wolves.spawnedTonight = false;
    return;
  }
  for (const wolf of wolves.list) {
    wolf.biteTimer = Math.max(0, wolf.biteTimer - dt);
    const fire = nearFire(state.builds, wolf.x, wolf.y);
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    let speed = CONFIG.wolfSpeed;
    let mx = dx / dist;
    let my = dy / dist;
    if (fire && dist < CONFIG.wolfScareRadius + 60) {
      // Firelight drives the wolf off, and scares it for the score.
      mx = -mx;
      my = -my;
      speed = CONFIG.wolfFleeSpeed;
      if (!wolf.scared) {
        wolf.scared = true;
        state.wolvesScared += 1;
      }
    }
    wolf.x += mx * speed * dt;
    wolf.y += my * speed * dt;
    collideWalls(state.builds, wolf, 14);
    wolf.x = Math.max(20, Math.min(CONFIG.worldWidth - 20, wolf.x));
    wolf.y = Math.max(20, Math.min(CONFIG.worldHeight - 20, wolf.y));
    if (dist < 30 && wolf.biteTimer <= 0 && !fire) {
      wolf.biteTimer = CONFIG.wolfBiteCooldown;
      player.health = Math.max(0, player.health - CONFIG.wolfBiteDamage);
      player.hurtTimer = 0.5;
      player.x += (dx / dist) * -26;
      player.y += (dy / dist) * -26;
    }
  }
  wolves.list = wolves.list.filter((w) => {
    const dx = w.x - player.x;
    const dy = w.y - player.y;
    return Math.sqrt(dx * dx + dy * dy) < 1400;
  });
}
