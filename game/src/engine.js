// When the Mountain Calls — engine. Pure logic, no DOM, no dependencies.
// A roguelike about altitude: every floor is higher, the air is thinner,
// and your breath is a resource you spend to move, fight and see.
// The mountain calls every so often: it shows you the way up and fills
// your lungs — and wakes everything that lives here.

export const W = 46;
export const H = 27;
export const SUMMIT = 7;

export const ZONES = [
  null,
  { name: 'The Pinewood', alt: 1800, note: 'Pines, marmots, and the first thin air.' },
  { name: 'Scree Fields', alt: 2400, note: 'Loose stone. The goats own the straight lines.' },
  { name: 'The Icefall', alt: 3100, note: 'Blue ice. Momentum is a decision you already made.' },
  { name: 'Wind Gallery', alt: 3800, note: 'The wind edits your plans every few steps.' },
  { name: 'The White Silence', alt: 4400, note: 'You will hear the leopard exactly once.' },
  { name: 'Summit Ridge', alt: 5000, note: 'Yetis throw what the mountain gives them.' },
  { name: 'The Summit', alt: 5600, note: 'Something up here has been ringing the bell.' },
];

const MONSTERS = {
  marmot:  { glyph: 'm', name: 'marmot',       hp: 5,  atk: 2, def: 0, xp: 2,  speed: 1, sight: 5 },
  crow:    { glyph: 'c', name: 'alpine crow',  hp: 4,  atk: 1, def: 0, xp: 2,  speed: 2, sight: 7 },
  goat:    { glyph: 'g', name: 'scree goat',   hp: 11, atk: 3, def: 0, xp: 4,  speed: 1, sight: 7 },
  wolf:    { glyph: 'w', name: 'ridge wolf',   hp: 9,  atk: 4, def: 0, xp: 5,  speed: 1, sight: 8 },
  leopard: { glyph: 'L', name: 'snow leopard', hp: 14, atk: 6, def: 1, xp: 9,  speed: 1, sight: 9 },
  yeti:    { glyph: 'Y', name: 'yeti',         hp: 30, atk: 7, def: 2, xp: 16, speed: 0.5, sight: 7 },
  warden:  { glyph: 'W', name: 'Summit Warden',hp: 58, atk: 9, def: 2, xp: 40, speed: 1, sight: 10 },
};

// What lives where. Depth teaches one new problem at a time.
const SPAWNS = {
  1: ['marmot', 'marmot', 'crow', 'crow'],
  2: ['marmot', 'goat', 'goat', 'crow', 'wolf'],
  3: ['goat', 'goat', 'wolf', 'wolf', 'crow', 'marmot'],
  4: ['wolf', 'wolf', 'goat', 'crow', 'crow', 'leopard'],
  5: ['leopard', 'leopard', 'wolf', 'wolf', 'goat', 'crow'],
  6: ['yeti', 'leopard', 'wolf', 'wolf', 'goat', 'leopard'],
  7: ['warden', 'wolf', 'leopard'],
};

export const BLESSINGS = [
  { id: 'lantern', name: 'Storm Lantern', text: '+2 sight radius. The dark steps back.' },
  { id: 'lungs',   name: 'Deep Lungs',    text: '+40 max breath, breath drains 30% slower.' },
  { id: 'coat',    name: 'Thick Coat',    text: '+2 defence. Wool, down, stubbornness.' },
  { id: 'axe',     name: 'Keen Ice Axe',  text: '+2 attack. It bites before you swing.' },
  { id: 'boots',   name: 'Swift Boots',   text: 'Every 6th step is free — no turn, no breath.' },
  { id: 'pouch',   name: 'Stone Pouch',   text: '+8 stones, thrown stones hit for +3.' },
  { id: 'wind',    name: 'Second Wind',   text: 'Once, death leaves you at half health instead.' },
  { id: 'quiet',   name: 'Quiet Step',    text: 'Monsters notice you from 2 tiles closer.' },
];

