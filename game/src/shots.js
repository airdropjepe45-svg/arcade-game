// Deterministic screenshot scenes. With ?shot=cover|boss|gameover&seed=N the game
// builds a fixed mid-action tableau from the seeded RNG, simulates a fixed number
// of steps with a scripted pilot, renders one frame and stops — so the screenshots
// in screenshots/ are real renders of this code, reproducible from the seed.

import { ARENA } from './config.js';
import { spawnEnemy } from './enemies.js';
import { spawnEnemyBullet, spawnPlayerBullet } from './bullets.js';
import { createBoss } from './boss.js';

export function parseShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || '1') >>> 0;
  return { shot, seed };
}

// A tiny autopilot for shot scenes: orbits a center point and fires at the nearest foe.
export function demoPilot(game, player, bullets, enemies, t) {
  const cx = ARENA.width / 2;
  const cy = ARENA.height / 2 + 40;
  const orbitR = 150;
  const tx = cx + Math.cos(t * 0.9) * orbitR;
  const ty = cy + Math.sin(t * 0.9) * orbitR * 0.62;
  const axis = {
    x: Math.max(-1, Math.min(1, (tx - player.x) / 60)),
    y: Math.max(-1, Math.min(1, (ty - player.y) / 60)),
  };
  let aim = { x: player.x, y: player.y - 100 };
  let best = Infinity;
  const targets = game.boss ? [...enemies, game.boss] : enemies;
  for (const e of targets) {
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < best) {
      best = d;
      aim = { x: e.x, y: e.y };
    }
  }
  return { axis, aim, firing: true };
}

function ringOfBullets(bullets, cx, cy, count, speed, offset) {
  for (let i = 0; i < count; i++) {
    const a = offset + (i / count) * Math.PI * 2;
    spawnEnemyBullet(bullets, cx + Math.cos(a) * 30, cy + Math.sin(a) * 30, a, speed);
  }
}

export function setupShotScene(ctx, name) {
  const { game, player, bullets, enemies, powerups, particles, rng, director } = ctx;
  game.state = 'playing';
  player.x = ARENA.width / 2;
  player.y = ARENA.height / 2 + 60;
  player.invuln = 0;
  // Park the wave director: the tableau supplies its own enemies, no trickle spawns.
  director.queue = [];
  director.spawnTimer = 999;
  director.bossSpawned = true;

  if (name === 'cover') {
    game.wave = 7;
    director.wave = 7;
    game.score = 48250;
    game.lives = 3;
    game.skims = 11; // x8 tier on the HUD
    game.chainTimer = 3.1;
    game.kills = 64;
    player.invuln = 999; // the demo pilot must survive its own tableau
    const kinds = ['chaser', 'shooter', 'dasher', 'chaser', 'shooter', 'chaser', 'dasher', 'shooter'];
    kinds.forEach((kind, i) => {
      const a = (i / kinds.length) * Math.PI * 2 + 0.4;
      const e = spawnEnemy(kind, ARENA.width / 2 + Math.cos(a) * 300, ARENA.height / 2 + Math.sin(a) * 210, 1.3);
      e.spawnIn = 0;
      enemies.push(e);
    });
    ringOfBullets(bullets, ARENA.width / 2, 210, 20, 120, 0.3);
    for (let i = 0; i < 7; i++) {
      spawnPlayerBullet(bullets, player.x + rng.range(-30, 30), player.y - 40 - i * 34, -Math.PI / 2 + rng.range(-0.1, 0.1));
    }
    powerups.push({ kind: 'spread', x: 240, y: 520, vx: 0, vy: 0, radius: 13, life: 9, bob: 1 });
    powerups.push({ kind: 'shield', x: 720, y: 300, vx: 0, vy: 0, radius: 13, life: 9, bob: 2 });
    particles.floatText(player.x + 60, player.y - 44, '+SKIM x8', '#ffd23d', 19);
    particles.ring(player.x, player.y, '#ffd23d', 40);
    particles.burst(300, 260, '#ff3df0', 22, 170, 0.7, 3);
    player.skimFlash = 0.9;
    player.shield = 6;
    return { steps: 110 };
  }

  if (name === 'boss') {
    game.wave = 10;
    director.wave = 10;
    game.score = 121400;
    game.lives = 2;
    game.skims = 7; // x4 tier
    game.chainTimer = 2.4;
    game.kills = 132;
    player.invuln = 999; // the demo pilot must survive its own tableau
    game.boss = createBoss(1);
    game.boss.state = 'fight';
    game.boss.hp = Math.floor(game.boss.maxHp * 0.62);
    game.boss.x = ARENA.width / 2;
    game.boss.y = ARENA.hudTop + 170;
    game.boss.pattern = 1;
    ringOfBullets(bullets, game.boss.x, game.boss.y, 20, 130, 0.15);
    ringOfBullets(bullets, game.boss.x, game.boss.y, 14, 95, 0.7);
    const minions = ['chaser', 'dasher', 'chaser'];
    minions.forEach((kind, i) => {
      const e = spawnEnemy(kind, 150 + i * 330, 480 + (i % 2) * 60, 1.5);
      e.spawnIn = 0;
      enemies.push(e);
    });
    particles.floatText(player.x - 70, player.y - 40, '+SKIM x4', '#37ff8b', 17);
    player.skimFlash = 0.7;
    return { steps: 110 };
  }

  // gameover: a finished run's final score screen over a quiet arena.
  game.state = 'gameover';
  game.wave = 12;
  director.wave = 12;
  game.score = 186750;
  game.lives = 0;
  game.kills = 211;
  game.totalSkims = 87;
  game.bestSkims = 16;
  game.bestScore = 186750;
  game.bestWave = 12;
  game.newBest = true;
  player.alive = false;
  const kinds = ['chaser', 'shooter', 'dasher'];
  kinds.forEach((kind, i) => {
    const e = spawnEnemy(kind, 200 + i * 280, 240 + (i % 2) * 120, 1.6);
    e.spawnIn = 0;
    enemies.push(e);
  });
  particles.burst(ARENA.width / 2, ARENA.height / 2 + 60, '#3df5ff', 30, 200, 0.9, 3.2);
  return { steps: 40 };
}
