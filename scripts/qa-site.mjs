import {chromium} from 'playwright';
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {walkPublic} from '../lib/public-tree.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = process.env.QA_BASE || 'http://127.0.0.1:4173';
const outDir = process.env.QA_OUT || '/tmp/qa-site';
const themes = ['light', 'dark'];
const viewports = [
  {name: 'desktop', width: 1280, height: 800},
  {name: 'mobile', width: 390, height: 844},
];

function htmlToRoute(rel) {
  if (rel === 'index.html') return '/';
  if (rel === '404.html') return '/404.html';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

function isIgnoredRequest(url) {
  return url.includes('/_vercel/') || url.includes('google-analytics') || url.includes('googletagmanager');
}

function isChromeImage(src) {
  return /logo-elevate-thrive|logo-mark|favicon|apple-touch-icon/i.test(src);
}

async function collectRoutes() {
  const files = await walkPublic(root);
  const routes = files.filter(file => file.endsWith('.html')).map(htmlToRoute);
  const extras = [
    '/#portfolio-build',
    '/#teaching',
    '/#contact',
    '/work/?view=grid',
    '/work/?view=list',
    '/work/?view=gallery',
  ];
  return [...new Set([...routes, ...extras])].sort();
}

async function auditPage(page, route, theme, viewport) {
  const issues = [];
  const consoleErrors = [];
  const pageErrors = [];
  const failed = [];

  const onConsole = msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  };
  const onPageError = err => pageErrors.push(String(err));
  const onResponse = res => {
    const url = res.url();
    if (res.status() >= 400 && !isIgnoredRequest(url)) {
      failed.push(`${res.status()} ${url}`);
    }
  };
  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  page.on('response', onResponse);

  const url = route.startsWith('http') ? route : `${base}${route}`;
  await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 30000});
  await page.waitForTimeout(450);

  if (route.includes('view=list')) {
    await page.locator('.wi-toggle button[data-view="list"]').click({timeout: 3000}).catch(() => {});
    await page.waitForTimeout(200);
  } else if (route.includes('view=gallery')) {
    await page.locator('.wi-toggle button[data-view="gallery"]').click({timeout: 3000}).catch(() => {});
    await page.waitForTimeout(250);
  } else if (route.includes('view=grid')) {
    await page.locator('.wi-toggle button[data-view="grid"]').click({timeout: 3000}).catch(() => {});
    await page.waitForTimeout(200);
  }

  await page.evaluate(async () => {
    const imgs = [...document.images];
    imgs.forEach(img => { img.loading = 'eager'; });
    await Promise.all(imgs.map(img => img.complete ? null : new Promise(resolve => {
      img.addEventListener('load', resolve, {once: true});
      img.addEventListener('error', resolve, {once: true});
      setTimeout(resolve, 2500);
    })));
  });

  const findings = await page.evaluate(({theme}) => {
    const issues = [];
    const parse = color => {
      const m = String(color).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)/);
      if (!m) return null;
      return {r: +m[1], g: +m[2], b: +m[3], a: m[4] == null ? 1 : +m[4]};
    };
    const lin = c => {
      const x = c / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    const lum = ({r, g, b}) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const contrast = (a, b) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const blend = (fg, bg) => ({
      r: Math.round(fg.r * fg.a + bg.r * (1 - fg.a)),
      g: Math.round(fg.g * fg.a + bg.g * (1 - fg.a)),
      b: Math.round(fg.b * fg.a + bg.b * (1 - fg.a)),
      a: 1,
    });
    const visible = el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      if (el.closest('[hidden], [aria-hidden="true"], .ed-sr, .sr-only, .visually-hidden, .visuallyhidden')) return false;
      return true;
    };
    const bgOf = el => {
      let node = el;
      let acc = theme === 'light' ? {r: 247, g: 247, b: 248, a: 1} : {r: 17, g: 18, b: 20, a: 1};
      const stack = [];
      while (node && node.nodeType === 1) {
        stack.push(node);
        node = node.parentElement;
      }
      for (let i = stack.length - 1; i >= 0; i--) {
        const cs = getComputedStyle(stack[i]);
        const bg = parse(cs.backgroundColor);
        if (bg && bg.a > 0) acc = bg.a >= 0.99 ? {...bg, a: 1} : blend(bg, acc);
      }
      return acc;
    };
    const hexish = c => c && c.r === 255 && c.g === 225 && c.b === 0;
    const cobalt = c => c && c.r === 0 && c.g === 34 && c.b === 203;

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent.replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const el = walker.currentNode.parentElement;
      if (!el || seen.has(el) || !visible(el)) continue;
      seen.add(el);
      const cs = getComputedStyle(el);
      const fg = parse(cs.color);
      if (!fg || fg.a === 0) continue;
      const bg = bgOf(el);
      const solid = fg.a >= 0.99 ? fg : blend(fg, bg);
      const ratio = contrast(solid, bg);
      const size = parseFloat(cs.fontSize) || 16;
      const weight = Number(cs.fontWeight) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      const min = large ? 3 : 4.5;
      if (ratio + 0.01 < min) {
        issues.push({
          type: 'contrast',
          text: text.slice(0, 80),
          tag: el.tagName.toLowerCase(),
          cls: String(el.className || '').slice(0, 80),
          color: cs.color,
          bg: `rgb(${bg.r}, ${bg.g}, ${bg.b})`,
          ratio: Number(ratio.toFixed(2)),
          min,
        });
      }
      if (theme === 'light' && hexish(solid) && lum(bg) > 0.6) {
        issues.push({
          type: 'yellow-on-light',
          text: text.slice(0, 80),
          tag: el.tagName.toLowerCase(),
          cls: String(el.className || '').slice(0, 80),
        });
      }
    }

    for (const el of document.querySelectorAll('body *')) {
      if (!visible(el)) continue;
      const cs = getComputedStyle(el);
      for (const prop of ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'fill', 'stroke']) {
        const c = parse(cs[prop]);
        if (cobalt(c)) {
          issues.push({
            type: 'cobalt',
            tag: el.tagName.toLowerCase(),
            cls: String(el.className || '').slice(0, 80),
            prop,
            text: (el.innerText || '').trim().slice(0, 60),
          });
          break;
        }
      }
    }

    const srcCount = new Map();
    for (const img of document.images) {
      if (!visible(img)) continue;
      const src = img.currentSrc || img.src || img.getAttribute('src') || '';
      const path = src.replace(location.origin, '').split('?')[0];
      if (!img.complete || (img.naturalWidth === 0 && !/\.svg(?:$|\?)/i.test(path))) {
        issues.push({type: 'broken-image', src: path, alt: img.alt || ''});
      }
      const rect = img.getBoundingClientRect();
      const fit = getComputedStyle(img).objectFit;
      if (img.naturalWidth > 0 && img.naturalHeight > 0 && rect.width > 2 && rect.height > 2 && fit !== 'cover' && fit !== 'contain') {
        const rendered = rect.width / rect.height;
        const natural = img.naturalWidth / img.naturalHeight;
        const drift = Math.abs(rendered / natural - 1);
        if (drift > 0.20) {
          issues.push({
            type: 'distorted-image',
            src: path,
            rendered: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
            natural: `${img.naturalWidth}x${img.naturalHeight}`,
            drift: Number(drift.toFixed(2)),
            fit,
          });
        }
      }
      if (path && !path.startsWith('data:') && !/logo-elevate-thrive|logo-mark|favicon|apple-touch-icon/i.test(path)) {
        srcCount.set(path, (srcCount.get(path) || 0) + 1);
      }
    }
    for (const [src, count] of srcCount) {
      if (count > 1) issues.push({type: 'duplicate-image', src, count});
    }

    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    if (overflow) {
      issues.push({
        type: 'overflow',
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      });
    }

    for (const el of document.querySelectorAll('main p, main h1, main h2, main h3, main li, main a')) {
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      const text = (el.innerText || '').trim();
      if (text.length > 24 && r.width > 0 && r.width < 72 && r.height > 48) {
        issues.push({
          type: 'collapsed-column',
          tag: el.tagName.toLowerCase(),
          text: text.slice(0, 60),
          width: Math.round(r.width),
        });
      }
    }

    return issues;
  }, {theme});

  issues.push(...findings);
  for (const text of consoleErrors) {
    if (/_vercel|favicon|Download the React DevTools/i.test(text)) continue;
    issues.push({type: 'console', text: text.slice(0, 240)});
  }
  for (const text of pageErrors) issues.push({type: 'pageerror', text: text.slice(0, 240)});
  for (const text of failed) issues.push({type: 'http', text});

  page.off('console', onConsole);
  page.off('pageerror', onPageError);
  page.off('response', onResponse);

  return {
    route,
    theme,
    viewport: viewport.name,
    issues,
  };
}

