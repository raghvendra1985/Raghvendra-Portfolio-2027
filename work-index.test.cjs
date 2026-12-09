const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const api = require('./work/work-index.js');

const root = __dirname;

test('gallery is a third view and never the fallback', () => {
  assert.equal(api.resolveView(null, true), 'grid');
  assert.equal(api.resolveView('grid', true), 'grid');
  assert.equal(api.resolveView('list', true), 'list');
  assert.equal(api.resolveView('gallery', true), 'gallery');
  assert.equal(api.resolveView('gallery', false), 'grid');
  assert.equal(api.resolveView('other', true), 'grid');
});

test('gallery and preview do not loop', () => {
  assert.equal(api.stepIndex(0, -1, 5), 0);
  assert.equal(api.stepIndex(4, 1, 5), 4);
  assert.equal(api.stepIndex(2, 1, 5), 3);
  assert.equal(api.stepIndex(0, -1, 17), 0);
  assert.equal(api.stepIndex(16, 1, 17), 16);
});

test('preview counter uses the list you can page through', () => {
  assert.equal(api.formatCount(2, 17), '03 / 17');
  assert.equal(api.formatCount(0, 17), '01 / 17');
  assert.equal(api.formatCount(16, 17), '17 / 17');
});

test('curated labels map onto existing work cards and stay off other pages', () => {
  const work = fs.readFileSync(path.join(root, 'work/index.html'), 'utf8');
  const services = fs.readFileSync(path.join(root, 'services/index.html'), 'utf8');
  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(work, /data-view="gallery"/);
  assert.equal((work.match(/class="wi-card"/g) || []).length, 18);
  assert.doesNotMatch(services, /data-view="gallery"/);
  assert.doesNotMatch(home, /data-view="gallery"/);
  assert.deepEqual(api.CURATED.map(item => item.label), [
    'NYE design org',
    'Freight quoting',
    'LinkedIn studio',
    'Bolo Buddy',
    'Growing With Kid'
  ]);
  api.CURATED.forEach(item => {
    assert.match(work, new RegExp('href="' + item.href + '"'));
    assert.equal(api.caseIndexByHref(api.CURATED, item.href) >= 0, true);
  });
});

test('new work UI keeps studio type, tokens, cursor, and reduced motion', () => {
  const css = fs.readFileSync(path.join(root, 'work/work-index.css'), 'utf8');
  const js = fs.readFileSync(path.join(root, 'work/work-index.js'), 'utf8');
  const bundle = css + '\n' + js;
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /#motion-toggle\[aria-pressed="true"\]/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /min-width:\s*44px/);
  assert.match(css, /border-radius:\s*14px/);
  assert.match(css, /#536173/);
  assert.match(css, /#A9AEB8/);
  assert.match(css, /#0022cb/);
  assert.match(css, /#0a1a33/);
  assert.doesNotMatch(bundle, /cursor:\s*none/);
  assert.doesNotMatch(bundle, /Fragment Mono/);
  assert.doesNotMatch(bundle, /#0000ee/i);
  assert.doesNotMatch(bundle, /#ecebe7/i);
  assert.match(js, /main\.work-index/);
});
