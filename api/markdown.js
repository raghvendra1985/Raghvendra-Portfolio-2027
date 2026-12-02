/* Markdown body for a path the edge middleware rewrote here before the
   static filesystem check. Same Node function style as enquiry.js. */
const {pathToFileURL} = require('node:url');
const {join} = require('node:path');

function requestPath(url) {
  const raw = String(url || '/');
  const split = raw.indexOf('?');
  const pathname = split === -1 ? raw : raw.slice(0, split);
  const explicit = new URLSearchParams(split === -1 ? '' : raw.slice(split + 1)).get('path');
  if (explicit) return explicit.startsWith('/') ? explicit : `/${explicit}`;
  if (pathname === '/api/markdown' || pathname === '/api/markdown/') return '/';
  const prefix = '/api/markdown/';
  if (pathname.startsWith(prefix)) return `/${pathname.slice(prefix.length)}`;
  return pathname.startsWith('/api/markdown') ? (pathname.slice('/api/markdown'.length) || '/') : pathname;
}

module.exports = async function markdown(req, res) {
  if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.end();
    return;
  }
  const root = join(__dirname, '..');
  const {negotiate} = await import(pathToFileURL(join(root, 'lib/negotiate.mjs')).href);
  const manifest = (await import(pathToFileURL(join(root, 'lib/agent-manifest.mjs')).href)).default;
  const result = negotiate({
    method: req.method || 'GET',
    pathname: requestPath(req.url),
    accept: req.headers.accept || req.headers.Accept || '',
    manifest,
  });
  const headers = {
    ...(result.pass ? {'Content-Type': 'text/html; charset=utf-8', 'Vary': 'Accept'} : result.headers),
    'Cache-Control': 'private, no-store',
    'CDN-Cache-Control': 'no-store',
    'Vercel-CDN-Cache-Control': 'no-store',
  };
  let status = result.pass ? 404 : result.status;
  let body = result.pass ? '' : result.body;
  if (result.pass) {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const pathname = requestPath(req.url);
    if (host && pathname !== '/api/markdown') {
      const upstream = await fetch(`${proto}://${host}${pathname}`, {headers: {accept: 'text/html'}, redirect: 'manual'});
      status = upstream.status;
      const type = upstream.headers.get('content-type');
      if (type) headers['Content-Type'] = type;
      body = Buffer.from(await upstream.arrayBuffer());
    }
  }
  res.statusCode = status;
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(req.method === 'HEAD' ? undefined : body);
};

module.exports.requestPath = requestPath;
