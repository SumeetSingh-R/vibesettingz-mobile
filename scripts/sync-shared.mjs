// Copies the few files the app shares with the website out of the website's repository into
// src/shared. The website is where they are edited; the copies here are never changed by hand.
//
//   node scripts/sync-shared.mjs ../path/to/website-repo
//
// Run it after pulling the website's latest code whenever one of these files changed there.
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

// [from (in the website's repository), to (under src/shared)]
const files = [
  ['config/public.mjs', 'public.mjs'],        // database address and its publishable key
  ['config/languages.mjs', 'languages.mjs'],  // the 17 languages
  ['web/src/lib/wheel.js', 'wheel.js'],       // where chart symbols go so they never overlap
  ...readdirSync(join(web, 'i18n/seed')).filter((f) => f.endsWith('.mjs')).map((f) => [`i18n/seed/${f}`, `seed/${f}`]),
];
for (const [from, to] of files) {
  mkdirSync(dirname(join(out, to)), { recursive: true });
  copyFileSync(join(web, from), join(out, to));
}
let commit = 'unknown';
try { commit = execFileSync('git', ['-C', web, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* not a git checkout */ }
writeFileSync(join(out, 'SOURCE.md'), `# Copied from the website\n\nThese files are copies. Edit them in the website's repository, then run \`npm run sync:shared\`.\n\nLast copied from website commit \`${commit}\`.\n\n${files.map(([from, to]) => `- \`${to}\` from \`${from}\``).join('\n')}\n`);
console.log(`Copied ${files.length} files from the website at ${commit}.`);
