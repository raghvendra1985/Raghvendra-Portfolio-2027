import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {resolve, relative, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {htmlToMarkdown} from '../lib/html-to-markdown.mjs';
import {negotiate} from '../lib/negotiate.mjs';
import manifest from '../lib/agent-manifest.mjs';

const require = createRequire(import.meta.url);
const args = process.argv.slice(2), flag = args.indexOf('--port'), port = Number(flag >= 0 ? args[flag + 1] : process.env.PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Choose a port between 1 and 65535.');
const project = fileURLToPath(new URL('../', import.meta.url)), root = args.includes('--dist') ? resolve(project, 'dist') : project;
const mime = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.pdf': 'application/pdf', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime'};

async function loadEnvFile() {
  try {
    const raw = await readFile(resolve(project, '.env'), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!(key in process.env)) process.env[key] = value;
    }
  } catch { /* optional local file */ }
}

await loadEnvFile();
if (!process.env.TEACHING_ADMIN_TOKEN && !process.env.VERCEL) {
  process.env.TEACHING_ADMIN_TOKEN = 'local-preview-teaching-admin';
  console.log('Teaching admin local preview token: local-preview-teaching-admin');
}

function rewritePath(pathname) {
  if (pathname === '/teaching') return '/teaching/';
  if (pathname === '/teaching/feedback') return '/teaching/feedback/';
  if (pathname === '/admin/teaching-feedback') return '/admin/teaching-feedback/';
  if (/^\/teaching\/feedback\/[a-z0-9-]+\/?$/.test(pathname)) return '/teaching/feedback/';
  return pathname;
}

async function publicFile(pathname) {
  const path = decodeURIComponent(rewritePath(pathname));
  const segments = path.split('/');
  if (segments.some(segment => (segment.startsWith('.') && segment !== '.well-known') || segment === 'node_modules' || segment === 'scripts')) return null;
  let file = resolve(root, `.${path}`);
  if (relative(root, file).startsWith(`..${sep}`) || relative(root, file) === '..') return null;
  const info = await stat(file);
  if (info.isDirectory()) file = resolve(file, 'index.html');
  return file;
}

async function readRaw(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks);
}

function wrapRes(res) {
  res.status = code => { res.statusCode = code; return res; };
  res.json = body => {
    if (!res.headersSent) res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body));
  };
  res.send = body => res.end(body);
  return res;
}

async function handleApi(req, res, pathname) {
  const name = pathname.replace(/^\/api\//, '').replace(/\/$/, '');
  if (!/^[a-z0-9-]+$/.test(name)) return false;
  const file = resolve(project, 'api', `${name}.js`);
  try { await stat(file); } catch { return false; }
  const handler = require(file);
  const raw = await readRaw(req);
  req.rawBody = raw;
  const type = String(req.headers['content-type'] || '');
  if (raw.length && type.includes('application/json')) {
    try { req.body = JSON.parse(raw.toString('utf8')); } catch { req.body = {}; }
  } else if (raw.length && !type.includes('multipart/form-data')) {
    req.body = raw.toString('utf8');
  }
  req.query = Object.fromEntries(new URL(req.url, 'http://localhost').searchParams.entries());
  await handler(req, wrapRes(res));
  return true;
}

const server = http.createServer(async (req, res) => {
  try {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname.startsWith('/api/')) {
    const handled = await handleApi(req, res, pathname);
    if (handled) return;
  }
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, {Allow: 'GET, HEAD'});
    return res.end();
  }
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
