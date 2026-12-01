// SKIMCORE entry point: the game state machine and the frame loop.
// States: title → playing ⇄ paused → gameover / victory. The skim chain is the
// scoring heart: near misses raise the multiplier, a hit shatters it.

import { ARENA, BOSS, FEEL, PALETTE, PLAYER, SKIM, WAVE_COUNT } from './config.js';
import { makeRng, seedFromClock } from './rng.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createParticles } from './particles.js';
import { createPlayer, resetPlayer, updatePlayer, playerFireInterval } from './player.js';
import { createBullets, firePlayerWeapons, updateBullets, clearBullets } from './bullets.js';
import { updateEnemies } from './enemies.js';
import { updateBoss } from './boss.js';
import { maybeDropPowerup, updatePowerups } from './powerups.js';
import { createWaveDirector, startWave, updateWaveDirector, waveCleared, isBossWave } from './waves.js';
import { createBackdrop, renderFrame } from './render.js';
import { tierForSkims } from './hud.js';
import { parseShotParams, setupShotScene, demoPilot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const shotParams = parseShotParams();
const rng = makeRng(shotParams ? shotParams.seed : seedFromClock());
const input = createInput(canvas);
const audio = createAudio();
const particles = createParticles(rng);
const backdrop = createBackdrop(rng);
const player = createPlayer();
const bullets = createBullets();
const enemies = [];
const powerups = [];
const director = createWaveDirector(rng);

const game = {
  state: 'title',
  score: 0,
  lives: PLAYER.startLives,
  wave: 1,
  kills: 0,
  skims: 0,
  totalSkims: 0,
  bestSkims: 0,
  chainTimer: 0,
  multFlash: 0,
  boss: null,
  banner: '',
  bannerSub: '',
  bannerTimer: 0,
  intermission: 0,
  slowmoTimer: 0,
  bestScore: 0,
  bestWave: 0,
  newBest: false,
};

function multiplier() {
  return SKIM.tiers[tierForSkims(game.skims)].mult;
}

function addScore(base, x, y, label) {
  const gained = base * multiplier();
  game.score += gained;
  if (label && x !== undefined) {
    particles.floatText(x, y, `${label} +${gained}`, '#eaf2ff', 14);
  }
  return gained;
}

function setBanner(text, sub, seconds) {
  game.banner = text;
  game.bannerSub = sub || '';
  game.bannerTimer = seconds;
}

function startRun() {
  game.score = 0;
  game.lives = PLAYER.startLives;
  game.wave = 1;
  game.kills = 0;
  game.skims = 0;
  game.totalSkims = 0;
  game.bestSkims = 0;
  game.chainTimer = 0;
  game.multFlash = 0;
  game.boss = null;
  game.intermission = 0;
  game.newBest = false;
  director.bossIndex = 0;
  enemies.length = 0;
  powerups.length = 0;
  clearBullets(bullets);
  particles.clear();
  resetPlayer(player);
  startWave(director, 1);
  setBanner('WAVE 1', 'thread the fire — skims feed the multiplier', 2.2);
  game.state = 'playing';
}

function beginWave(wave) {
  game.wave = wave;
  startWave(director, wave);
  if (isBossWave(wave)) {
    setBanner('⚠ WARNING ⚠', 'HEXCORE DREADNOUGHT INBOUND', 2.4);
    audio.bossWarn();
  } else {
    setBanner(`WAVE ${wave}`, wave === WAVE_COUNT ? 'the last stand' : '', 1.8);
  }
}

function registerSkim(bullet) {
  const before = tierForSkims(game.skims);
  game.skims += 1;
  game.totalSkims += 1;
  game.bestSkims = Math.max(game.bestSkims, game.skims);
  game.chainTimer = SKIM.chainWindow;
  game.multFlash = 1;
  player.skimFlash = 1;
  const tier = tierForSkims(game.skims);
  const gained = SKIM.points * SKIM.tiers[tier].mult;
  game.score += gained;
  particles.floatText(player.x + 44, player.y - 30, `+SKIM x${SKIM.tiers[tier].mult}`, SKIM.tiers[tier].color, 16);
  particles.ring(player.x, player.y, SKIM.tiers[tier].color, SKIM.skimRadius + 8);
  audio.skim(tier);
  if (tier > before) {
    audio.tierUp();
    particles.floatText(player.x, player.y - 58, `MULTIPLIER x${SKIM.tiers[tier].mult}!`, SKIM.tiers[tier].color, 20);
  }
  void bullet;
}

function coolChain(dt) {
  if (game.skims === 0) return;
  game.chainTimer -= dt;
  if (game.chainTimer <= 0) {
    const tier = tierForSkims(game.skims);
    if (tier > 0) {
      game.skims = SKIM.tiers[tier - 1].skims;
      game.chainTimer = SKIM.chainWindow;
      game.multFlash = 0.5;
    } else {
      game.skims = 0;
      game.chainTimer = 0;
    }
  }
}

function killEnemy(e) {
  game.kills += 1;
  const color = e.kind === 'chaser' ? PALETTE.chaser : e.kind === 'shooter' ? PALETTE.shooter : PALETTE.dasher;
  particles.burst(e.x, e.y, color, 16, 190, 0.55, 3);
  particles.ring(e.x, e.y, color, 26);
  addScore(e.score, e.x, e.y - 16, '');
  maybeDropPowerup(powerups, e.x, e.y, rng);
  audio.explosion(false);
}

function killBoss() {
  game.kills += 1;
  particles.burst(game.boss.x, game.boss.y, PALETTE.boss, 60, 300, 1.1, 4);
  particles.burst(game.boss.x, game.boss.y, PALETTE.bossCore, 40, 220, 0.9, 3.4);
  particles.ring(game.boss.x, game.boss.y, PALETTE.gold, 120);
  particles.addShake(FEEL.shakeOnBossDeath);
  addScore(BOSS.score, game.boss.x, game.boss.y - 60, 'BOSS DOWN');
  for (let i = 0; i < 3; i++) {
    maybeDropPowerup(powerups, game.boss.x + rng.range(-50, 50), game.boss.y + rng.range(-40, 40), rng);
  }
  game.boss = null;
  clearBullets(bullets, true);
  audio.explosion(true);
}

function hitPlayer() {
  if (player.shield > 0) {
    player.shield = 0;
    player.invuln = PLAYER.invulnTime;
    particles.ring(player.x, player.y, '#7dffb0', 44);
    particles.floatText(player.x, player.y - 34, 'SHIELD DOWN', '#7dffb0', 15);
    audio.shieldBlock();
    return;
  }
  game.lives -= 1;
  game.skims = 0;
  game.chainTimer = 0;
  game.multFlash = 1;
  particles.burst(player.x, player.y, PALETTE.player, 34, 260, 0.8, 3.4);
  particles.addShake(FEEL.shakeOnHit);
  game.slowmoTimer = FEEL.hitSlowmoTime;
  audio.playerHit();
  if (game.lives <= 0) {
    player.alive = false;
    endRun(false);
  } else {
    player.alive = false;
    player.respawnTimer = PLAYER.respawnDelay;
    particles.floatText(player.x, player.y - 40, 'CHAIN SHATTERED', PALETTE.danger, 17);
  }
}

function endRun(victory) {
  game.state = victory ? 'victory' : 'gameover';
  game.newBest = game.score > game.bestScore;
  if (game.newBest) {
    game.bestScore = game.score;
    game.bestWave = game.wave;
  }
  if (victory) audio.victory();
  else audio.gameOver();
}

function collide(dt) {
  // Player bullets vs enemies and boss.
  for (let i = bullets.player.length - 1; i >= 0; i--) {
    const b = bullets.player[i];
    let consumed = false;
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (e.spawnIn > 0) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
        e.hp -= 1;
        e.flash = 1;
        consumed = true;
        if (e.hp <= 0) {
          killEnemy(e);
          enemies.splice(j, 1);
        }
        break;
      }
    }
    if (!consumed && game.boss) {
      const bo = game.boss;
      if (Math.hypot(b.x - bo.x, b.y - bo.y) < b.radius + bo.radius) {
        bo.hp -= 1;
        bo.flash = 1;
        consumed = true;
        if (bo.hp <= 0) killBoss();
      }
    }
    if (consumed) bullets.player.splice(i, 1);
  }

  if (!player.alive || player.invuln > 0) return;
  // Enemy bullets vs player (the skim ring is handled in updateBullets).
  for (let i = bullets.enemy.length - 1; i >= 0; i--) {
    const b = bullets.enemy[i];
    if (Math.hypot(b.x - player.x, b.y - player.y) < SKIM.hitRadius) {
      bullets.enemy.splice(i, 1);
      hitPlayer();
      return;
    }
  }
  // Enemy bodies vs player.
  for (const e of enemies) {
    if (e.spawnIn > 0) continue;
    if (Math.hypot(e.x - player.x, e.y - player.y) < e.radius + player.radius - 2) {
      hitPlayer();
      return;
    }
  }
  if (game.boss && Math.hypot(game.boss.x - player.x, game.boss.y - player.y) < game.boss.radius + player.radius - 4) {
    hitPlayer();
  }
  void dt;
}