const ITEM_KINDS = {
  tonic:  { glyph: '!', name: 'pine tonic',      text: 'Drink: heal 14' },
  flask:  { glyph: 'o', name: 'oxygen flask',    text: 'Breathe: +60 breath' },
  blink:  { glyph: '?', name: 'scroll of blink', text: 'Vanish to a random safe tile' },
  aval:   { glyph: '?', name: 'scroll of avalanche', text: 'Rockfall on every visible monster' },
  flare:  { glyph: '?', name: 'scroll of sunflare',  text: 'Reveal the floor, blind monsters' },
  stones: { glyph: '*', name: 'throwing stones', text: '+4 stones (F, then a direction)' },
  axe:    { glyph: '/', name: 'better ice axe',  text: '+1 attack, permanently' },
  coat:   { glyph: '[', name: 'better coat',     text: '+1 defence, permanently' },
};

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(seed = (Math.random() * 1e9) | 0) {
  const s = {
    seed, rng: mulberry(seed), turn: 0, depth: 1, over: false, won: false,
    log: [], events: [], kills: 0, amber: 0, calls: 0, steps: 0,
    player: {
      x: 0, y: 0, hp: 32, maxHp: 32, atk: 5, def: 0, level: 1, xp: 0,
      breath: 100, maxBreath: 100, stones: 4, inv: ['tonic', 'flask'],
      blessings: [], secondWind: false, stepCount: 0,
    },
    callIn: 45, knownUntil: -1, revealUntil: -1, blindUntil: -1,
    shrineChoices: null, pendingThrow: false, telegraphs: [],
  };
  genFloor(s, 1);
  say(s, 'The mountain called. You answered with a lantern and bad judgement.');
  say(s, 'Climb: find the stair > on each floor. Watch your breath.');
  return s;
}

function say(s, text, kind = 'info') {
  s.log.push({ text, kind, turn: s.turn });
  if (s.log.length > 60) s.log.shift();
}
function fx(s, type, x, y, text) { s.events.push({ type, x, y, text }); }

const idx = (x, y) => y * W + x;
const inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const tileAt = (s, x, y) => (inB(x, y) ? s.tiles[idx(x, y)] : '#');
const solid = (t) => t === '#' || t === 'O' || t === 'T';
export const isSolid = (s, x, y) => solid(tileAt(s, x, y));
const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const monsterAt = (s, x, y) => s.monsters.find((m) => m.hp > 0 && m.x === x && m.y === y);

