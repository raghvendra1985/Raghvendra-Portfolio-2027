const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const origin = 'https://www.raghvendrasingh.com';

function headOf(html) {
  const at = html.search(/<body/i);
  return at === -1 ? html : html.slice(0, at);
}

function decode(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function attr(html, pattern) {
  const match = html.match(pattern);
  return match ? decode(match[1]) : '';
}

function routeOf(rel) {
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

function redirected(rel) {
  const route = routeOf(rel);
  const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  return (config.redirects || []).some(rule => rule.source === route || rule.source === `${route}index.html`);
}

test('every indexable HTML page has a description, a canonical link, and an og:image', async () => {
  const {walkPublic} = await import('./lib/public-tree.mjs');
  const files = (await walkPublic(root)).filter(rel => rel.endsWith('.html'));
  const indexable = [];
  for (const rel of files) {
    if (redirected(rel)) continue;
    const html = fs.readFileSync(path.join(root, rel), 'utf8');
    const head = headOf(html);
    if (/name=["']robots["'][^>]*noindex|noindex[^>]*name=["']robots["']/i.test(head)) continue;
    indexable.push(rel);
  }
  assert.ok(indexable.length >= 45, `expected the public pages, found ${indexable.length}`);
  const seen = new Map();
  for (const rel of indexable) {
    const html = fs.readFileSync(path.join(root, rel), 'utf8');
    const head = headOf(html);
    const description = attr(head, /name=["']description["'][^>]*content=["']([\s\S]*?)["']/i);
    const canonical = attr(head, /rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
    const image = attr(head, /property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
    const card = attr(head, /name=["']twitter:card["'][^>]*content=["']([^"']+)["']/i);
    assert.ok(description, `${rel} description`);
    assert.ok(description.length <= 160, `${rel} description is ${description.length} characters`);
    assert.equal(canonical, `${origin}${routeOf(rel)}`, rel);
    assert.equal(image.startsWith(`${origin}/`), true, `${rel} og:image`);
    assert.equal(card, 'summary_large_image', rel);
    assert.match(head, /property=["']og:title["']/);
    assert.match(head, /property=["']og:description["']/);
    assert.match(head, /property=["']og:url["']/);
    assert.match(head, /property=["']og:type["']/);
    if (!rel.includes('_backup')) {
      assert.equal(seen.has(description), false, `${rel} repeats ${seen.get(description)}`);
      seen.set(description, rel);
    }
    const local = image.slice(origin.length);
    assert.equal(fs.existsSync(path.join(root, local)), true, local);
  }
});
