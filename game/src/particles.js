// Sparks, boost flames and speed streaks. Everything here is a short-lived
// dot or line with a velocity; the world spawns them, the renderer draws
// them, and they never affect the rules.

export class Particles {
  constructor() {
    this.list = [];
  }

  clear() {
    this.list = [];
  }

  /** A burst of sparks at a screen point, in field coordinates. */
  burst(x, y, colour, count, speed = 260) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + 0.35;
      this.list.push({
        x, y,
        vx: Math.cos(angle) * speed * (0.4 + 0.6 * ((i * 37) % 10) / 10),
        vy: Math.sin(angle) * speed * (0.4 + 0.6 * ((i * 53) % 10) / 10),
        life: 0.5,
        max: 0.5,
        colour,
        size: 2,
      });
    }
  }

  /** Boost flames trailing the player's car. */
  flame(x, y) {
    this.list.push({
      x: x + (Math.sin(y * 13.7) * 4),
      y,
      vx: 0,
      vy: 190,
      life: 0.28,
      max: 0.28,
      colour: '#ffae00',
      size: 3,
    });
  }

  /** A speed streak flashing past the road edge. */
  streak(x, y, length) {
    this.list.push({
      x, y,
      vx: 0,
      vy: 620,
      life: 0.3,
      max: 0.3,
      colour: '#9beaff',
      size: 1,
      streak: length,
    });
  }

  update(dt) {
    for (const p of this.list) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
    if (this.list.length > 320) this.list.splice(0, this.list.length - 320);
  }

  draw(ctx) {
    for (const p of this.list) {
      const alpha = Math.max(0, p.life / p.max);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.colour;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      if (p.streak) {
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y + p.streak);
      } else {
        ctx.moveTo(p.x - p.size, p.y);
        ctx.lineTo(p.x + p.size, p.y);
        ctx.moveTo(p.x, p.y - p.size);
        ctx.lineTo(p.x, p.y + p.size);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
