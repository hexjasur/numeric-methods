#!/usr/bin/env bun
/**
 * Writes out/sw.js, which makes the website open without a connection. Runs after `next build`.
 *
 * The desktop and Android apps carry their files inside, and a cache next to them would keep
 * showing the old version after an update. So nothing is written when Tauri runs the build.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(import.meta.dir, '..', 'out');

if (process.env.TAURI_ENV_PLATFORM) {
  console.log('Service worker: not needed in the Tauri app, skipped');
  process.exit(0);
}

const files = readdirSync(OUT, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.relative(OUT, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
  // Without .txt Next.js opens the whole page instead; pictures for link previews are not shown on the site
  .filter((file) => /\.(html|js|css|woff2|svg|png|webp|jpg|ico|webmanifest)$/.test(file))
  .filter((file) => !/^(404|_not-found)|^images\/og|^sw\.js$/.test(file))
  .sort();

const hash = new Bun.CryptoHasher('sha256');
for (const file of files) hash.update(file).update(readFileSync(path.join(OUT, file)));

/** index.html is served at / and about.html at /about. */
const address = (file: string) => encodeURI(`/${file.replace(/(^index)?\.html$/, '')}`);

const code = readFileSync(path.join(import.meta.dir, 'service-worker.js'), 'utf8');
writeFileSync(
  path.join(OUT, 'sw.js'),
  `const VERSION = '${hash.digest('hex').slice(0, 12)}';\nconst FILES = ${JSON.stringify(files.map(address))};\n${code}`,
);
console.log(`Service worker: ${files.length} files work offline`);
