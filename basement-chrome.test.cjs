const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('homepage restores Grid Pulse and the three audience modes', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert.match(html, /src="\/grid-pulse\.js\?v=basement-v3"/);
  assert.match(html, /data-grid-pulse/);
  assert.match(html, /data-preview-path="hiring"/);
  assert.match(html, /data-preview-path="build"/);
  assert.match(html, /data-preview-path="teaching"/);
  assert.match(html, /Case studies, CV and recruiter briefing/);
  assert.match(html, /Audits, prototypes and redesigns/);
  assert.match(html, /Workshops and design modules/);
  assert.equal((html.match(/class="preview-paths/g) || []).length, 1);
});

test('shared chrome keeps the official lockup variables and hairline header', () => {
  const css = fs.readFileSync(path.join(__dirname, 'basement-chrome.css'), 'utf8');
  const nav = fs.readFileSync(path.join(__dirname, 'direction-nav.css'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, 'basement-chrome.js'), 'utf8');
  assert.match(nav, /--logo-name: #F5F5F7/);
  assert.match(nav, /@import url\("\/basement-chrome.css\?v=audit-v10"\)/);
  assert.match(css, /backdrop-filter: blur\(14px\)/);
  assert.match(css, /rgba\(17, 18, 20, 0.88\)/);
  assert.match(css, /#14161A/);
  assert.match(css, /grid-template-columns: 1fr auto 1fr/);
  assert.match(css, /min-height: 68px/);
  assert.match(css, /align-items: center/);
  assert.match(css, /\.hn-bar\.bs-bar \.bs-status \{[\s\S]*margin-bottom: 0/);
  assert.match(css, /\.hn-bar\.bs-bar \.hn-count \{[\s\S]*top: -0\.35em/);
  assert.match(css, /position: fixed/);
  assert.match(css, /\.home-page \.ed-paths \{[\s\S]*position: static/);
  assert.match(js, /Open to roles/);
  assert.match(js, /WORK_COUNT = 19/);
  assert.equal(js.includes("nav.appendChild(contact)"), false);
});

test('homepage editorial canvas does not cover the Grid Pulse layer', () => {
  const css = fs.readFileSync(path.join(__dirname, 'home-editorial.css'), 'utf8');
  assert.match(css, /\.home-page \.hx-hero \{\s*background: transparent;/);
  const pulse = fs.readFileSync(path.join(__dirname, 'grid-pulse.js'), 'utf8');
  assert.match(pulse, /prefers-reduced-motion/);
  assert.match(pulse, /rgba\(255, 225, 0, 0\.06\)/);
});
