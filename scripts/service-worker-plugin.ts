import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { learningGuides } from '../lib/learning-guides';

/** The part of a webpack compiler that is used here. */
interface Compiler {
  hooks: {
    done: {
      tap(
        name: string,
        done: (stats: { hasErrors(): boolean; compilation: { getAssets(): readonly { name: string }[] } }) => void,
      ): void;
    };
  };
}

const filesIn = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));

/** Addresses of all pages, read from the folders of app/. */
function pages(root: string): string[] {
  return filesIn(path.join(root, 'app'))
    .filter((file) => /(^|\/)page\.tsx$/.test(file))
    .map((file) => `/${file.replace(/\/?page\.tsx$/, '').replace(/\([^)]*\)\/?/g, '')}`)
    .flatMap((page) =>
      page.includes('[slug]') ? learningGuides.map(({ slug }) => page.replace('[slug]', slug)) : [page],
    );
}

/**
 * Writes public/sw.js, which makes the website open without a connection.
 *
 * It has to happen inside `next build`: Vercel takes the exported files from there, and what
 * is added to out/ later never reaches the site. Next.js copies public/ after compiling.
 */
export class ServiceWorkerPlugin {
  constructor(
    private root: string,
    private buildId: string,
  ) {}

  apply(compiler: Compiler) {
    const target = path.join(this.root, 'public', 'sw.js');
    // The desktop and Android apps carry their files inside, and a cache next to them would
    // keep showing the old version after an update
    rmSync(target, { force: true });
    if (process.env.TAURI_ENV_PLATFORM) return;

    compiler.hooks.done.tap('ServiceWorkerPlugin', (stats) => {
      if (stats.hasErrors()) return;
      const built = stats.compilation
        .getAssets()
        .map(({ name }) => name)
        .filter((name) => /^static\/(chunks|css|media)\/.*\.(js|css|woff2|webp)$/.test(name))
        .map((name) => `/_next/${name}`);
      // Pictures for link previews are not shown on the site
      const fixed = filesIn(path.join(this.root, 'public'))
        .filter((file) => /\.(woff2|svg|png|webp|jpg|glb)$/.test(file) && !file.startsWith('images/og'))
        .map((file) => `/${file}`);
      const files = [...pages(this.root), ...built, ...fixed].map((file) => encodeURI(file)).sort();
      const code = readFileSync(path.join(this.root, 'scripts', 'service-worker.js'), 'utf8');
      writeFileSync(
        target,
        `const VERSION = ${JSON.stringify(this.buildId)};\nconst FILES = ${JSON.stringify(files)};\n${code}`,
      );
    });
  }
}
