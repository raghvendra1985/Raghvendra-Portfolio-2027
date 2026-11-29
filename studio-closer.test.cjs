const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('path');
const api = require('./studio-closer.js');

test('footer columns keep every existing destination', () => {
  const links = [
    { href: '/', text: 'Home' },
    { href: '/work/', text: 'Work' },
    { href: '/resources/', text: 'Resources' },
    { href: '/tools/', text: 'Tools' },
    { href: '/about/', text: 'About' },
    { href: '/learning/', text: 'Learning' },
    { href: '/services/', text: 'Services' },
    { href: '/newsletter/', text: 'Newsletter' }
  ];
  const grouped = api.groupFooterLinks(links);
  const flat = grouped.site.concat(grouped.learn, grouped.newsletter);
  assert.deepEqual(flat.map(link => link.href).sort(), links.map(link => link.href).sort());
  assert.deepEqual(grouped.newsletter.map(link => link.href), ['/newsletter/']);
  assert.equal(grouped.learn.some(link => link.text === 'Resources'), true);
  assert.equal(grouped.site.some(link => link.href === '/services/'), true);
});

test('case facts lead with role, scope, and outcome when those fields exist', () => {
  assert.deepEqual(
    api.orderFacts(['Role', 'Scope', 'Decision', 'Outcome', 'Collaborators', 'Product']),
    ['Role', 'Scope', 'Outcome', 'Decision', 'Collaborators', 'Product']
  );
  assert.deepEqual(api.orderFacts(['Role', 'Timeline', 'Engagement']), ['Role', 'Timeline', 'Engagement']);
});

test('reduced motion and the Reduce motion control both disable reveals', () => {
  assert.equal(api.motionDisabled(true, false), true);
  assert.equal(api.motionDisabled(false, true), true);
  assert.equal(api.motionDisabled(false, 'true'), true);
  assert.equal(api.motionDisabled(false, false), false);
  const css = fs.readFileSync(path.join(__dirname, 'studio-closer.css'), 'utf8');
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /#motion-toggle\[aria-pressed="true"\]/);
  assert.match(css, /translateY\(24px\)/);
  assert.doesNotMatch(css, /SF Pro|Big Shoulders|Inter Tight|Nunito|Fragment Mono|Google Sans|Abel/);
});

test('footer subscribe reuses the Beehiiv field names', () => {
  const body = api.subscribePayload({ email: 'ada@example.com', name: 'Ada', interest: 'Practice', source: 'direct' });
  assert.deepEqual(Object.keys(body).sort(), ['email', 'interest', 'name', 'source']);
  assert.equal(body.email, 'ada@example.com');
  assert.equal(body.interest, 'Practice');
});

test('Decision Evaluator pages are not linked to the closer', () => {
  function walk(dir, acc) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'assets') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, acc);
      else if (entry.name.endsWith('.html') && full.includes('decision-evaluator')) acc.push(full);
    }
    return acc;
  }
  const pages = walk(__dirname, []);
  assert.ok(pages.length >= 1);
  for (const file of pages) {
    const html = fs.readFileSync(file, 'utf8');
    assert.equal(html.includes('studio-closer'), false, file);
  }
});
