// Rendering: canvas ASCII. Night slate, cream glyphs, one amber lantern.
// Richness lives in the light falloff and the glyphs; chrome stays quiet.
import { W, H, ZONES, ITEM_KINDS, score } from './engine.js';

export const VW = 1280, VH = 800;
const TILE = 18, MAP_X = 24, MAP_Y = 62;
const PANEL_X = MAP_X + W * TILE + 20; // 872
const C = {
  bg: '#12161d', panel: '#171d27', line: '#2a3342', cream: '#ece5d3',
  muted: '#8d97a8', faint: '#55606f', amber: '#f0b23e', rust: '#d95f43',
  pine: '#5d8a66', ice: '#9fc6d8', breath: '#7fc4c9', good: '#8fbf7f',
  wall: '#828fa5', floor: '#66738a', seen: '#3d4656',
};
const TILE_STYLE = {
  '#': ['#', C.wall], '.': ['·', C.floor], 'T': ['♣', C.pine], 'O': ['O', '#9a8f7d'],
  '~': ['~', C.ice], 'v': ['v', '#c9a86a'], '>': ['>', C.amber], 'A': ['A', '#c9a86a'],
  'B': ['B', C.amber],
};
const MONSTER_COLOR = {
  marmot: '#c2a878', crow: '#b8c4d8', goat: '#d8d2c2', wolf: '#9fb2cc',
  leopard: '#e8e2d2', yeti: '#ffffff', warden: '#f0b23e',
};

function text(ctx, str, x, y, { size = 14, color = C.cream, bold = false, align = 'left', font = 'mono' } = {}) {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font === 'mono'
    ? '"DejaVu Sans Mono","Noto Sans Mono",monospace'
    : 'Georgia,"DejaVu Serif",serif'}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}
function bar(ctx, x, y, w, frac, color, label, value) {
  text(ctx, label, x, y + 4, { size: 12, color: C.muted });
  ctx.fillStyle = '#232b38'; ctx.fillRect(x + 62, y - 8, w, 12);
  ctx.fillStyle = color; ctx.fillRect(x + 62, y - 8, Math.max(0, Math.min(1, frac)) * w, 12);
  text(ctx, value, x + 70 + w, y + 4, { size: 12, color: C.cream });
}

export function draw(ctx, s, ui) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, VW, VH);
  if (ui.screen === 'title') return drawTitle(ctx, s, ui);
  const shake = ui.shake > 0 ? (Math.random() - 0.5) * ui.shake : 0;
  ctx.save(); ctx.translate(shake, shake * 0.6);
  drawHeader(ctx, s);
  drawMap(ctx, s, ui);
  drawPanel(ctx, s, ui);
  drawLog(ctx, s);
  ctx.restore();
  if (s.shrineChoices) drawShrine(ctx, s);
  if (s.over || s.won) drawEnd(ctx, s);
}

function drawHeader(ctx, s) {
  const z = ZONES[s.depth];
  text(ctx, 'WHEN THE MOUNTAIN CALLS', MAP_X, 34, { size: 17, bold: true, color: C.cream });
  text(ctx, `${z.name} · ${z.alt}m · floor ${s.depth}/7`, MAP_X + 330, 34, { size: 14, color: C.amber });
  text(ctx, `turn ${s.turn}   score ${score(s)}`, VW - 24, 34, { size: 13, color: C.muted, align: 'right' });
  ctx.fillStyle = C.line; ctx.fillRect(MAP_X, 46, VW - 48, 1);
}

