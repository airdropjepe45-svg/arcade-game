// Six power-ups dropped by kills: shield, rapid fire, spread shot, magnet, slow-mo
// and an extra life. Each is a colored capsule with a one-letter glyph.

import { ARENA, PLAYER, POWERUP } from './config.js';

export const POWERUP_STYLE = {
  shield: { color: '#7dffb0', glyph: 'S', label: 'SHIELD' },
  rapid: { color: '#ffd23d', glyph: 'R', label: 'RAPID FIRE' },
  spread: { color: '#ff9d3d', glyph: 'W', label: 'SPREAD SHOT' },
  magnet: { color: '#c792ff', glyph: 'M', label: 'MAGNET' },
  slowmo: { color: '#6db4ff', glyph: 'T', label: 'SLOW-MO' },
  life: { color: '#ff6db5', glyph: '+', label: 'EXTRA LIFE' },
};

export function maybeDropPowerup(powerups, x, y, rng) {
  if (!rng.chance(POWERUP.dropChance)) return;
  const kind = rng.pick(POWERUP.kinds);
  powerups.push({
    kind,
    x, y,
    vx: rng.range(-POWERUP.driftSpeed, POWERUP.driftSpeed),
    vy: rng.range(-POWERUP.driftSpeed, POWERUP.driftSpeed),
    radius: POWERUP.radius,
    life: POWERUP.lifetime,
    bob: rng.range(0, Math.PI * 2),
  });
}

export function applyPowerup(player, kind, game) {
  if (kind === 'life') {
    game.lives = Math.min(PLAYER.maxLives, game.lives + 1);
  } else {
    player[kind] = POWERUP.durations[kind];
  }
}

export function updatePowerups(powerups, dt, player, game, particles, audio) {
  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i];
    p.life -= dt;
    p.bob += dt * 3;
    if (p.life <= 0) {
      powerups.splice(i, 1);
      continue;
    }
    if (player.alive) {
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (player.magnet > 0 && dist < POWERUP.magnetRadius) {
        p.vx = (dx / dist) * POWERUP.magnetSpeed;
        p.vy = (dy / dist) * POWERUP.magnetSpeed;
      }
      if (dist < player.radius + p.radius + 4) {
        applyPowerup(player, p.kind, game);
        const style = POWERUP_STYLE[p.kind];
        particles.floatText(p.x, p.y - 18, style.label, style.color, 16);
        particles.ring(p.x, p.y, style.color, 30);
        audio.powerup();
        powerups.splice(i, 1);
        continue;
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 0.7 * dt;
    p.vy *= 1 - 0.7 * dt;
    p.x = Math.min(ARENA.width - p.radius, Math.max(p.radius, p.x));
    p.y = Math.min(ARENA.height - p.radius, Math.max(ARENA.hudTop + p.radius, p.y));
  }
}

export function drawPowerup(ctx, p, time) {
  const style = POWERUP_STYLE[p.kind];
  const blink = p.life < 2.5 && Math.floor(time * 8) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(p.bob) * 2.5);
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.fillStyle = 'rgba(6, 8, 24, 0.88)';
  ctx.strokeStyle = style.color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = style.color;
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(style.glyph, 0, 1);
  ctx.restore();
}
