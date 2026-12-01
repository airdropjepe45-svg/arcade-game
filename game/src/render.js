// Scene rendering: the starfield-and-grid backdrop, arena frame, and the draw
// order for one frame (backdrop, power-ups, bullets, enemies, boss, player,
// particles, HUD). Screen shake offsets the whole world, never the HUD.

import { ARENA, PALETTE } from './config.js';
import { drawPlayer } from './player.js';
import { drawBullets } from './bullets.js';
import { drawEnemy } from './enemies.js';
import { drawBoss } from './boss.js';
import { drawPowerup } from './powerups.js';
import { drawHud, drawTitleScreen, drawPauseScreen, drawGameOverScreen } from './hud.js';

export function createBackdrop(rng) {
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng.range(0, ARENA.width),
      y: rng.range(0, ARENA.height),
      size: rng.range(0.6, 2.1),
      phase: rng.range(0, Math.PI * 2),
      speed: rng.range(0.4, 1.6),
    });
  }
  return { stars };
}

function drawBackdrop(ctx, backdrop, time, slowmo) {
  ctx.fillStyle = PALETTE.bgDeep;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Slow-mo tints the whole arena blue so the state reads at a glance.
  if (slowmo) {
    ctx.fillStyle = 'rgba(40, 90, 255, 0.10)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  }

  const grid = 48;
  ctx.strokeStyle = PALETTE.bgGrid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = grid; x < ARENA.width; x += grid) {
    ctx.moveTo(x, ARENA.hudTop);
    ctx.lineTo(x, ARENA.height);
  }
  for (let y = ARENA.hudTop + grid; y < ARENA.height; y += grid) {
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA.width, y);
  }
  ctx.stroke();

  for (const s of backdrop.stars) {
    const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Arena frame.
  ctx.strokeStyle = 'rgba(110, 150, 255, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, ARENA.hudTop + 1, ARENA.width - 2, ARENA.height - ARENA.hudTop - 2);
}

export function renderFrame(ctx, game, player, bullets, enemies, powerups, particles, backdrop, time) {
  const shake = particles.shakeOffset();
  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawBackdrop(ctx, backdrop, time, player.slowmo > 0);
  for (const p of powerups) drawPowerup(ctx, p, time);
  drawBullets(ctx, bullets);
  for (const e of enemies) drawEnemy(ctx, e, time);
  if (game.boss) drawBoss(ctx, game.boss, time);
  drawPlayer(ctx, player, time);
  particles.draw(ctx);
  ctx.restore();

  if (game.state === 'title') {
    drawTitleScreen(ctx, game, time);
  } else {
    drawHud(ctx, game, player, time);
    if (game.state === 'paused') drawPauseScreen(ctx);
    if (game.state === 'gameover') drawGameOverScreen(ctx, game, false, time);
    if (game.state === 'victory') drawGameOverScreen(ctx, game, true, time);
  }
}
