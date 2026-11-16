import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Astro emits root-relative bundle URLs. Relative URLs also work when the
// built site is previewed directly under a local server's /dist directory.
export function relativeAssets() {
  let base = '/';
  return {
    name: 'relative-build-assets',
    hooks: {
      'astro:config:done': ({ config }) => { base = config.base.replace(/\/$/, ''); },
      'astro:build:done': async ({ dir }) => {
        const root = fileURLToPath(dir);
        const prefix = `${base}/_astro/`;
        async function visit(directory) {
          for (const entry of await readdir(directory, { withFileTypes: true })) {
            const path = `${directory}${sep}${entry.name}`;
            if (entry.isDirectory()) await visit(path);
            else if (entry.isFile() && entry.name.endsWith('.html')) {
              const html = await readFile(path, 'utf8');
              const parent = relative(dirname(path), root).split(sep).join('/') || '.';
              const updated = html.replaceAll(`"${prefix}`, `"${parent}/_astro/`);
              if (updated !== html) await writeFile(path, updated);
            }
          }
        }
        await visit(root);
      },
    },
  };
}
