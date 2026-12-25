const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('homepage navbar uses the official Elevate Thrive lockup', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert.match(html, /aria-label="Raghvendra Singh — Elevate Thrive"/);
  assert.match(html, /class="hn-logo"/);
  assert.match(html, /class="logo-name"/);
  assert.match(html, /class="logo-blue"/);
  assert.match(html, /class="logo-diamond"/);
  assert.match(html, /class="logo-thrive"/);
  assert.match(html, /viewBox="0 0 130 32"/);
  assert.equal(html.includes('hn-name-lockup'), false);
  assert.match(html, /href="\/cv\.pdf"/);
});

test('navbar lockup keeps the official geometry and theme fills', () => {
  const svg = fs.readFileSync(path.join(__dirname, 'assets/logo-elevate-thrive-lockup.svg'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, 'direction-nav.css'), 'utf8');
  assert.match(svg, /viewBox="0 0 130 32"/);
  assert.match(svg, /M6\.85535 24\.9553/);
  assert.match(svg, /class="logo-name"/);
  assert.match(css, /--logo-name: #F5F5F7/);
  assert.match(css, /--logo-blue: #4B83FF/);
  assert.match(css, /--logo-thrive: #FFE100/);
  assert.match(css, /html\[data-theme="light"\]/);
  assert.match(css, /--logo-blue: #0022CB/);
  assert.match(css, /--logo-thrive: #9A6F00/);
  assert.match(css, /--logo-diamond: #D4A000/);
});
