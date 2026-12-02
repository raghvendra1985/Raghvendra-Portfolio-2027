import {next} from '@vercel/functions';
import {negotiate} from './lib/negotiate.mjs';
import manifest from './content/agent-pages.json' with {type: 'json'};

/**
 * Node.js routing middleware (Vercel `proxy.entrypoint`).
 * Both HTML and Markdown for negotiated pages are returned here, with
 * `Vary: Accept` and `s-maxage`, so the edge cache stores them separately.
 * Static files and the platform HTML 404 pass through unchanged apart from Vary.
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
