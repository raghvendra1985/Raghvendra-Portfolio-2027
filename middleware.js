import {next, rewrite} from '@vercel/functions';
import {markdownApiPath} from './lib/negotiate.mjs';

/**
 * Runs before the static filesystem. vercel.json rewrites run after that
 * check, so index.html was winning over Accept: text/markdown and missing
 * paths never reached /api/markdown. This file is middleware.js on the Edge
 * runtime: the Node attempt bundled the page manifest through proxy.entrypoint
 * and failed the build; this rewrite does not.
 */
export const config = {
  runtime: 'edge',
  matcher: ['/((?!api/|_vercel/|assets/).*)'],
};

export default function middleware(request) {
  const url = new URL(request.url);
  const destination = markdownApiPath(url.pathname, request.headers.get('accept'));
  if (!destination) return next();
  url.pathname = destination;
  return rewrite(url);
}
