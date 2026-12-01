// The HUD and the full-screen states. Layout follows the classic arcade contract:
// SCORE centered at the top, LIVES in the top-left corner, WAVE top-right, and the
// skim MULTIPLIER big under the score with its chain timer bar. Boss fights add a
// health bar under the HUD band. Title, pause and game-over screens live here too.

import { ARENA, PALETTE, POWERUP, SKIM, WAVE_COUNT } from './config.js';
import { POWERUP_STYLE } from './powerups.js';

const FONT = '"Segoe UI", system-ui, sans-serif';

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(4, 6, 18, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function tierForSkims(skims) {
  let tier = 0;
  for (let i = 0; i < SKIM.tiers.length; i++) {
    if (skims >= SKIM.tiers[i].skims) tier = i;
  }
  return tier;
}

export function drawHud(ctx, game, player, time) {
  const W = ARENA.width;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 22, 0.72)';
  ctx.fillRect(0, 0, W, ARENA.hudTop);
  ctx.fillStyle = 'rgba(110, 150, 255, 0.35)';
  ctx.fillRect(0, ARENA.hudTop - 2, W, 2);

  // LIVES, top-left corner: one ship glyph per life.
  text(ctx, 'LIVES', 16, 16, 13, PALETTE.textDim, 'left');
  for (let i = 0; i < game.lives; i++) {
    const x = 26 + i * 24;
    const y = 44;
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x - 7, y - 6);
    ctx.lineTo(x - 3, y);
    ctx.lineTo(x - 7, y + 6);
    ctx.closePath();
    ctx.fill();
  }
  if (game.lives === 0) text(ctx, '—', 26, 44, 16, PALETTE.danger, 'left');

  // SCORE, centered at the top.
  text(ctx, 'SCORE', W / 2, 15, 13, PALETTE.textDim);
  text(ctx, String(game.score).padStart(7, '0'), W / 2, 40, 30, PALETTE.textMain);

  // MULTIPLIER, big under the score, colored by tier, with the chain timer bar.
  const tier = tierForSkims(game.skims);
  const tierDef = SKIM.tiers[tier];
  const pulse = game.multFlash > 0 ? 1 + game.multFlash * 0.25 : 1;
  ctx.save();
  ctx.translate(W / 2, 66);
  ctx.scale(pulse, pulse);
  text(ctx, `x${tierDef.mult}`, 0, 0, 24, tierDef.color);
  ctx.restore();
  if (tier > 0 || game.chainTimer > 0) {
    const frac = Math.max(0, game.chainTimer / SKIM.chainWindow);
    ctx.fillStyle = 'rgba(20, 28, 70, 0.9)';
    ctx.fillRect(W / 2 - 52, 74, 104, 3);
    ctx.fillStyle = tierDef.color;
    ctx.fillRect(W / 2 - 52, 74, 104 * frac, 3);
  }
  if (game.skims > 0) {
    text(ctx, `SKIM ${game.skims}`, W / 2 + 86, 66, 13, tierDef.color, 'left');
  }

  // WAVE, top-right.
  text(ctx, 'WAVE', W - 16, 15, 13, PALETTE.textDim, 'right');
  text(ctx, `${game.wave}/${WAVE_COUNT}`, W - 16, 40, 26, PALETTE.textMain, 'right');

  // Active power-up timers, under the lives.
  let py = ARENA.hudTop + 16;
  for (const kind of ['shield', 'rapid', 'spread', 'magnet', 'slowmo']) {
    if (player[kind] > 0) {
      const style = POWERUP_STYLE[kind];
      const frac = player[kind] / POWERUP.durations[kind];
      text(ctx, style.label, 16, py, 11, style.color, 'left');
      ctx.fillStyle = 'rgba(20, 28, 70, 0.9)';
      ctx.fillRect(16, py + 8, 84, 4);
      ctx.fillStyle = style.color;
      ctx.fillRect(16, py + 8, 84 * frac, 4);
      py += 24;
    }
  }

  // Boss health bar.
  if (game.boss) {
    const bw = 520;
    const bx = (W - bw) / 2;
    const by = ARENA.hudTop + 8;
    text(ctx, 'HEXCORE DREADNOUGHT', W / 2, by + 6, 12, PALETTE.danger);
    ctx.fillStyle = 'rgba(20, 8, 16, 0.9)';
    ctx.fillRect(bx, by + 14, bw, 12);
    ctx.strokeStyle = PALETTE.danger;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by + 14, bw, 12);
    const frac = Math.max(0, game.boss.hp / game.boss.maxHp);
    ctx.fillStyle = frac < 0.35 ? '#ff3860' : '#ff7a3d';
    ctx.fillRect(bx + 2, by + 16, (bw - 4) * frac, 8);
  }

  // Wave banner (intermission / boss warning).
  if (game.bannerTimer > 0 && game.banner) {
    const a = Math.min(1, game.bannerTimer * 2);
    ctx.globalAlpha = a;
    text(ctx, game.banner, W / 2, ARENA.height / 2 - 60, 44, PALETTE.gold);
    if (game.bannerSub) text(ctx, game.bannerSub, W / 2, ARENA.height / 2 - 22, 18, PALETTE.textMain);
    ctx.globalAlpha = 1;
  }
  void time;
  ctx.restore();
}

