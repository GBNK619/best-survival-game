// Every pixel of EMBERLIGHT: the clearing, the night dark with firelight holes,
// the wanderer, the wolves, and the HUD in the same warm art as the world.
import { CONFIG } from './config.js';
import { daylightAt, isNight } from './world.js';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = CONFIG.canvasWidth;
lightCanvas.height = CONFIG.canvasHeight;

export function hudButtons() {
  return [
    { id: 'fire', label: '1 Campfire', cost: '5 wood', x: 548, y: 540, w: 120, h: 44 },
    { id: 'wall', label: '2 Wall', cost: '3 wood', x: 676, y: 540, w: 100, h: 44 },
    { id: 'eat', label: 'Q Eat berry', cost: '+25 hunger', x: 784, y: 540, w: 120, h: 44 },
  ];
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 26, 18, 0.78)';
  ctx.strokeStyle = 'rgba(216, 201, 163, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, Math.max(0, (w - 2) * frac), h - 2, 4);
  ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

function drawTree(ctx, tree, time) {
  const sway = Math.sin(time * 0.7 + tree.sway) * 0.03;
  ctx.save();
  ctx.translate(tree.x, tree.y);
  ctx.rotate(sway);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-4 * tree.size, -6, 8 * tree.size, 14);
  const greens = ['#2c5a34', '#356b3d', '#3f7d46'];
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 9) * tree.size;
    const y = -8 - i * 20 * tree.size;
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(0, y - 18 * tree.size);
    ctx.lineTo(-w / 2, y + 12 * tree.size);
    ctx.lineTo(w / 2, y + 12 * tree.size);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.fillStyle = '#8a9299';
  ctx.beginPath();
  ctx.moveTo(rock.x - 18 * rock.size, rock.y + 8);
  ctx.lineTo(rock.x - 10 * rock.size, rock.y - 12 * rock.size);
  ctx.lineTo(rock.x + 8 * rock.size, rock.y - 14 * rock.size);
  ctx.lineTo(rock.x + 18 * rock.size, rock.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a7b0b8';
  ctx.beginPath();
  ctx.moveTo(rock.x - 10 * rock.size, rock.y - 12 * rock.size);
  ctx.lineTo(rock.x + 8 * rock.size, rock.y - 14 * rock.size);
  ctx.lineTo(rock.x + 2 * rock.size, rock.y - 2);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, bush) {
  ctx.fillStyle = '#2f6b35';
  ctx.beginPath();
  ctx.arc(bush.x - 8 * bush.size, bush.y, 11 * bush.size, 0, Math.PI * 2);
  ctx.arc(bush.x + 8 * bush.size, bush.y, 11 * bush.size, 0, Math.PI * 2);
  ctx.arc(bush.x, bush.y - 7 * bush.size, 12 * bush.size, 0, Math.PI * 2);
  ctx.fill();
  if (bush.berries) {
    ctx.fillStyle = '#ff6b6b';
    for (const [ox, oy] of [[-8, -4], [6, -8], [0, 2], [10, 3], [-2, -10]]) {
      ctx.beginPath();
      ctx.arc(bush.x + ox * bush.size, bush.y + oy * bush.size, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFire(ctx, fire, time) {
  const flick = Math.sin(time * 9 + fire.flicker) * 2;
  ctx.fillStyle = '#7d838a';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(fire.x + Math.cos(a) * 16, fire.y + Math.sin(a) * 10, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fire.x - 10, fire.y + 2);
  ctx.lineTo(fire.x + 10, fire.y - 2);
  ctx.moveTo(fire.x - 10, fire.y - 2);
  ctx.lineTo(fire.x + 10, fire.y + 2);
  ctx.stroke();
  const flame = (scale, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(fire.x, fire.y - 26 * scale + flick);
    ctx.quadraticCurveTo(fire.x + 11 * scale, fire.y - 4, fire.x, fire.y + 4);
    ctx.quadraticCurveTo(fire.x - 11 * scale, fire.y - 4, fire.x, fire.y - 26 * scale + flick);
    ctx.fill();
  };
  flame(1, '#ff7b24');
  flame(0.62, '#ffb347');
  flame(0.32, '#ffe08a');
}

function drawWall(ctx, wall) {
  ctx.fillStyle = '#6b4a26';
  ctx.fillRect(wall.x - 24, wall.y - 18, 48, 34);
  ctx.strokeStyle = '#4a3016';
  ctx.lineWidth = 2;
  for (const ox of [-16, 0, 16]) {
    ctx.beginPath();
    ctx.moveTo(wall.x + ox, wall.y - 18);
    ctx.lineTo(wall.x + ox, wall.y + 16);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8a6a3a';
  ctx.beginPath();
  ctx.moveTo(wall.x - 24, wall.y - 2);
  ctx.lineTo(wall.x + 24, wall.y - 2);
  ctx.stroke();
}

function drawWolf(ctx, wolf, player, time) {
  const angle = Math.atan2(player.y - wolf.y, player.x - wolf.x);
  ctx.save();
  ctx.translate(wolf.x, wolf.y);
  ctx.rotate(angle);
  ctx.fillStyle = '#5d6470';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.lineTo(20, -16);
  ctx.lineTo(24, -6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, 8);
  ctx.lineTo(20, 16);
  ctx.lineTo(24, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e7683';
  ctx.beginPath();
  ctx.arc(20, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3f47';
  ctx.beginPath();
  ctx.arc(27, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(20, -4, 2.4, 0, Math.PI * 2);
  ctx.arc(20, 4, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a4f58';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.quadraticCurveTo(-28, -6 + Math.sin(time * 6 + wolf.howl) * 3, -30, -10);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(ctx, player, time) {
  const bob = player.moving ? Math.sin(time * 10) * 2 : 0;
  ctx.save();
  ctx.translate(player.x, player.y + bob * 0.4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e5d54';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.quadraticCurveTo(14, -6, 12, 12);
  ctx.lineTo(-12, 12);
  ctx.quadraticCurveTo(-14, -6, 0, -20);
  ctx.fill();
  ctx.fillStyle = '#24463f';
  ctx.beginPath();
  ctx.arc(0, -12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -11, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e5d54';
  ctx.beginPath();
  ctx.arc(0, -14, 6, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(13, 2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function render(ctx, state, time) {
  const cam = state.camera;
  const light = daylightAt(state.timeOfDay);
  const night = isNight(state.timeOfDay);
  ctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.fillStyle = night ? '#1c2f22' : '#2e4d33';
  ctx.fillRect(cam.x - 20, cam.y - 20, CONFIG.canvasWidth + 40, CONFIG.canvasHeight + 40);
  const clear = state.world.clearing;
  ctx.fillStyle = night ? '#3a3126' : '#6b5a38';
  ctx.beginPath();
  ctx.ellipse(clear.x, clear.y, clear.radius, clear.radius * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  for (const g of state.world.grass) {
    if (g.x < cam.x - 20 || g.x > cam.x + CONFIG.canvasWidth + 20) continue;
    if (g.y < cam.y - 20 || g.y > cam.y + CONFIG.canvasHeight + 20) continue;
    const sway = Math.sin(time * 1.2 + g.sway) * 2;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + sway, g.y - (g.tall ? 10 : 6));
    ctx.stroke();
  }
  const drawables = [];
  for (const tree of state.world.trees) if (!tree.gone) drawables.push({ y: tree.y, fn: () => drawTree(ctx, tree, time) });
  for (const rock of state.world.rocks) if (!rock.gone) drawables.push({ y: rock.y, fn: () => drawRock(ctx, rock) });
  for (const bush of state.world.bushes) drawables.push({ y: bush.y, fn: () => drawBush(ctx, bush) });
  for (const wall of state.builds.walls) drawables.push({ y: wall.y, fn: () => drawWall(ctx, wall) });
  for (const fire of state.builds.fires) drawables.push({ y: fire.y, fn: () => drawFire(ctx, fire, time) });
  for (const wolf of state.wolves.list) drawables.push({ y: wolf.y, fn: () => drawWolf(ctx, wolf, state.player, time) });
  drawables.push({ y: state.player.y, fn: () => drawPlayer(ctx, state.player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  for (const p of state.weather.particles) {
    if (p.kind === 'rain') {
      ctx.strokeStyle = 'rgba(180, 200, 220, 0.5)';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 3, p.y + 14);
      ctx.stroke();
    } else if (p.kind === 'firefly') {
      ctx.fillStyle = `rgba(255, 220, 120, ${0.4 + 0.4 * Math.sin(time * 3 + p.hue * 9)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.hue > 0.5 ? 'rgba(214, 164, 60, 0.7)' : 'rgba(180, 110, 50, 0.7)';
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.hue * 6.28);
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    }
  }
  ctx.restore();

  // Night dark, punched through by lantern light and campfire glow.
  if (light < 0.9) {
    const lctx = lightCanvas.getContext('2d');
    lctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(8, 10, 38, ${(1 - light) * 0.82})`;
    lctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    lctx.globalCompositeOperation = 'destination-out';
    const hole = (wx, wy, radius, strength) => {
      const sx = wx - cam.x;
      const sy = wy - cam.y;
      const grad = lctx.createRadialGradient(sx, sy, 10, sx, sy, radius);
      grad.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(sx, sy, radius, 0, Math.PI * 2);
      lctx.fill();
    };
    hole(state.player.x, state.player.y, 150, 0.85);
    for (const fire of state.builds.fires) {
      hole(fire.x, fire.y, CONFIG.fireLightRadius + Math.sin(time * 9 + fire.flicker) * 8, 0.95);
    }
    ctx.drawImage(lightCanvas, 0, 0);
  }

  // Floating pickup notes.
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / 1.2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  drawHud(ctx, state, light, night);
  if (state.screen === 'title') drawTitle(ctx);
  if (state.screen === 'over') drawEnd(ctx, state, 'The night took you.', 'The wolves and the cold win this time.');
  if (state.screen === 'won') drawEnd(ctx, state, 'You survived 3 nights.', 'The fire held, the pack held, and dawn came.');
}

function drawHud(ctx, state, light, night) {
  const player = state.player;
  const day = Math.floor(state.timeOfDay * 1) + state.daysSurvived + 1;
  panel(ctx, 12, 12, 252, 88);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`DAY ${day}`, 24, 30);
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(night ? '☾' : '☀', 96, 30);
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#d8c9a3';
  ctx.fillText(night ? 'Night: wolves hunt' : 'Daylight: gather and build', 126, 30);
  bar(ctx, 24, 48, 228, 16, player.health / CONFIG.maxHealth, '#c0392b', `Health ${Math.ceil(player.health)}`);
  bar(ctx, 24, 70, 228, 16, player.hunger / CONFIG.maxHunger, '#e08a1e', `Hunger ${Math.ceil(player.hunger)}`);

  panel(ctx, 696, 12, 252, 88);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Score ${state.score}`, 710, 32);
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#d8c9a3';
  ctx.fillText(`Wolves scared off: ${state.wolvesScared}`, 710, 56);
  ctx.fillText(`Wood gathered: ${state.inventory.woodGathered}`, 710, 78);

  panel(ctx, 12, 536, 520, 52);
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  const slots = [
    ['Wood', state.inventory.wood, '#e8b34b'],
    ['Stone', state.inventory.stone, '#cfd6dd'],
    ['Berries', state.inventory.berries, '#ff7a7a'],
  ];
  let x = 28;
  for (const [name, count, color] of slots) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, 562, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.fillText(`${name} ${count}`, x + 12, 562);
    x += 118;
  }
  ctx.fillStyle = '#d8c9a3';
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(state.hint, 28, 582);

  for (const b of hudButtons()) {
    const afford = b.id === 'fire'
      ? state.inventory.wood >= CONFIG.campfireCost
      : b.id === 'wall'
        ? state.inventory.wood >= CONFIG.wallCost
        : state.inventory.berries > 0;
    ctx.fillStyle = afford ? '#7a4a1e' : 'rgba(60, 50, 40, 0.8)';
    ctx.strokeStyle = '#d8a04a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 17);
    ctx.fillStyle = '#d8c9a3';
    ctx.font = '11px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(b.cost, b.x + b.w / 2, b.y + 33);
  }
  ctx.textAlign = 'left';
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(8, 14, 10, 0.72)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERLIGHT', CONFIG.canvasWidth / 2, 190);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Survive the Long Night', CONFIG.canvasWidth / 2, 232);
  ctx.fillStyle = '#d8c9a3';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Gather wood, stone and berries by day. Raise a campfire before dark.', CONFIG.canvasWidth / 2, 290);
  ctx.fillText('Wolves hunt at night. Firelight drives them off. Survive 3 days.', CONFIG.canvasWidth / 2, 314);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Click to start', CONFIG.canvasWidth / 2, 380);
  ctx.fillStyle = '#d8c9a3';
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WASD or arrows to move, click to gather, 1 campfire, 2 wall, Q eat a berry', CONFIG.canvasWidth / 2, 414);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state, title, line) {
  ctx.fillStyle = 'rgba(8, 14, 10, 0.78)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(title, CONFIG.canvasWidth / 2, 220);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '18px Georgia, serif';
  ctx.fillText(line, CONFIG.canvasWidth / 2, 262);
  ctx.fillStyle = '#d8c9a3';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Score ${state.score}   Days survived ${state.daysSurvived}   Wolves scared off ${state.wolvesScared}`, CONFIG.canvasWidth / 2, 306);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press R to try again', CONFIG.canvasWidth / 2, 360);
  ctx.textAlign = 'left';
}