function genFloor(s, depth) {
  const r = s.rng;
  s.depth = depth;
  s.tiles = new Array(W * H).fill('#');
  s.seen = new Array(W * H).fill(false);
  s.visible = new Array(W * H).fill(false);
  s.items = []; s.monsters = []; s.telegraphs = [];
  s.shrineUsed = false;

  const rooms = [];
  for (let tries = 0; tries < 220 && rooms.length < 9; tries++) {
    const w = 5 + ((r() * 7) | 0), h = 4 + ((r() * 5) | 0);
    const x = 1 + ((r() * (W - w - 2)) | 0), y = 1 + ((r() * (H - h - 2)) | 0);
    if (rooms.some((o) => x < o.x + o.w + 1 && x + w + 1 > o.x && y < o.y + o.h + 1 && y + h + 1 > o.y)) continue;
    rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
  }
  for (const rm of rooms)
    for (let y = rm.y; y < rm.y + rm.h; y++)
      for (let x = rm.x; x < rm.x + rm.w; x++) s.tiles[idx(x, y)] = '.';
  const order = [...rooms].sort((a, b) => a.cx - b.cx);
  for (let i = 1; i < order.length; i++) {
    let { cx: x, cy: y } = order[i - 1];
    const t = order[i];
    while (x !== t.cx) { s.tiles[idx(x, y)] = '.'; x += Math.sign(t.cx - x); }
    while (y !== t.cy) { s.tiles[idx(x, y)] = '.'; y += Math.sign(t.cy - y); }
    s.tiles[idx(x, y)] = '.';
  }
  // Zone dressing: pines and boulders block, ice slides, vents breathe.
  const floors = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++)
    if (s.tiles[idx(x, y)] === '.') floors.push({ x, y });
  const roomTiles = floors.filter((c) => rooms.some(
    (rm) => c.x > rm.x && c.x < rm.x + rm.w - 1 && c.y > rm.y && c.y < rm.y + rm.h - 1));
  const scatter = (glyph, n, minGap = 0) => {
    let placed = 0;
    for (let t = 0; t < 300 && placed < n; t++) {
      // Solid dressing only inside rooms, never sealing a corridor.
      const pool = solid(glyph) ? roomTiles : floors;
      const c = pool[(r() * pool.length) | 0];
      if (s.tiles[idx(c.x, c.y)] !== '.') continue;
      if (rooms.some((rm) => Math.abs(rm.cx - c.x) + Math.abs(rm.cy - c.y) <= minGap)) continue;
      s.tiles[idx(c.x, c.y)] = glyph; placed++;
    }
  };
  if (depth === 1) scatter('T', 14, 2);
  if (depth === 2 || depth === 6) scatter('O', 12, 2);
  if (depth >= 3) scatter('~', depth === 3 ? 46 : 22, 1);
  if (depth === 5) scatter('O', 8, 2);
  scatter('~', 0);
  // Steam vents: stand beside one and breathe easy.
  s.vents = [];
  for (let t = 0; t < 200 && s.vents.length < 3; t++) {
    const c = floors[(r() * floors.length) | 0];
    if (s.tiles[idx(c.x, c.y)] === '.') { s.tiles[idx(c.x, c.y)] = 'v'; s.vents.push(c); }
  }

  const start = order[0], far = order[order.length - 1];
  s.player.x = start.cx; s.player.y = start.cy;
  s.stairs = depth < SUMMIT ? { x: far.cx, y: far.cy } : null;
  if (s.stairs) s.tiles[idx(s.stairs.x, s.stairs.y)] = '>';
  s.bell = depth === SUMMIT ? { x: far.cx, y: far.cy } : null;
  if (s.bell) s.tiles[idx(s.bell.x, s.bell.y)] = 'B';
  const mid = order[order.length >> 1];
  s.shrine = { x: mid.cx, y: mid.cy };
  if (!(s.shrine.x === s.player.x && s.shrine.y === s.player.y))
    s.tiles[idx(s.shrine.x, s.shrine.y)] = 'A';

  const free = (minD) => {
    for (let t = 0; t < 300; t++) {
      const c = floors[(r() * floors.length) | 0];
      if (solid(s.tiles[idx(c.x, c.y)]) || s.tiles[idx(c.x, c.y)] === 'v') continue;
      if (dist(c, s.player) < minD || monsterAt(s, c.x, c.y)) continue;
      if (s.items.some((i) => i.x === c.x && i.y === c.y)) continue;
      return c;
    }
    return null;
  };
  for (const kind of SPAWNS[depth]) {
    const c = free(9); if (!c) continue;
    const base = MONSTERS[kind];
    const hp = base.hp + Math.max(0, depth - 2);
    s.monsters.push({ kind, ...base, hp, maxHp: hp, x: c.x, y: c.y,
      awake: false, hidden: kind === 'leopard', fleeing: false, phase: (r() * 2) | 0 });
  }
  const loot = ['tonic', 'flask', 'stones',
    ['blink', 'aval', 'flare'][(r() * 3) | 0],
    depth % 2 ? 'axe' : 'coat', 'tonic'];
  for (const kind of loot) { const c = free(4); if (c) s.items.push({ kind, ...c }); }
  for (let i = 0; i < 5; i++) { const c = free(3); if (c) s.items.push({ kind: 'amber', ...c, n: 4 + ((r() * 9) | 0) }); }

  s.windDir = depth === 4 ? [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }][(r() * 4) | 0] : null;
  s.windIn = 12;
  computeFov(s);
}

export function sightRadius(s) {
  const p = s.player;
  let rad = 8.4 - s.depth * 0.25 + (p.blessings.includes('lantern') ? 2 : 0);
  if (p.breath <= 0) rad -= 2;
  if (s.depth === 5) rad -= 1;
  return Math.max(3.5, rad);
}

// Recursive shadowcasting, 8 octants.
export function computeFov(s) {
  s.visible.fill(false);
  const p = s.player, rad = sightRadius(s);
  const set = (x, y) => { if (inB(x, y)) { s.visible[idx(x, y)] = true; s.seen[idx(x, y)] = true; } };
  set(p.x, p.y);
  const oct = [[1,0,0,1],[0,1,1,0],[0,-1,1,0],[-1,0,0,1],[-1,0,0,-1],[0,-1,-1,0],[0,1,-1,0],[1,0,0,-1]];
  for (const [xx, xy, yx, yy] of oct) cast(s, p.x, p.y, 1, 1, 0, rad, xx, xy, yx, yy, set);
  if (s.turn <= s.revealUntil) s.visible.fill(true);
}
function cast(s, cx, cy, row, start, end, rad, xx, xy, yx, yy, set) {
  if (start < end) return;
  let newStart = 0;
  for (let j = row; j <= rad; j++) {
    let blocked = false;
    const dy = -j;
    for (let dx = -j; dx <= 0; dx++) {
      const x = cx + dx * xx + dy * xy, y = cy + dx * yx + dy * yy;
      const lSlope = (dx - 0.5) / (dy + 0.5), rSlope = (dx + 0.5) / (dy - 0.5);
      if (!inB(x, y) || start < rSlope) continue;
      if (end > lSlope) break;
      if (dx * dx + dy * dy <= rad * rad) set(x, y);
      const opaque = solid(tileAt(s, x, y));
      if (blocked) {
        if (opaque) { newStart = rSlope; continue; }
        blocked = false; start = newStart;
      } else if (opaque && j < rad) {
        blocked = true;
        cast(s, cx, cy, j + 1, start, lSlope, rad, xx, xy, yx, yy, set);
        newStart = rSlope;
      }
    }
    if (blocked) break;
  }
}

