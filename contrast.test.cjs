const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('path');

function lin(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function contrast(a, b) {
  const L = hex => {
    const n = parseInt(hex.slice(1), 16);
    return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  };
  const [hi, lo] = [L(a), L(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('dark palette text clears WCAG and the footer logo is not a white slab', () => {
  assert.ok(contrast('#A9AEB8', '#111214') >= 4.5);
  assert.ok(contrast('#F5F5F7', '#111214') >= 4.5);
  assert.ok(contrast('#111214', '#ffe100') >= 4.5);
  assert.ok(contrast('#ffe100', '#111214') >= 3);
  assert.ok(contrast('#ffe100', '#111214') >= 4.5);
  assert.ok(contrast('#d2d3d8', '#111214') >= 4.5);
  assert.ok(contrast('#111214', '#f3f4f6') >= 4.5);
  assert.ok(contrast('#3d4450', '#f3f4f6') >= 4.5);
  assert.ok(contrast('#3A4150', '#F7F7F8') >= 4.5);
  const chrome = fs.readFileSync(path.join(__dirname, 'basement-chrome.css'), 'utf8');
  assert.match(chrome, /html\[data-theme="light"\] \.home-page \.preview-paths\.bs-mode-track \.directory-index \{\n  color: #3A4150;/);
  assert.ok(contrast('#ffe100', '#1b1d22') >= 4.5);
  const tokens = fs.readFileSync(path.join(__dirname, 'tokens.css'), 'utf8');
  assert.match(tokens, /overflow-x:\s*clip/);
  const audit = fs.readFileSync(path.join(__dirname, 'audit-v8.css'), 'utf8');
  assert.match(audit, /#ffe100/);
  assert.doesNotMatch(audit, /\.wi-grid,\s*\n\.svc-grid/);
  assert.match(audit, /repeat\(auto-fill, minmax\(min\(100%, 280px\), 1fr\)\)/);
  assert.doesNotMatch(audit, /#3d3200/);
  const hero = fs.readFileSync(path.join(__dirname, 'home-editorial.css'), 'utf8');
  assert.match(hero, /html\[data-theme="light"\] \.home-page \.ed-hero-frame a/);
  const css = fs.readFileSync(path.join(__dirname, 'dark-mode.css'), 'utf8');
  assert.match(css, /html\[data-theme="dark"\] \.teaching-lead/);
  assert.doesNotMatch(css, /logo-footer-transparent\.png/);
  assert.doesNotMatch(css, /brightness\(0\) invert/);
  const theme = fs.readFileSync(path.join(__dirname, 'theme.js'), 'utf8');
  assert.match(theme, /logo-elevate-thrive-dark\.svg/);
  const navCss = fs.readFileSync(path.join(__dirname, 'direction-nav.css'), 'utf8');
  assert.match(navCss, /--logo-blue: #4B83FF/);
});
