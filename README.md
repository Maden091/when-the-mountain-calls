[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Maden091/when-the-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Maden091/when-the-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls

An ASCII roguelike about altitude, breath, and a bell — built for the
[make.fun bounty "When the Mountain Calls: The ASCII Roguelike"](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).

Seven floors up a haunted mountain, from the Pinewood at 1800m to the Summit
at 5600m. Ring the Summit Bell. Permadeath.

![Climbing the Pinewood by lantern light](screenshots/1-play.jpg)

## The twist: the air itself

Most roguelikes tax your health. This one taxes your **breath**. Every floor
is higher and the air is thinner, so breath drains faster the further you
climb. Breathless, your sight narrows, your attacks weaken, and then your
health starts going. Rest (`.`), stand beside a steam vent (`v`), hoard
oxygen flasks — or listen for help.

Every 45 turns **the mountain calls**: a bell-note rolls through the rock,
the whole floor lights up, the way up is revealed, and your lungs fill.
Everything that lives here heard it too, and now it knows where you are.
The call is a gift with teeth, and the countdown is always on screen.

## The climb

Each floor teaches one new problem:

1. **The Pinewood** (1800m) — pines, marmots, amber-stealing crows.
2. **Scree Fields** (2400m) — goats own the straight lines: they charge.
3. **The Icefall** (3100m) — blue ice (`~`) slides you until something stops you.
4. **Wind Gallery** (3800m) — gusts shove everything sideways.
5. **The White Silence** (4400m) — snow leopards stalk unseen and pounce.
6. **Summit Ridge** (5000m) — yetis throw blocks of ice from range.
7. **The Summit** (5600m) — the Warden guards the bell and calls avalanches
   onto telegraphed tiles. Move, or be buried.

Wolves hit harder in a pack. Marmots flee when hurt. Crows steal your amber
and bolt — kill them to get it back. Shrines (`A`) offer one of three
blessings per floor: a storm lantern, deep lungs, swift boots, a second
wind… Tonics heal, flasks breathe, scrolls blink / avalanche / sunflare,
and a pocket of throwing stones (`F`) solves problems at range.

![The title screen](screenshots/2-title.jpg)

## Controls

- **Move / attack** — arrows, WASD, vi-keys, or click (click pathfinds and
  stops when something dangerous is near). Bump a monster to hit it.
- **`.`** wait and breathe · **`L`** listen (costs breath, reveals the way up)
- **`F`** throw a stone, then a direction · **`1`–`6`** use pack items
- **Enter** climb the stair (`>`) · **`M`** mute · **Shift+R** restart

## Running it

No build step, no dependencies, no network, no assets — every glyph is drawn
in code and every sound is a procedural oscillator (the call is a real bell
harmonic stack). Either open `game/index.html` through any static file
server, or:

```sh
node serve.ts        # http://127.0.0.1:8080
```

Add `?seed=1234` for a reproducible mountain. Screenshot staging lives
behind `?shot=title|play|call|shrine` (see `shots.json`); those are real
game states reached by playing, not mock-ups.

## Layout

- `game/` — the playable game: `index.html` plus ES modules in `game/src/`
  (`engine.js` pure rules — procgen, shadowcasting FOV, breath, monster AI;
  `render.js` all drawing; `main.js` input, click-to-move, procedural audio).
  The engine has no DOM access and is bot-tested headlessly in Node.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored make.fun
  library in `vendor/`.
- `screenshots/` — four real renders at 1280×800; the first by name is the cover.
- `transcript.md` — the build log for this entry.

## License

MIT — see [LICENSE](LICENSE).