function los(s, a, b) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
  const sx = Math.sign(b.x - a.x), sy = Math.sign(b.y - a.y);
  let err = dx - dy, guard = 0;
  while ((x !== b.x || y !== b.y) && guard++ < 80) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if ((x !== b.x || y !== b.y) && solid(tileAt(s, x, y))) return false;
  }
  return true;
}

// BFS distance field from a point; monsters walk downhill, clicks pathfind.
export function pathField(s, tx, ty) {
  const d = new Array(W * H).fill(-1);
  const q = [[tx, ty]]; d[idx(tx, ty)] = 0;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inB(nx, ny) || d[idx(nx, ny)] !== -1 || solid(tileAt(s, nx, ny))) continue;
      d[idx(nx, ny)] = d[idx(x, y)] + 1; q.push([nx, ny]);
    }
  }
  return d;
}

function damage(s, target, raw, sourceName) {
  const dealt = Math.max(1, raw - (target.def || 0));
  target.hp -= dealt;
  fx(s, target === s.player ? 'hurt' : 'hit', target.x, target.y, `-${dealt}`);
  return dealt;
}

function killMonster(s, m) {
  s.kills++;
  const p = s.player;
  p.xp += m.xp;
  say(s, `The ${m.name} dies. (+${m.xp} xp)`, 'good');
  fx(s, 'die', m.x, m.y, m.glyph);
  if (s.rng() < 0.45) s.items.push({ kind: 'amber', x: m.x, y: m.y, n: 3 + ((s.rng() * 8) | 0) });
  if (m.kind === 'warden') say(s, 'The Warden falls. The bell is yours to ring — step to it.', 'good');
  const need = p.level * 14;
  if (p.xp >= need) {
    p.xp -= need; p.level++; p.maxHp += 4; p.atk += 1;
    p.hp = Math.min(p.maxHp, p.hp + 10);
    say(s, `Level ${p.level}. Thinner air, stronger legs. (+4 max hp, +1 atk)`, 'good');
    fx(s, 'level', p.x, p.y, 'LEVEL');
  }
}

function playerAttack(s, m) {
  const p = s.player;
  m.awake = true; m.hidden = false;
  let raw = p.atk + ((s.rng() * 4) | 0) - 1;
  if (p.breath <= 0) raw -= 2;
  const crit = s.rng() < 0.12;
  if (crit) raw = Math.round(raw * 1.8);
  const dealt = damage(s, m, raw);
  say(s, `You ${crit ? 'CRIT ' : ''}hit the ${m.name} for ${dealt}.`, crit ? 'good' : 'info');
  fx(s, 'slash', m.x, m.y);
  if (m.hp <= 0) killMonster(s, m);
  else if (m.kind === 'marmot' && m.hp <= m.maxHp / 2) m.fleeing = true;
}

function hurtPlayer(s, raw, from) {
  const p = s.player;
  const dealt = damage(s, p, raw);
  say(s, `The ${from} hits you for ${dealt}.`, 'bad');
  if (p.hp <= 0) {
    if (p.secondWind) {
      p.secondWind = false; p.hp = Math.ceil(p.maxHp / 2); p.breath = Math.max(p.breath, 50);
      say(s, 'Second Wind. You refuse, loudly, to fall.', 'good');
      fx(s, 'level', p.x, p.y, 'RISE');
    } else {
      s.over = true;
      say(s, `You fall on ${ZONES[s.depth].name}, ${ZONES[s.depth].alt}m up. The mountain keeps the bell.`, 'bad');
    }
  }
}

function slide(s, ent, dx, dy) {
  // Ice: keep going until something solid, a monster, or dry ground.
  let slid = 0;
  while (tileAt(s, ent.x, ent.y) === '~' && slid < 12) {
    const nx = ent.x + dx, ny = ent.y + dy;
    if (solid(tileAt(s, nx, ny)) || monsterAt(s, nx, ny)) break;
    if (ent !== s.player && nx === s.player.x && ny === s.player.y) break;
    ent.x = nx; ent.y = ny; slid++;
  }
  return slid;
}