export function drawTitleScreen(ctx, game, time) {
  const W = ARENA.width;
  const H = ARENA.height;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.55)';
  ctx.fillRect(0, 0, W, H);
  const glow = 0.75 + 0.25 * Math.sin(time * 2.4);
  ctx.save();
  ctx.globalAlpha = glow;
  text(ctx, 'SKIMCORE', W / 2, 196, 84, PALETTE.player);
  ctx.restore();
  text(ctx, 'THREAD THE BULLETS. FEED THE MULTIPLIER.', W / 2, 250, 19, PALETTE.gold);
  text(ctx, 'Fly close to enemy fire without touching it: every skim climbs the chain x2 → x4 → x8 → x16.', W / 2, 292, 15, PALETTE.textMain);
  text(ctx, 'Get hit and the chain shatters. 15 waves. A boss every 5. Six power-ups.', W / 2, 316, 15, PALETTE.textMain);

  const rows = [
    ['WASD / ARROWS', 'fly'],
    ['MOUSE', 'aim'],
    ['CLICK / SPACE', 'fire'],
    ['P', 'pause'],
    ['M', 'mute'],
  ];
  let y = 372;
  for (const [key, what] of rows) {
    text(ctx, key, W / 2 - 24, y, 15, PALETTE.player, 'right');
    text(ctx, what, W / 2 + 24, y, 15, PALETTE.textDim, 'left');
    y += 26;
  }

  if (Math.floor(time * 1.6) % 2 === 0) {
    text(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', W / 2, 560, 22, PALETTE.textMain);
  }
  if (game.bestScore > 0) {
    text(ctx, `BEST ${String(game.bestScore).padStart(7, '0')}  ·  WAVE ${game.bestWave}`, W / 2, 606, 15, PALETTE.textDim);
  }
  ctx.restore();
}

export function drawPauseScreen(ctx) {
  const W = ARENA.width;
  const H = ARENA.height;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.62)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', W / 2, H / 2 - 20, 48, PALETTE.textMain);
  text(ctx, 'P TO RESUME · R TO RESTART', W / 2, H / 2 + 24, 16, PALETTE.textDim);
  ctx.restore();
}

export function drawGameOverScreen(ctx, game, victory, time) {
  const W = ARENA.width;
  const H = ARENA.height;
  ctx.save();
  ctx.fillStyle = victory ? 'rgba(6, 14, 10, 0.6)' : 'rgba(14, 4, 10, 0.62)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, victory ? 'ARENA CLEARED!' : 'GAME OVER', W / 2, 210, 64, victory ? '#37ff8b' : PALETTE.danger);
  text(ctx, 'FINAL SCORE', W / 2, 284, 16, PALETTE.textDim);
  text(ctx, String(game.score).padStart(7, '0'), W / 2, 322, 48, PALETTE.textMain);
  const stats = [
    ['WAVE REACHED', `${game.wave}/${WAVE_COUNT}`],
    ['KILLS', String(game.kills)],
    ['SKIMS', String(game.totalSkims)],
    ['BEST CHAIN', `x${SKIM.tiers[tierForSkims(game.bestSkims)].mult}`],
  ];
  let y = 392;
  for (const [label, value] of stats) {
    text(ctx, label, W / 2 - 20, y, 15, PALETTE.textDim, 'right');
    text(ctx, value, W / 2 + 20, y, 15, PALETTE.textMain, 'left');
    y += 27;
  }
  if (game.newBest) text(ctx, '★ NEW BEST ★', W / 2, y + 8, 17, PALETTE.gold);
  if (Math.floor(time * 1.6) % 2 === 0) {
    text(ctx, 'PRESS R OR CLICK TO FLY AGAIN', W / 2, 586, 20, PALETTE.textMain);
  }
  ctx.restore();
}
