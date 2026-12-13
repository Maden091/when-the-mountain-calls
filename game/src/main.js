// Input, sound and the frame loop. All rules live in engine.js.
import { newGame, act, pathField, W, H, isSolid } from './engine.js';
import { draw, VW, VH, MAP } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || ((Math.random() * 1e9) | 0);

let s = newGame(seed);
const ui = { screen: 'title', floaters: [], shake: 0, throwMode: false, time: 0 };
let muted = false;
let walkTimer = null;

// ---- procedural sound: no assets, just oscillators -----------------------
let AC = null;
function audio() {
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (muted) return;
  try {
    const ac = audio(), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  } catch { /* sound is garnish */ }
}
const sfx = {
  hit: () => tone(160, 0.09, 'square', 0.05, -70),
  hurt: () => tone(110, 0.16, 'sawtooth', 0.07, -50),
  pick: () => { tone(880, 0.08, 'sine', 0.05); setTimeout(() => tone(1320, 0.1, 'sine', 0.04), 60); },
  heal: () => tone(520, 0.22, 'sine', 0.05, 260),
  level: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.06), i * 90)),
  call: () => { tone(196, 1.6, 'sine', 0.12); tone(294, 1.3, 'sine', 0.06); tone(392, 1.0, 'sine', 0.035); },
  throw: () => tone(700, 0.12, 'sine', 0.04, -420),
  die: () => tone(220, 0.2, 'triangle', 0.06, -140),
  bump: () => tone(90, 0.05, 'square', 0.03),
};

function handleEvents() {
  for (const e of s.events) {
    if (e.text) ui.floaters.push({
      x: e.x, y: e.y, text: e.text, at: performance.now(),
      color: e.type === 'hurt' ? '#d95f43' : e.type === 'hit' ? '#ece5d3' : '#f0b23e',
    });
    if (sfx[e.type]) sfx[e.type]();
    if (e.type === 'hurt' || e.type === 'call' || e.type === 'aval') ui.shake = e.type === 'call' ? 3 : 6;
  }
  ui.floaters = ui.floaters.filter((f) => performance.now() - f.at < 950);
  const last = s.log[s.log.length - 1];
  if (last) status.textContent = last.text;
}

function doAct(a) {
  stopWalk();
  act(s, a);
  handleEvents();
}

function stopWalk() { if (walkTimer) { clearInterval(walkTimer); walkTimer = null; } }

// Click-to-move: BFS one step at a time, interrupt when danger appears.
function walkTo(tx, ty) {
  stopWalk();
  const step = () => {
    if (s.over || s.won || s.shrineChoices) return stopWalk();
    const p = s.player;
    if (p.x === tx && p.y === ty) return stopWalk();
    const danger = s.monsters.some((m) => s.visible[m.y * W + m.x]
      && Math.max(Math.abs(m.x - p.x), Math.abs(m.y - p.y)) <= 4);
    if (danger) return stopWalk();
    const field = pathField(s, tx, ty);
    let best = null, bd = Infinity;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const nx = p.x + dx, ny = p.y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const d = field[ny * W + nx];
      if (d >= 0 && d < bd) { bd = d; best = { dx, dy }; }
    }
    if (!best) return stopWalk();
    act(s, { type: 'move', ...best });
    handleEvents();
  };
  step();
  walkTimer = setInterval(step, 95);
}

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0], y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};

function restart() {
  stopWalk();
  s = newGame((Math.random() * 1e9) | 0);
  ui.screen = 'play'; ui.throwMode = false; ui.floaters = [];
}

addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (ui.screen === 'title') {
    if (k === 'Enter' || k === ' ') { ui.screen = 'play'; audio(); }
    return;
  }
  if ((s.over || s.won) && (k === 'r' || k === 'R' || k === 'Enter')) return restart();
  if (k === 'm' || k === 'M') { muted = !muted; return; }
  if (s.shrineChoices && ['1', '2', '3'].includes(k)) {
    doAct({ type: 'blessing', i: Number(k) - 1 }); return;
  }
  const dir = DIRS[k] || DIRS[k.toLowerCase()];
  if (ui.throwMode) {
    ui.throwMode = false;
    if (dir) doAct({ type: 'throw', dx: dir[0], dy: dir[1] });
    return;
  }
  if (dir) { ev.preventDefault(); doAct({ type: 'move', dx: dir[0], dy: dir[1] }); return; }
  switch (k) {
    case '.': case '5': doAct({ type: 'wait' }); break;
    case 'L': doAct({ type: 'listen' }); break;
    case 'f': case 'F':
      if (s.player.stones > 0) ui.throwMode = true;
      else doAct({ type: 'throw', dx: 1, dy: 0 }); // engine explains
      break;
    case '>': case 'Enter': doAct({ type: 'descend' }); break;
    case 'r': case 'R': if (ev.shiftKey) restart(); break;
    default:
      if (['1','2','3','4','5','6'].includes(k)) doAct({ type: 'use', i: Number(k) - 1 });
  }
});