function pickup(s) {
  const p = s.player;
  const i = s.items.findIndex((it) => it.x === p.x && it.y === p.y);
  if (i < 0) return;
  const it = s.items.splice(i, 1)[0];
  if (it.kind === 'amber') { s.amber += it.n; say(s, `+${it.n} amber. (total ${s.amber})`, 'good'); fx(s, 'pick', p.x, p.y, `$${it.n}`); return; }
  if (it.kind === 'axe') { p.atk += 1; say(s, 'A better ice axe. +1 attack, permanently.', 'good'); return; }
  if (it.kind === 'coat') { p.def += 1; say(s, 'A better coat. +1 defence, permanently.', 'good'); return; }
  if (p.inv.length >= 6) { say(s, 'Pack full — you leave it. (6 items max)', 'bad'); s.items.push(it); return; }
  p.inv.push(it.kind);
  say(s, `Picked up ${ITEM_KINDS[it.kind].name}. [${p.inv.length}]`, 'good');
}

function nearVent(s) {
  const p = s.player;
  return s.vents.some((v) => Math.abs(v.x - p.x) <= 1 && Math.abs(v.y - p.y) <= 1);
}

function monsterTurn(s) {
  const p = s.player;
  const field = pathField(s, p.x, p.y);
  const blind = s.turn <= s.blindUntil;
  for (const m of s.monsters) {
    if (m.hp <= 0 || s.over) continue;
    if (m.speed < 1 && (s.turn + m.phase) % 2 === 0) continue;
    const d = dist(m, p);
    const notice = m.sight - (p.blessings.includes('quiet') ? 2 : 0);
    if (!m.awake && !blind && ((d <= notice && los(s, m, p)) || s.turn <= s.knownUntil)) {
      m.awake = true;
      if (m.kind === 'leopard') say(s, 'A shape uncoils from the snow — snow leopard!', 'bad');
    }
    if (!m.awake || blind) {
      if (s.rng() < 0.4) stepRandom(s, m);
      continue;
    }
    if (m.hidden && d > 3) { /* stalk unseen */ }
    else if (d <= 3) m.hidden = false;

    const moves = m.speed >= 2 ? 2 : 1;
    for (let step = 0; step < moves; step++) {
      if (s.over || m.hp <= 0) break;
      const dd = dist(m, p);
      if (dd <= 1) { monsterAttack(s, m); break; }
      // Goat charge: straight line, clear path, 2–4 tiles away.
      if (m.kind === 'goat' && (m.x === p.x || m.y === p.y) && dd >= 2 && dd <= 4 && los(s, m, p)) {
        const dx = Math.sign(p.x - m.x), dy = Math.sign(p.y - m.y);
        m.x = p.x - dx; m.y = p.y - dy;
        say(s, 'The scree goat CHARGES!', 'bad'); fx(s, 'charge', m.x, m.y);
        hurtPlayer(s, m.atk + 3 + ((s.rng() * 3) | 0), 'charging goat');
        knockback(s, dx, dy);
        break;
      }
      // Yeti / warden throw from range.
      if ((m.kind === 'yeti' || m.kind === 'warden') && dd >= 2 && dd <= 5 && los(s, m, p) && s.rng() < 0.55) {
        say(s, `The ${m.name} hurls a block of ice!`, 'bad');
        fx(s, 'throw', p.x, p.y);
        hurtPlayer(s, m.atk - 1 + ((s.rng() * 3) | 0), m.name);
        break;
      }
      if (m.kind === 'warden' && dd <= 6 && s.turn % 6 === 0) {
        // Telegraph an avalanche ring around the player.
        for (let y = p.y - 1; y <= p.y + 1; y++) for (let x = p.x - 1; x <= p.x + 1; x++)
          if (inB(x, y) && !solid(tileAt(s, x, y)) && s.rng() < 0.6)
            s.telegraphs.push({ x, y, at: s.turn + 1 });
        say(s, 'The Warden stamps. Snow above you begins to move — MOVE!', 'bad');
        fx(s, 'call', m.x, m.y);
        break;
      }
      if (m.fleeing || (m.kind === 'crow' && m.stole)) { stepAway(s, m, field); continue; }
      stepToward(s, m, field);
      if (tileAt(s, m.x, m.y) === '~') slide(s, m, Math.sign(p.x - m.x) || 1, Math.sign(p.y - m.y));
    }
  }
  s.monsters = s.monsters.filter((m) => m.hp > 0);
}

function knockback(s, dx, dy) {
  const p = s.player, nx = p.x + dx, ny = p.y + dy;
  if (!solid(tileAt(s, nx, ny)) && !monsterAt(s, nx, ny)) {
    p.x = nx; p.y = ny;
    if (tileAt(s, p.x, p.y) === '~') slide(s, p, dx, dy);
    pickup(s);
  }
}

