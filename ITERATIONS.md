# Frosthouse — iteration log

Built for make.fun's curling bounty
(best-curling-game-20261228-2125). Gemini (Neon High, the
strongest model available) was really consulted for the design
direction before the build. A Stitch project was also started
(project 15243190688862582070), but whether its prototype ever
landed was not confirmed, so no Stitch output is claimed here —
the club-print walnut/paper/brass look as shipped is the
canvas-drawn one in `game/index.html`.

Polish rounds (actual minutes, honestly recorded — the owner's
standard is 5 rounds x 20 minutes; this build ran faster than
that and the shortfall is stated, not rounded up):

1. Core build (~13 min): one-file game — fixed-step curling
   physics (non-linear friction, late curl, sweeping, granite
   collisions), hog/back/free-guard rules, hammer and blank-end
   scoring, four rounds on four ices, an AI skip that
   forward-simulates candidate shots with the same physics,
   clubhouse title / how-to / bracket / briefings / pause /
   brass-caliper measure / settlement scoresheet, synthesized
   WebAudio, touch pads, four staged screenshots. The headless
   sim at that point stood at 13 passed, 5 failed.
2. Repair and polish round (~15 min, including two full sim
   re-runs at ~2.6 min each): diagnosed the five failures —
   (a) a full match simply outlasted the sim's 140 s budget
   (24 deliveries at ~9.5 s of wall time each; it was cut off
   mid-end-2, not stuck), fixed by fast-forwarding the long
   approach while keeping club pace in the house, trimming AI
   think / measure pauses, and giving the sim a budget that
   covers a tied extra end; (b) the AI's takeout aim had the
   curl sign backwards (in-turn curls left, so the broom sits
   wide right of the target) — the same sign error was in the
   sim's takeout probe, both fixed; (c) the mirror-ice probe
   threw standard draw weight, which on mirror ice runs
   through the house by design — the probe now compares at
   touch weight, where both stones stay on the sheet. Also:
   pause menu gained how-to-play and sound, Esc resumes, M
   mutes on any screen, touch gained a pause pad, the staged
   measure screenshot's message now matches its house, and the
   sim gained a menu/how/pause/restart/resume/quit flow check.
   Result: sim 19 passed, 0 failed, no console errors; four
   screenshots re-shot at 1280x720 (96-116 KiB each, under the
   256 KiB cap) and eyeballed.

Known trade-offs: a match still takes about two minutes of
deliveries (curling is not a sprint); the weight meter's called
zones are marked for standard ice, so other ices ask the player
to read the ice report and adjust; the scripted sim player
throws the same draw every stone and loses 0-5, which says more
about the script than the balance.
