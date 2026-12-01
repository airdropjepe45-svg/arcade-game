// SKIMCORE tuning constants: arena size, palette, scoring and the skim chain.
// Every number the game balances on lives here so a balance pass is one edit.

export const ARENA = {
  width: 960,
  height: 720,
  hudTop: 78, // playfield starts below the HUD band
  wallPad: 14,
};

export const PALETTE = {
  bgDeep: '#070a1c',
  bgGrid: 'rgba(70, 95, 220, 0.10)',
  bgGridBright: 'rgba(110, 150, 255, 0.16)',
  player: '#3df5ff',
  playerCore: '#eaffff',
  playerBullet: '#9ffcff',
  enemyBullet: '#ff4d6d',
  chaser: '#ff3df0',
  shooter: '#ffb02e',
  dasher: '#37ff8b',
  boss: '#ff3860',
  bossCore: '#ffe45e',
  textMain: '#eaf2ff',
  textDim: '#8fa3d9',
  gold: '#ffd23d',
  danger: '#ff3860',
};

export const PLAYER = {
  radius: 11,
  speed: 305,
  accel: 2400,
  friction: 6.2,
  fireInterval: 0.13,
  bulletSpeed: 640,
  bulletRadius: 4,
  startLives: 3,
  maxLives: 5,
  invulnTime: 1.6,
  respawnDelay: 0.9,
};

// The skim chain: thread enemy fire without touching it and the multiplier climbs.
// tiers[i].skims = skims needed to hold that tier; chain decays when the timer runs out.
export const SKIM = {
  hitRadius: 15, // bullet center this close (or closer) is a hit
  skimRadius: 34, // inside this ring but outside hitRadius, a passing bullet counts as a skim
  points: 25,
  chainWindow: 4.5, // seconds to land the next skim before the chain cools one tier
  tiers: [
    { mult: 1, skims: 0, color: '#8fa3d9' },
    { mult: 2, skims: 3, color: '#3df5ff' },
    { mult: 4, skims: 6, color: '#37ff8b' },
    { mult: 8, skims: 10, color: '#ffd23d' },
    { mult: 16, skims: 15, color: '#ff3860' },
  ],
};

export const ENEMY = {
  chaser: { radius: 15, hp: 2, speed: 118, score: 100, turnRate: 3.4 },
  shooter: { radius: 17, hp: 4, speed: 84, score: 150, keepDistance: 235, fireInterval: 1.7, bulletSpeed: 235 },
  dasher: { radius: 13, hp: 2, speed: 96, score: 200, dashSpeed: 520, telegraphTime: 0.55, dashTime: 0.42, restTime: 0.9 },
};

export const BOSS = {
  radius: 54,
  baseHp: 260,
  hpPerBoss: 190,
  score: 5000,
  bulletSpeed: 215,
};

export const POWERUP = {
  dropChance: 0.16,
  radius: 13,
  lifetime: 11,
  driftSpeed: 34,
  magnetRadius: 150,
  magnetSpeed: 330,
  durations: { shield: 9, rapid: 10, spread: 11, magnet: 12, slowmo: 6 },
  kinds: ['shield', 'rapid', 'spread', 'magnet', 'slowmo', 'life'],
};

export const WAVE_COUNT = 15;
export const BOSS_WAVES = [5, 10, 15];

export const FEEL = {
  hitSlowmo: 0.25, // time scale right after the player is hit
  hitSlowmoTime: 0.55,
  shakeOnHit: 11,
  shakeOnBossDeath: 16,
  shakeDecay: 42,
};
