import {mkdir, copyFile, rm, stat, readFile, writeFile} from 'node:fs/promises';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {walkPublic} from '../lib/public-tree.mjs';
import {writeAgentPages} from '../lib/agent-pages.mjs';
import {injectPageMeta} from '../lib/page-meta.mjs';
import {renderPortfolioFooter} from '../lib/portfolio-footer.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dest = resolve(root, 'dist');
await writeAgentPages(root);
await rm(dest, {recursive: true, force: true});
await mkdir(dest, {recursive: true});
const files = await walkPublic(root);
for (const rel of files) {
  const to = resolve(dest, rel);
  await mkdir(dirname(to), {recursive: true});
  await copyFile(resolve(root, rel), to);
  if (rel.endsWith('.html')) {
    const original = await readFile(to, 'utf8');
    const rendered = renderPortfolioFooter(original);
    if (rendered !== original) await writeFile(to, rendered);
    await injectPageMeta(to, rel);
  }
}
for (const name of ['index.html', 'services/index.html', 'about/index.html', 'learning/index.html', 'resources/index.html', 'tools/index.html', 'robots.txt', 'sitemap.xml', 'llms.txt']) await stat(resolve(dest, name));
console.log(`Built ${files.length} public files in ${dest}\nPreview: npm run preview -- --port 4174`);
