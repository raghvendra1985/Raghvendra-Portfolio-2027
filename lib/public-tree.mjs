import {readdir} from 'node:fs/promises';
import {relative, resolve, extname, sep} from 'node:path';

/** Names the static build does not publish. Routing Middleware stays off the CDN. */
export const excludedNames = new Set([
  'dist', 'node_modules', 'scripts', 'api', 'lib', 'content', '.git', '.agents', '.codex', 'qa',
  'figma-capture.html', 'verify.cjs', 'package.json', 'package-lock.json', 'enquiry.env.example',
  'proxy.js', 'middleware.js', 'middleware.mjs', 'supabase', '.data',
]);

export const paidDownloadSlugs = new Set([
  'ai-workflow-starter-kit', 'design-process-workshop', 'concept-design-workshop',
  'design-elective-workshop', 'ux-ui-design-workshop', 'game-design-workshop', 'data-visualisation-workshop',
]);

/**
 * Public files, relative to the project root, using `/` separators.
 * Same skip rules as the static build.
 */
export async function walkPublic(root) {
  const files = [];
  async function walk(dir, top) {
    for (const entry of await readdir(dir, {withFileTypes: true})) {
      if (dir.endsWith(`${sep}downloads`) && paidDownloadSlugs.has(entry.name.replace(/\.[^.]+$/, ''))) continue;
      if (top && entry.isDirectory() && entry.name === 'privacy') continue;
      if (excludedNames.has(entry.name) || entry.name.endsWith('.test.cjs') || (top && extname(entry.name) === '.md')) continue;
      if (entry.name.startsWith('.') && entry.name !== '.well-known') continue;
      if (entry.name === 'vercel.json' || entry.name === 'review-config.json' || entry.name.includes('_backup')) continue;
      const from = resolve(dir, entry.name);
      if (entry.isDirectory()) await walk(from, false);
      else if (entry.isFile()) files.push(relative(root, from).split(sep).join('/'));
    }
  }
  await walk(root, true);
  files.sort();
  return files;
}
