// Gobble Run — the turkey: physics (run, jump, duck, hide) and the drawing of
// the bird itself — plump body, fanned tail, red wattle, panicked eye, legs
// that spin at a proper cartoon gallop.

import { GROUND_Y } from './world.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 0;              // world position, px
    this.y = 0;              // height above the ground, px
    this.vy = 0;
    this.ducking = false;
    this.hidden = false;     // inside a hay bale's shadow
    this.invulnUntil = 0;    // timestamp ms, brief grace after a hit
    this.stumbleUntil = 0;
    this.legPhase = 0;
  }

  get w() { return 64; }
  get h() { return this.ducking ? 40 : 58; }
  get groundFeet() { return GROUND_Y - this.y; }

  jump() {
    if (this.y === 0 && !this.hidden) {
      this.vy = 865;
      return true;
    }
    return false;
  }

  update(dt, speed, now) {
    if (this.y > 0 || this.vy > 0) {
      this.y += this.vy * dt;
      this.vy -= 2400 * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; }
    }
    this.x += speed * dt;
    this.legPhase += dt * (this.y > 0 ? 4 : 16);
    this.ducking = false; // re-set each frame by input in main
    if (now > this.stumbleUntil && this.hidden === false) { /* steady */ }
  }

  isInvulnerable(now) { return now < this.invulnUntil; }
  isStumbling(now) { return now < this.stumbleUntil; }

  hit(now) {
    this.invulnUntil = now + 1400;
    this.stumbleUntil = now + 650;
  }

  // The turkey's hitbox in world coordinates.
  box() {
    return { x: this.x + 8, y: this.groundFeet - this.h + 6, w: this.w - 14, h: this.h - 6 };
  }

  draw(ctx, camX, now) {
    if (this.hidden) return; // only the hay bale shows
    const x = this.x - camX;
    const feet = this.groundFeet;
    const blink = this.isInvulnerable(now) && Math.floor(now / 110) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    const bob = this.y > 0 ? 0 : Math.sin(this.legPhase) * 2.5;
    const top = feet - this.h + bob;

    // tail fan
    ctx.fillStyle = '#8a5a24';
    const fan = this.ducking ? 0.5 : 1;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(x + 10, top + 30);
      ctx.rotate(i * 0.34 * fan - 0.15);
      ctx.beginPath(); ctx.ellipse(-14, 0, 17, 6.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // body
    ctx.fillStyle = '#a06a2c';
    ctx.beginPath(); ctx.ellipse(x + 32, top + 32, 27, this.ducking ? 15 : 21, 0, 0, Math.PI * 2); ctx.fill();
    // wing
    ctx.fillStyle = '#7c4c1a';
    ctx.beginPath(); ctx.ellipse(x + 30, top + 34, 15, 9, this.ducking ? 0.2 : -0.25 + Math.sin(this.legPhase * 0.6) * 0.12, 0, Math.PI * 2); ctx.fill();
    // neck and head
    ctx.strokeStyle = '#a06a2c';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(x + 52, top + 26); ctx.quadraticCurveTo(x + 60, top + 14, x + 58, top + 6); ctx.stroke();
    ctx.fillStyle = '#b57a36';
    ctx.beginPath(); ctx.arc(x + 59, top + 6, 9.5, 0, Math.PI * 2); ctx.fill();
    // wattle and beak
    ctx.fillStyle = '#d93609';
    ctx.beginPath(); ctx.ellipse(x + 63, top + 14, 4, 7, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath(); ctx.moveTo(x + 67, top + 4); ctx.lineTo(x + 78, top + 8); ctx.lineTo(x + 67, top + 11); ctx.closePath(); ctx.fill();
    // panicked eye
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + 61, top + 4, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14100c';
    ctx.beginPath(); ctx.arc(x + 62.5, top + 4, 2.1, 0, Math.PI * 2); ctx.fill();
    // legs
    ctx.strokeStyle = '#e07b39';
    ctx.lineWidth = 3.5;
    if (this.y > 0) {
      ctx.beginPath(); ctx.moveTo(x + 26, feet - 6); ctx.lineTo(x + 20, feet + 4); ctx.moveTo(x + 40, feet - 6); ctx.lineTo(x + 48, feet + 2); ctx.stroke();
    } else {
      const s = Math.sin(this.legPhase);
      ctx.beginPath();
      ctx.moveTo(x + 26, feet - 8); ctx.lineTo(x + 26 + s * 11, feet); ctx.moveTo(x + 40, feet - 8); ctx.lineTo(x + 40 - s * 11, feet);
      ctx.stroke();
    }
    ctx.restore();
  }
}
