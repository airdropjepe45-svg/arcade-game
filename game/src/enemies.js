// Three enemy kinds with readable silhouettes and distinct behavior:
// chaser (magenta diamond, hunts you), shooter (orange pentagon, keeps its distance
// and fires aimed shots), dasher (cyan dart, telegraphs then lunges).

import { ARENA, ENEMY, PALETTE } from './config.js';
import { spawnEnemyBullet } from './bullets.js';

export function spawnEnemy(kind, x, y, waveScale = 1) {
  const spec = ENEMY[kind];
  return {
    kind,
    x, y,
    vx: 0, vy: 0,
    angle: 0,
    radius: spec.radius,
    hp: Math.round(spec.hp * waveScale),
    maxHp: Math.round(spec.hp * waveScale),
    score: spec.score,
    fireTimer: 0.8 + Math.random() * 0.8,
    state: 'approach',
    stateTimer: 0,
    dashX: 0,
    dashY: 0,
    flash: 0,
    spawnIn: 0.45,
    wobble: Math.random() * Math.PI * 2,
  };
}

export function spawnPosition(rng) {
  const edge = rng.int(0, 3);
  const m = 26;
  if (edge === 0) return { x: rng.range(m, ARENA.width - m), y: ARENA.hudTop + m };
  if (edge === 1) return { x: rng.range(m, ARENA.width - m), y: ARENA.height - m };
  if (edge === 2) return { x: m, y: rng.range(ARENA.hudTop + m, ARENA.height - m) };
  return { x: ARENA.width - m, y: rng.range(ARENA.hudTop + m, ARENA.height - m) };
}

function steerToward(e, tx, ty, speed, turnRate, dt) {
  const want = Math.atan2(ty - e.y, tx - e.x);
  let diff = want - e.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));
  e.angle += turn;
  e.vx = Math.cos(e.angle) * speed;
  e.vy = Math.sin(e.angle) * speed;
}

function updateChaser(e, dt, player) {
  const spec = ENEMY.chaser;
  steerToward(e, player.x, player.y, spec.speed, spec.turnRate, dt);
}

function updateShooter(e, dt, player, bullets, audio) {
  const spec = ENEMY.shooter;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  e.angle = Math.atan2(dy, dx);
  const strafe = Math.sin(e.wobble) > 0 ? 1 : -1;
  let mx = 0;
  let my = 0;
  if (dist > spec.keepDistance + 24) {
    mx = (dx / dist) * spec.speed;
    my = (dy / dist) * spec.speed;
  } else if (dist < spec.keepDistance - 34) {
    mx = -(dx / dist) * spec.speed * 0.8;
    my = -(dy / dist) * spec.speed * 0.8;
  }
  mx += (-dy / dist) * spec.speed * 0.45 * strafe;
  my += (dx / dist) * spec.speed * 0.45 * strafe;
  e.vx = mx;
  e.vy = my;
  e.fireTimer -= dt;
  if (e.fireTimer <= 0 && player.alive) {
    e.fireTimer = spec.fireInterval * (0.85 + Math.random() * 0.3);
    const lead = 0.28;
    const tx = player.x + player.vx * lead;
    const ty = player.y + player.vy * lead;
    const a = Math.atan2(ty - e.y, tx - e.x);
    spawnEnemyBullet(bullets, e.x + Math.cos(a) * (e.radius + 4), e.y + Math.sin(a) * (e.radius + 4), a, spec.bulletSpeed);
    audio.enemyShoot();
  }
}

