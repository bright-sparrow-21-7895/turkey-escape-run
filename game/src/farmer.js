// Gobble Run — the farmer: the chaser. He runs behind the turkey and gains
// whenever the turkey stumbles, slows to hide, or the stage gets late; he
// loses ground while the turkey runs clean, and when the turkey hides in a
// hay bale he stops and searches — cap scratched, looking the wrong way —
// which is the player's breathing room. His gap to the turkey (in metres)
// is the game's real clock: at zero, the run is over.

import { GROUND_Y, PX_PER_M } from './world.js';

export const CATCH_GAP_M = 0.4;

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gapM = 26;          // metres behind the turkey
    this.state = 'chase';    // chase | search
    this.searchUntil = 0;
    this.legPhase = 0;
    this.alerted = false;    // close enough to shout about it
  }

  // dt seconds; turkeyHidden, turkeyStumbling booleans; stageIndex 0..2.
  update(dt, turkeyHidden, turkeyStumbling, stageIndex, now) {
    if (this.state === 'search') {
      if (now >= this.searchUntil) this.state = 'chase';
      this.gapM += dt * 2.2; // he falls behind while he pokes at hay
    } else if (turkeyHidden) {
      this.state = 'search';
      this.searchUntil = now + 1500;
    } else {
      let gain = 0.62 + stageIndex * 0.30;         // he is fresher later on
      if (turkeyStumbling) gain += 5.2;            // a stumble is his chance
      this.gapM += dt * (1.55 - gain);             // a clean run pulls away
    }
    this.gapM = Math.max(0, Math.min(46, this.gapM));
    this.alerted = this.gapM < 8 && this.state === 'chase';
    this.legPhase += dt * (this.state === 'search' ? 2 : 13);
  }

  draw(ctx, turkeyScreenX, now) {
    // He stands gapM metres behind the turkey's screen position.
    const x = turkeyScreenX - this.gapM * PX_PER_M;
    if (x < -110) return; // too far back to see — for now
    const feet = GROUND_Y;
    const searching = this.state === 'search';
    const bob = searching ? 0 : Math.sin(this.legPhase) * 3;
    const top = feet - 104 + bob;
    ctx.save();
    // legs (overalls) — running scissor, or planted while searching
    ctx.strokeStyle = '#33526e';
    ctx.lineWidth = 9;
    ctx.beginPath();
    if (searching) {
      ctx.moveTo(x + 22, top + 62); ctx.lineTo(x + 16, feet);
      ctx.moveTo(x + 34, top + 62); ctx.lineTo(x + 44, feet);
    } else {
      const s = Math.sin(this.legPhase);
      ctx.moveTo(x + 22, top + 62); ctx.lineTo(x + 22 + s * 17, feet);
      ctx.moveTo(x + 34, top + 62); ctx.lineTo(x + 34 - s * 17, feet);
    }
    ctx.stroke();
    // boots
    ctx.fillStyle = '#4a2c10';
    ctx.fillRect(x + 8, feet - 6, 16, 6); ctx.fillRect(x + 36, feet - 6, 16, 6);
    // torso: plaid shirt + overalls bib
    ctx.fillStyle = '#b3392e';
    ctx.fillRect(x + 10, top + 22, 38, 44);
    ctx.fillStyle = '#33526e';
    ctx.fillRect(x + 17, top + 34, 24, 32);
    // arm: reaching forward with a net while chasing; scratching head while searching
    ctx.strokeStyle = '#b3392e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    if (searching) {
      ctx.moveTo(x + 44, top + 30); ctx.quadraticCurveTo(x + 56, top + 12, x + 47, top + 2);
    } else {
      ctx.moveTo(x + 44, top + 30); ctx.lineTo(x + 66, top + 40);
    }
    ctx.stroke();
    if (!searching) {
      // the net
      ctx.strokeStyle = '#8d8478';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x + 76, top + 42, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 66, top + 30); ctx.lineTo(x + 88, top + 54);
      ctx.moveTo(x + 66, top + 54); ctx.lineTo(x + 88, top + 30);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#14100c';
      ctx.font = 'bold 22px "Avenir Next", sans-serif';
      ctx.fillText('?', x + 24, top - 12);
    }
    // head and hat
    ctx.fillStyle = '#e8b08a';
    ctx.beginPath(); ctx.arc(x + 29, top + 12, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9b949';
    ctx.fillRect(x + 12, top + 2, 34, 6);
    ctx.fillRect(x + 19, top - 9, 20, 11);
    // shout when close
    if (this.alerted) {
      ctx.fillStyle = '#d93609';
      ctx.font = 'bold 19px "Avenir Next", sans-serif';
      ctx.fillText('COME BACK HERE!', x - 30, top - 18);
    }
    ctx.restore();
  }
}
