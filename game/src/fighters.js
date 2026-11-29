// Ember Clash — fighters: state machine, hitboxes, damage, and a CPU brain.
// A fighter is a box with a facing; attacks are frame data from config.js.
// Blocking = holding down (crouch guard) or holding away from the opponent.
import { ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, MOVES } from './config.js';

export const BODY_W = 62;
export const BODY_H = 148;

let nextId = 1;

export class Fighter {
  constructor(def, x, facing, side) {
    this.id = nextId;
    nextId += 1;
    this.def = def;
    this.side = side; // 1 or 2
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = right, -1 = left
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.meter = 0;
    this.state = 'intro';
    this.stateTime = 0;
    this.attack = null; // { kind, data, frame }
    this.attackHasHit = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.damageDealt = 0;
    this.wins = 0;
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.flash = 0; // white hit flash frames
    this.walkPhase = 0;
    this.ai = null; // { think, nextThink, plan }
    this.projectileCooldown = 0;
  }

  get scale() { return this.def.scale; }
  get width() { return BODY_W * this.scale; }
  get height() { return (this.crouching ? 104 : BODY_H) * this.scale; }
  get front() { return this.x + (this.facing * this.width) / 2; }
  get back() { return this.x - (this.facing * this.width) / 2; }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0; this.vy = 0;
    this.facing = facing;
    this.hp = this.maxHp;
    this.meter = 0;
    this.state = 'intro';
    this.stateTime = 0;
    this.attack = null;
    this.combo = 0;
    this.comboTimer = 0;
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.flash = 0;
    this.projectileCooldown = 0;
  }

  setState(state) {
    this.state = state;
    this.stateTime = 0;
    if (state !== 'punch' && state !== 'kick' && state !== 'sweep' && state !== 'special') {
      this.attack = null;
    }
  }

  startAttack(kind, world) {
    const base = MOVES[kind];
    const data = { ...base };
    if (kind === 'punch') data.damage = Math.round(base.damage * this.def.punchMul);
    if (kind === 'kick' || kind === 'sweep') data.damage = Math.round(base.damage * this.def.kickMul);
    data.reach = Math.round(base.reach * this.def.scale);
    this.attack = { kind, data, frame: 0 };
    this.attackHasHit = false;
    this.setState(kind);
    if (kind === 'special') {
      this.meter = Math.max(0, this.meter - this.def.special.cost);
      this.projectileCooldown = 24;
    }
    return data;
  }

  canAct() {
    return ['idle', 'walk', 'crouch', 'block', 'jump'].includes(this.state);
  }

  isAttacking() {
    return this.attack !== null;
  }

  isVulnerable() {
    return !['ko', 'win'].includes(this.state);
  }

  update(input, opponent, world) {
    this.stateTime += 1;
    if (this.flash > 0) this.flash -= 1;
    if (this.comboTimer > 0) {
      this.comboTimer -= 1;
      if (this.comboTimer === 0) this.combo = 0;
    }
    if (this.projectileCooldown > 0) this.projectileCooldown -= 1;

    // Face the opponent while standing.
    if (this.onGround && this.canAct()) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    if (this.state === 'ko' || this.state === 'win') {
      this.applyPhysics(world);
      return;
    }

    if (this.state === 'hit' || this.state === 'blockstun') {
      const stun = this.state === 'hit' ? this.hitstunLeft : this.blockstunLeft;
      if (this.stateTime >= stun) this.setState('idle');
      this.applyPhysics(world);
      return;
    }

    if (this.state === 'intro') {
      this.applyPhysics(world);
      return;
    }

    // Attack progress: resolve hits during the active window.
    if (this.attack) {      const { kind, data } = this.attack;
      this.attack.frame += 1;
      const total = data.startup + data.active + data.recovery;
      if (this.attack.frame >= data.startup && this.attack.frame < data.startup + data.active) {
        if (!this.attackHasHit) this.tryHit(opponent, world);
      }
      if (kind === 'special' && this.attack.frame === data.startup && !this.attackHasHit) {
        this.attackHasHit = true;
        world.spawnProjectile(this);
      }
      if (this.attack.frame >= total) {
        this.attack = null;
        this.setState('idle');
      }
      this.applyPhysics(world);
      return;
    }

    // Airborne: only drift + land.
    if (!this.onGround) {
      this.state = 'jump';
      if (input.left) this.vx = -this.def.walkSpeed * 0.9;
      else if (input.right) this.vx = this.def.walkSpeed * 0.9;
      this.applyPhysics(world);
      return;
    }

    // Ground intents.
    const away = this.facing === 1 ? input.left : input.right;
    const toward = this.facing === 1 ? input.right : input.left;
    this.blocking = Boolean(input.down || away);
    this.crouching = Boolean(input.down);

    if (input.jump && this.onGround) {
      this.vy = this.def.jumpVel;
      this.onGround = false;
      this.setState('jump');
      world.sfx('jump');
      this.applyPhysics(world);
      return;
    }
    if (input.punch) { this.startAttack('punch', world); world.sfx('swing'); this.applyPhysics(world); return; }
    if (input.kick) { this.startAttack(this.crouching ? 'sweep' : 'kick', world); world.sfx('swing'); this.applyPhysics(world); return; }
    if (input.special && this.meter >= this.def.special.cost && this.projectileCooldown === 0) {
      this.startAttack('special', world); world.sfx('special'); this.applyPhysics(world); return;
    }

    if (this.blocking) {
      this.setState(this.crouching ? 'crouch' : 'block');
      this.vx = 0;
    } else if (toward || away) {
      this.setState('walk');
      this.vx = (toward ? 1 : -1) * this.def.walkSpeed * this.def.speedMul;
      this.walkPhase += 0.18;
    } else {
      this.setState('idle');
      this.vx = 0;
    }
    this.applyPhysics(world);
  }

  applyPhysics(world) {
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= GROUND_Y) {
      if (!this.onGround && this.vy > 6) world.spawnDust(this.x, GROUND_Y);
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump') this.setState('idle');
    } else {
      this.onGround = false;
    }
    const half = this.width / 2;
    if (this.x - half < ARENA_LEFT) this.x = ARENA_LEFT + half;
    if (this.x + half > ARENA_RIGHT) this.x = ARENA_RIGHT - half;
    // Bodies never overlap: push apart on the ground.
    if (world && world.otherOf(this)) {
      const other = world.otherOf(this);
      if (this.onGround && other.onGround) {
        const minGap = (this.width + other.width) / 2 - 6;
        const gap = other.x - this.x;
        if (Math.abs(gap) < minGap) {
          const push = (minGap - Math.abs(gap)) / 2;
          const dir = gap >= 0 ? 1 : -1;
          this.x -= dir * push;
          other.x += dir * push;
        }
      }
    }
    // Friction when not walking.
    if (this.state !== 'walk' && this.onGround) this.vx *= 0.6;
  }

  // Attack-box vs opponent body-box, only while the attack is active.
  tryHit(opponent, world) {
    if (!opponent.isVulnerable()) return;
    const { data } = this.attack;
    const reach = data.reach;
    const atkFront = this.front + this.facing * reach;
    const oppFront = opponent.facing === this.facing ? opponent.back : opponent.front;
    const oppBack = opponent.facing === this.facing ? opponent.front : opponent.back;
    const inRange = this.facing === 1
      ? atkFront >= Math.min(oppFront, oppBack) && this.back <= Math.max(oppFront, oppBack)
      : atkFront <= Math.max(oppFront, oppBack) && this.back >= Math.min(oppFront, oppBack);
    if (!inRange) return;
    // Low sweep is blocked only by crouch guard.
    const lowBlocked = data.height === 'low' ? opponent.crouching : true;
    const blocked = opponent.blocking && lowBlocked && opponent.onGround
      && Math.sign(opponent.x - this.x) === opponent.facing;
    this.attackHasHit = true;
    if (blocked) {
      const chip = Math.max(1, Math.round(data.damage * 0.15));
      opponent.hp = Math.max(1, opponent.hp - chip);
      opponent.setState('blockstun');
      opponent.blockstunLeft = data.blockstun;
      opponent.vx = this.facing * 3;
      this.meter = Math.min(100, this.meter + data.meter * 0.5);
      world.onBlockedHit(this, opponent, data);
    } else {
      opponent.hp = Math.max(0, opponent.hp - data.damage);
      opponent.setState('hit');
      opponent.hitstunLeft = data.hitstun;
      opponent.vx = this.facing * data.knockback;
      opponent.flash = 6;
      this.combo += 1;
      this.comboTimer = 50;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.damageDealt += data.damage;
      this.meter = Math.min(100, this.meter + data.meter);
      opponent.meter = Math.min(100, opponent.meter + data.meter * 0.5);
      world.onHit(this, opponent, data);
    }
  }

  takeProjectileHit(proj, world) {
    if (!this.isVulnerable() || this.state === 'hit') return false;
    const blocked = this.blocking && this.onGround && Math.sign(this.x - proj.x) === this.facing;
    if (blocked) {
      this.hp = Math.max(1, this.hp - Math.max(1, Math.round(proj.damage * 0.15)));
      this.setState('blockstun');
      this.blockstunLeft = 10;
      this.vx = proj.dir * 3;
      world.onBlockedHit(null, this, { damage: proj.damage });
    } else {
      this.hp = Math.max(0, this.hp - proj.damage);
      this.setState('hit');
      this.hitstunLeft = 16;
      this.vx = proj.dir * 7;
      this.flash = 6;
      this.meter = Math.min(100, this.meter + 6);
      world.onHit(null, this, { damage: proj.damage, knockback: 7 });
    }
    return true;
  }
}

