import { cp, mkdir } from 'node:fs/promises';
import { writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
};

async function main() {
  const root = process.cwd();
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? resolve(root, 'output');

  await mkdir(outputDir, { recursive: true });

  // Copy game/ and screenshots/ beside main.ts to outputDir
  await cp(resolve(root, 'game'), join(outputDir, 'game'), { recursive: true });
  await cp(resolve(root, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true, force: true }).catch(() => {});

  const dossierData = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossierData);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
