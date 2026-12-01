// Player and enemy bullets. Enemy bullets carry a `skimmed` flag: the first time one
// crosses the player's skim ring without hitting, it pays out once and never again.

import { ARENA, PALETTE, PLAYER, SKIM } from './config.js';

export function createBullets() {
  return { player: [], enemy: [] };
}

export function spawnPlayerBullet(bullets, x, y, angle) {
  bullets.player.push({
    x, y,
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: PLAYER.bulletRadius,
  });
}

export function firePlayerWeapons(bullets, player) {
  const spread = player.spread > 0;
  const angles = spread ? [-0.16, 0, 0.16] : [0];
  for (const off of angles) {
    const a = player.angle + off;
    const mx = player.x + Math.cos(a) * (player.radius + 8);
    const my = player.y + Math.sin(a) * (player.radius + 8);
    spawnPlayerBullet(bullets, mx, my, a);
  }
}

export function spawnEnemyBullet(bullets, x, y, angle, speed) {
  bullets.enemy.push({
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 4.5,
    skimmed: false,
    wasOutside: true,
  });
}

function insideArena(b, margin) {
  return b.x > -margin && b.x < ARENA.width + margin && b.y > -margin && b.y < ARENA.height + margin;
}

// Advances bullets; returns events: skimHits (bullets that skimmed the player this step).
export function updateBullets(bullets, dt, player, events) {
  for (let i = bullets.player.length - 1; i >= 0; i--) {
    const b = bullets.player[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (!insideArena(b, 30)) bullets.player.splice(i, 1);
  }
  for (let i = bullets.enemy.length - 1; i >= 0; i--) {
    const b = bullets.enemy[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (!insideArena(b, 30)) {
      bullets.enemy.splice(i, 1);
      continue;
    }
    if (player.alive && !b.skimmed) {
      const d = Math.hypot(b.x - player.x, b.y - player.y);
      if (d > SKIM.skimRadius) b.wasOutside = true;
      if (b.wasOutside && d <= SKIM.skimRadius && d > SKIM.hitRadius) {
        b.skimmed = true;
        events.skims.push(b);
      }
    }
  }
}

export function drawBullets(ctx, bullets) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = PALETTE.playerBullet;
  for (const b of bullets.player) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of bullets.enemy) {
    ctx.fillStyle = b.skimmed ? '#ff9db0' : PALETTE.enemyBullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function clearBullets(bullets, keepPlayer = false) {
  if (!keepPlayer) bullets.player.length = 0;
  bullets.enemy.length = 0;
}