canvas.addEventListener('pointerdown', (ev) => {
  audio();
  if (ui.screen === 'title') { ui.screen = 'play'; return; }
  if (s.over || s.won) return restart();
  const rect = canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left) * (VW / rect.width);
  const y = (ev.clientY - rect.top) * (VH / rect.height);
  if (s.shrineChoices) {
    const ox = (VW - 860) / 2, oy = (VH - 300) / 2;
    for (let i = 0; i < 3; i++) {
      const cx = ox + 36 + i * 272;
      if (x >= cx && x <= cx + 248 && y >= oy + 112 && y <= oy + 240) {
        doAct({ type: 'blessing', i }); return;
      }
    }
    return;
  }
  const tx = Math.floor((x - MAP.x) / MAP.tile), ty = Math.floor((y - MAP.y) / MAP.tile);
  if (tx < 0 || ty < 0 || tx >= W || ty >= H) return;
  const p = s.player;
  if (ui.throwMode) {
    ui.throwMode = false;
    const dx = Math.sign(tx - p.x), dy = Math.sign(ty - p.y);
    if (dx || dy) doAct({ type: 'throw', dx, dy });
    return;
  }
  if (tx === p.x && ty === p.y) {
    if (s.stairs && p.x === s.stairs.x && p.y === s.stairs.y) doAct({ type: 'descend' });
    else doAct({ type: 'wait' });
    return;
  }
  const m = s.monsters.find((mm) => mm.x === tx && mm.y === ty);
  if (m && Math.max(Math.abs(tx - p.x), Math.abs(ty - p.y)) <= 1) {
    doAct({ type: 'move', dx: Math.sign(tx - p.x), dy: Math.sign(ty - p.y) });
    return;
  }
  if (!isSolid(s, tx, ty)) walkTo(tx, ty);
});

function fit() {
  const scale = Math.min(innerWidth / VW, innerHeight / VH);
  canvas.width = VW; canvas.height = VH;
  canvas.style.width = `${VW * scale}px`;
  canvas.style.height = `${VH * scale}px`;
}
addEventListener('resize', fit);
fit();

// Screenshot staging: ?shot=title|play|call|shrine&seed=N — real game states.
const shot = params.get('shot');
if (shot && shot !== 'title') {
  ui.screen = 'play';
  // Play honestly toward the stair for a while, fighting what blocks us.
  for (let i = 0; i < 46 && !s.over; i++) {
    if (s.shrineChoices) { act(s, { type: 'blessing', i: 0 }); continue; }
    const p = s.player;
    const adj = s.monsters.find((m) => Math.max(Math.abs(m.x - p.x), Math.abs(m.y - p.y)) <= 1);
    if (adj) { act(s, { type: 'move', dx: Math.sign(adj.x - p.x), dy: Math.sign(adj.y - p.y) }); continue; }
    const t = s.stairs || s.bell;
    const field = pathField(s, t.x, t.y);
    let best = null, bd = Infinity;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const d = field[(p.y + dy) * W + p.x + dx];
      if (d >= 0 && d < bd) { bd = d; best = { dx, dy }; }
    }
    if (best) act(s, { type: 'move', ...best });
  }
  if (shot === 'call') { s.callIn = 1; act(s, { type: 'wait' }); }
  if (shot === 'shrine' && s.shrine && !s.shrineUsed) {
    s.player.x = s.shrine.x; s.player.y = s.shrine.y;
    act(s, { type: 'move', dx: 1, dy: 0 }); act(s, { type: 'move', dx: -1, dy: 0 });
    if (!s.shrineChoices) { // shrine tile was stepped on via checkSpecial
      s.shrineChoices = null;
    }
  }
  handleEvents();
  ui.floaters = [];
}

function frame(t) {
  ui.time = t;
  if (ui.shake > 0) ui.shake = Math.max(0, ui.shake - 0.7);
  draw(ctx, s, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
