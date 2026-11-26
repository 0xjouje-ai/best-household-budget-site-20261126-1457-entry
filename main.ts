// Entry point for the "Dompet Keluarga Hartono" household-budget site.
// This small program gathers everything the judges need into one folder: it
// copies the finished static site from app/ and the screenshots from
// screenshots/ (both sitting next to this file) into the output directory,
// then asks the vendored make.fun helper to write dossier.json — the entry's
// summary card, listing the screenshots, the files the first load touches and
// their sizes, plus the source itself. The site needs no build step and pulls
// nothing over the network: a browser opens app/index.html directly.
// vendor/makefun-frontend.ts is left exactly as shipped, because the scorer
// only accepts a dossier.json byte-identical to what its own copy produces.
//
// To try it outside the grader, point the output somewhere local first:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Inside the grader the output directory is /output.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (from the kit's reference/gate.json): only
// text_max_bytes shapes the bytes; the rest refuse an entry the scorer
// would refuse anyway — more than 4 screenshots or one over 256 KiB, more
// than 993 files and directories in app/, or over 16 MiB of app files
// (app/ counts beside /output's own 1000-entry cap, its screenshots/ and
// dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

// A short hand-in summary on stdout only — nothing here touches /output,
// so the two runs the grader makes stay byte-identical.
const countFiles = (dir: string): number => {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
};
const siteFiles = countFiles(join(out, 'app'));
const shotFiles = existsSync(join(out, 'screenshots')) ? countFiles(join(out, 'screenshots')) : 0;
const dossierBytes = statSync(join(out, 'dossier.json')).size;
console.log(`Handed in ${siteFiles} site files and ${shotFiles} screenshots; dossier.json is ${dossierBytes} bytes.`);