// ---- CPU brain: reads the world, returns an intent shaped like readPlayer. ----
export function makeCpuBrain(def, difficulty = 0.65) {
  return {
    difficulty,
    nextThink: 0,
    plan: { left: false, right: false, jump: false, down: false, punch: false, kick: false, special: false },
    holdUntil: 0,
    decide(self, foe, world, frame) {
      const intent = { left: false, right: false, jump: false, down: false, punch: false, kick: false, special: false };
      if (frame < this.nextThink) return this.plan;
      // Think every 7-14 frames, faster when close.
      const dist = Math.abs(foe.x - self.x);
      this.nextThink = frame + 7 + Math.floor(world.rng() * 9);
      const toward = foe.x > self.x;
      const r = world.rng();
      const plan = intent;
      if (self.state === 'hit' || self.state === 'blockstun' || self.isAttacking()) {
        this.plan = plan;
        return plan;
      }
      if (dist > 260) {
        // Close the gap, sometimes dash-jump in.
        if (toward) plan.right = true; else plan.left = true;
        if (r < 0.12) plan.jump = true;
        if (r < 0.08 && self.meter >= self.def.special.cost) plan.special = true;
      } else if (dist > 150) {
        if (toward) plan.right = true; else plan.left = true;
        if (r < 0.25) plan.special = true && self.meter >= self.def.special.cost;
        if (r < 0.2) plan.jump = true;
      } else {
        // In range: mix punches, kicks, blocks, retreats.
        if (r < 0.34) plan.punch = true;
        else if (r < 0.52) plan.kick = true;
        else if (r < 0.62 && self.crouching !== true) plan.down = true; // crouch guard
        else if (r < 0.72) { if (toward) plan.left = true; else plan.right = true; } // back off
        else if (r < 0.8 && self.meter >= self.def.special.cost) plan.special = true;
        else if (r < 0.86) plan.jump = true;
        else if (toward) plan.right = true; else plan.left = true;
      }
      // React to an incoming projectile: jump or block.
      const incoming = world.projectiles.find((p) => p.owner !== self && Math.sign(p.x - self.x) === -Math.sign(p.dir));
      if (incoming && Math.abs(incoming.x - self.x) < 320) {
        if (world.rng() < 0.6) plan.jump = true;
        else plan.down = true;
      }
      // React to foe winding up an attack at close range: sometimes block.
      if (foe.isAttacking() && dist < 170 && world.rng() < 0.45) {
        plan.down = true;
        plan.punch = false; plan.kick = false;
      }
      this.plan = plan;
      return plan;
    },
  };
}
