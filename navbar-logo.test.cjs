const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('homepage navbar uses the Elevate Thrive brand lockup', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert.match(html, /logo-elevate-thrive-nav-dark\.svg/);
  assert.match(html, /alt="Elevate Thrive — Raghvendra Singh"/);
  assert.equal(html.includes('hn-name-lockup'), false);
  assert.match(html, /href="\/cv\.pdf"/);
});

test('navbar lockup assets keep the brand mark and drop the old subline', () => {
  const dark = fs.readFileSync(path.join(__dirname, 'assets/logo-elevate-thrive-nav-dark.svg'), 'utf8');
  const light = fs.readFileSync(path.join(__dirname, 'assets/logo-elevate-thrive-nav-light.svg'), 'utf8');
  assert.match(dark, /fill="#3B82F6"/);
  assert.match(dark, /fill="#ffe100"/);
  assert.equal(dark.includes('#0022cb'), false);
  assert.match(light, /fill="#0022cb"/);
  assert.equal(dark.includes('#A9AEB8'), false);
  assert.equal(light.includes('#536173'), false);
  assert.match(light, /fill="#7a6200"/);
  assert.match(light, /fill="#ffe100"/);
});
