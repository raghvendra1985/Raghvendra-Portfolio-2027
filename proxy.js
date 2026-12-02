import {next} from '@vercel/functions';
import {negotiate} from './lib/negotiate.mjs';
import manifest from './lib/agent-manifest.mjs';

/**
 * Routing Middleware for this static site. The entrypoint must be a .js file:
 * Vercel only registers `proxy.entrypoint` and the middleware.js convention
 * for `.js` or `.ts`. A `.mjs` file is ignored, so the CDN serves the static
 * HTML with no Vary header.
 * Negotiated pages are answered here with Vary: Accept and s-maxage. Every
 * other request continues to the static file, including the platform HTML 404.
 */
export const config = {
  runtime: 'nodejs',
  matcher: ['/((?!api/|_vercel/|assets/).*)'],
};

export default function proxy(request) {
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