function monsterAttack(s, m) {
  const p = s.player;
  let raw = m.atk + ((s.rng() * 3) | 0) - 1;
  if (m.kind === 'wolf') {
    const pack = s.monsters.filter((o) => o !== m && o.kind === 'wolf' && dist(o, p) <= 1).length;
    if (pack) { raw += pack; say(s, 'The pack closes in. (+damage)', 'bad'); }
  }
  if (m.kind === 'leopard' && m.hidden) { raw += 3; m.hidden = false; say(s, 'It pounces from nowhere!', 'bad'); }
  hurtPlayer(s, raw, m.name);
  if (m.kind === 'crow' && s.amber >= 5 && !s.over) {
    s.amber -= 5; m.stole = true;
    say(s, 'The crow snatches 5 amber and bolts! Kill it to get it back.', 'bad');
  }
}

function stepToward(s, m, field) {
  let best = null, bestD = field[idx(m.x, m.y)];
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
    const nx = m.x + dx, ny = m.y + dy;
    if (!inB(nx, ny) || solid(tileAt(s, nx, ny)) || monsterAt(s, nx, ny)) continue;
    if (nx === s.player.x && ny === s.player.y) continue;
    const d = field[idx(nx, ny)];
    if (d >= 0 && d < bestD) { bestD = d; best = { x: nx, y: ny }; }
  }
  if (best) { m.x = best.x; m.y = best.y; }
}
function stepAway(s, m, field) {
  let best = null, bestD = field[idx(m.x, m.y)];
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
    const nx = m.x + dx, ny = m.y + dy;
    if (!inB(nx, ny) || solid(tileAt(s, nx, ny)) || monsterAt(s, nx, ny)) continue;
    if (nx === s.player.x && ny === s.player.y) continue;
    const d = field[idx(nx, ny)];
    if (d > bestD) { bestD = d; best = { x: nx, y: ny }; }
  }
  if (best) { m.x = best.x; m.y = best.y; }
}
function stepRandom(s, m) {
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  const [dx, dy] = dirs[(s.rng() * 4) | 0];
  const nx = m.x + dx, ny = m.y + dy;
  if (inB(nx, ny) && !solid(tileAt(s, nx, ny)) && !monsterAt(s, nx, ny)
      && !(nx === s.player.x && ny === s.player.y)) { m.x = nx; m.y = ny; }
}

function directionName(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const ns = dy < -2 ? 'north' : dy > 2 ? 'south' : '';
  const ew = dx < -2 ? 'west' : dx > 2 ? 'east' : '';
  return (ns + ew) || 'very close';
}

function theCall(s) {
  const p = s.player;
  s.calls++;
  s.knownUntil = s.turn + 10;
  s.revealUntil = s.turn + 2;
  p.breath = Math.min(p.maxBreath, p.breath + 18);
  const target = s.stairs || s.bell;
  say(s, `— THE MOUNTAIN CALLS — a bell-note rolls through the rock. The way up lies ${directionName(p, target)}. Your lungs fill. Everything here heard it too.`, 'call');
  fx(s, 'call', p.x, p.y, 'CALL');
  for (const m of s.monsters) m.awake = true;
}

function endTurn(s, breathCost) {
  const p = s.player;
  s.turn++;
  let drain = (0.32 + s.depth * 0.16) * (p.blessings.includes('lungs') ? 0.7 : 1);
  p.breath = Math.max(0, p.breath - drain - (breathCost || 0));
  if (nearVent(s)) {
    p.breath = Math.min(p.maxBreath, p.breath + 9);
    if (s.turn % 6 === 0) say(s, 'Steam from the vent. Breathing is easy here.', 'good');
  }
  if (p.breath <= 0) {
    if (s.turn % 3 === 0) { p.hp -= 1; say(s, 'No air. Your vision narrows and your arms go heavy. Rest (.) or find a vent!', 'bad'); fx(s, 'hurt', p.x, p.y, 'AIR'); }
    if (p.hp <= 0 && !s.over) hurtPlayer(s, 1, 'thin air');
  }
  // Telegraphs land.
  for (const t of s.telegraphs.filter((t) => t.at <= s.turn)) {
    fx(s, 'aval', t.x, t.y, '*');
    if (p.x === t.x && p.y === t.y) hurtPlayer(s, 8, 'avalanche');
    const m = monsterAt(s, t.x, t.y);
    if (m) { damage(s, m, 9); if (m.hp <= 0) killMonster(s, m); }
  }
  s.telegraphs = s.telegraphs.filter((t) => t.at > s.turn);
  // Wind gallery gusts.
  if (s.windDir && --s.windIn <= 0) {
    s.windIn = 12;
    say(s, 'A gust shoves everything sideways!', 'bad');
    fx(s, 'wind', p.x, p.y);
    knockback(s, s.windDir.x, s.windDir.y);
    for (const m of s.monsters) {
      const nx = m.x + s.windDir.x, ny = m.y + s.windDir.y;
      if (!solid(tileAt(s, nx, ny)) && !monsterAt(s, nx, ny) && !(nx === p.x && ny === p.y)) { m.x = nx; m.y = ny; }
    }
  }
  if (--s.callIn <= 0) { s.callIn = 45; theCall(s); }
  if (!s.over) monsterTurn(s);
  computeFov(s);
}