function stepGame(dt, controls) {
  game.bannerTimer = Math.max(0, game.bannerTimer - dt);
  game.multFlash = Math.max(0, game.multFlash - dt * 3);
  game.slowmoTimer = Math.max(0, game.slowmoTimer - dt);
  coolChain(dt);

  if (!player.alive && game.state === 'playing') {
    player.respawnTimer -= dt;
    if (player.respawnTimer <= 0 && game.lives > 0) {
      player.alive = true;
      player.x = ARENA.width / 2;
      player.y = ARENA.height - 150;
      player.vx = 0;
      player.vy = 0;
      player.invuln = PLAYER.invulnTime;
      particles.ring(player.x, player.y, PALETTE.player, 40);
    }
  }

  const spawnedBoss = updateWaveDirector(director, dt, enemies, game);
  if (spawnedBoss) setBanner('⚠ WARNING ⚠', 'HEXCORE DREADNOUGHT INBOUND', 2.2);

  updatePlayer(player, dt, controls.axis, controls.aim, particles);

  if (player.alive && controls.firing) {
    player.fireTimer -= dt;
    if (player.fireTimer <= 0) {
      player.fireTimer = playerFireInterval(player);
      firePlayerWeapons(bullets, player);
      audio.shoot();
    }
  } else {
    player.fireTimer = Math.min(player.fireTimer, 0.02);
  }

  const events = { skims: [] };
  updateBullets(bullets, dt, player, events);
  for (const b of events.skims) registerSkim(b);

  updateEnemies(enemies, dt, player, bullets, audio, elapsed);
  if (game.boss) updateBoss(game.boss, dt, player, bullets, audio, elapsed);
  updatePowerups(powerups, dt, player, game, particles, audio);
  collide(dt);
  particles.update(dt);

  if (game.state === 'playing' && waveCleared(director, enemies, game)) {
    if (game.wave >= WAVE_COUNT) {
      endRun(true);
    } else {
      game.intermission = 2.2;
      setBanner(`WAVE ${game.wave} CLEARED`, `+${250 * game.wave} bonus`, 2.0);
      game.score += 250 * game.wave;
      audio.waveClear();
      beginWave(game.wave + 1);
    }
  }
}