function drawMap(ctx, s, ui) {
  const p = s.player;
  // Lantern light: one warm radial pool around the climber.
  const px = MAP_X + (p.x + 0.5) * TILE, py = MAP_Y + (p.y + 0.5) * TILE;
  const glow = ctx.createRadialGradient(px, py, 10, px, py, 165);
  glow.addColorStop(0, 'rgba(240,178,62,0.16)');
  glow.addColorStop(1, 'rgba(240,178,62,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(MAP_X, MAP_Y, W * TILE, H * TILE);
  ctx.strokeStyle = C.line; ctx.strokeRect(MAP_X - 0.5, MAP_Y - 0.5, W * TILE + 1, H * TILE + 1);

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const vis = s.visible[i];
    if (!s.seen[i] && !vis) continue;
    const t = s.tiles[i];
    const [glyph, color] = TILE_STYLE[t] || ['?', C.cream];
    const d = Math.hypot(x - p.x, y - p.y);
    ctx.globalAlpha = vis ? Math.max(0.5, 1 - d / 15) : 0.55;
    ctx.font = `${t === '#' ? 700 : 400} ${t === '.' ? 15 : 16}px "DejaVu Sans Mono",monospace`;
    ctx.fillStyle = vis ? color : C.seen;
    ctx.fillText(glyph, MAP_X + (x + 0.5) * TILE, MAP_Y + (y + 0.5) * TILE + 1);
  }
  ctx.globalAlpha = 1;
  // Items
  for (const it of s.items) {
    if (!s.visible[it.y * W + it.x]) continue;
    ctx.font = '700 15px "DejaVu Sans Mono",monospace';
    ctx.fillStyle = it.kind === 'amber' ? C.amber : C.good;
    ctx.fillText(it.kind === 'amber' ? '$' : ITEM_KINDS[it.kind].glyph,
      MAP_X + (it.x + 0.5) * TILE, MAP_Y + (it.y + 0.5) * TILE + 1);
  }
  // Avalanche telegraphs blink rust-red.
  if (Math.floor(ui.time / 280) % 2 === 0) {
    ctx.font = '700 16px "DejaVu Sans Mono",monospace'; ctx.fillStyle = C.rust;
    for (const t of s.telegraphs)
      ctx.fillText('X', MAP_X + (t.x + 0.5) * TILE, MAP_Y + (t.y + 0.5) * TILE + 1);
  }
  // Monsters (leopards stay hidden until they are close enough to regret)
  for (const m of s.monsters) {
    if (!s.visible[m.y * W + m.x]) continue;
    if (m.hidden && Math.max(Math.abs(m.x - p.x), Math.abs(m.y - p.y)) > 2) continue;
    ctx.font = `700 ${m.kind === 'warden' || m.kind === 'yeti' ? 19 : 16}px "DejaVu Sans Mono",monospace`;
    ctx.fillStyle = MONSTER_COLOR[m.kind] || C.cream;
    ctx.fillText(m.glyph, MAP_X + (m.x + 0.5) * TILE, MAP_Y + (m.y + 0.5) * TILE + 1);
    if (m.hp < m.maxHp) {
      ctx.fillStyle = '#232b38';
      ctx.fillRect(MAP_X + m.x * TILE + 2, MAP_Y + m.y * TILE, TILE - 4, 3);
      ctx.fillStyle = C.rust;
      ctx.fillRect(MAP_X + m.x * TILE + 2, MAP_Y + m.y * TILE, (TILE - 4) * (m.hp / m.maxHp), 3);
    }
  }
  // The climber
  ctx.font = '700 19px "DejaVu Sans Mono",monospace';
  ctx.fillStyle = C.amber;
  ctx.fillText('@', px, py + 1);
  if (ui.throwMode) {
    text(ctx, 'THROW — press a direction (or click a tile)', MAP_X, MAP_Y - 8, { size: 13, bold: true, color: C.amber });
  }
  // Floating combat text
  for (const f of ui.floaters) {
    const age = (ui.time - f.at) / 900;
    if (age > 1) continue;
    ctx.globalAlpha = 1 - age;
    ctx.font = '700 13px "DejaVu Sans Mono",monospace';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, MAP_X + (f.x + 0.5) * TILE, MAP_Y + f.y * TILE - age * 22);
  }
  ctx.globalAlpha = 1;
}

