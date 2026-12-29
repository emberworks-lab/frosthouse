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
standard is 5 rounds x 20 minutes; rounds 1-2 ran faster than
that and the shortfall is stated, not rounded up; rounds 3-7 met
the 20-minute floor):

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

3. Completeness and mobile-layout round (~20 min, real
   editing and verification time): walked every screen — title,
   how-to, bracket, briefing, play, pause, measure, settlement —
   at 393x852, 844x390, 800x600, 1280x720 and 1920x1080 with
   screenshots eyeballed at each size, and fixed what the walk
   found. The scoreboard now measures its segments and drops the
   brand / long round name before anything can overlap (it was
   colliding at every width under ~1000px, worst in portrait);
   the message banner wraps and shrinks instead of running off a
   phone; the side panel has full / medium / compact densities
   so short landscape screens keep counting + weight, and the
   weight-zone labels stagger over three rows (GUARD/DRAW/TEE
   overlapped even at 1280px). Touch pads reserve their strip in
   the layout instead of covering the panel, appear on coarse
   pointers without a first tap, flex to the stage width, dim
   when their verb is unavailable, and a finger drag on the sheet
   now aims without charging (the Weight pad charges; sliding
   off it cancels). Short-landscape cards tighten so how-to fits
   without scrolling its Back button off-screen. Return paths:
   the briefing gained Back to the bracket, Esc unwinds
   brief -> bracket -> title, tapping hurries the measure, and
   leaving the tab pauses. Saves: championship progress (round,
   results, statistics) persists locally with a Continue button
   on the title, sound preference persists, corrupted saves are
   discarded safely, and restarting a match no longer
   double-counts its statistics. Opponents gained short names so
   messages never read "The scores" or "Mrs. plays", the extra
   end is labelled EXTRA END, and the four matches are MATCH
   ONE/TWO/THREE/THE FINAL rather than QF/SF/SF/F. The sim
   gained brief/Esc return, save/continue/sound persistence,
   corrupted-save, touch-drag/measure-tap, touch-pad and
   cup-lift checks: sim 27 passed, 0 failed, no console errors
   (three full sim runs this round, the last on the final code).
   The four judged screenshots were not re-shot in this round;
   staged scenes were verified in /tmp only (94-113 KiB each,
   under the 256 KiB cap), and staged titles no longer leak a
   saved Continue button from the browser profile.

4. Visual and first-frame round (~22 min, real editing and
   verification time): eyeballed the four judged screenshots and
   every screen (title, how-to, bracket, briefing, aim, charging,
   sweeping, pause, measure, settlement) at 393x852, 844x390,
   800x600, 1280x720 and 1920x1080, then tightened the club-print
   look without moving the composition. Clubhouse cards now sit on
   a walnut veil so the paper card is read first instead of a live
   score behind it, with faint paper grain and darker small print
   (sub-text contrast on paper 5.7:1 -> 7.7:1; ghost buttons
   gained a readable keyboard focus ring). The ice lost its
   hard frost bands for soft frost patches, longitudinal skate
   polish, shaded boards and a per-ice tint (heavy frost whiter,
   mirror glassier); house rings gained printed keylines and a
   proper brass button. Stones carry their team colour as a rim
   plus a fatter cream-keylined handle, so whose stone counts
   reads at House Scope size — including the black-handled final.
   The floating brooms became two club-print sweepers in team
   sweaters (cap, chest stripe, legs in stride, hands on the
   shaft), sized to stay people on a portrait phone; the captain's
   broom grew to match, aim chalk is spaced by distance so it no
   longer merges into a red stripe at the hack, and the announcer
   banner is now ink on paper and only speaks during play. The
   scope prints its ring sizes (12/8/4), its stones grew, and the
   brass caliper gained an arm, hinge and a walnut MEASURING
   plaque. Walnut grain and a double brass rule tie scoreboard
   and panel together; the panel gained a printer's-mark footer.
   The cup settlement lost its emoji trophy. A real play-through
   (not just staged scenes) caught brush trails stacking into a
   white column at real sweep density; their alpha and size were
   cut until the polish read as polish again. Performance was
   checked, not assumed: the new texture work dropped headless
   software rendering to ~42 fps, so the sheet and scope bases
   are now painted once into cached layers (keyed by size and
   round, repainted on resize) and only trails, stones and the
   caliper move per frame — back to ~60 fps at 1280x720,
   1920x1080 and 393x852, matching the pre-round build. Sim
   27 passed, 0 failed, no console errors (four full runs, the
   last on the final code). The four judged screenshots were not
   re-shot in this round; staged scenes were verified in /tmp
   only (103-105 KiB each at 1280x720, under the 256 KiB cap).

