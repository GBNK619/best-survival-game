// The pine clearing: terrain, resources, day and night, and weather.
// Everything here is data and pure functions over that data, no drawing.
import { CONFIG } from './config.js';
import { mulberry32, range } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    grass: [],
    clearing: { x: CONFIG.worldWidth / 2, y: CONFIG.worldHeight / 2, radius: 260 },
  };
  const clear = world.clearing;
  const farFromClearing = (x, y, pad) => {
    const dx = x - clear.x;
    const dy = y - clear.y;
    return Math.sqrt(dx * dx + dy * dy) > clear.radius + pad;
  };
  for (let i = 0; i < 90; i++) {
    const x = range(rng, 60, CONFIG.worldWidth - 60);
    const y = range(rng, 60, CONFIG.worldHeight - 60);
    if (!farFromClearing(x, y, 40)) continue;
    world.trees.push({ x, y, size: range(rng, 0.8, 1.3), hits: 0, gone: false, sway: rng() * 6.28 });
  }
  for (let i = 0; i < 26; i++) {
    const x = range(rng, 60, CONFIG.worldWidth - 60);
    const y = range(rng, 60, CONFIG.worldHeight - 60);
    if (!farFromClearing(x, y, 20)) continue;
    world.rocks.push({ x, y, size: range(rng, 0.7, 1.2), hits: 0, gone: false });
  }
  for (let i = 0; i < 34; i++) {
    const x = range(rng, 60, CONFIG.worldWidth - 60);
    const y = range(rng, 60, CONFIG.worldHeight - 60);
    if (!farFromClearing(x, y, 10)) continue;
    world.bushes.push({ x, y, size: range(rng, 0.8, 1.2), berries: true, regrowIn: 0 });
  }
  for (let i = 0; i < 320; i++) {
    world.grass.push({
      x: range(rng, 20, CONFIG.worldWidth - 20),
      y: range(rng, 20, CONFIG.worldHeight - 20),
      sway: rng() * 6.28,
      tall: rng() > 0.6,
    });
  }
  return world;
}

// timeOfDay runs 0 to 1 across one day. 0 is dawn, 0.5 is dusk, the second half is night.
export function daylightAt(timeOfDay) {
  if (timeOfDay < 0.5) {
    return 0.55 + 0.45 * Math.sin((Math.PI * timeOfDay) / 0.5);
  }
  return 0.12 + 0.1 * Math.sin((Math.PI * (timeOfDay - 0.5)) / 0.5);
}

export function isNight(timeOfDay) {
  return timeOfDay >= 0.5;
}

export function createWeather() {
  return { raining: false, rainTimer: 30, particles: [] };
}

// Drifting leaves by day, fireflies by night, rain streaks when it rains.
// Particles are visual only and never change the game state.
export function updateWeather(weather, timeOfDay, dt, camera) {
  weather.rainTimer -= dt;
  if (weather.rainTimer <= 0) {
    weather.raining = !weather.raining;
    weather.rainTimer = weather.raining ? 12 : 40;
  }
  const night = isNight(timeOfDay);
  const want = weather.raining ? 90 : night ? 40 : 26;
  while (weather.particles.length < want) {
    weather.particles.push({
      x: camera.x + Math.random() * CONFIG.canvasWidth,
      y: camera.y + Math.random() * CONFIG.canvasHeight,
      vx: weather.raining ? -40 : (Math.random() - 0.5) * 24,
      vy: weather.raining ? 420 : (Math.random() - 0.5) * 18,
      life: 2 + Math.random() * 3,
      kind: weather.raining ? 'rain' : night ? 'firefly' : 'leaf',
      hue: Math.random(),
    });
  }
  for (const p of weather.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  weather.particles = weather.particles.filter((p) => p.life > 0);
}
