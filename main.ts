// Skywhale Post — hand-in program for make.fun best-card-game-20261218-0000.
// Copies game/ and screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR
// outside the grader, /output inside it) and writes dossier.json with the
// kit's buildDossier, so the dossier always matches the shipped files.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

for (const part of ['game', 'screenshots']) {
  const from = join(here, part);
  if (!existsSync(from)) throw new Error(`missing ${part}/ next to main.ts`);
  const to = join(out, part);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(from, to, { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Skywhale Post handed in: game/ + screenshots/ -> ${out}, dossier ${dossier.length} bytes`);