// act returns true if a turn was spent.
export function act(s, a) {
  s.events = [];
  if (s.over || s.won) return false;
  const p = s.player;

  if (s.shrineChoices) {
    if (a.type === 'blessing' && s.shrineChoices[a.i]) {
      const b = s.shrineChoices[a.i];
      p.blessings.push(b.id);
      if (b.id === 'lungs') { p.maxBreath += 40; p.breath += 40; }
      if (b.id === 'coat') p.def += 2;
      if (b.id === 'axe') p.atk += 2;
      if (b.id === 'pouch') p.stones += 8;
      if (b.id === 'wind') p.secondWind = true;
      say(s, `Blessing: ${b.name}. ${b.text}`, 'good');
      fx(s, 'level', p.x, p.y, b.name.toUpperCase());
      s.shrineChoices = null; s.shrineUsed = true;
      s.tiles[idx(s.shrine.x, s.shrine.y)] = '.';
      computeFov(s);
      return false;
    }
    return false;
  }

  switch (a.type) {
    case 'move': {
      const nx = p.x + a.dx, ny = p.y + a.dy;
      const m = monsterAt(s, nx, ny);
      if (m) { playerAttack(s, m); endTurn(s, 1.2); return true; }
      if (solid(tileAt(s, nx, ny))) { fx(s, 'bump', nx, ny); return false; }
      p.x = nx; p.y = ny; s.steps++; p.stepCount++;
      if (tileAt(s, p.x, p.y) === '~') {
        const slid = slide(s, p, a.dx, a.dy);
        if (slid) say(s, 'Ice! You slide…', 'info');
      }
      pickup(s);
      checkSpecial(s);
      if (p.blessings.includes('boots') && p.stepCount % 6 === 0) {
        say(s, 'Swift Boots: a free step.', 'good'); computeFov(s); return false;
      }
      endTurn(s, 0.4);
      return true;
    }
    case 'wait': {
      p.breath = Math.min(p.maxBreath, p.breath + (nearVent(s) ? 16 : 7));
      if (p.breath < p.maxBreath * 0.35) say(s, 'You rest and breathe, slowly, on purpose.', 'info');
      endTurn(s, -0.5);
      return true;
    }
    case 'listen': {
      if (p.breath < 6) { say(s, 'Too breathless to listen. Rest first.', 'bad'); return false; }
      p.breath -= 5;
      const target = s.stairs || s.bell;
      const near = s.monsters.filter((m) => dist(m, p) <= 9).length;
      say(s, `You listen. The way up lies ${directionName(p, target)}. ${near ? `${near} thing${near > 1 ? 's move' : ' moves'} nearby.` : 'Silence nearby.'}`, 'call');
      fx(s, 'call', p.x, p.y, '…');
      endTurn(s, 0);
      return true;
    }
    case 'throw': {
      if (p.stones <= 0) { say(s, 'No stones left. The mountain provides — look for *.', 'bad'); return false; }
      p.stones--;
      let x = p.x, y = p.y, hit = null;
      for (let i = 0; i < 6; i++) {
        x += a.dx; y += a.dy;
        if (solid(tileAt(s, x, y))) break;
        hit = monsterAt(s, x, y);
        if (hit) break;
      }
      if (hit) {
        hit.awake = true; hit.hidden = false;
        const raw = 4 + (p.blessings.includes('pouch') ? 3 : 0) + ((s.rng() * 3) | 0);
        const dealt = damage(s, hit, raw);
        say(s, `Stone cracks the ${hit.name} for ${dealt}.`, 'good');
        fx(s, 'throw', hit.x, hit.y);
        if (hit.hp <= 0) killMonster(s, hit);
      } else { say(s, 'The stone clatters away into the dark.', 'info'); fx(s, 'throw', x, y); }
      endTurn(s, 0.6);
      return true;
    }
    case 'use': {
      const kind = p.inv[a.i];
      if (!kind) return false;
      p.inv.splice(a.i, 1);
      useItem(s, kind);
      endTurn(s, 0.3);
      return true;
    }
    case 'descend': {
      if (s.stairs && p.x === s.stairs.x && p.y === s.stairs.y) {
        genFloor(s, s.depth + 1);
        p.breath = Math.min(p.maxBreath, p.breath + 25);
        say(s, `${ZONES[s.depth].name} — ${ZONES[s.depth].alt}m. ${ZONES[s.depth].note}`, 'call');
        fx(s, 'level', p.x, p.y, `${ZONES[s.depth].alt}m`);
        return true;
      }
      say(s, 'No stair here. The way up is marked > — listen (L) if lost.', 'info');
      return false;
    }
    default: return false;
  }
}

