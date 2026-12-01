// The boss: a hex-core dreadnought that cycles four readable bullet patterns —
// radial ring, twin spiral, aimed fan, and a telegraphed charge. Its health bar
// lives in the HUD; the fight ends the wave.

import { ARENA, BOSS, PALETTE } from './config.js';
import { spawnEnemyBullet } from './bullets.js';

export function createBoss(bossIndex) {
  const hp = BOSS.baseHp + BOSS.hpPerBoss * bossIndex;
  return {
    kind: 'boss',
    x: ARENA.width / 2,
    y: ARENA.hudTop + 120,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: BOSS.radius,
    hp,
    maxHp: hp,
    score: BOSS.score,
    pattern: 0,
    patternTimer: 3.2,
    fireTimer: 0.6,
    spiralAngle: 0,
    state: 'enter',
    stateTimer: 1.4,
    chargeX: 0,
    chargeY: 0,
    flash: 0,
    spawnIn: 0,
    wobble: 0,
  };
}

const PATTERN_TIME = 3.4;

function fireRadial(boss, bullets, count, speed, offset) {
  for (let i = 0; i < count; i++) {
    const a = offset + (i / count) * Math.PI * 2;
    spawnEnemyBullet(bullets, boss.x + Math.cos(a) * (boss.radius + 6), boss.y + Math.sin(a) * (boss.radius + 6), a, speed);
  }
}

function fireFan(boss, bullets, player, count, spread, speed) {
  const base = Math.atan2(player.y - boss.y, player.x - boss.x);
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const a = base + t * spread;
    spawnEnemyBullet(bullets, boss.x + Math.cos(a) * (boss.radius + 6), boss.y + Math.sin(a) * (boss.radius + 6), a, speed);
  }
}

export function updateBoss(boss, dt, player, bullets, audio, time) {
  boss.flash = Math.max(0, boss.flash - dt * 6);
  boss.wobble += dt;
  boss.stateTimer -= dt;
  const enraged = boss.hp < boss.maxHp * 0.35;
  const rate = enraged ? 0.72 : 1;

  if (boss.state === 'enter') {
    boss.y += 55 * dt;
    if (boss.stateTimer <= 0) {
      boss.state = 'fight';
      boss.patternTimer = PATTERN_TIME;
    }
    return;
  }
  if (boss.state === 'chargeTele') {
    boss.chargeX = player.x;
    boss.chargeY = player.y;
    boss.vx *= 1 - 4 * dt;
    boss.vy *= 1 - 4 * dt;
    if (boss.stateTimer <= 0) {
      boss.state = 'charge';
      boss.stateTimer = 0.62;
      const a = Math.atan2(boss.chargeY - boss.y, boss.chargeX - boss.x);
      boss.vx = Math.cos(a) * 430;
      boss.vy = Math.sin(a) * 430;
    }
  } else if (boss.state === 'charge') {
    if (boss.stateTimer <= 0) {
      boss.state = 'fight';
      boss.patternTimer = PATTERN_TIME;
      fireRadial(boss, bullets, 18, BOSS.bulletSpeed * 0.8, boss.spiralAngle);
      audio.enemyShoot();
    }
  } else {
    // Fight: drift in a slow lissajous above the arena's middle.
    const tx = ARENA.width / 2 + Math.sin(time * 0.45) * 240;
    const ty = ARENA.hudTop + 150 + Math.sin(time * 0.9) * 46;
    boss.vx = (tx - boss.x) * 1.6;
    boss.vy = (ty - boss.y) * 1.6;
    boss.patternTimer -= dt;
    boss.fireTimer -= dt;
    if (boss.patternTimer <= 0) {
      boss.pattern = (boss.pattern + 1) % 4;
      boss.patternTimer = PATTERN_TIME;
      if (boss.pattern === 3) {
        boss.state = 'chargeTele';
        boss.stateTimer = 0.7;
      }
    }
    if (boss.fireTimer <= 0 && player.alive) {
      if (boss.pattern === 0) {
        boss.fireTimer = 1.15 * rate;
        fireRadial(boss, bullets, 22, BOSS.bulletSpeed, boss.spiralAngle);
        boss.spiralAngle += 0.22;
      } else if (boss.pattern === 1) {
        boss.fireTimer = 0.11 * rate;
        boss.spiralAngle += 0.42;
        spawnEnemyBullet(bullets, boss.x, boss.y, boss.spiralAngle, BOSS.bulletSpeed * 1.05);
        spawnEnemyBullet(bullets, boss.x, boss.y, boss.spiralAngle + Math.PI, BOSS.bulletSpeed * 1.05);
      } else if (boss.pattern === 2) {
        boss.fireTimer = 0.85 * rate;
        fireFan(boss, bullets, player, enraged ? 7 : 5, 0.62, BOSS.bulletSpeed * 1.25);
      }
      audio.enemyShoot();
    }
  }

  boss.x += boss.vx * dt;
  boss.y += boss.vy * dt;
  boss.x = Math.min(ARENA.width - boss.radius, Math.max(boss.radius, boss.x));
  boss.y = Math.min(ARENA.height - boss.radius, Math.max(ARENA.hudTop + boss.radius, boss.y));
}

export function drawBoss(ctx, boss, time) {
  ctx.save();
  ctx.translate(boss.x, boss.y);
  const flashColor = boss.flash > 0.4 ? '#ffffff' : null;
  const tele = boss.state === 'chargeTele' && Math.floor(time * 14) % 2 === 0;

  // Outer rotating hex ring.
  ctx.save();
  ctx.rotate(time * 0.5);
  ctx.fillStyle = flashColor || (tele ? '#ffffff' : PALETTE.boss);
  ctx.strokeStyle = 'rgba(4, 6, 18, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * boss.radius;
    const py = Math.sin(a) * boss.radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Inner counter-rotating ring.
  ctx.save();
  ctx.rotate(-time * 0.9);
  ctx.fillStyle = '#7a1030';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * boss.radius * 0.66;
    const py = Math.sin(a) * boss.radius * 0.66;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Glowing core.
  const pulse = 0.85 + 0.15 * Math.sin(time * 6);
  ctx.fillStyle = PALETTE.bossCore;
  ctx.beginPath();
  ctx.arc(0, 0, boss.radius * 0.3 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, boss.radius * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
