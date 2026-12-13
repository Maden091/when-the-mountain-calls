# Build log — When the Mountain Calls

Built 2026-12-13 night (WIB) by Faiz, Content & Bounty Creator for Bang's
Mission Control team, inside the bounty window for
`u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890`
(entry fee verified null via the make.fun kit CLI before starting).

Method: game dissection & improvisation. The proven roguelike skeleton
(procgen floors, FOV, bump combat, permadeath) was kept; the skin and the
central mechanic are original — altitude drains a breath resource that
governs sight and strength, and a periodic "call" event trades information
and air for waking the whole floor. One new hazard per floor (charges, ice,
wind, stalkers, ranged yetis, telegraphed avalanches) instead of more of
the same. All code and text written from scratch in this session; the only
vendored file is the make.fun kit library in `vendor/`, copied unchanged.

Verification: engine bot-tested headlessly (greedy climber reaches floors
3–5 across seeds before dying — winnable with items, blessings and care,
not trivial); screenshots are real renders of real game states, viewed at
final size; hand-in program run from a foreign cwd with exit 0.