const routes = await collectRoutes();
await mkdir(outDir, {recursive: true});
const browser = await chromium.launch({headless: true});
const results = [];
let failures = 0;

for (const theme of themes) {
  for (const viewport of viewports) {
    const context = await browser.newContext({viewport: {width: viewport.width, height: viewport.height}});
    await context.addInitScript(t => localStorage.setItem('rs_theme_v1', t), theme);
    const page = await context.newPage();
    for (const route of routes) {
      try {
        const result = await auditPage(page, route, theme, viewport);
        results.push(result);
        if (result.issues.length) {
          failures += result.issues.length;
          console.log(`FAIL ${theme} ${viewport.name} ${route} (${result.issues.length})`);
          for (const issue of result.issues.slice(0, 8)) console.log('  ', JSON.stringify(issue));
        } else {
          console.log(`PASS ${theme} ${viewport.name} ${route}`);
        }
      } catch (error) {
        failures += 1;
        const result = {route, theme, viewport: viewport.name, issues: [{type: 'audit-error', text: String(error)}]};
        results.push(result);
        console.log(`FAIL ${theme} ${viewport.name} ${route} audit-error ${error}`);
      }
    }
    await context.close();
  }
}

await browser.close();
const summary = {
  routes: routes.length,
  checks: results.length,
  failures,
  failedChecks: results.filter(r => r.issues.length).length,
  results,
};
await writeFile(resolve(outDir, 'report.json'), JSON.stringify(summary, null, 2));
console.log(`\nAudited ${routes.length} routes × ${themes.length} themes × ${viewports.length} viewports = ${results.length} checks`);
console.log(`Failures: ${failures} issues across ${summary.failedChecks} checks`);
if (failures) process.exit(1);
