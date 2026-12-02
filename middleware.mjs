import {next} from '@vercel/functions';
import {negotiate} from './lib/negotiate.mjs';
import manifest from './lib/agent-manifest.mjs';

/**
 * Node.js routing middleware for this static site.
 * Negotiated pages are answered here, with Vary: Accept and s-maxage, so the
 * edge cache can store the HTML and Markdown variants separately. Every other
 * request continues to the static file, including the platform HTML 404.
 */
export const config = {
  runtime: 'nodejs',
  matcher: ['/((?!api/|_vercel/|assets/).*)'],
};

export default function middleware(request) {
  const url = new URL(request.url);
  const result = negotiate({
    method: request.method,
    pathname: url.pathname,
    accept: request.headers.get('accept'),
    manifest,
  });
  if (result.pass) {
    if (result.headers && Object.keys(result.headers).length) return next({headers: result.headers});
    return next();
  }
  return new Response(request.method === 'HEAD' ? null : result.body, {
    status: result.status,
    headers: result.headers,
  });
}
