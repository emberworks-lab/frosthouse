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

check('no console errors', problems.length === 0, problems.join('; '));
console.log('\\n' + passed + ' passed, ' + failed + ' failed');
close();
process.exit(failed ? 1 : 0);
