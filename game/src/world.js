// Ember Clash — the match: round flow, timer, projectiles, hit-stop,
// screen shake, and the callbacks fighters use to report hits.
import { GROUND_Y, ROUND_TIME } from './config.js';
import { Fighter, makeCpuBrain } from './fighters.js';
import { Particles } from './particles.js';
import { mulberry32 } from './random.js';

export class Match {
  constructor(p1def, p2def, opts = {}) {
    this.rng = mulberry32(opts.seed ?? 12345);
    this.p1 = new Fighter(p1def, 430, 1, 1);
    this.p2 = new Fighter(p2def, 850, -1, 2);
    this.mode = opts.mode ?? 'versus'; // 'versus' | 'cpu' | 'demo'
    if (this.mode === 'cpu') this.p2.ai = makeCpuBrain(p2def, 0.6);
    if (this.mode === 'demo') {
      this.p1.ai = makeCpuBrain(p1def, 0.55);
      this.p2.ai = makeCpuBrain(p2def, 0.55);
    }
    this.particles = new Particles();
    this.projectiles = [];
    this.round = 1;
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseTime = 0;
    this.timer = ROUND_TIME;
    this.timerAcc = 0;
    this.frame = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
    this.banner = '';
    this.bannerTime = 0;
    this.winner = null;
    this.roundWinner = null;
    this.frozen = false;
    this.sfx = () => {};
    this.announce = () => {};
    this.stats = { time: 0, hits: 0 };
  }

  otherOf(f) {
    return f === this.p1 ? this.p2 : this.p1;
  }

  startRound() {
    this.p1.reset(430, 1);
    this.p2.reset(850, -1);
    this.projectiles = [];
    this.timer = ROUND_TIME;
    this.timerAcc = 0;
    this.phase = 'intro';
    this.phaseTime = 0;
    this.roundWinner = null;
    this.banner = `ROUND ${this.round}`;
    this.bannerTime = 75;
    this.sfx('round');
  }

  startMatch() {
    this.round = 1;
    this.p1.wins = 0;
    this.p2.wins = 0;
    this.p1.maxCombo = 0;
    this.p2.maxCombo = 0;
    this.p1.damageDealt = 0;
    this.p2.damageDealt = 0;
    this.startRound();
  }

  spawnProjectile(fighter) {
    const spec = fighter.def.special;
    const dir = fighter.facing;
    const y = spec.kind === 'wave' ? GROUND_Y - 26 : GROUND_Y - 95 * fighter.scale;
    this.projectiles.push({
      owner: fighter, x: fighter.front + dir * 30, y, dir,
      vx: dir * spec.speed, damage: spec.damage, size: spec.size,
      color: spec.color, kind: spec.kind, life: 240, trail: [],
    });
    this.particles.spawnBurst(fighter.front + dir * 40, y, spec.color, 8, 4);
  }

  spawnDust(x, y) {
    this.particles.spawnDust(x, y, 6);
  }

  onHit(attacker, defender, data) {
    const cx = defender.x - defender.facing * 10;
    const cy = GROUND_Y - 105 * defender.scale;
    this.particles.spawnBurst(cx, cy, '#ffd76a', 14, 6);
    this.particles.spawnBurst(cx, cy, '#ffffff', 6, 4);
    if (attacker) {
      this.stats.hits += 1;
      if (attacker.combo >= 2) {
        this.particles.addText(defender.x, GROUND_Y - 190, `${attacker.combo} HITS!`, '#ffb347', 24);
      }
    }
    this.hitstop = Math.max(this.hitstop, 4);
    this.shake = Math.max(this.shake, 5);
    this.sfx(data.damage >= 10 ? 'kick' : 'punch');
    this.checkRoundEnd();
  }

  onBlockedHit(attacker, defender) {
    const cx = defender.x - defender.facing * 10;
    const cy = GROUND_Y - 105 * defender.scale;
    this.particles.spawnBurst(cx, cy, '#9fd8ff', 8, 4);
    this.shake = Math.max(this.shake, 2);
    this.sfx('block');
  }

  checkRoundEnd() {
    if (this.phase !== 'fight') return;
    if (this.p1.hp <= 0 || this.p2.hp <= 0) {
      const winner = this.p1.hp <= 0 ? this.p2 : this.p1;
      const loser = this.p1.hp <= 0 ? this.p1 : this.p2;
      this.endRound(winner, loser, 'ko');
    }
  }

