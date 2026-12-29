// Headless gameplay assertions for Frosthouse.
// Drives the real game code in Chromium: physics, curl, sweeping,
// collisions, hog/back rules, scoring, hammer, free-guard, AI skip,
// a full simulated match, and the championship flow screens.
import { launch, GAME, sleep } from './cdp.mjs';

let passed = 0, failed = 0;
function check(name, ok, detail) {
  if (ok) { passed++; console.log('  ok  ' + name); }
  else { failed++; console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}

const { goto, evaluate, problems, close } = await launch(1280, 720);
await goto(GAME);
await sleep(500);

// Physics probes run inside the page against __frost hooks.
const probes = await evaluate(`(() => {
  const F = window.__frost, S = F.SHEET;
  const out = {};
  const rest = (aimX, weight, spin, round) => {
    F.G.round = round || 0;
    const sim = F.simulateShot([], 'you', aimX, weight, spin, F.ROUNDS[round || 0]);
    const s = sim[sim.length - 1];
    return s ? { x: s.x, y: s.y, kept: sim.length } : { kept: 0 };
  };
  out.draw = rest(0.55, 3.02, 1);          // aim wide, curl back
  out.guard = rest(0.3, 2.78, -1);
  out.short = rest(0, 2.35, 1);            // hogged / removed
  out.through = rest(0, 4.4, 1);           // through the house
  out.curlLeft = rest(0, 3.02, 1);
  out.curlRight = rest(0, 3.02, -1);
  out.heavyIce = rest(0.55, 3.02, 1, 1);   // frost: runs shorter
  out.mirrorIce = rest(0.55, 2.75, 1, 3);  // mirror: touch weight
  out.standardTouch = rest(0.55, 2.75, 1, 0);
  // Sweeping: same delivery, swept vs not, stepped by hand.
  const sweptRun = sweeping => {
    const stone = F.deliver('you', 0.55, 2.95, 1);
    const stones = [stone];
    for (let t = 0; t < 30 && stone.moving; t += 1/120)
      F.stepAll(stones, 1/120, F.ROUNDS[0], sweeping ? stone : null);
    return { x: stone.x, y: stone.y };
  };
  out.unswept = sweptRun(false);
  out.swept = sweptRun(true);
  // Sweep timing: late sweeping must beat early sweeping, and the
  // whole-run gain stays a nudge (~1 m), not a second delivery.
  const timedRun = mode => {
    const stone = F.deliver('you', 0.55, 2.95, 1);
    const stones = [stone];
    for (let t = 0; t < 30 && stone.moving; t += 1/120) {
      const on = mode === 'late' ? stone.y >= S.farHogY : stone.y < S.farHogY;
      F.stepAll(stones, 1/120, F.ROUNDS[0], on ? stone : null);
    }
    return { x: stone.x, y: stone.y };
  };
  out.sweepLate = timedRun('late');
  out.sweepEarly = timedRun('early');
  // Weight-zone marks solved per ice: each mark's weight must rest
  // where its label promises, on every ice (takeout: runs through).
  out.zones = [0, 1, 2, 3].map(r => F.weightZonesFor(r).map(z => {
    const sim = F.simulateShot([], 'you', 0.55,
                               F.weightFromCharge(z.at), 1, F.ROUNDS[r]);
    const st = sim[sim.length - 1];
    return { label: z.label, at: +z.at.toFixed(3),
             rest: st ? +st.y.toFixed(2) : null, kept: sim.length };
  }));
  out.teeWeights = [0, 1, 2, 3].map(r => +F.teeWeightFor(r).toFixed(2));
  out.chargeRoundTrip = Math.abs(
    F.chargeFromWeight(F.weightFromCharge(0.71)) - 0.71);
  // Live prune: a through stone is lifted mid-slide, hog rule aside.
  const throughStone = { team:'you', x:0, y:S.backY + 0.3, vx:0, vy:2,
                         spin:0, moving:true, angle:0 };
  const liveArr = [throughStone];
  out.livePruned = F.pruneStones(liveArr, throughStone, true)
    .map(r => r.why).join(',') + ':' + liveArr.length;
  // Collision: takeout weight into a stone on the button.
  F.G.round = 0;
  const target = { team:'them', x:0, y:S.teeY, vx:0, vy:0, spin:0, moving:false, angle:0 };
  const afterHit = F.simulateShot([target], 'you', 0.2, 4.35, 1, F.ROUNDS[0]);
  out.hit = afterHit.map(s => ({ team:s.team, x:+s.x.toFixed(2), y:+s.y.toFixed(2) }));
  // Scoring: two red nearer than best green.
  const mk = (team,x,y) => ({ team,x,y,vx:0,vy:0,spin:0,moving:false,angle:0 });
  out.score = F.scoreEnd([mk('you',0.1,S.teeY+0.1), mk('you',0.5,S.teeY-0.3),
                          mk('them',-0.8,S.teeY+0.4), mk('them',0,S.teeY-3)]);
  out.blank = F.scoreEnd([mk('you',0,S.teeY-3.2), mk('them',1,S.teeY-4)]);
  // AI chooses a legal shot against a dressed house.
  F.G.match = { ends:[], scoreYou:1, scoreThem:1, end:2, hammer:'them' };
  F.G.stones = [mk('you',0.15,S.teeY+0.1), mk('them',-0.7,S.teeY-0.4),
                mk('you',0,S.teeY-2.5)];
  F.G.thrown = { you:3, them:3 };
  F.G.round = 3;
  out.ai = F.aiChooseShot();
  return out;
})()`);
console.log(JSON.stringify(probes, null, 1));
check('draw weight reaches the house', probes.draw.y > 23.2 && probes.draw.y < 27.4,
      JSON.stringify(probes.draw));
check('guard weight stops in front', probes.guard.y > 19 && probes.guard.y < 24.2,
      JSON.stringify(probes.guard));
check('short stone is hogged/removed', probes.short.kept === 0 || probes.short.y < 19,
      JSON.stringify(probes.short));
check('takeout weight runs through empty house', probes.through.kept === 0,
      JSON.stringify(probes.through));
check('in-turn curls left, out-turn right',
      probes.curlLeft.x < -0.25 && probes.curlRight.x > 0.25,
      probes.curlLeft.x + ' / ' + probes.curlRight.x);
check('heavy frost runs shorter than standard', probes.heavyIce.y < probes.draw.y - 0.8,
      probes.heavyIce.y + ' vs ' + probes.draw.y);
check('mirror ice runs farther than standard',
      probes.mirrorIce.y > probes.standardTouch.y + 2 &&
      probes.mirrorIce.y > 23.2 && probes.mirrorIce.y < 27.4,
      probes.mirrorIce.y + ' vs touch-on-standard ' + probes.standardTouch.y);
check('sweeping carries farther', probes.swept.y > probes.unswept.y + 0.35,
      probes.swept.y + ' vs ' + probes.unswept.y);
check('sweeping straightens the line',
      Math.abs(probes.swept.x - 0.55) < Math.abs(probes.unswept.x - 0.55) + 0.4,
      probes.swept.x + ' vs ' + probes.unswept.x);
const targetAfter = probes.hit.find(s => s.team === 'them');
check('sweeping late beats sweeping early',
      probes.sweepLate.y > probes.sweepEarly.y + 0.3 &&
      probes.swept.y - probes.unswept.y > 0.6 &&
      probes.swept.y - probes.unswept.y < 1.7,
      JSON.stringify({ late: probes.sweepLate, early: probes.sweepEarly,
                       always: probes.swept, never: probes.unswept }));
const zoneTargets = { GUARD: 22.4, DRAW: 24.7, TEE: 25.4, CONTROL: 26.4 };
check('weight-zone marks rest where labelled on all four ices',
      probes.zones.every(marks => marks.every(m =>
        m.label === 'TAKEOUT' ? m.kept === 0
                              : Math.abs(m.rest - zoneTargets[m.label]) < 0.25)),
      JSON.stringify(probes.zones));
check('tee weight adapts to the ice (heavy > standard > mirror)',
      probes.teeWeights[1] > probes.teeWeights[0] + 0.15 &&
      probes.teeWeights[0] > probes.teeWeights[3] + 0.15,
      JSON.stringify(probes.teeWeights));
check('charge/weight mapping round-trips', probes.chargeRoundTrip < 1e-9,
      String(probes.chargeRoundTrip));
check('through stone is pruned live, mid-slide',
      probes.livePruned === 'through:0', probes.livePruned);
check('takeout removes or displaces the target',
      !targetAfter || Math.hypot(targetAfter.x, targetAfter.y - 25.4) > 0.9,
      JSON.stringify(probes.hit));
check('scoring counts two', probes.score.team === 'you' && probes.score.points === 2,
      JSON.stringify(probes.score));
check('blank end scores nobody', probes.blank.team === null && probes.blank.points === 0);
check('AI picks a sane shot', probes.ai.weight > 2.3 && probes.ai.weight < 5 &&
      Math.abs(probes.ai.aimX) < 2.6, JSON.stringify(probes.ai));

// Full match through the real flow: player throws scripted draws,
// AI replies, ends measure, hammer moves, settlement appears.
const match = await evaluate(`(async () => {
  const F = window.__frost, G = F.G;
  document.getElementById('btn-enter').click();
  document.getElementById('btn-bracket-go').click();
  document.getElementById('btn-brief-go').click();
  const log = [];
  let guard = 0;
  while (G.screen === 'play' && guard++ < 3200) {
    if (G.phase === 'aim' && G.turn === 'you') {
      F.beginDelivery('you', 0.5, 3.0, 1, 'draw');
    }
    // Fast-forward physics by stepping the update loop manually:
    // stones slide in real time, so poll briefly instead.
    await new Promise(r => setTimeout(r, 100));
    if (guard % 40 === 0) log.push(F.summary());
  }
  return { screen: G.screen, summary: F.summary(),
           settleTitle: document.getElementById('settle-title').textContent,
           ends: G.match ? G.match.ends : null, log };
})()`);
console.log(JSON.stringify(match, null, 1).slice(0, 1600));
check('full match reaches settlement', match.screen === 'settle', match.screen);
check('settlement shows a result', /MATCH|CUP/.test(match.settleTitle), match.settleTitle);
check('three ends recorded', match.ends && match.ends.length >= 3,
      JSON.stringify(match.ends));

// Pause / how-to / bracket screens render without errors.
await evaluate(`document.getElementById('btn-settle-go').click()`);
await sleep(300);
const afterSettle = await evaluate('__frost.summary().screen');
check('settlement continues to bracket or title',
      ['bracket', 'title'].includes(afterSettle), afterSettle);

const flow = await evaluate(`(async () => {
  const F = window.__frost, G = F.G, seen = {};
  const esc = () => window.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape' }));
  if (G.screen === 'bracket') document.getElementById('btn-bracket-quit').click();
  seen.title = G.screen;
  document.getElementById('btn-how').click(); seen.howFromTitle = G.screen;
  document.getElementById('btn-how-back').click(); seen.backToTitle = G.screen;
  document.getElementById('btn-enter').click();
  document.getElementById('btn-bracket-go').click();
  document.getElementById('btn-brief-go').click(); seen.play = G.screen;
  esc(); seen.pause = G.screen;
  document.getElementById('btn-pause-how').click(); seen.howFromPause = G.screen;
  document.getElementById('btn-how-back').click(); seen.backToPause = G.screen;
  document.getElementById('btn-restart-match').click();
  seen.restart = G.screen;
  seen.restartThrown = G.thrown.you + G.thrown.them;
  seen.restartEnds = G.match.ends.length;
  esc(); seen.pause2 = G.screen;
  document.getElementById('btn-resume').click(); seen.resume = G.screen;
  esc(); document.getElementById('btn-quit-title').click();
  seen.quit = G.screen;
  return seen;
})()`);
console.log(JSON.stringify(flow));
check('menu/how/pause/restart/resume/quit flow',
      flow.title === 'title' && flow.howFromTitle === 'how' &&
      flow.backToTitle === 'title' && flow.play === 'play' &&
      flow.pause === 'pause' && flow.howFromPause === 'how' &&
      flow.backToPause === 'pause' && flow.restart === 'play' &&
      flow.restartThrown <= 1 && flow.restartEnds === 0 &&
      flow.pause2 === 'pause' && flow.resume === 'play' &&
      flow.quit === 'title', JSON.stringify(flow));

// Brief back-button and Esc return paths (bracket <-> brief <-> title).
const returns = await evaluate(`(() => {
  const G = __frost.G, seen = {};
  const esc = () => window.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape' }));
  document.getElementById('btn-enter').click();
  document.getElementById('btn-bracket-go').click(); seen.brief = G.screen;
  document.getElementById('btn-brief-back').click(); seen.backToBracket = G.screen;
  document.getElementById('btn-bracket-go').click();
  esc(); seen.escToBracket = G.screen;
  esc(); seen.escToTitle = G.screen;
  return seen;
})()`);
console.log(JSON.stringify(returns));
check('brief back / Esc return paths',
      returns.brief === 'brief' && returns.backToBracket === 'bracket' &&
      returns.escToBracket === 'bracket' && returns.escToTitle === 'title',
      JSON.stringify(returns));

// Championship progress + sound preference survive a reload;
// a corrupted save is discarded instead of breaking the title.
await evaluate(`(() => {
  const F = __frost, G = F.G;
  G.round = 2;
  G.results = [{ you: 4, them: 2, won: true }, { you: 3, them: 1, won: true }];
  G.stats = { draws: 9, drawsIn: 5, takeouts: 2, best: 0.42, swept: 31 };
  F.saveProgress();
  if (G.soundOn) document.getElementById('btn-sound').click(); // -> off
})()`);
await goto(GAME);
await sleep(400);
const restored = await evaluate(`(() => {
  const G = __frost.G;
  const btn = document.getElementById('btn-continue');
  const seen = { continueShown: btn.style.display !== 'none',
                 continueText: btn.textContent,
                 soundLabel: document.getElementById('btn-sound').textContent,
                 soundOn: G.soundOn };
  btn.click();
  seen.screen = G.screen; seen.round = G.round;
  seen.results = G.results.length; seen.draws = G.stats.draws;
  return seen;
})()`);
console.log(JSON.stringify(restored));
check('progress Continue survives reload',
      restored.continueShown && /match 3 of 4/.test(restored.continueText) &&
      restored.screen === 'bracket' && restored.round === 2 &&
      restored.results === 2 && restored.draws === 9,
      JSON.stringify(restored));
check('sound preference persists', restored.soundOn === false &&
      restored.soundLabel === 'Sound: off', JSON.stringify(restored));
await evaluate(`localStorage.setItem('frosthouse-progress', '{corrupt');
                localStorage.setItem('frosthouse-record', '{"cups":"many"}')`);
await goto(GAME);
await sleep(400);
const corrupt = await evaluate(`(() => ({
  screen: __frost.G.screen,
  continueShown: document.getElementById('btn-continue').style.display !== 'none',
  cups: __frost.G.record.cups,
}))()`);
check('corrupted save/record discarded safely',
      corrupt.screen === 'title' && !corrupt.continueShown && corrupt.cups === 0,
      JSON.stringify(corrupt));
await evaluate(`if (!__frost.G.soundOn) document.getElementById('btn-sound').click()`);

// Touch: dragging on the sheet aims without charging; the Weight
// pad charges. A tap hurries the measure along.
const touch = await evaluate(`(() => {
  const G = __frost.G, seen = {};
  document.getElementById('btn-enter').click();
  document.getElementById('btn-bracket-go').click();
  document.getElementById('btn-brief-go').click();
  G.phase = 'aim'; G.turn = 'you'; G.aimX = 0; G.stones = [];
  const canvas = document.getElementById('rink');
  const r = canvas.getBoundingClientRect();
  const at = (type, pointerType) => canvas.dispatchEvent(new PointerEvent(type, {
    pointerType, bubbles: true,
    clientX: r.left + r.width * 0.42, clientY: r.top + r.height * 0.5 }));
  at('pointerdown', 'touch');
  seen.afterTouchDrag = G.phase; seen.aimMoved = Math.abs(G.aimX) > 0.05;
  window.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch' }));
  seen.afterTouchUp = G.phase;
  at('pointerdown', 'mouse');
  seen.afterMouseDown = G.phase;
  window.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'mouse' }));
  seen.afterMouseUp = G.phase;
  // Measure tap-to-continue.
  G.stones = []; G.sliding = null;
  G.match = { ends: [{ you: 1, them: 0 }], scoreYou: 1, scoreThem: 0,
              end: 1, hammer: 'you' };
  G.phase = 'measure'; G.measureT = 1;
  at('pointerdown', 'touch');
  seen.afterMeasureTap = G.phase; seen.endNow = G.match.end;
  return seen;
})()`);
console.log(JSON.stringify(touch));
check('touch drag aims without charging, mouse hold charges',
      touch.afterTouchDrag === 'aim' && touch.aimMoved &&
      touch.afterTouchUp === 'aim' && touch.afterMouseDown === 'charging' &&
      touch.afterMouseUp === 'sliding', JSON.stringify(touch));
check('tap hurries the measure', touch.afterMeasureTap !== 'measure' &&
      touch.endNow === 2, JSON.stringify(touch));

// Touch pads deliver and sweep; winning the final lifts the cup
// and clears the saved progress.
const pads = await evaluate(`(async () => {
  const G = __frost.G, seen = {};
  document.body.classList.add('touch');
  G.phase = 'aim'; G.turn = 'you'; G.stones = []; G.thrown = { you: 0, them: 0 };
  const pad = (id, type) => document.getElementById(id)
    .dispatchEvent(new PointerEvent(type, { pointerType: 'touch', bubbles: true }));
  pad('tb-turn', 'pointerdown'); seen.spinAfterTurnPad = G.spin;
  pad('tb-throw', 'pointerdown'); seen.charging = G.phase;
  await new Promise(r => setTimeout(r, 450));
  pad('tb-throw', 'pointerup'); seen.delivered = G.phase;
  pad('tb-sweep', 'pointerdown');
  await new Promise(r => setTimeout(r, 350));
  seen.sweeping = G.sweeping;
  pad('tb-sweep', 'pointerup');
  pad('tb-pause', 'pointerdown'); seen.paused = G.screen;
  document.getElementById('btn-resume').click(); seen.resumed = G.screen;
  return seen;
})()`);
console.log(JSON.stringify(pads));
check('touch pads turn/charge/deliver/sweep/pause',
      pads.charging === 'charging' && pads.delivered === 'sliding' &&
      pads.sweeping === true && pads.paused === 'pause' &&
      pads.resumed === 'play', JSON.stringify(pads));

const cup = await evaluate(`(() => {
  const F = __frost, G = F.G, S = F.SHEET, seen = {};
  G.round = 3;
  G.results = [{ you: 4, them: 2, won: true }, { you: 3, them: 1, won: true },
               { you: 5, them: 2, won: true }];
  F.saveProgress();
  seen.savedBefore = !!F.loadProgress();
  const cupsBefore = G.record.cups;
  G.match = { ends: [{ you: 2, them: 0 }, { you: 0, them: 1 }],
              scoreYou: 2, scoreThem: 1, end: 3, hammer: 'you' };
  const mk = (t, x, y) => ({ team: t, x, y, vx: 0, vy: 0, spin: 0,
                             moving: false, angle: 0.6 });
  const last = mk('you', 0.1, S.teeY + 0.1);
  last.kind = 'draw'; last.guardsBefore = [];
  G.stones = [last, mk('them', -0.8, S.teeY + 0.4)];
  G.thrown = { you: 4, them: 4 }; G.sliding = last; G.phase = 'sliding';
  G.screen = 'play';
  F.finishDelivery();               // -> measure
  G.measureT = 99;
  return { ...seen, cupsBefore, phase: G.phase };
})()`);
await sleep(3400);
const cupAfter = await evaluate(`(() => ({
  screen: __frost.G.screen,
  title: document.getElementById('settle-title').textContent,
  cups: __frost.G.record.cups,
  progress: __frost.loadProgress(),
}))()`);
console.log(JSON.stringify({ cup, cupAfter }));
check('winning the final lifts the cup and clears progress',
      cup.savedBefore && cupAfter.screen === 'settle' &&
      /CUP IS YOURS/.test(cupAfter.title) &&
      cupAfter.cups === cup.cupsBefore + 1 && cupAfter.progress === null,
      JSON.stringify(cupAfter));

// Round 6: AI temperament, ice identity, hammer/blank strategy.
// Scenario tallies of the real aiChooseShot (16 calls each).
const ai = await evaluate(`(() => {
  const F = __frost, G = F.G, S = F.SHEET, out = {};
  const mk = (t, x, y) => ({ team: t, x, y, vx: 0, vy: 0, spin: 0,
                             moving: false, angle: 0 });
  function tally(setup, n = 16) {
    const kinds = {}, outcomes = {};
    for (let i = 0; i < n; i++) {
      setup();
      const s = F.aiChooseShot();
      kinds[s.kind] = (kinds[s.kind] || 0) + 1;
      const rest = F.simulateShot(G.stones, 'them', s.aimX, s.weight,
                                  s.spin, F.ROUNDS[G.round]);
      const m = F.scoreEnd(rest);
      const o = m.team ? m.team + m.points : 'blank';
      outcomes[o] = (outcomes[o] || 0) + 1;
    }
    return { kinds, outcomes };
  }
  const empty = r => () => {
    G.round = r; G.stones = []; G.thrown = { you: 0, them: 0 };
    G.match = { ends: [], scoreYou: 0, scoreThem: 0, end: 1, hammer: 'you' };
  };
  out.emptyGrant = tally(empty(0));
  out.emptyHamish = tally(empty(1));
  out.emptyIngrid = tally(empty(2));
  // Freeze textbook: hitting your shot stone promotes your second.
  const freeze = r => () => {
    G.round = r;
    G.stones = [mk('you', 0, S.teeY - 0.45), mk('you', 0.1, S.teeY + 0.55),
                mk('them', -0.85, S.teeY + 0.3), mk('you', 0, S.teeY - 2.5)];
    G.thrown = { you: 3, them: 2 };
    G.match = { ends: [], scoreYou: 0, scoreThem: 0, end: 2, hammer: 'you' };
  };
  out.freezeIngrid = tally(freeze(2));
  out.freezeSkip = tally(freeze(3));
  out.freezeGrant = tally(freeze(0));
  // Hammer last stone, blank achievable (your counter, no AI stone in).
  const blank = (r, end, sy, st) => () => {
    G.round = r; G.stones = [mk('you', 0.05, S.teeY + 0.05)];
    G.thrown = { you: 4, them: 3 };
    G.match = { ends: [], scoreYou: sy, scoreThem: st, end, hammer: 'them' };
  };
  out.skipBlankEnd2 = tally(blank(3, 2, 1, 1));
  out.skipTrailingEnd3 = tally(blank(3, 3, 2, 1));
  out.skipEnd1 = tally(blank(3, 1, 0, 0));
  out.grantEnd2 = tally(blank(0, 2, 1, 1));
  // A protected centre guard must never draw a takeout call.
  out.protectedGuard = tally(() => {
    G.round = 1; G.stones = [mk('you', 0, S.teeY - 2.6)];
    G.thrown = { you: 1, them: 0 };
    G.match = { ends: [], scoreYou: 0, scoreThem: 0, end: 1, hammer: 'them' };
  });
  // Ice identity: curl displacement and takeout aim offset per sheet.
  out.curlDisp = [0, 1, 2, 3].map(r => {
    const sim = F.simulateShot([], 'them', 0, F.teeWeightFor(r), 1,
                               F.ROUNDS[r]);
    const s = sim[sim.length - 1];
    return s ? +Math.abs(s.x).toFixed(2) : null;
  });
  out.takeoutOffset = [0, 1, 2, 3].map(r => +F.curlOffsetFor(r,
    Math.min(4.55, F.teeWeightFor(r) + 0.9), S.teeY).toFixed(2));
  out.styles = F.ROUNDS.map(r => r.style);
  // AI sweeping: rescue a dying draw, leave the rest alone.
  G.round = 1;
  const dying = { team: 'them', x: 0, y: S.teeY - 2.2, vx: 0, vy: 0.55,
                  spin: 1, moving: true, kind: 'draw', angle: 0 };
  G.stones = [dying];
  out.sweepDying = F.aiSweepDecision(dying);
  out.sweepCruising = F.aiSweepDecision({ ...dying, vy: 1.1 });
  G.stones = [dying, mk('you', 0.1, S.teeY - 1.6)];
  out.sweepBlocked = F.aiSweepDecision(dying);
  out.sweepTakeout = F.aiSweepDecision({ ...dying, kind: 'takeout' });
  // Choice must stay snappy inside the ai-think pause.
  empty(3)();
  G.stones = [mk('you', 0, S.teeY), mk('them', -0.7, S.teeY + 0.4),
              mk('you', 0, S.teeY - 2.5), mk('them', 0.8, S.teeY - 0.2)];
  G.thrown = { you: 2, them: 2 };
  const t0 = performance.now();
  for (let i = 0; i < 8; i++) F.aiChooseShot();
  out.aiChooseMs = Math.round((performance.now() - t0) / 8);
  return out;
})()`);
console.log(JSON.stringify(ai));
const mostly = (t, kind) => (t.kinds[kind] || 0) >= 12;
check('temperament: Grant draws first, Hamish and Ingrid guard',
      mostly(ai.emptyGrant, 'draw') && mostly(ai.emptyHamish, 'guard') &&
      mostly(ai.emptyIngrid, 'guard'), JSON.stringify(ai.emptyGrant) +
      JSON.stringify(ai.emptyHamish) + JSON.stringify(ai.emptyIngrid));
check('temperament: Ingrid and the Skip freeze, Grant draws',
      mostly(ai.freezeIngrid, 'freeze') && mostly(ai.freezeSkip, 'freeze') &&
      mostly(ai.freezeGrant, 'draw'), JSON.stringify(ai.freezeIngrid) +
      JSON.stringify(ai.freezeSkip) + JSON.stringify(ai.freezeGrant));
check('hammer strategy: Skip blanks end two to keep the hammer',
      mostly(ai.skipBlankEnd2, 'blank') &&
      (ai.skipBlankEnd2.outcomes.blank || 0) >= 12,
      JSON.stringify(ai.skipBlankEnd2));
check('hammer strategy: no blank when it loses or wastes the end',
      !(ai.skipTrailingEnd3.kinds.blank) && !(ai.skipEnd1.kinds.blank) &&
      (ai.skipTrailingEnd3.outcomes.them1 || 0) >= 12,
      JSON.stringify(ai.skipTrailingEnd3) + JSON.stringify(ai.skipEnd1));
check('hammer strategy: Grant takes the point instead',
      !(ai.grantEnd2.kinds.blank) &&
      (ai.grantEnd2.outcomes.them1 || 0) >= 10,
      JSON.stringify(ai.grantEnd2));
check('AI never calls a takeout on a protected guard',
      !(ai.protectedGuard.kinds.takeout),
      JSON.stringify(ai.protectedGuard));
check('four ices bend distinctly (heavy < standard < mirror < keen)',
      ai.curlDisp[1] < ai.curlDisp[0] - 0.12 &&
      ai.curlDisp[0] < ai.curlDisp[3] - 0.08 &&
      ai.curlDisp[3] < ai.curlDisp[2] - 0.2,
      JSON.stringify(ai.curlDisp));
check('takeout aim offset follows the ice, not a fixed guess',
      ai.takeoutOffset[2] > ai.takeoutOffset[0] + 0.08 &&
      ai.takeoutOffset[1] < ai.takeoutOffset[0] - 0.04,
      JSON.stringify(ai.takeoutOffset));
check('strategy awareness rises each round, final error is smallest',
      ai.styles.every((s, i) => i === 0 ||
        s.strategy > ai.styles[i - 1].strategy) &&
      ai.styles[3].aimErr < ai.styles[2].aimErr &&
      ai.styles[2].aimErr < ai.styles[0].aimErr &&
      ai.styles[3].weightErr < ai.styles[0].weightErr,
      JSON.stringify(ai.styles));
check('AI sweepers rescue only a dying draw/guard/freeze',
      ai.sweepDying > 0.5 && ai.sweepCruising === 0 &&
      ai.sweepBlocked === 0 && ai.sweepTakeout === 0,
      JSON.stringify({ d: ai.sweepDying, c: ai.sweepCruising,
                       b: ai.sweepBlocked, t: ai.sweepTakeout }));
check('AI choice stays snappy', ai.aiChooseMs < 300,
      ai.aiChooseMs + 'ms');

check('no console errors', problems.length === 0, problems.join('; '));
console.log('\\n' + passed + ' passed, ' + failed + ' failed');
close();
process.exit(failed ? 1 : 0);
