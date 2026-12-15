import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {resolve, relative, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {htmlToMarkdown} from '../lib/html-to-markdown.mjs';
import {negotiate} from '../lib/negotiate.mjs';
import manifest from '../lib/agent-manifest.mjs';

const args = process.argv.slice(2), flag = args.indexOf('--port'), port = Number(flag >= 0 ? args[flag + 1] : process.env.PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Choose a port between 1 and 65535.');
const project = fileURLToPath(new URL('../', import.meta.url)), root = args.includes('--dist') ? resolve(project, 'dist') : project;
const mime = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.pdf': 'application/pdf', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.ico': 'image/x-icon'};

async function publicFile(pathname) {
  const path = decodeURIComponent(pathname);
  const segments = path.split('/');
  if (segments.some(segment => (segment.startsWith('.') && segment !== '.well-known') || segment === 'node_modules' || segment === 'scripts')) return null;
  let file = resolve(root, `.${path}`);
  if (relative(root, file).startsWith(`..${sep}`) || relative(root, file) === '..') return null;
  const info = await stat(file);
  if (info.isDirectory()) file = resolve(file, 'index.html');
  return file;
}

const server = http.createServer(async (req, res) => {
  try {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, {Allow: 'GET, HEAD'});
    return res.end();
  }
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/_vercel/insights/script.js' || pathname === '/_vercel/speed-insights/script.js') {
    res.writeHead(200, {'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache'});
    return res.end(req.method === 'HEAD' ? undefined : '/* Served by Vercel on deploy. */');
  }
  if (pathname === '/api/analytics-config') {
    const rawKey = process.env.POSTHOG_KEY || process.env.POSTHOG_API_KEY || '';
    const rawHost = process.env.POSTHOG_HOST || '';
    const key = /^phx_/i.test(rawKey) ? '' : rawKey;
    const host = rawHost.startsWith('https://') ? rawHost : '';
    res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
    return res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ key, host }));
  }
  const accept = req.headers.accept || req.headers.Accept || '';
  const result = negotiate({method: req.method, pathname, accept, manifest});
  if (!result.pass) {
    let body = result.body;
    if (result.variant === 'html' || result.variant === 'markdown') {
      try {
        const file = await publicFile(pathname);
        if (file && file.endsWith('.html')) {
          const html = await readFile(file, 'utf8');
          body = result.variant === 'html' ? html : htmlToMarkdown(html, {pageUrl: result.canonical});
        }
      } catch { /* keep the built variant, or the markdown 404 */ }
    }
    res.writeHead(result.status, result.headers);
    return res.end(req.method === 'HEAD' ? undefined : body);
  }
  try {
    const file = await publicFile(pathname);
    if (!file) throw new Error('Missing');
    const data = await readFile(file);
    const headers = {'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', ...result.headers};
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    const headers = {'Content-Type': 'text/plain; charset=utf-8', ...result.headers};
    res.writeHead(404, headers);
    res.end(req.method === 'HEAD' ? undefined : 'Page not found');
  }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500, {'Content-Type': 'text/plain; charset=utf-8'});
    res.end('Server error');
  }
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. Open http://127.0.0.1:${port}/ or choose: npm run dev -- --port 4174` : error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => console.log(`Elevate Thrive ${args.includes('--dist') ? 'build preview' : 'local development'}: http://127.0.0.1:${port}/\nServing ${root}\nPress Ctrl+C to stop.`));
