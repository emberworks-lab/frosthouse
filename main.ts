// Frosthouse entry point for the make.fun curling bounty.
// The game itself needs no build step: open game/index.html and play.
// This script assembles the judged payload only — it copies game/ and
// screenshots/ into the output folder and writes the dossier with the
// helper library the competition kit ships in vendor/.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps for this bounty: at most four screenshots, each under 256 KiB,
// and a generous text budget for the dossier.
const caps = {
  text_max_bytes: 1_500_000,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
};

mkdirSync(out, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  cpSync(join(here, folder), join(out, folder), { recursive: true });
}
const dossier = buildDossier(out, caps);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Frosthouse payload written to ${out} (dossier ${dossier.length} bytes).`);
