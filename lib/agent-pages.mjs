import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {walkPublic} from './public-tree.mjs';
import {htmlToMarkdown} from './html-to-markdown.mjs';
import {ORIGIN} from './negotiate.mjs';

/** Main pages that negotiate Markdown. Paths are the public URL, then the source file. */
export const negotiatedPages = [
  ['/', 'index.html'],
  ['/work/', 'work/index.html'],
  ['/services/', 'services/index.html'],
  ['/about/', 'about/index.html'],
  ['/learning/', 'learning/index.html'],
  ['/newsletter/', 'newsletter/index.html'],
  ['/resources/', 'resources/index.html'],
  ['/resources/access/', 'resources/access/index.html'],
  ['/tools/', 'tools/index.html'],
  ['/tools/ai-readiness-scorecard/', 'tools/ai-readiness-scorecard/index.html'],
  ['/tools/decision-evaluator/', 'tools/decision-evaluator/index.html'],
  ['/decision-evaluator/', 'decision-evaluator/index.html'],
  ['/decision-evaluator/decision-evaluator.html', 'decision-evaluator/decision-evaluator.html'],
  ['/decision-evaluator/feedback.html', 'decision-evaluator/feedback.html'],
  ['/decision-evaluator/privacy.html', 'decision-evaluator/privacy.html'],
  ['/decision-evaluator/ten-heuristic-evaluation.html', 'decision-evaluator/ten-heuristic-evaluation.html'],
  ['/privacy/', 'privacy/index.html'],
];

export function manifestPath(root) {
  return resolve(root, 'content/agent-pages.json');
}

export async function buildManifest(root) {
  const files = await walkPublic(root);
  const paths = files.map(file => `/${file}`);
  const aliases = {};
  const pages = {};
  for (const [route, rel] of negotiatedPages) {
    const html = await readFile(resolve(root, rel), 'utf8');
    const canonical = `${ORIGIN}${route}`;
    pages[route] = {html, markdown: htmlToMarkdown(html, {pageUrl: canonical}), canonical};
    const indexUrl = `/${rel}`;
    if (indexUrl !== route) aliases[indexUrl] = route;
    if (route.endsWith('/') && route !== '/') aliases[route.slice(0, -1)] = route;
  }
  return {pages, aliases, paths};
}

export async function writeAgentPages(root) {
  const manifest = await buildManifest(root);
  const file = manifestPath(root);
  await mkdir(dirname(file), {recursive: true});
  await writeFile(file, `${JSON.stringify(manifest)}\n`);
  return manifest;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const manifest = await writeAgentPages(root);
  console.log(`Wrote ${Object.keys(manifest.pages).length} negotiated pages and ${manifest.paths.length} public paths.`);
}