function drawPanel(ctx, s, ui) {
  const p = s.player, x = PANEL_X, w = VW - x - 24;
  ctx.fillStyle = C.panel; ctx.fillRect(x, MAP_Y, w, H * TILE);
  ctx.strokeStyle = C.line; ctx.strokeRect(x - 0.5, MAP_Y - 0.5, w + 1, H * TILE + 1);
  let y = MAP_Y + 30;
  text(ctx, `Climber · level ${p.level}`, x + 16, y, { size: 15, bold: true }); y += 30;
  bar(ctx, x + 16, y, 170, p.hp / p.maxHp, p.hp <= p.maxHp * 0.3 ? C.rust : '#a8c686',
    'health', `${Math.max(0, p.hp)}/${p.maxHp}`); y += 28;
  bar(ctx, x + 16, y, 170, p.breath / p.maxBreath, p.breath <= 20 ? C.rust : C.breath,
    'breath', `${Math.round(p.breath)}/${p.maxBreath}`); y += 24;
  if (p.breath <= 20) { text(ctx, 'thin air — rest (.) or find a vent v', x + 16, y, { size: 12, color: C.rust }); y += 18; }
  text(ctx, `attack ${p.atk} · defence ${p.def} · stones ${p.stones}`, x + 16, y, { size: 13, color: C.muted }); y += 20;
  text(ctx, `amber $${s.amber} · kills ${s.kills} · xp ${p.xp}/${p.level * 14}`, x + 16, y, { size: 13, color: C.muted }); y += 30;

  text(ctx, 'Pack — press number to use', x + 16, y, { size: 12, color: C.faint }); y += 20;
  if (!p.inv.length) { text(ctx, '(empty — the mountain provides)', x + 16, y, { size: 12, color: C.muted }); y += 19; }
  p.inv.forEach((kind, i) => {
    text(ctx, `${i + 1}`, x + 16, y, { size: 13, bold: true, color: C.amber });
    text(ctx, `${ITEM_KINDS[kind].glyph} ${ITEM_KINDS[kind].name}`, x + 36, y, { size: 13 });
    y += 19;
  });
  y += 10;
  if (p.blessings.length) {
    text(ctx, 'Blessings', x + 16, y, { size: 12, color: C.faint }); y += 20;
    for (const b of p.blessings) { text(ctx, `· ${b}`, x + 16, y, { size: 13, color: '#c9a86a' }); y += 19; }
    y += 10;
  }
  const callFrac = 1 - s.callIn / 45;
  text(ctx, 'The mountain calls in', x + 16, y, { size: 12, color: C.faint });
  text(ctx, `${s.callIn} turns`, x + w - 16, y, { size: 12, color: C.amber, align: 'right' }); y += 10;
  ctx.fillStyle = '#232b38'; ctx.fillRect(x + 16, y, w - 32, 5);
  ctx.fillStyle = C.amber; ctx.fillRect(x + 16, y, (w - 32) * callFrac, 5); y += 30;
  text(ctx, 'It shows the way up, fills your', x + 16, y, { size: 12, color: C.muted }); y += 17;
  text(ctx, 'lungs — and wakes everything.', x + 16, y, { size: 12, color: C.muted }); y += 30;

  const help = [
    ['move / attack', 'arrows · WASD · click'],
    ['wait & breathe', '.'],
    ['listen', 'L  (costs breath)'],
    ['throw stone', 'F, then direction'],
    ['climb stair >', 'Enter'],
    ['mute · restart', 'M · R'],
  ];
  text(ctx, 'Keys', x + 16, y, { size: 12, color: C.faint }); y += 20;
  for (const [a, b] of help) {
    text(ctx, a, x + 16, y, { size: 12, color: C.muted });
    text(ctx, b, x + w - 16, y, { size: 12, align: 'right' });
    y += 19;
  }
  y += 14;
  ctx.fillStyle = C.line; ctx.fillRect(x + 16, y - 8, w - 32, 1);
  text(ctx, ZONES[s.depth].note, x + 16, y + 12, { size: 12.5, color: '#c9a86a' });
}

function drawLog(ctx, s) {
  const y0 = MAP_Y + H * TILE + 26;
  ctx.fillStyle = C.line; ctx.fillRect(MAP_X, y0 - 16, VW - 48, 1);
  const colors = { info: C.muted, good: C.good, bad: C.rust, call: C.amber };
  const lines = s.log.slice(-6);
  lines.forEach((l, i) => {
    const latest = i === lines.length - 1;
    text(ctx, l.text, MAP_X, y0 + i * 21, {
      size: 13.5, color: colors[l.kind] || C.muted, bold: latest && l.kind === 'call',
    });
  });
  text(ctx, '@ you   > stair up   A shrine   v steam vent   ~ ice   ♣ pine   O boulder   $ amber   ! tonic   o oxygen   ? scroll   * stones',
    MAP_X, VH - 22, { size: 12.5, color: C.faint });
}

const MOUNTAIN = [
  '                    /\\',
  '                   /  \\        *',
  '              *   / /\\ \\',
  '                 / /  \\ \\___',
  '            /\\  / /    \\    \\',
  '           /  \\/ /  /\\  \\    \\___',
  '      ____/ /\\  /  /  \\  \\        \\____',
  '  ___/   / /  \\/  /    \\  \\   /\\       \\___',
  ' /  /\\  / /    \\ /      \\  \\ /  \\  /\\      \\',
  '/__/  \\/_/______\\________\\__\\/__\\__/  \\______\\',
];

