// Gobble Run — the game itself: states (title, playing, caught, escaped),
// input, the run loop, collisions, the HUD, stage changes, and the
// deterministic screenshot modes (?shot=title|play|end&seed=1) the maker
// uses to take the entry's screenshots — real renders of this same code.
//
// Rules of the run: the turkey auto-runs to the right. Jump the fences,
// ovens and pitchforks; duck the flying carving knives; hold ↓ beside a
// hay bale to hide and shake the farmer off. Corn scores 50, pie restores
// a feather. A hazard hit costs a feather and a stumble the farmer gains
// on; three hits, or the farmer's hand on the turkey, ends the run. The
// gate at 1,800 m is freedom.

import { Turkey } from './turkey.js';
import { Farmer, CATCH_GAP_M } from './farmer.js';
import { buildCourse, drawBackdrop, drawThing, makeRng, stageAt, GATE_M, GROUND_Y, PX_PER_M } from './world.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

const hud = document.getElementById('hud');
const hudScore = document.getElementById('hudScore');
const hudLives = document.getElementById('hudLives');
const hudProgress = document.getElementById('hudProgress');
const hudDistance = document.getElementById('hudDistance');
const hudFarmer = document.getElementById('hudFarmer');
const titleScreen = document.getElementById('titleScreen');
const endScreen = document.getElementById('endScreen');
const endTitle = document.getElementById('endTitle');
const endStory = document.getElementById('endStory');
const endScore = document.getElementById('endScore');
const endDistance = document.getElementById('endDistance');

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const seed = Number(params.get('seed') || '1');

let mode = 'title'; // title | playing | caught | escaped
let turkey;
let farmer;
let course = [];
let score = 0;
let lives = 3;
let camX = 0;
let stageName = '';
let stageFlashUntil = 0;
let downHeld = false;
let lastTime = 0;
let wasAlerted = false;

function reset(seedValue) {
  turkey = new Turkey();
  farmer = new Farmer();
  course = buildCourse(makeRng(seedValue));
  score = 0;
  lives = 3;
  camX = 0;
  stageName = '';
  downHeld = false;
  wasAlerted = false;
}

function metres() { return turkey.x / PX_PER_M; }

function speed() {
  // px per second: a brisk run that quickens a little by stage, and crawls
  // while the turkey is stumbling from a hit.
  const base = 335 + stageAt(metres()).from * 0.055;
  return turkey.isStumbling(performance.now()) ? base * 0.45 : base;
}

function startGame() {
  reset((Math.random() * 1e9) | 0);
  mode = 'playing';
  titleScreen.hidden = true;
  endScreen.hidden = true;
  hud.hidden = false;
  sfx.unlock();
  sfx.squawk();
}