5. Feel and physics round (~21 min, real editing and
   verification time, 02:05-02:26 UTC): probed resting places
   across all four ices and every called weight before touching
   anything, and the meter was lying — the fixed zone fractions
   put TEE (rest y=27.6) and CONTROL (32.3) through the house
   even on standard ice, and on mirror ice the DRAW mark was a
   through stone (31.6). Zones are now defined by where the stone
   finishes (GUARD 22.4 / DRAW 24.7 / TEE 25.4 / CONTROL 26.4;
   TAKEOUT arrives at the tee at 2.2 m/s) and solved back onto
   the meter per ice by binary search over the real physics,
   cached per round: tee weight 3.29 heavy / 3.01 standard /
   2.88 keen / 2.73 mirror, every mark resting within 0.03 m of
   its label on all four ices. The charge needle now dawdles
   through the draw band and slowest at the tee mark (100 ms of
   release error near tee: ~2.6 m of resting place before,
   ~0.9 m now; tee reached in ~0.9 s standard, ~0.55 s mirror),
   ticks audibly crossing each zone, and the panel calls the
   current weight by name. Sweeping was a flat friction cut worth
   +4.8 m over a full run — a guard swept home to the tee; it now
   bites as the stone slows and ramps with broom heat (full run
   +1.1 m and straighter, late-only +0.85 m, early-only +0.25 m;
   a real late sweep in play carried +0.7 m). Through and side
   stones are lifted the moment they are out instead of rolling
   to y=46 while the match waits: through takeout 9.0 s -> 2.6 s
   of wall time, max weight 11.2 s -> 2.1 s, draw 5.0 s, guard
   4.4 s. The AI's candidate weights are centred on each ice's
   tee weight (fixed weights threw through on mirror, short on
   heavy). The aim chalk now survives into the front of the
   house instead of dying at the hog line where the late curl
   happens, the turn label says which way it bends, and a
   restored free guard's message is no longer overwritten by the
   shooter's through message. Audio: zone ticks, release pitch
   by weight, friction hiss brightening with speed, whisper-hits
   audible. Eyeballed aim/charging/how at 393x852, 844x390,
   800x600, 1280x720 and 1920x1080 — the clustered solved marks
   needed four label rows, and the longer how-to text pushed the
   Back button off a short landscape screen until trimmed.
   Scripted full matches on keen and mirror ice settled in
   127 s / 135 s; ~60 fps at 1280x720 while sweeping. Sim gained
   sweep-timing, per-ice zone, tee-weight, charge round-trip and
   live-prune assertions: 32 passed, 0 failed, no console errors
   (two full runs, the last on the final code). The four judged
   screenshots were not re-shot; staged scenes verified in /tmp
   only (103-105 KiB each, under the 256 KiB cap).

6. AI and ice-difference round (~23 min, real editing and
   verification time, 02:25-02:49 UTC): measured before touching
   anything — 16 matches per round against a fixed-skill bot plus
   scenario tallies — and the four skips were one skip. A single
   `skill` scalar changed only execution error (the search budget
   never bound: 90-162 candidates against a 178+ budget), guard
   and freeze were played 0% of the time, takeouts ran 57-75%
   even for Mrs. Grant, the hammer bonus in the evaluation was
   constant across candidates so hammer/blank/score context
   changed nothing (identical choices in four score contexts),
   mirror ice bent 1.31 m at tee weight against keen's 1.47 m
   ("fast & true" in name only), takeout aim used a fixed 0.18 m
   curl offset while the real bend is 0.15 m on heavy frost and
   0.34 m on keen ice, the planner ignored the free-guard rule
   (restores fired 1-4 times per 16 matches), and the opponent's
   sweepers ran alongside stones they could never rescue. Each
   skip now has a temperament (shot biases, strategy awareness,
   aim/weight error, sweep strength): Grant out-draws you,
   Hamish guards early and hits hard with heavy hands, Ingrid
   guards and freezes, the Frosthouse Skip is balanced and
   precise. Candidates grew real guards at solved guard weight,
   freezes solved to rest touching a counter, a deliberate blank,
   draw fans centred on the broom that finishes on the button on
   that ice, and takeout aim offset measured per ice and weight.
   Evaluation is match-aware: counting stones scale with how much
   of the end remains to answer them, guards must stand in front
   of a counter, freezes and late blank houses carry value, and
   the last stone is judged by end outcome — the Skip blanks end
   two to keep the hammer for the final (16/16 in the tally),
   scores in end one, and never blanks when trailing in the
   last; Grant takes the point. The best twelve candidates are
   re-ranked under the skip's own execution error, so a razor
   freeze is a different shot in Grant's hand than in the Skip's.
   The planner models the free-guard restore and never calls a
   takeout on a protected guard. Mirror curl 1.12 -> 0.92: the
   four sheets now bend 0.58 / 0.89 / 1.07 / 1.47 m at tee weight
   (heavy / standard / mirror / keen), distinct and in the order
   their names promise, with tee weights 3.29 / 3.01 / 2.73 /
   2.88. Opponent sweepers rescue only a draw/guard/freeze dying
   well short with a clear lane, capped per skip; the panel says
   when they are on it. Briefings and how-to now warn about
   blanking and opposing sweepers. Two 20-match runs per round
   against the bot (noisy at this size, and the bot shares the
   position evaluator): AI win rates rose with the rounds overall
   (roughly Grant ~50%, Hamish ~55%, Ingrid ~75%, Skip ~75%
   across both runs; margins about -0.1 / +0.3 / +1.1 / +1.2),
   shot mix separated by temperament (Grant draw ~63%, Hamish
   takeout ~60% with guards ~15%, Ingrid balanced with guards
   and freezes, Skip draw-led with freeze ~7% and the only
   deliberate blanks), and multi-point ends became common as
   houses fill instead of being peeled empty. Sim gained eleven
   assertions (temperament first stones, freeze textbook, blank
   contexts, protected guard, ice bend/offset order, strategy
   and error gradient, AI sweeping, choice latency ~160 ms in a
   crowded house): 43 passed, 0 failed, no console errors, on
   the final code. The four judged screenshots were not re-shot;
   staged scenes, the final briefing, how-to at 844x390 and an
   AI-sweeping sheet were verified in /tmp only (73-107 KiB).

