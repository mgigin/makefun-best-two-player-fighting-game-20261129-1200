// Ember Clash — particles: hit sparks, embers, dust, rings, floating text.
export class Particles {
  constructor() {
    this.list = [];
    this.texts = [];
  }

  spawnBurst(x, y, color, n = 14, speed = 6) {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.list.push({
        kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1,
        life: 14 + Math.random() * 10, max: 24, color, size: 2 + Math.random() * 2.5,
      });
    }
    this.list.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 12, max: 12, color, size: 6 });
  }

  spawnEmber(x, y, color = '#ff9a2a') {
    this.list.push({
      kind: 'ember', x, y, vx: (Math.random() - 0.5) * 0.6, vy: -(0.6 + Math.random() * 1.2),
      life: 60 + Math.random() * 60, max: 120, color, size: 1.5 + Math.random() * 2.5,
    });
  }

  spawnDust(x, y, n = 8) {
    for (let i = 0; i < n; i += 1) {
      this.list.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 2.4, vy: -Math.random() * 1.2,
        life: 18 + Math.random() * 12, max: 30, color: '#8a7a8f', size: 3 + Math.random() * 4,
      });
    }
  }

  spawnKoBurst(x, y) {
    this.spawnBurst(x, y, '#ffd76a', 26, 9);
    this.spawnBurst(x, y, '#ff5a2a', 18, 6);
    this.list.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 22, max: 22, color: '#ffffff', size: 10 });
  }

  addText(x, y, text, color = '#ffffff', size = 22) {
    this.texts.push({ x, y, text, color, size, life: 45, max: 45 });
  }

  update() {
    for (const p of this.list) {
      p.life -= 1;
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark') { p.vy += 0.25; p.vx *= 0.94; }
      if (p.kind === 'ember') { p.vx += (Math.random() - 0.5) * 0.15; }
      if (p.kind === 'dust') { p.vy -= 0.02; p.vx *= 0.96; p.size += 0.25; }
      if (p.kind === 'ring') p.size += 7;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const t of this.texts) { t.life -= 1; t.y -= 1.1; }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = a;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        ctx.stroke();
      } else if (p.kind === 'ember') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = a * 0.9;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'dust') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = a * 0.35;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = a;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      const a = Math.max(0, t.life / t.max);
      ctx.globalAlpha = a;
      ctx.font = `900 ${t.size}px "Arial Black", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
