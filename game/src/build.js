// Building: a campfire that lights the night and scares wolves, and wooden
// walls that block them. Both are paid for in wood from the pack.
import { CONFIG } from './config.js';
import { hasItem, spendItem } from './inventory.js';

export function createBuilds() {
  return { fires: [], walls: [] };
}

export function tryBuildCampfire(state) {
  if (!hasItem(state.inventory, 'wood', CONFIG.campfireCost)) return 'need-wood';
  spendItem(state.inventory, 'wood', CONFIG.campfireCost);
  state.builds.fires.push({
    x: state.player.x,
    y: state.player.y + 34,
    lit: true,
    flicker: Math.random() * 6.28,
  });
  return 'built';
}

export function tryBuildWall(state) {
  if (!hasItem(state.inventory, 'wood', CONFIG.wallCost)) return 'need-wood';
  spendItem(state.inventory, 'wood', CONFIG.wallCost);
  const angle = state.player.facing;
  state.builds.walls.push({
    x: state.player.x + Math.cos(angle) * 44,
    y: state.player.y + Math.sin(angle) * 44,
    radius: 26,
  });
  return 'built';
}

// True when a point sits inside any lit campfire's glow.
export function nearFire(builds, x, y) {
  for (const fire of builds.fires) {
    if (!fire.lit) continue;
    const dx = x - fire.x;
    const dy = y - fire.y;
    if (Math.sqrt(dx * dx + dy * dy) < CONFIG.fireLightRadius) return fire;
  }
  return null;
}

// Push a moving thing out of a wall it walked into. Returns true when it hit one.
export function collideWalls(builds, thing, radius) {
  for (const wall of builds.walls) {
    const dx = thing.x - wall.x;
    const dy = thing.y - wall.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const min = wall.radius + radius;
    if (dist > 0 && dist < min) {
      thing.x = wall.x + (dx / dist) * min;
      thing.y = wall.y + (dy / dist) * min;
      return true;
    }
  }
  return false;
}
