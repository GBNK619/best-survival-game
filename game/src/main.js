// EMBERLIGHT wiring: state, the loop, clicks, keys, and staged screenshots.
// The game itself lives in the other src/ files; this file only connects them.
import { CONFIG } from './config.js';
import { createWorld, createWeather, updateWeather } from './world.js';
import { createPlayer, updatePlayer, gatherAt, eatBerry } from './player.js';
import { createInventory } from './inventory.js';
import { createBuilds, tryBuildCampfire, tryBuildWall } from './build.js';
import { createWolves, updateWolves } from './wolves.js';
import { createInput, takeClick } from './input.js';
import { render, hudButtons } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

function newGame(seed) {
  const world = createWorld(seed);
  const clear = world.clearing;
  return {
    screen: 'title',
    timeOfDay: 0.08,
    daysSurvived: 0,
    score: 0,
    wolvesScared: 0,
    hint: 'Click a tree, bush or rock near you to gather.',
    world,
    weather: createWeather(),
    player: createPlayer(clear.x, clear.y + 40),
    inventory: createInventory(),
    builds: createBuilds(),
    wolves: createWolves(),
    camera: { x: 0, y: 0 },
    floaters: [],
    time: 0,
    frozen: false,
  };
}

let state = newGame(20261130);
window.__emberlight = state;

function computeScore() {
  return state.daysSurvived * 100
    + state.inventory.woodGathered * 2
    + state.inventory.stoneGathered
    + state.wolvesScared * 15;
}

function restart() {
  state = newGame(Math.floor(Math.random() * 1000000000));
  state.screen = 'playing';
  window.__emberlight = state;
}

function stageShot(kind) {
  state.screen = 'playing';
  state.frozen = true;
  state.time = 12.5;
  const player = state.player;
  const clear = state.world.clearing;
  player.x = clear.x;
  player.y = clear.y + 40;
  const nearTree = state.world.trees.find((t) => {
    const dx = t.x - player.x;
    const dy = t.y - player.y;
    return Math.sqrt(dx * dx + dy * dy) < 320 && !t.gone;
  });
  if (kind === 'day') {
    state.timeOfDay = 0.25;
    state.inventory.wood = 8;
    state.inventory.stone = 4;
    state.inventory.berries = 3;
    if (nearTree) nearTree.hits = 1;
    state.hint = 'Gathered 8 wood. Chop more before dark.';
  } else if (kind === 'night') {
    state.timeOfDay = 0.72;
    state.daysSurvived = 1;
    state.inventory.wood = 12;
    state.inventory.stone = 6;
    state.inventory.berries = 5;
    player.health = 82;
    player.hunger = 64;
    state.builds.fires.push({ x: player.x, y: player.y + 34, lit: true, flicker: 1.2 });
    state.wolves.list = [
      { x: player.x + 165, y: player.y - 70, biteTimer: 0, scared: true, howl: 0.4 },
      { x: player.x - 175, y: player.y + 55, biteTimer: 0, scared: false, howl: 2.1 },
    ];
    state.wolves.spawnedTonight = true;
    state.wolvesScared = 1;
    state.hint = 'Night falls. The fire keeps the wolves at the edge of the light.';
  } else if (kind === 'build') {
    state.timeOfDay = 0.35;
    state.inventory.wood = 6;
    state.inventory.stone = 8;
    state.inventory.berries = 2;
    state.builds.fires.push({ x: player.x, y: player.y + 34, lit: true, flicker: 0.6 });
    state.builds.walls.push({ x: player.x - 60, y: player.y + 10, radius: 26 });
    state.builds.walls.push({ x: player.x + 60, y: player.y + 10, radius: 26 });
    state.hint = 'Campfire raised and walls up. The clearing is yours.';
  } else if (kind === 'over') {
    state.screen = 'over';
    state.timeOfDay = 0.8;
    state.daysSurvived = 2;
    state.wolvesScared = 3;
    state.inventory.wood = 4;
    state.score = 340;
    player.health = 0;
  }
  state.score = computeScore();
  if (kind === 'over') state.score = 340;
}

if (shot) stageShot(shot);

function updateCamera() {
  const cam = state.camera;
  cam.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.canvasWidth, state.player.x - CONFIG.canvasWidth / 2));
  cam.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.canvasHeight, state.player.y - CONFIG.canvasHeight / 2));
}

function handleKeys() {
  if (input.keys.has('Digit1')) {
    input.keys.delete('Digit1');
    const result = tryBuildCampfire(state);
    state.hint = result === 'built' ? 'Campfire raised. Its light scares wolves.' : 'Need 5 wood for a campfire.';
  }
  if (input.keys.has('Digit2')) {
    input.keys.delete('Digit2');
    const result = tryBuildWall(state);
    state.hint = result === 'built' ? 'Wall raised. Wolves cannot pass it.' : 'Need 3 wood for a wall.';
  }
  if (input.keys.has('KeyQ')) {
    input.keys.delete('KeyQ');
    const result = eatBerry(state);
    state.hint = result === 'ate' ? 'Ate a berry. Hunger restored a little.'
      : result === 'no-berries' ? 'No berries in the pack.' : 'Already full.';
  }
  if (input.keys.has('KeyR') && (state.screen === 'over' || state.screen === 'won')) {
    input.keys.delete('KeyR');
    restart();
  }
}

function handleClick() {
  const click = takeClick(input);
  if (!click) return;
  if (state.screen === 'title') {
    state.screen = 'playing';
    return;
  }
  if (state.screen !== 'playing') return;
  for (const b of hudButtons()) {
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      if (b.id === 'fire') {
        const result = tryBuildCampfire(state);
        state.hint = result === 'built' ? 'Campfire raised. Its light scares wolves.' : 'Need 5 wood for a campfire.';
      } else if (b.id === 'wall') {
        const result = tryBuildWall(state);
        state.hint = result === 'built' ? 'Wall raised. Wolves cannot pass it.' : 'Need 3 wood for a wall.';
      } else if (b.id === 'eat') {
        const result = eatBerry(state);
        state.hint = result === 'ate' ? 'Ate a berry. Hunger restored a little.'
          : result === 'no-berries' ? 'No berries in the pack.' : 'Already full.';
      }
      return;
    }
  }
  const worldX = click.x + state.camera.x;
  const worldY = click.y + state.camera.y;
  const result = gatherAt(state, worldX, worldY);
  if (result === 'too-far') state.hint = 'Too far. Walk closer, then click the resource.';
  else if (result === 'nothing') state.hint = 'Nothing to gather there. Aim for a tree, bush or rock.';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen && state.screen === 'playing') {
    state.time += dt;
    state.timeOfDay += dt / CONFIG.dayLengthSeconds;
    if (state.timeOfDay >= 1) {
      state.timeOfDay -= 1;
      state.daysSurvived += 1;
      if (state.daysSurvived >= CONFIG.winDays) state.screen = 'won';
    }
    updatePlayer(state, input, dt);
    updateWolves(state, dt);
    updateWeather(state.weather, state.timeOfDay, dt, state.camera);
    for (const bush of state.world.bushes) {
      if (!bush.berries && bush.regrowIn > 0) {
        bush.regrowIn -= dt;
        if (bush.regrowIn <= 0) bush.berries = true;
      }
    }
    for (const floater of state.floaters) {
      floater.y -= 22 * dt;
      floater.life -= dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);
    state.score = computeScore();
    if (state.player.health <= 0) state.screen = 'over';
    handleKeys();
  }
  handleClick();
  updateCamera();
  render(ctx, state, state.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