function checkSpecial(s) {
  const p = s.player;
  if (s.bell && p.x === s.bell.x && p.y === s.bell.y) {
    if (s.monsters.some((m) => m.kind === 'warden')) {
      say(s, 'The Warden guards the bell. It will not let you ring it.', 'bad');
    } else {
      s.won = true;
      say(s, 'You ring the Summit Bell. The whole range answers. YOU MADE IT.', 'call');
      fx(s, 'call', p.x, p.y, 'BELL');
    }
  }
  if (s.shrine && !s.shrineUsed && p.x === s.shrine.x && p.y === s.shrine.y) {
    const pool = BLESSINGS.filter((b) => !p.blessings.includes(b.id));
    const picks = [];
    while (picks.length < 3 && pool.length) picks.push(pool.splice((s.rng() * pool.length) | 0, 1)[0]);
    s.shrineChoices = picks;
    say(s, 'A climbers\' shrine: ribbons, coins, a thermos left in 1974. Choose a blessing (1–3).', 'call');
  }
  if (s.stairs && p.x === s.stairs.x && p.y === s.stairs.y)
    say(s, 'The stair up. Press > (or Enter) to climb — thinner air above.', 'good');
}

function useItem(s, kind) {
  const p = s.player;
  switch (kind) {
    case 'tonic':
      p.hp = Math.min(p.maxHp, p.hp + 14);
      say(s, 'Pine tonic. Tastes like a forest floor, works like a miracle. +14 hp', 'good');
      fx(s, 'heal', p.x, p.y, '+14'); break;
    case 'flask':
      p.breath = Math.min(p.maxBreath, p.breath + 60);
      say(s, 'Oxygen flask. The world comes back into focus. +60 breath', 'good');
      fx(s, 'heal', p.x, p.y, 'AIR'); break;
    case 'stones':
      p.stones += 4; say(s, 'You pocket 4 good throwing stones.', 'good'); break;
    case 'blink': {
      for (let t = 0; t < 200; t++) {
        const x = 1 + ((s.rng() * (W - 2)) | 0), y = 1 + ((s.rng() * (H - 2)) | 0);
        if (!solid(tileAt(s, x, y)) && !monsterAt(s, x, y)) {
          p.x = x; p.y = y; pickup(s); checkSpecial(s); break;
        }
      }
      say(s, 'Blink. The mountain loses track of you for a moment.', 'good');
      fx(s, 'level', p.x, p.y, 'BLINK'); break;
    }
    case 'aval': {
      let n = 0;
      for (const m of [...s.monsters]) {
        if (s.visible[idx(m.x, m.y)]) {
          damage(s, m, 10); fx(s, 'aval', m.x, m.y, '*'); n++;
          if (m.hp <= 0) killMonster(s, m);
        }
      }
      s.monsters = s.monsters.filter((m) => m.hp > 0);
      say(s, n ? `Avalanche! Rockfall buries ${n} monster${n > 1 ? 's' : ''}.` : 'Avalanche… on nobody. The mountain shrugs.', 'good');
      break;
    }
    case 'flare':
      s.revealUntil = s.turn + 6; s.blindUntil = s.turn + 5;
      say(s, 'Sunflare! The whole floor, lit like noon. Everything else is blind.', 'good');
      fx(s, 'call', p.x, p.y, 'FLARE'); break;
  }
}

export function score(s) {
  return s.amber + s.kills * 15 + (s.depth - 1) * 150 + (s.won ? 1000 : 0) + s.player.level * 40;
}

export { ITEM_KINDS };
