/**
 * Content negotiation for Accept: text/markdown (acceptmarkdown.com).
 * q-values follow the recipe at https://acceptmarkdown.com/recipes/nextjs
 * (RFC 9110): specific types beat wildcards, then higher q, then client order.
 * A missing Accept header, and a typical browser Accept, prefer HTML.
 */

export const ORIGIN = 'https://www.raghvendrasingh.com';
export const MARKDOWN_TYPE = 'text/markdown; charset=utf-8';
export const HTML_TYPE = 'text/html; charset=utf-8';
/** s-maxage is what makes the Vercel edge cache store variants; Vary splits them. */
export const PAGE_CACHE = 'public, max-age=0, must-revalidate, s-maxage=3600, stale-while-revalidate=86400';
export const CDN_CACHE = 'public, s-maxage=3600, stale-while-revalidate=86400';

const PRODUCES = ['text/html', 'text/markdown'];
const STATIC_EXT = /\.(?:css|js|mjs|cjs|png|jpe?g|gif|webp|avif|svg|ico|ttf|woff2|pdf|json|xml|txt|map|webmanifest|mp3|mp4|wasm)$/i;

/**
 * Path the edge middleware should rewrite to before the static filesystem
 * check. Null means the request must continue to the static file (HTML,
 * plain-text keys, assets).
 */
export function markdownApiPath(pathname, accept) {
  const path = normalizePath(pathname);
  if (!path || STATIC_EXT.test(path)) return null;
  if (path === '/api' || path.startsWith('/api/') || path.startsWith('/_vercel/') || path.startsWith('/assets/')) return null;
  if (preferredType(accept) !== 'text/markdown') return null;
  // Only api/markdown.js is a function. /api/markdown/<slug> is not, and Vercel
  // replaces that miss with the platform NOT_FOUND page.
  const query = new URLSearchParams();
  query.set('path', path);
  return `/api/markdown?${query.toString()}`;
}

function parseAccept(header) {
  return header.split(',').map(raw => {
    const parts = raw.trim().split(';').map(part => part.trim()).filter(Boolean);
    const type = (parts[0] || '').toLowerCase();
    let q = 1;
    for (const param of parts.slice(1)) {
      const [name, value] = param.split('=').map(part => part.trim());
      if (name === 'q') {
        const parsed = Number(value);
        if (!Number.isNaN(parsed)) q = Math.max(0, Math.min(1, parsed));
      }
    }
    const specificity = type === '*/*' ? 0 : type.endsWith('/*') ? 1 : 2;
    return {type, q, specificity};
  }).filter(entry => entry.type);
}

function matches(entry, candidate) {
  if (entry.type === '*/*') return true;
  if (entry.type.endsWith('/*')) return candidate.startsWith(entry.type.slice(0, -1));
  return entry.type === candidate;
}

/** @returns {'text/html'|'text/markdown'|null} null when the client accepts neither. */
export function preferredType(header) {
  if (!header || !header.trim()) return 'text/html';
  const entries = parseAccept(header);
  if (entries.length === 0) return 'text/html';
  let bestType = null;
  let bestQ = -1;
  let bestSpecificity = -1;
  let bestPosition = Infinity;
  for (const candidate of PRODUCES) {
    let matched = null;
    let matchedPosition = Infinity;
    for (let index = 0; index < entries.length; index++) {
      const entry = entries[index];
      if (!matches(entry, candidate)) continue;
      if (matched === null || entry.specificity > matched.specificity || (entry.specificity === matched.specificity && index < matchedPosition)) {
        matched = entry;
        matchedPosition = index;
      }
    }
    if (matched === null || matched.q <= 0) continue;
    if (matched.q > bestQ || (matched.q === bestQ && matched.specificity > bestSpecificity) || (matched.q === bestQ && matched.specificity === bestSpecificity && matchedPosition < bestPosition)) {
      bestQ = matched.q;
      bestSpecificity = matched.specificity;
      bestPosition = matchedPosition;
      bestType = candidate;
    }
  }
  return bestType;
}

export function normalizePath(pathname) {
  if (typeof pathname !== 'string' || pathname.includes('\\') || pathname.includes('\0')) return null;
  let path;
  try { path = decodeURIComponent(pathname.split('?')[0]); }
  catch { return null; }
  if (!path.startsWith('/')) path = `/${path}`;
  path = path.replace(/\/{2,}/g, '/');
  if (path.split('/').includes('..')) return null;
  return path;
}