  endRound(winner, loser, how) {
    this.roundWinner = winner;
    winner.wins += 1;
    loser.setState('ko');
    winner.setState('win');
    this.projectiles = [];
    this.phase = 'roundEnd';
    this.phaseTime = 0;
    this.slowmo = 40;
    this.shake = 12;
    this.particles.spawnKoBurst(loser.x, GROUND_Y - 90);
    this.sfx('ko');
    this.banner = how === 'ko' ? 'K.O.!' : 'TIME UP!';
    this.bannerTime = 110;
    this.announce(how === 'ko' ? `${winner.def.name} takes round ${this.round}!` : 'Time!');
  }

  endMatchTimeout() {
    if (this.p1.hp === this.p2.hp) {
      // Draw round: replay it.
      this.banner = 'DRAW';
      this.bannerTime = 90;
      this.phase = 'roundEnd';
      this.phaseTime = 0;
      this.roundWinner = null;
      return;
    }
    const winner = this.p1.hp > this.p2.hp ? this.p1 : this.p2;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    this.endRound(winner, loser, 'time');
  }

  update(p1input, p2input) {
    this.frame += 1;
    if (this.frozen) return;
    if (this.hitstop > 0) { this.hitstop -= 1; return; }
    const step = this.slowmo > 0 ? 0.45 : 1;
    if (this.slowmo > 0) this.slowmo -= 1;
    if (this.shake > 0) this.shake *= 0.88;
    if (this.bannerTime > 0) this.bannerTime -= 1;
    this.particles.update();

    // Projectiles always move (even during intro, so a staged fireball flies).
    for (const p of this.projectiles) {
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 8) p.trail.shift();
      p.x += p.vx * step;
      p.life -= 1;
      if (p.kind === 'wave') {
        this.particles.spawnEmber(p.x + (Math.random() - 0.5) * 20, p.y - 10, p.color);
      }
      const target = p.owner === this.p1 ? this.p2 : this.p1;
      if (Math.abs(p.x - target.x) < target.width / 2 + p.size / 2
        && Math.abs(p.y - (GROUND_Y - target.height / 2)) < target.height / 2 + p.size / 2) {
        if (target.takeProjectileHit(p, this)) {
          this.particles.spawnBurst(p.x, p.y, p.color, 12, 5);
          this.checkRoundEnd();
        }
        p.life = 0;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > 20 && p.x < 1260);

    if (this.phase === 'intro') {
      this.phaseTime += 1;
      if (this.phaseTime === 70) {
        this.phase = 'fight';
        this.banner = 'FIGHT!';
        this.bannerTime = 45;
        this.sfx('fight');
        this.p1.setState('idle');
        this.p2.setState('idle');
      }
      return;
    }

    if (this.phase === 'fight') {
      this.timerAcc += step;
      if (this.timerAcc >= 60) {
        this.timerAcc = 0;
        this.timer -= 1;
        if (this.timer <= 0) {
          this.timer = 0;
          this.endMatchTimeout();
          return;
        }
      }
      const i1 = this.p1.ai ? this.p1.ai.decide(this.p1, this.p2, this, this.frame) : p1input;
      const i2 = this.p2.ai ? this.p2.ai.decide(this.p2, this.p1, this, this.frame) : p2input;
      this.p1.update(i1, this.p2, this);
      this.p2.update(i2, this.p1, this);
      this.checkRoundEnd();
      return;
    }

    if (this.phase === 'roundEnd') {
      this.phaseTime += 1;
      this.p1.update({ left: false, right: false, jump: false, down: false, punch: false, kick: false, special: false }, this.p2, this);
      this.p2.update({ left: false, right: false, jump: false, down: false, punch: false, kick: false, special: false }, this.p1, this);
      if (this.phaseTime > 150) {
        if (this.roundWinner && this.roundWinner.wins >= 2) {
          this.phase = 'matchEnd';
          this.winner = this.roundWinner;
          this.sfx('win');
          this.announce(`${this.winner.def.name} wins the match!`);
        } else if (this.roundWinner) {
          this.round += 1;
          this.startRound();
        } else {
          this.startRound(); // draw: replay the round
        }
      }
    }
  }
}
