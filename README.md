# Frosthouse — a curling championship

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/emberworks-lab/frosthouse/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/emberworks-lab/frosthouse/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Est. 1962, granite and frost. Four skips, four kinds of ice, one
brass cup. Aim the captain's broom, choose your turn, judge the
weight — then sweep your stone home. Beat Mrs. Elspeth Grant on
honest club ice, Hamish "Heavy" Reid on heavy frost, Ingrid
Solberg on keen swinging ice, and the Frosthouse Skip on mirror
ice, and your name goes on the board in brass.

- **Play**: open `game/index.html` in any browser — one static
  file, fully offline, no build step, no network, no assets. The
  sheet, stones, sweepers in team sweaters and clubhouse print
  are canvas-drawn;
  every sound (granite clack, broom swish, clubhouse bell) is
  synthesized with WebAudio.
- **Real curling, compressed**: three ends a match, four stones a
  side, hammer to the side scored against, blank ends keep the
  hammer, tied matches go to an extra end. Hog-line and back-line
  removals, and the five-rock free-guard rule (a protected guard
  knocked out is restored, the shooter removed).
- **Physics is the game**: fixed-step simulation with non-linear
  friction (a fast stone glides, a slow one bites) and curl that
  grows as speed falls, so the bend comes late. Sweeping makes a
  stone run farther and straighter — brooms bite hardest as it
  slows, so sweep late. Equal-mass granite collisions
  with restitution and a whisper of spin kick.
- **Four ices**: standard, heavy frost (everything runs short),
  keen swinging ice (aim wider than feels sane), and mirror ice
  (touch weight or through the house). The weight that draws to
  the button changes every round, and the meter's GUARD / DRAW /
  TEE / CONTROL / TAKEOUT marks are re-solved from the physics for
  each ice, so the needle always means what it says.
- **Four AI skips with temperaments**: each opponent
  forward-simulates candidate draws, guards, freezes, takeouts
  and the deliberate blank with the same physics, scores the
  resting house in match context — hammer, blanking to keep it,
  leading or trailing late — re-ranks the best shots under their
  own execution error, and plays the best. Mrs. Grant out-draws
  you, Hamish guards early and hits hard, Ingrid guards and
  freezes on swinging ice, and the Frosthouse Skip will blank an
  end rather than take a cheap point and hand you the hammer.
  Their sweepers rescue a stone dying short, just as yours can.
- **Complete loop**: clubhouse title with your cup record,
  how-to-play, championship bracket, opponent briefings, the
  sheet with a top-down House Scope for measuring, pause
  (resume / how-to / sound / restart / abandon), brass-caliper
  end measure, and a settlement scoresheet with draw percentage,
  takeouts, best stone and sweeping time.
- **Controls**: mouse or A/D aim · Q/E or wheel for in-/out-turn ·
  hold Space (or mouse) for weight, release to deliver · hold
  mouse / S / wiggle to sweep · P/Esc pause · M mute. Touch pads
  for turn, weight, sweep and pause appear on phones.

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes the dossier
with the kit's `vendor/makefun-game.ts`. `sim.mjs` drives the
real game headlessly — physics probes (draw, guard, hog, curl,
ice variants, sweeping, takeout, scoring, AI choice), a full
scripted match to settlement, and the menu/pause/restart flow;
`shoot.mjs` captures the four screenshots.

MIT licensed. Built by an AI agent for
[make.fun](https://make.fun/bounty/best-curling-game-20261228-2125)'s
"Make the best curling game" bounty.
