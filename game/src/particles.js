// Particles, expanding rings, floating score text and screen shake — the juice layer.
// Everything is pooled in plain arrays and updated with the frame's dt.

import { FEEL } from './config.js';

export function createParticles(rng) {
  const sparks = [];
  const rings = [];
  const texts = [];
  let shake = 0;

  function burst(x, y, color, count, speed, life, size) {
    for (let i = 0; i < count; i++) {
      const a = rng.angle();
      const v = speed * rng.range(0.25, 1);
      sparks.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: life * rng.range(0.5, 1.1),
        maxLife: life,
        size: size * rng.range(0.6, 1.5),
        color,
      });
    }
  }

  function trail(x, y, color) {
    sparks.push({
      x: x + rng.range(-2, 2),
      y: y + rng.range(-2, 2),
      vx: rng.range(-14, 14),
      vy: rng.range(-14, 14),
      life: 0.32,
      maxLife: 0.32,
      size: rng.range(1.4, 2.6),
      color,
    });
  }

  function ring(x, y, color, maxRadius) {
    rings.push({ x, y, color, radius: 6, maxRadius, life: 0.32, maxLife: 0.32 });
  }

  function floatText(x, y, text, color, size = 17) {
    texts.push({ x, y, text, color, size, life: 0.95, maxLife: 0.95, vy: -46 });
  }

  function addShake(amount) {
    shake = Math.min(20, shake + amount);
  }

  function update(dt) {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.4 * dt;
      p.vy *= 1 - 2.4 * dt;
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.radius = 6 + (r.maxRadius - 6) * t;
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
    }
    shake = Math.max(0, shake - FEEL.shakeDecay * dt);
  }

  function draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of sparks) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
      ctx.fill();
    }
    for (const r of rings) {
      const a = Math.max(0, r.life / r.maxLife);
      ctx.globalAlpha = a * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.textAlign = 'center';
    for (const t of texts) {
      const a = Math.min(1, (t.life / t.maxLife) * 1.6);
      ctx.globalAlpha = a;
      ctx.font = `bold ${t.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(4, 6, 18, 0.85)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function shakeOffset() {
    if (shake <= 0.05) return { x: 0, y: 0 };
    return { x: (Math.random() * 2 - 1) * shake, y: (Math.random() * 2 - 1) * shake };
  }

  function clear() {
    sparks.length = 0;
    rings.length = 0;
    texts.length = 0;
    shake = 0;
  }

  return { burst, trail, ring, floatText, addShake, update, draw, shakeOffset, clear };
}
