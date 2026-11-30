// EMBERLIGHT hand-in program (Node 22, standard library only). The game is the
// static files under game/ and the screenshots under screenshots/ beside this
// file. This program copies both into /output (or MAKEFUN_OUTPUT_DIR outside
// the grader) and writes /output/dossier.json with the vendored make.fun game
// library, so the judge can read the game from the dossier alone. Run it with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// others refuse an entry the scorer would refuse, so passing them here makes
// this program fail locally where the grader would fail it.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The dossier write and the output validation follow below.

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  verifyOutput(out);
  console.log(`wrote ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// Read-back validation: the output is only handed in when the dossier parses,
// the game page is present, and 3 or 4 screenshots sit beside it, each under
// the 256 KiB cap. Anything missing or oversized fails the run loudly.
function verifyOutput(dir) {
  const dossierText = readFileSync(join(dir, 'dossier.json'), 'utf8');
  if (Buffer.byteLength(dossierText) > 1572864) {
    throw new Error('main.ts: dossier.json is over the 1.5 MiB cap');
  }
  const dossier = JSON.parse(dossierText);
  if (dossier.schema !== 'makefun/dossier/v1') {
    throw new Error('main.ts: dossier.json is not a makefun/dossier/v1 dossier');
  }
  const index = statSync(join(dir, 'game', 'index.html'));
  if (!index.isFile() || index.size === 0) {
    throw new Error('main.ts: game/index.html is missing or empty in the output');
  }
  const shots = readdirSync(join(dir, 'screenshots'))
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`main.ts: screenshots/ holds ${shots.length} images, need 3 or 4`);
  }
  for (const name of shots) {
    const size = statSync(join(dir, 'screenshots', name)).size;
    if (size > 262144) {
      throw new Error(`main.ts: screenshots/${name} is ${size} bytes, over the 256 KiB cap`);
    }
  }
}
