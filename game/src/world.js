// Gobble Run — the world: three stages from farmyard to kitchen, the ground,
// the parallax backdrop, and the spawner that lays out fences, ovens, flying
// knives, pitchfork patches, hay bales to hide in, and corn and pie to grab.
//
// The run is 1,800 metres to the gate. Distance is measured in pixels while
// playing (PX_PER_M), and everything the player meets is placed by the
// spawner on a seeded rhythm so a run is fair: no two hazards ever overlap,
// and every hazard can be jumped, ducked or hidden from.

export const PX_PER_M = 9;
export const GATE_M = 1800;
export const GROUND_Y = 452;

export const STAGES = [
  { name: 'The Farmyard', from: 0, sky: '#ffd98e', hill: '#e8a04c', far: '#f7bd72' },
  { name: 'The Barnyard', from: 600, sky: '#ffc98a', hill: '#d97f36', far: '#f0a95e' },
  { name: 'The Kitchen', from: 1200, sky: '#f7b267', hill: '#b85c28', far: '#e08b45' },
];

export function stageAt(metres) {
  let s = STAGES[0];
  for (const st of STAGES) if (metres >= st.from) s = st;
  return s;
}

// A small seeded RNG so screenshot mode (?shot=play&seed=1) always shows the
// same lively run, and normal runs still vary from one to the next.
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The course: a list of things laid along the run, built once per run.
// kind: fence | oven | knife | forks | hay | corn | pie
export function buildCourse(rng) {
  const things = [];
  let x = 700; // first hazard well after the start line
  const endX = GATE_M * PX_PER_M - 500;
  while (x < endX) {
    const metres = x / PX_PER_M;
    const roll = rng();
    const kitchen = metres >= 1200;
    const mid = metres >= 600;
    if (roll < 0.20) {
      things.push({ kind: 'hay', x, w: 74, h: 56 });
      x += 320 + rng() * 260;
    } else if (roll < 0.34 && kitchen) {
      things.push({ kind: 'oven', x, w: 76, h: 96 });
      x += 430 + rng() * 300;
    } else if (roll < 0.52) {
      things.push({ kind: 'fence', x, w: 26, h: 62 });
      x += 400 + rng() * 320;
    } else if (roll < 0.68 && mid) {
      things.push({ kind: 'knife', x, w: 54, h: 20, yOff: 50 + rng() * 8 });
      x += 430 + rng() * 300;
    } else if (roll < 0.80) {
      things.push({ kind: 'forks', x, w: 84, h: 30 });
      x += 430 + rng() * 300;
    } else {
      things.push({ kind: 'corn', x, w: 26, h: 34, taken: false });
      if (rng() < 0.16) things.push({ kind: 'pie', x: x + 190, w: 36, h: 22, taken: false });
      x += 300 + rng() * 260;
    }
  }
  things.push({ kind: 'gate', x: GATE_M * PX_PER_M, w: 90, h: 190 });
  return things;
}

export function drawBackdrop(ctx, camX, w, h, metres) {
  const stage = stageAt(metres);
  ctx.fillStyle = stage.sky;
  ctx.fillRect(0, 0, w, h);
  // sun
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(w - 130, 78, 36, 0, Math.PI * 2); ctx.fill();
  // far hills / kitchen rooftops, slow parallax
  ctx.fillStyle = stage.far;
  const off1 = -(camX * 0.25) % 480;
  for (let i = -1; i < 4; i++) {
    const bx = off1 + i * 480;
    ctx.beginPath();
    ctx.moveTo(bx, GROUND_Y);
    ctx.quadraticCurveTo(bx + 240, GROUND_Y - 190, bx + 480, GROUND_Y);
    ctx.fill();
  }
  // mid shapes: barns early, houses and kitchen blocks later
  ctx.fillStyle = stage.hill;
  const off2 = -(camX * 0.5) % 620;
  for (let i = -1; i < 3; i++) {
    const bx = off2 + i * 620;
    if (stage.name === 'The Kitchen') {
      ctx.fillRect(bx + 60, GROUND_Y - 150, 190, 150);
      ctx.beginPath();
      ctx.moveTo(bx + 40, GROUND_Y - 150); ctx.lineTo(bx + 155, GROUND_Y - 205); ctx.lineTo(bx + 270, GROUND_Y - 150); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(bx + 100, GROUND_Y - 110, 34, 34); ctx.fillRect(bx + 180, GROUND_Y - 110, 34, 34);
      ctx.fillStyle = stage.hill;
    } else {
      ctx.fillRect(bx + 80, GROUND_Y - 96, 150, 96);
      ctx.beginPath();
      ctx.moveTo(bx + 60, GROUND_Y - 96); ctx.lineTo(bx + 155, GROUND_Y - 150); ctx.lineTo(bx + 250, GROUND_Y - 96); ctx.fill();
      ctx.fillStyle = '#7a3b12';
      ctx.fillRect(bx + 138, GROUND_Y - 58, 34, 58);
      ctx.fillStyle = stage.hill;
    }
  }
  // ground
  ctx.fillStyle = stage.name === 'The Kitchen' ? '#a06a3b' : '#8a5a24';
  ctx.fillRect(0, GROUND_Y, w, h - GROUND_Y);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  const off3 = -(camX) % 90;
  for (let i = -1; i < w / 90 + 1; i++) ctx.fillRect(off3 + i * 90, GROUND_Y + 34, 44, 5);
  // stage banner, drawn by main when the stage changes
  return stage;
}

