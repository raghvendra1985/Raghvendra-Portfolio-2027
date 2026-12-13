import {readFile, writeFile} from 'node:fs/promises';

const ORIGIN = 'https://www.raghvendrasingh.com';
const DEFAULT_IMAGE = `${ORIGIN}/assets/og-home.png`;

export function publicPath(rel) {
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

function decode(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&#x27;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function strip(html) {
  return decode(html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' '));
}

function field(html, pattern) {
  const match = html.match(pattern);
  return match ? decode(match[1]) : '';
}

function clip(text, max = 158) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > 80 ? cut.slice(0, space) : cut).replace(/[.,;:]+$/, '')}.`;
}

function descriptionFrom(html) {
  const existing = field(html, /<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)
    || field(html, /<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i);
  if (existing) return existing;
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const scope = main ? main[1] : html;
  const paragraphs = [...scope.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map(match => strip(match[1]))
    .filter(text => text.length > 40);
  const heading = strip((scope.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [, ''])[1]);
  const source = paragraphs[0] || heading;
  return source ? clip(source) : '';
}

function absolutize(url) {
  if (!url) return DEFAULT_IMAGE;
  if (url.startsWith('https://') || url.startsWith('http://')) return url;
  if (url.startsWith('//')) return `https:${url}`;
  if (url.startsWith('/')) return `${ORIGIN}${url}`;
  return `${ORIGIN}/${url}`;
}

function imageFrom(html) {
  const existing = field(html, /<meta[^>]+property=["']og:image["'][^>]*content=["']([^"']+)["']/i)
    || field(html, /<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
  if (existing) return absolutize(existing);
  const sources = [...html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(match => match[1]);
  const pick = sources.find(src => /\/assets\/(?:work|covers|og-)/.test(src) && !/logo-|favicon|icon-/i.test(src))
    || sources.find(src => src.startsWith('/') && !/logo-|favicon|icon-/i.test(src));
  return absolutize(pick);
}

function titleOf(html) {
  return field(html, /<title>([\s\S]*?)<\/title>/i) || 'Raghvendra Singh';
}

function escapeAttr(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export function addMissingMeta(html, rel) {
  if (!/<head\b/i.test(html) || /<meta[^>]+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) return html;
  const canonical = `${ORIGIN}${publicPath(rel)}`;
  const description = descriptionFrom(html);
  const title = titleOf(html);
  const image = imageFrom(html);
  const article = publicPath(rel).startsWith('/work/') && publicPath(rel) !== '/work/';
  const tags = [];
  if (!/name=["']description["']/i.test(html) && description) tags.push(`<meta name="description" content="${escapeAttr(description)}">`);
  if (!/rel=["']canonical["']/i.test(html)) tags.push(`<link rel="canonical" href="${canonical}">`);
  if (!/property=["']og:title["']/i.test(html)) tags.push(`<meta property="og:title" content="${escapeAttr(title)}">`);
  if (!/property=["']og:description["']/i.test(html) && description) tags.push(`<meta property="og:description" content="${escapeAttr(description)}">`);
  if (!/property=["']og:url["']/i.test(html)) tags.push(`<meta property="og:url" content="${canonical}">`);
  if (!/property=["']og:type["']/i.test(html)) tags.push(`<meta property="og:type" content="${article ? 'article' : 'website'}">`);
  if (!/property=["']og:image["']/i.test(html)) tags.push(`<meta property="og:image" content="${escapeAttr(image)}">`);
  if (!/name=["']twitter:card["']/i.test(html)) tags.push(`<meta name="twitter:card" content="summary_large_image">`);
  if (!/name=["']twitter:title["']/i.test(html)) tags.push(`<meta name="twitter:title" content="${escapeAttr(title)}">`);
  if (!/name=["']twitter:description["']/i.test(html) && description) tags.push(`<meta name="twitter:description" content="${escapeAttr(description)}">`);
  if (!/name=["']twitter:image["']/i.test(html)) tags.push(`<meta name="twitter:image" content="${escapeAttr(image)}">`);
  if (!tags.length) return html;
  return html.replace(/<\/head>/i, `${tags.join('')}</head>`);
}

export async function injectPageMeta(file, rel) {
  const html = await readFile(file, 'utf8');
  const next = addMissingMeta(html, rel);
  if (next !== html) await writeFile(file, next);
}
