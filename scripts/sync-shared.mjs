// Copies the files the app shares with the website out of the website's repository into src/shared.
// The website is where they are edited; the copies here are never changed by hand.
//
//   node scripts/sync-shared.mjs ../path/to/website-repo
//
// Run it after pulling the website's latest code whenever one of these files changed there.
// Each file keeps the path it has in the website's repository, so the files can go on importing one
// another exactly as they do there.
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const web = resolve(process.argv[2] ?? join(here, '../../astro-book-app'));
const out = join(here, '../src/shared');
if (!existsSync(join(web, 'config/public.mjs'))) {
  console.error(`The website's code was not found at ${web}. Pass its folder: node scripts/sync-shared.mjs <folder>`);
  process.exit(1);
}

const files = [
  // What the app itself uses.
  'config/public.mjs',            // database address and its publishable key
  'config/languages.mjs',         // the 17 languages
  'i18n/version.mjs',             // which set of translated words the website is serving
  'web/src/lib/msg.js',           // marks a line of text for translation
  'web/src/lib/format.js',        // sign names, symbols, dates
  'web/src/lib/wheel.js',         // where chart symbols go so they never overlap
  'web/src/lib/kundli.js',        // the Vedic chart's houses and what they mean
  'web/src/lib/meet.js',          // Vibe match: choices, vibe score, filters
  'engine/src/match.mjs',         // the scoring meet.js uses
  'engine/src/matchTables.mjs',
  'engine/src/constants.mjs',
  'engine/src/vedic.mjs',
  ...readdirSync(join(web, 'i18n/seed')).filter((f) => f.endsWith('.mjs')).map((f) => `i18n/seed/${f}`),
  // For testing screens in a browser without real accounts (src/dev/standin.web.ts). Never part of a phone build.
  'web/src/demo/backend.js',
  'web/src/demo/data.js',
  'web/src/demo/bus.js',
  'web/src/demo/fixtures.json',
  'web/src/demo/generated.json',  // made in the website's repository by `node scripts/build-demo-data.mjs`
  'api/lib/places.mjs',
];
const missing = files.filter((f) => !existsSync(join(web, f)));
if (missing.length) { console.error(`Not found in the website's repository: ${missing.join(', ')}`); process.exit(1); }
for (const file of files) {
  mkdirSync(dirname(join(out, file)), { recursive: true });
  copyFileSync(join(web, file), join(out, file));
}
// The stand-in backend can search the full list of the world's towns; that list is 7 MB and is not
// copied. Place search in a test run is answered by the website instead (see src/dev/standin.web.ts).
mkdirSync(join(out, 'api/data'), { recursive: true });
writeFileSync(join(out, 'api/data/places.generated.mjs'), '// A stand-in for the website\'s generated list of places, which is not copied here.\nexport default { rows: [], regions: [], timezones: [] };\n');

let commit = 'unknown';
try { commit = execFileSync('git', ['-C', web, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* not a git checkout */ }
writeFileSync(join(out, 'SOURCE.md'), `# Copied from the website\n\nThese files are copies, each at the path it has in the website's repository. Edit them there, then run \`npm run sync:shared\`.\n\nLast copied from website commit \`${commit}\`.\n\n${files.map((f) => `- \`${f}\``).join('\n')}\n`);
console.log(`Copied ${files.length} files from the website at ${commit}.`);