let elapsed = 0;
let lastTs = 0;

function frame(ts) {
  requestAnimationFrame(frame);
  if (!lastTs) lastTs = ts;
  let dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  elapsed += dt;

  if (input.wasPressed('KeyM')) audio.toggleMute();
  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
    if (game.state === 'playing') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'playing';
  }
  if (game.state === 'title' && (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasClicked())) {
    audio.unlock();
    startRun();
  } else if ((game.state === 'gameover' || game.state === 'victory') && (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasClicked())) {
    audio.unlock();
    startRun();
  } else if (game.state === 'paused' && input.wasPressed('KeyR')) {
    startRun();
  }

  if (game.state === 'playing') {
    let scale = 1;
    if (player.slowmo > 0) scale = 0.45;
    if (game.slowmoTimer > 0) scale = Math.min(scale, FEEL.hitSlowmo);
    const controls = {
      axis: input.moveAxis(),
      aim: input.mouse,
      firing: input.firing(),
    };
    stepGame(dt * scale, controls);
  } else if (game.state === 'title') {
    particles.update(dt);
  }

  renderFrame(ctx, game, player, bullets, enemies, powerups, particles, backdrop, elapsed);
  input.endFrame();
}

if (shotParams) {
  // Screenshot mode: build the scene, simulate fixed steps, render once, stop.
  const scene = setupShotScene({ game, player, bullets, enemies, powerups, particles, rng, director }, shotParams.shot);
  const fixedDt = 1 / 60;
  for (let i = 0; i < scene.steps; i++) {
    elapsed += fixedDt;
    if (game.state === 'playing') {
      const controls = demoPilot(game, player, bullets, enemies, elapsed);
      stepGame(fixedDt, controls);
    } else {
      particles.update(fixedDt);
    }
  }
  player.invuln = 0; // staged invulnerability ends so the ship renders solid
  renderFrame(ctx, game, player, bullets, enemies, powerups, particles, backdrop, elapsed);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