7. Closing audit round (~21 min, real editing and verification
   time, 02:49-03:10 UTC): audited the whole entry as it will be
   judged, and fixed what the audit found. Complete matches on
   all four rounds through the real flow: a championship run
   beat Mrs. Grant 5-1 (ends 4-0/1-0/0-1) and lost to Hamish
   2-5, progress clearing on the loss; entering rounds three
   and four by the saved Continue, a stronger two-ply player bot
   lost twice to Ingrid (1-2, 2-3) before winning 4-1 and
   advancing to the bracket with progress saved at round four,
   then beat the Frosthouse Skip 2-1 through a blanked second
   end and a tied-match extra end (16 deliveries) — cup lifted,
   progress cleared, back to the title. Weak rendering: 60 fps
   in headless software rendering at 1280x720 and 1920x1080;
   under 4x CPU throttling ~29 / ~19 fps. The scoreboard and
   side panel now paint into cropped cached layers keyed by
   their state (score, phase, charge, the skip's call) instead
   of re-lettering every frame, and the sheet/scope layers are
   cropped too rather than full-screen blits; A/B against the
   uncached build in the same scene, the cached build was the
   faster of the two under throttling. Offline: the game makes
   exactly one request — its own file; no external URLs anywhere
   in game/, index.html or main.ts. File list is the fifteen
   expected files and nothing else; README badges point at
   emberworks-lab/frosthouse for this bounty, main.ts is the
   game's own payload assembler (not the kit template),
   .makefun/owner.json is in place, and main.ts rebuilds the
   payload cleanly (dossier 689,044 bytes, cover = screenshot
   1, four images). The four judged screenshots were finally
   re-shot on the finished game and eyeballed — the round-2
   set still showed overlapping weight labels and QF/SF bracket
   names. Re-shooting caught the cover scene lying: sustained
   sweeping carried the runner into the guard before the
   capture moment, so the sweepers had vanished and the panel
   contradicted the banner; the staged runner now starts
   farther back and the cover sweep is sustained, so the first
   frame is the strongest — sweepers on a sliding stone, house
   dressed, "Sweep! Bring it round the guard!" Final sizes
   101-105 KiB each at 1280x720, under the 256 KiB cap.
   Sim 43 passed, 0 failed, no console errors, on the final
   code.

Total ledger, honestly: round 1 ~13 min, round 2 ~15 min,
rounds 3-7 ~20 / ~22 / ~21 / ~23 / ~21 min. The first two
rounds fell short of the owner's 20-minute floor and stay
recorded as short; rounds 3-7 each met it with real editing
and verification time.

Known trade-offs: a match still takes about two minutes of
deliveries (curling is not a sprint); DRAW/TEE/CONTROL marks
honestly cluster within ~0.04 of charge, so the needle's slow
band and the tick sounds carry the precision the labels cannot;
the scripted sim player throws the same draw every stone and
loses 2-4, which says more about the script than the balance.