function endGame(kind) {
  mode = kind;
  hud.hidden = true;
  endScreen.hidden = false;
  const m = Math.floor(metres());
  if (kind === 'caught') {
    endTitle.textContent = 'Caught!';
    endStory.textContent = lives <= 0
      ? 'Three hits was all it took — the farmer has his bird. Thanksgiving is back on, and you are the guest of honour.'
      : 'The farmer’s hand closes on a tail feather. So close to the gate, too. Thanksgiving is back on.';
    sfx.caught();
  } else {
    endTitle.textContent = 'Escaped!';
    endStory.textContent = 'Through the gate and into the woods — a free bird. This year the farmer eats tofurkey, and you eat corn wherever you please.';
    sfx.escaped();
  }
  endScore.textContent = String(Math.floor(score));
  endDistance.textContent = m + ' m';
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function thingBox(t) {
  switch (t.kind) {
    case 'fence': return { x: t.x + 2, y: GROUND_Y - t.h, w: t.w - 4, h: t.h };
    case 'oven': return { x: t.x + 4, y: GROUND_Y - t.h, w: t.w - 8, h: t.h };
    case 'forks': return { x: t.x + 4, y: GROUND_Y - t.h - 6, w: t.w - 8, h: t.h + 6 };
    case 'knife': return { x: t.x + 4, y: GROUND_Y - t.yOff - 8, w: t.w - 8, h: 18 };
    case 'corn': return { x: t.x, y: GROUND_Y - 66, w: t.w, h: 40 };
    case 'pie': return { x: t.x, y: GROUND_Y - 44, w: t.w, h: 22 };
    default: return null;
  }
}

function step(dt, now) {
  const stage = stageAt(metres());
  if (stage.name !== stageName) {
    if (stageName !== '') { stageFlashUntil = now + 2100; sfx.spotted(); }
    stageName = stage.name;
  }
  turkey.ducking = downHeld && turkey.y === 0;

  // Hiding: holding ↓ while alongside a hay bale.
  const nearHay = course.some((t) => t.kind === 'hay' && Math.abs((t.x + t.w / 2) - (turkey.x + 30)) < 74);
  const wasHidden = turkey.hidden;
  turkey.hidden = downHeld && turkey.y === 0 && nearHay;
  if (turkey.hidden && !wasHidden) sfx.hide();

  turkey.update(dt, turkey.hidden ? speed() * 0.25 : speed(), now);
  const stageIndex = STAGE_INDEX[stage.name];
  farmer.update(dt, turkey.hidden, turkey.isStumbling(now), stageIndex, now);
  if (farmer.alerted && !wasAlerted) sfx.spotted();
  wasAlerted = farmer.alerted;

  // distance score ticks up as you run (kept fractional; the HUD floors it)
  score += dt * 12;

  const tb = turkey.box();
  for (const t of course) {
    if (t.x + (t.w || 0) < turkey.x - 80 || t.x > turkey.x + 200) continue;
    if (t.kind === 'gate') {
      if (turkey.x + turkey.w >= t.x + 20) { endGame('escaped'); return; }
      continue;
    }
    const box = thingBox(t);
    if (!box || !overlaps(tb, box)) continue;
    if (t.kind === 'corn' && !t.taken) { t.taken = true; score += 50; sfx.corn(); continue; }
    if (t.kind === 'pie' && !t.taken) {
      t.taken = true;
      if (lives < 3) { lives += 1; sfx.pie(); } else { score += 150; sfx.pie(); }
      continue;
    }
    if (t.kind === 'hay') continue;
    // A hazard. Ducking defeats a knife; anything else solid hurts.
    if (t.kind === 'knife' && turkey.ducking) continue;
    if (!turkey.isInvulnerable(now)) {
      lives -= 1;
      turkey.hit(now);
      farmer.gapM = Math.max(2, farmer.gapM - 5);
      sfx.hit(); sfx.squawk();
      if (lives <= 0) { endGame('caught'); return; }
    }
  }

  if (farmer.gapM <= CATCH_GAP_M) { endGame('caught'); return; }

  camX = Math.max(0, turkey.x - 300);
  updateHud();
}

const STAGE_INDEX = { 'The Farmyard': 0, 'The Barnyard': 1, 'The Kitchen': 2 };

function updateHud() {
  hudScore.textContent = String(Math.floor(score));
  hudLives.textContent = '♥'.repeat(lives) + '♡'.repeat(3 - lives);
  const pct = Math.min(100, (metres() / GATE_M) * 100);
  hudProgress.style.width = pct + '%';
  hudDistance.textContent = Math.max(0, GATE_M - Math.floor(metres())) + ' m to the gate';
  const gapPct = Math.max(0, Math.min(100, (farmer.gapM / 46) * 100));
  hudFarmer.style.width = gapPct + '%';
  hudFarmer.style.background = farmer.gapM < 8 ? '#d93609' : farmer.gapM < 16 ? '#e8a13a' : '#7bc950';
}

function draw(now) {
  const stage = drawBackdrop(ctx, camX, W, H, metres());
  const turkeyScreenX = turkey.x - camX;
  // course things near the camera
  for (const t of course) {
    const x = t.x - camX;
    if (x < -160 || x > W + 160) continue;
    drawThing(ctx, t, camX);
    if (t.kind === 'hay' && turkey.hidden && Math.abs((t.x + t.w / 2) - (turkey.x + 30)) < 74) {
      // a pair of eyes in the hay gives the hiding place away — charmingly
      ctx.fillStyle = '#14100c';
      ctx.beginPath(); ctx.arc(x + t.w / 2 - 7, GROUND_Y - 30, 2.6, 0, Math.PI * 2); ctx.arc(x + t.w / 2 + 7, GROUND_Y - 30, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  farmer.draw(ctx, turkeyScreenX, now);
  turkey.draw(ctx, camX, now);
  // stage banner
  if (mode === 'playing' && now < stageFlashUntil) {
    ctx.fillStyle = 'rgba(24,12,4,0.82)';
    ctx.fillRect(W / 2 - 170, 64, 340, 52);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 26px "Avenir Next", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(stage.name, W / 2, 99);
  }
  // starting line flavour
  if (metres() < 40) {
    ctx.fillStyle = '#7a2d0c';
    ctx.font = 'bold 20px "Avenir Next", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('THE FARM GATE IS 1,800 m THAT WAY →', 330 - camX, 120);
  }
}

function frame(ts) {
  const now = ts;
  const dt = Math.min(0.033, lastTime ? (now - lastTime) / 1000 : 0.016);
  lastTime = now;
  if (mode === 'playing' && !shotMode) step(dt, now);
  draw(now);
  requestAnimationFrame(frame);
}

// ---------- input ----------
function pressJump() {
  if (mode === 'title') { startGame(); return; }
  if (mode !== 'playing') return;
  if (turkey.jump()) sfx.jump();
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); pressJump(); }
  if (e.code === 'ArrowDown' || e.code === 'KeyS') { downHeld = true; if (mode === 'playing' && turkey.y === 0) sfx.duck(); }
  if (e.code === 'KeyR' && (mode === 'caught' || mode === 'escaped')) startGame();
  if (e.code === 'KeyM') sfx.toggleMute();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowDown' || e.code === 'KeyS') downHeld = false;
});
canvas.addEventListener('pointerdown', () => pressJump());
document.getElementById('startButton').addEventListener('click', startGame);
document.getElementById('restartButton').addEventListener('click', startGame);

// ---------- screenshot modes: deterministic renders of the real game ----------
function setupShot() {
  reset(seed);
  hud.hidden = false;
  titleScreen.hidden = true;
  if (shotMode === 'title') {
    mode = 'title';
    titleScreen.hidden = false;
    hud.hidden = true;
    // a lively backdrop behind the title: mid-farmyard, farmer lurking
    turkey.x = 260 * PX_PER_M; camX = turkey.x - 300;
    farmer.gapM = 15;
  } else if (shotMode === 'play') {
    mode = 'playing';
    // pose a kitchen-stage run: turkey mid-jump over an oven, farmer close
    turkey.x = 1310 * PX_PER_M;
    camX = turkey.x - 300;
    // ensure photogenic neighbours: an oven just ahead, corn behind
    course.push({ kind: 'oven', x: turkey.x + 210, w: 76, h: 96 });
    course.push({ kind: 'knife', x: turkey.x + 430, w: 54, h: 20, yOff: 54 });
    course.push({ kind: 'corn', x: turkey.x - 150, w: 26, h: 34, taken: false });
    turkey.y = 92; turkey.vy = 60;
    farmer.gapM = 6.5;
    farmer.alerted = true;
    score = 4250; lives = 2;
    stageName = 'The Kitchen';
    updateHud();
  } else if (shotMode === 'end') {
    mode = 'caught';
    turkey.x = 1150 * PX_PER_M; camX = turkey.x - 300;
    farmer.gapM = 1.1;
    score = 3980; lives = 1;
    endGame('caught');
    endScore.textContent = '3980';
    endDistance.textContent = '1150 m';
  }
}

reset(seed);
if (shotMode) setupShot();
requestAnimationFrame(frame);