function updateDasher(e, dt, player) {
  const spec = ENEMY.dasher;
  e.stateTimer -= dt;
  if (e.state === 'approach') {
    steerToward(e, player.x, player.y, spec.speed, 2.6, dt);
    const dist = Math.hypot(player.x - e.x, player.y - e.y);
    if (dist < 300 && e.stateTimer <= 0) {
      e.state = 'telegraph';
      e.stateTimer = spec.telegraphTime;
      e.dashX = player.x;
      e.dashY = player.y;
      e.vx = 0;
      e.vy = 0;
    }
  } else if (e.state === 'telegraph') {
    e.angle = Math.atan2(player.y - e.y, player.x - e.x);
    e.dashX = player.x;
    e.dashY = player.y;
    if (e.stateTimer <= 0) {
      e.state = 'dash';
      e.stateTimer = spec.dashTime;
      const a = Math.atan2(e.dashY - e.y, e.dashX - e.x);
      e.vx = Math.cos(a) * spec.dashSpeed;
      e.vy = Math.sin(a) * spec.dashSpeed;
    }
  } else if (e.state === 'dash') {
    if (e.stateTimer <= 0) {
      e.state = 'rest';
      e.stateTimer = spec.restTime;
      e.vx *= 0.15;
      e.vy *= 0.15;
    }
  } else {
    e.vx *= 1 - 3 * dt;
    e.vy *= 1 - 3 * dt;
    if (e.stateTimer <= 0) e.state = 'approach';
  }
}

export function updateEnemies(enemies, dt, player, bullets, audio, time) {
  for (const e of enemies) {
    e.flash = Math.max(0, e.flash - dt * 6);
    e.wobble += dt * 2.1;
    if (e.spawnIn > 0) {
      e.spawnIn -= dt;
      continue;
    }
    if (e.kind === 'chaser') updateChaser(e, dt, player);
    else if (e.kind === 'shooter') updateShooter(e, dt, player, bullets, audio);
    else updateDasher(e, dt, player);
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    const minY = ARENA.hudTop + e.radius;
    e.x = Math.min(ARENA.width - e.radius, Math.max(e.radius, e.x));
    e.y = Math.min(ARENA.height - e.radius, Math.max(minY, e.y));
  }
  void time;
}

function polygon(ctx, sides, radius, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * Math.PI * 2;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.spawnIn > 0) {
    const t = 1 - e.spawnIn / 0.45;
    ctx.globalAlpha = 0.35 + 0.65 * t;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 10 * (1 - t), 0, Math.PI * 2);
    ctx.stroke();
    ctx.scale(0.5 + 0.5 * t, 0.5 + 0.5 * t);
  }
  const flashColor = e.flash > 0.4 ? '#ffffff' : null;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(4, 6, 18, 0.9)';
  if (e.kind === 'chaser') {
    ctx.rotate(e.angle + Math.PI / 4 + Math.sin(time * 3 + e.wobble) * 0.15);
    ctx.fillStyle = flashColor || PALETTE.chaser;
    polygon(ctx, 4, e.radius + 2, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a0a2e';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'shooter') {
    ctx.rotate(e.angle + Math.PI / 2);
    ctx.fillStyle = flashColor || PALETTE.shooter;
    polygon(ctx, 5, e.radius + 1, -Math.PI / 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3a2403';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(0, -e.radius + 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.rotate(e.angle);
    if (e.state === 'telegraph') {
      const blink = Math.floor(time * 16) % 2 === 0;
      ctx.fillStyle = blink ? '#ffffff' : PALETTE.dasher;
    } else {
      ctx.fillStyle = flashColor || PALETTE.dasher;
    }
    ctx.beginPath();
    ctx.moveTo(e.radius + 6, 0);
    ctx.lineTo(-e.radius, -e.radius + 3);
    ctx.lineTo(-e.radius + 5, 0);
    ctx.lineTo(-e.radius, e.radius - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#06281a';
    ctx.beginPath();
    ctx.arc(1, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Mini health pips for tankier enemies.
  if (e.maxHp > 2 && e.hp < e.maxHp) {
    const w = e.radius * 1.7;
    ctx.save();
    ctx.fillStyle = 'rgba(4, 6, 18, 0.7)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 11, w, 4);
    ctx.fillStyle = '#ff5d7a';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 11, (w * e.hp) / e.maxHp, 4);
    ctx.restore();
  }
}