export function markdownNotFound(pathname) {
  const where = pathname && pathname !== '/' ? `\`${pathname}\`` : 'this address';
  return `# Page not found

Nothing on this site is published at ${where}. The page was not found.

- [Homepage](${ORIGIN}/)
- [Agent instructions](${ORIGIN}/llms.txt)
- [Sitemap](${ORIGIN}/sitemap.xml)
`;
}

function pageFor(pathname, manifest) {
  if (manifest.pages[pathname]) return manifest.pages[pathname];
  const alias = manifest.aliases[pathname];
  if (alias && manifest.pages[alias]) return manifest.pages[alias];
  if (pathname !== '/' && pathname.endsWith('/')) {
    const bare = pathname.slice(0, -1);
    if (manifest.pages[bare]) return manifest.pages[bare];
    if (manifest.aliases[bare] && manifest.pages[manifest.aliases[bare]]) return manifest.pages[manifest.aliases[bare]];
  } else if (pathname !== '/') {
    const slashed = `${pathname}/`;
    if (manifest.pages[slashed]) return manifest.pages[slashed];
    if (manifest.aliases[slashed] && manifest.pages[manifest.aliases[slashed]]) return manifest.pages[manifest.aliases[slashed]];
  }
  return null;
}

function pathExists(pathname, manifest) {
  if (pageFor(pathname, manifest)) return true;
  const paths = new Set(manifest.paths);
  if (paths.has(pathname)) return true;
  if (pathname.endsWith('/')) {
    if (paths.has(`${pathname}index.html`)) return true;
    if (pathname !== '/' && paths.has(pathname.slice(0, -1))) return true;
  } else if (paths.has(`${pathname}/index.html`) || paths.has(`${pathname}/`)) return true;
  return false;
}

function variantHeaders(contentType, canonical, cacheControl, {cors = false} = {}) {
  const headers = {
    'Content-Type': contentType,
    'Vary': 'Accept',
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  };
  if (cors) headers['Access-Control-Allow-Origin'] = '*';
  if (cacheControl.includes('s-maxage')) {
    headers['CDN-Cache-Control'] = CDN_CACHE;
    headers['Vercel-CDN-Cache-Control'] = CDN_CACHE;
  } else {
    headers['CDN-Cache-Control'] = 'no-store';
    headers['Vercel-CDN-Cache-Control'] = 'no-store';
  }
  if (canonical) headers.Link = `<${canonical}>; rel="canonical"`;
  return headers;
}

/**
 * @returns {{pass:true, headers:Record<string,string>} | {pass:false, status:number, headers:Record<string,string>, body:string, variant:'html'|'markdown', canonical?:string}}
 */
export function negotiate({method = 'GET', pathname, accept, manifest}) {
  if (!['GET', 'HEAD'].includes(method)) return {pass: true, headers: {}};
  const path = normalizePath(pathname);
  const wantsMarkdownEarly = preferredType(accept) === 'text/markdown';
  if (!path) {
    if (!wantsMarkdownEarly) return {pass: true, headers: {'Vary': 'Accept'}};
    return {
      pass: false,
      status: 404,
      variant: 'markdown',
      headers: variantHeaders(MARKDOWN_TYPE, null, 'private, no-store', {cors: true}),
      body: markdownNotFound('/'),
    };
  }
  if (STATIC_EXT.test(path)) return {pass: true, headers: {}};
  const chosen = preferredType(accept);
  const wantsMarkdown = chosen === 'text/markdown';
  const page = pageFor(path, manifest);
  if (page) {
    if (wantsMarkdown) {
      return {
        pass: false,
        status: 200,
        variant: 'markdown',
        canonical: page.canonical,
        headers: variantHeaders(MARKDOWN_TYPE, page.canonical, PAGE_CACHE, {cors: true}),
        body: page.markdown,
      };
    }
    return {
      pass: false,
      status: 200,
      variant: 'html',
      canonical: page.canonical,
      headers: variantHeaders(HTML_TYPE, page.canonical, PAGE_CACHE),
      body: page.html,
    };
  }
  if (!pathExists(path, manifest) && wantsMarkdown) {
    return {
      pass: false,
      status: 404,
      variant: 'markdown',
      headers: variantHeaders(MARKDOWN_TYPE, null, 'private, no-store', {cors: true}),
      body: markdownNotFound(path),
    };
  }
  return {pass: true, headers: {'Vary': 'Accept'}};
}
