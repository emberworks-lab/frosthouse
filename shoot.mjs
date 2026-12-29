// Screenshot driver for Frosthouse.
// Usage: node shoot.mjs [outDir] [shot ...]   shots: 1 2 3 4 (default all)
// Scenes are staged deterministically via ?shot=N in the game itself.
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, GAME, sleep } from './cdp.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.argv[2] || join(here, 'screenshots');
const shots = process.argv.slice(3).length ? process.argv.slice(3) : ['1', '2', '3', '4'];
const W = +(process.env.WIDTH || 1280), H = +(process.env.HEIGHT || 720);
mkdirSync(outDir, { recursive: true });

const names = { 1: '1-sweep-home', 2: '2-clubhouse-title',
                3: '3-brass-measure', 4: '4-championship-bracket' };
const { send, goto, evaluate, problems, close } = await launch(W, H);
for (const shot of shots) {
  await goto(GAME + '?shot=' + shot);
  await sleep(650);
  const state = await evaluate('JSON.stringify(__frost.summary())');
  const cap = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  const file = join(outDir, (names[shot] || 'shot-' + shot) + '.jpg');
  writeFileSync(file, Buffer.from(cap.result.data, 'base64'));
  console.log('shot', shot, state.slice(0, 160), '->', file,
    Math.round(statSync(file).size / 1024) + 'KiB');
}
console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'no console errors');
close();
process.exit(problems.length ? 1 : 0);
