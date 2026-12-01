// The player ship: thrust movement, mouse aim, twin cannons and the skim aura ring.
// The faint ring around the ship is the skim zone — bullets crossing it feed the multiplier.

import { ARENA, PALETTE, PLAYER, SKIM } from './config.js';

export function createPlayer() {
  return {
    x: ARENA.width / 2,
    y: ARENA.height - 150,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    alive: true,
    invuln: 0,
    respawnTimer: 0,
    fireTimer: 0,
    thrust: 0,
    shield: 0,
    rapid: 0,
    spread: 0,
    magnet: 0,
    slowmo: 0,
    skimFlash: 0,
  };
}

export function resetPlayer(player) {
  player.x = ARENA.width / 2;
  player.y = ARENA.height - 150;
  player.vx = 0;
  player.vy = 0;
  player.alive = true;
  player.invuln = 0;
  player.respawnTimer = 0;
  player.fireTimer = 0;
  player.shield = 0;
  player.rapid = 0;
  player.spread = 0;
  player.magnet = 0;
  player.slowmo = 0;
  player.skimFlash = 0;
}

export function updatePlayer(player, dt, axis, aim, particles) {
  player.invuln = Math.max(0, player.invuln - dt);
  player.skimFlash = Math.max(0, player.skimFlash - dt * 3.2);
  player.shield = Math.max(0, player.shield - dt);
  player.rapid = Math.max(0, player.rapid - dt);
  player.spread = Math.max(0, player.spread - dt);
  player.magnet = Math.max(0, player.magnet - dt);
  player.slowmo = Math.max(0, player.slowmo - dt);
  if (!player.alive) return;

  player.vx += axis.x * PLAYER.accel * dt;
  player.vy += axis.y * PLAYER.accel * dt;
  const damp = Math.max(0, 1 - PLAYER.friction * dt);
  player.vx *= damp;
  player.vy *= damp;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > PLAYER.speed) {
    player.vx = (player.vx / speed) * PLAYER.speed;
    player.vy = (player.vy / speed) * PLAYER.speed;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  const minX = ARENA.wallPad + player.radius;
  const maxX = ARENA.width - ARENA.wallPad - player.radius;
  const minY = ARENA.hudTop + player.radius;
  const maxY = ARENA.height - ARENA.wallPad - player.radius;
  player.x = Math.min(maxX, Math.max(minX, player.x));
  player.y = Math.min(maxY, Math.max(minY, player.y));

  player.angle = Math.atan2(aim.y - player.y, aim.x - player.x);
  player.thrust = Math.min(1, speed / PLAYER.speed);
  if (player.thrust > 0.25) {
    const bx = player.x - Math.cos(player.angle) * (player.radius + 3);
    const by = player.y - Math.sin(player.angle) * (player.radius + 3);
    particles.trail(bx, by, PALETTE.player);
  }
}

export function playerFireInterval(player) {
  return player.rapid > 0 ? PLAYER.fireInterval * 0.45 : PLAYER.fireInterval;
}

export function drawPlayer(ctx, player, time) {
  if (!player.alive) return;
  const blink = player.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);

  // Skim zone ring: the visible promise that close calls pay.
  const ringPulse = 0.5 + 0.5 * Math.sin(time * 5);
  ctx.globalAlpha = blink ? 0.25 : 0.35 + 0.3 * ringPulse + player.skimFlash * 0.4;
  ctx.strokeStyle = player.skimFlash > 0.1 ? PALETTE.gold : PALETTE.player;
  ctx.lineWidth = player.skimFlash > 0.1 ? 3 : 1.6;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, SKIM.skimRadius, time * 0.8, time * 0.8 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  if (player.shield > 0) {
    ctx.globalAlpha = 0.5 + 0.25 * Math.sin(time * 7);
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.rotate(player.angle);
  if (blink) ctx.globalAlpha = 0.35;
  // Engine flame.
  if (player.thrust > 0.1) {
    const flame = 8 + player.thrust * 12 + Math.sin(time * 31) * 2.5;
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(-player.radius - 1, -4);
    ctx.lineTo(-player.radius - flame, 0);
    ctx.lineTo(-player.radius - 1, 4);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a bold arrowhead with a bright core.
  ctx.fillStyle = PALETTE.player;
  ctx.strokeStyle = '#0b2b3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.radius + 7, 0);
  ctx.lineTo(-player.radius, -player.radius + 1);
  ctx.lineTo(-player.radius + 5, 0);
  ctx.lineTo(-player.radius, player.radius - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(2, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}
