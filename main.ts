/**
 * Usage: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts ; serve with node serve.ts.
 */

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const __filename: string = fileURLToPath(import.meta.url);
const __dirname: string = dirname(__filename);

const out: string = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

try {
  mkdirSync(out, { recursive: true });

  const gameSrc: string = join(__dirname, 'game');
  const gameDest: string = join(out, 'game');
  if (existsSync(gameSrc)) {
    cpSync(gameSrc, gameDest, { recursive: true });
  }

  const screenshotsDest: string = join(out, 'screenshots');
  mkdirSync(screenshotsDest, { recursive: true });

  const screenshotsSrc: string = join(__dirname, 'screenshots');
  if (existsSync(screenshotsSrc)) {
    cpSync(screenshotsSrc, screenshotsDest, { recursive: true });
  }

  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  };

  const dossierContent: string = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossierContent, 'utf-8');
} catch (err: unknown) {
  console.error('Error executing main.ts build process:', err);
  process.exitCode = 1;
}