function drawTitle(ctx, s, ui) {
  ctx.font = '700 21px "DejaVu Sans Mono",monospace';
  const artW = Math.max(...MOUNTAIN.map((l) => ctx.measureText(l).width));
  ctx.textAlign = 'left';
  MOUNTAIN.forEach((line, i) => {
    ctx.fillStyle = i < 3 ? C.cream : i < 6 ? '#9fb2cc' : C.faint;
    ctx.fillText(line, (VW - artW) / 2, 120 + i * 27);
  });
  ctx.textAlign = 'center';
  text(ctx, 'WHEN THE MOUNTAIN CALLS', VW / 2, 470, { size: 44, bold: true, align: 'center', font: 'serif' });
  text(ctx, 'an ASCII roguelike about altitude, breath, and a bell', VW / 2, 502,
    { size: 16, color: C.amber, align: 'center', font: 'serif' });
  const lines = [
    'Seven floors up a haunted mountain. The higher you climb, the thinner the air:',
    'your breath drains as you move and fight, your sight narrows, your arms weaken.',
    'Rest, stand by steam vents, hoard oxygen — and listen. Every 45 turns the',
    'mountain calls: it reveals the way up and fills your lungs, and wakes every',
    'goat, wolf, leopard and yeti on the floor. Ring the Summit Bell. Permadeath.',
  ];
  lines.forEach((l, i) => text(ctx, l, VW / 2, 552 + i * 24, { size: 15, color: C.muted, align: 'center' }));
  if (Math.floor(ui.time / 600) % 2 === 0)
    text(ctx, 'press Enter or click to climb', VW / 2, 716, { size: 17, bold: true, color: C.amber, align: 'center' });
  text(ctx, `seed ${s.seed} · arrows/WASD move · bump to attack · . rest · L listen · F throw`,
    VW / 2, 756, { size: 12.5, color: C.faint, align: 'center' });
}

function overlay(ctx, w, h) {
  ctx.fillStyle = 'rgba(10,13,18,0.72)'; ctx.fillRect(0, 0, VW, VH);
  const x = (VW - w) / 2, y = (VH - h) / 2;
  ctx.fillStyle = C.panel; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = C.amber; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h); ctx.lineWidth = 1;
  return { x, y };
}

function drawShrine(ctx, s) {
  const { x, y } = overlay(ctx, 860, 300);
  text(ctx, 'A CLIMBERS\' SHRINE', VW / 2, y + 52, { size: 24, bold: true, align: 'center', font: 'serif' });
  text(ctx, 'Ribbons, coins, a thermos left in 1974. Choose one blessing.', VW / 2, y + 82,
    { size: 14, color: C.muted, align: 'center' });
  s.shrineChoices.forEach((b, i) => {
    const cx = x + 36 + i * 272;
    ctx.strokeStyle = C.line; ctx.strokeRect(cx, y + 112, 248, 128);
    text(ctx, `${i + 1}`, cx + 124, y + 148, { size: 22, bold: true, color: C.amber, align: 'center' });
    text(ctx, b.name, cx + 124, y + 182, { size: 16, bold: true, align: 'center' });
    wrap(ctx, b.text, cx + 124, y + 208, 220, 13, C.muted);
  });
  text(ctx, 'press 1–3 or click a card', VW / 2, y + 272, { size: 13, color: C.faint, align: 'center' });
}

function wrap(ctx, str, cx, y, maxW, size, color) {
  ctx.font = `${size}px "DejaVu Sans Mono",monospace`;
  const words = str.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      text(ctx, line.trim(), cx, yy, { size, color, align: 'center' }); yy += size + 5; line = '';
    }
    line += w + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), cx, yy, { size, color, align: 'center' });
}

function drawEnd(ctx, s) {
  const { y } = overlay(ctx, 720, 380);
  text(ctx, s.won ? 'THE BELL RINGS' : 'THE MOUNTAIN KEEPS YOU', VW / 2, y + 70,
    { size: 34, bold: true, align: 'center', font: 'serif', color: s.won ? C.amber : C.cream });
  text(ctx, s.won
    ? '5600m. The whole range answers. You climb down a legend.'
    : `You fell on ${ZONES[s.depth].name}, ${ZONES[s.depth].alt}m up.`,
  VW / 2, y + 106, { size: 15, color: C.muted, align: 'center' });
  const rows = [
    ['score', score(s)], ['floor reached', `${s.depth} / 7`], ['level', s.player.level],
    ['kills', s.kills], ['amber', `$${s.amber}`], ['turns', s.turn], ['calls heard', s.calls],
  ];
  rows.forEach(([a, b], i) => {
    const ry = y + 150 + i * 26;
    text(ctx, a, VW / 2 - 130, ry, { size: 14, color: C.muted });
    text(ctx, String(b), VW / 2 + 130, ry, { size: 14, bold: true, align: 'right' });
  });
  text(ctx, 'press R or click to climb again', VW / 2, y + 348,
    { size: 15, bold: true, color: C.amber, align: 'center' });
}

export const MAP = { x: MAP_X, y: MAP_Y, tile: TILE };
