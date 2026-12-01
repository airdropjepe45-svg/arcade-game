// Fifteen waves of escalating, readable pressure. Each wave is a spawn budget
// (counts per enemy kind) trickled in from the arena edges; waves 5, 10 and 15
// are boss fights with a light minion trickle. Clear everything to advance.

import { BOSS_WAVES, WAVE_COUNT } from './config.js';
import { spawnEnemy, spawnPosition } from './enemies.js';
import { createBoss } from './boss.js';

// counts: [chaser, shooter, dasher], interval: seconds between spawns.
const WAVE_TABLE = [
  { counts: [5, 0, 0], interval: 1.5 },
  { counts: [7, 1, 0], interval: 1.35 },
  { counts: [8, 2, 1], interval: 1.2 },
  { counts: [10, 3, 2], interval: 1.1 },
  { counts: [4, 2, 0], interval: 2.6, boss: true },
  { counts: [12, 4, 3], interval: 1.0 },
  { counts: [13, 5, 4], interval: 0.95 },
  { counts: [15, 6, 5], interval: 0.9 },
  { counts: [16, 7, 6], interval: 0.85 },
  { counts: [5, 3, 2], interval: 2.4, boss: true },
  { counts: [18, 8, 7], interval: 0.8 },
  { counts: [20, 9, 8], interval: 0.75 },
  { counts: [22, 10, 9], interval: 0.7 },
  { counts: [24, 11, 10], interval: 0.65 },
  { counts: [6, 4, 3], interval: 2.2, boss: true },
];

export function createWaveDirector(rng) {
  return {
    wave: 0,
    queue: [],
    spawnTimer: 0,
    interval: 1.2,
    bossSpawned: false,
    bossIndex: 0,
    rng,
  };
}

function buildQueue(def, rng) {
  const kinds = ['chaser', 'shooter', 'dasher'];
  const bag = [];
  def.counts.forEach((n, i) => {
    for (let k = 0; k < n; k++) bag.push(kinds[i]);
  });
  // Shuffle so kinds interleave instead of arriving in blocks.
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function startWave(director, wave) {
  director.wave = wave;
  const def = WAVE_TABLE[wave - 1];
  director.queue = buildQueue(def, director.rng);
  director.interval = def.interval;
  director.spawnTimer = 0.4;
  director.bossSpawned = false;
  return def;
}

export function isBossWave(wave) {
  return BOSS_WAVES.includes(wave);
}

// Returns 'boss' the frame the boss should enter, so main can sound the warning.
export function updateWaveDirector(director, dt, enemies, game) {
  const def = WAVE_TABLE[director.wave - 1];
  let spawnedBoss = false;
  if (def.boss && !director.bossSpawned) {
    director.bossSpawned = true;
    game.boss = createBoss(director.bossIndex);
    director.bossIndex += 1;
    spawnedBoss = true;
  }
  director.spawnTimer -= dt;
  if (director.queue.length > 0 && director.spawnTimer <= 0) {
    director.spawnTimer = director.interval;
    const kind = director.queue.shift();
    const pos = spawnPosition(director.rng);
    const scale = 1 + (director.wave - 1) * 0.06;
    enemies.push(spawnEnemy(kind, pos.x, pos.y, scale));
  }
  return spawnedBoss;
}

export function waveCleared(director, enemies, game) {
  if (director.queue.length > 0) return false;
  if (enemies.length > 0) return false;
  if (game.boss) return false;
  return true;
}

export function waveCompositionSummary(wave) {
  const def = WAVE_TABLE[wave - 1];
  const total = def.counts[0] + def.counts[1] + def.counts[2];
  return { total, boss: Boolean(def.boss), final: wave === WAVE_COUNT };
}