export function drawThing(ctx, t, camX) {
  const x = t.x - camX;
  const gy = GROUND_Y;
  switch (t.kind) {
    case 'fence':
      ctx.fillStyle = '#7a4a1c';
      ctx.fillRect(x, gy - t.h, 7, t.h); ctx.fillRect(x + t.w - 7, gy - t.h, 7, t.h);
      ctx.fillRect(x - 3, gy - t.h + 10, t.w + 6, 8); ctx.fillRect(x - 3, gy - 26, t.w + 6, 8);
      break;
    case 'oven':
      ctx.fillStyle = '#3d3d44';
      ctx.fillRect(x, gy - t.h, t.w, t.h);
      ctx.fillStyle = '#ff7b2e';
      ctx.fillRect(x + 10, gy - t.h + 26, t.w - 20, 34);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x + 16, gy - t.h + 34, t.w - 32, 8);
      ctx.fillStyle = '#22222a';
      ctx.fillRect(x + 8, gy - t.h + 8, t.w - 16, 9);
      ctx.fillStyle = '#c9c9d4';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + 16 + i * 22, gy - t.h - 6, 5, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'knife': {
      const ky = gy - t.yOff + Math.sin((t.x + performance.now() / 6) / 40) * 3;
      ctx.save();
      ctx.translate(x + t.w / 2, ky);
      ctx.rotate(-0.5);
      ctx.fillStyle = '#d9dee6';
      ctx.beginPath();
      ctx.moveTo(-26, 0); ctx.lineTo(10, -8); ctx.lineTo(16, 0); ctx.lineTo(10, 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(14, -3.5, 15, 7);
      ctx.restore();
      break;
    }
    case 'forks':
      ctx.strokeStyle = '#c8ccd4';
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const fx = x + 8 + i * 22;
        ctx.beginPath(); ctx.moveTo(fx, gy); ctx.lineTo(fx + 5, gy - t.h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(fx + 5, gy - t.h); ctx.lineTo(fx + 1, gy - t.h - 9); ctx.moveTo(fx + 5, gy - t.h); ctx.lineTo(fx + 9, gy - t.h - 9); ctx.stroke();
      }
      break;
    case 'hay':
      ctx.fillStyle = '#e9b949';
      ctx.beginPath(); ctx.ellipse(x + t.w / 2, gy - t.h / 2, t.w / 2, t.h / 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c78f1d';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x + t.w / 2, gy - t.h / 2, t.w / 2 - 9, t.h / 2 - 8, 0, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'corn':
      if (t.taken) break;
      ctx.fillStyle = '#f7c948';
      ctx.beginPath(); ctx.ellipse(x + 13, gy - 46, 10, 20, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5da244';
      ctx.beginPath(); ctx.ellipse(x + 4, gy - 30, 9, 5, -0.7, 0, Math.PI * 2); ctx.fill();
      break;
    case 'pie':
      if (t.taken) break;
      ctx.fillStyle = '#c96f2e';
      ctx.beginPath(); ctx.ellipse(x + 18, gy - 34, 19, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8933f';
      ctx.beginPath(); ctx.ellipse(x + 18, gy - 37, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'gate':
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(x, gy - t.h, 10, t.h); ctx.fillRect(x + t.w - 10, gy - t.h, 10, t.h);
      ctx.fillStyle = '#2e7d32';
      ctx.fillRect(x - 6, gy - t.h, t.w + 12, 30);
      ctx.fillStyle = '#fff7ea';
      ctx.font = 'bold 17px "Avenir Next", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FREEDOM', x + t.w / 2, gy - t.h + 21);
      break;
  }
}
