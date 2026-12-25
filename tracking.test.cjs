const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tracking = require('./tracking.js');

const root = __dirname;

test('PostHog uses the committed US project token unless a key override is public', () => {
  assert.equal(tracking.DEFAULT_POSTHOG_KEY, 'phc_supLL72hxU9qTfMQ5LF3mERsXrZiBdGMWRUN4xkDkArr');
  assert.equal(tracking.DEFAULT_POSTHOG_HOST, 'https://us.i.posthog.com');
  assert.equal(tracking.publicPosthogKey('phc_other'), 'phc_other');
  assert.equal(tracking.publicPosthogKey('phx_secret'), '');
  assert.equal(tracking.publicPosthogKey(''), '');
  assert.equal(tracking.publicPosthogHost('https://eu.i.posthog.com'), 'https://eu.i.posthog.com');
  assert.equal(tracking.publicPosthogHost('http://example.com'), 'https://us.i.posthog.com');
  const source = fs.readFileSync(path.join(root, 'tracking.js'), 'utf8');
  assert.match(source, /maskAllInputs:\s*true/);
  assert.equal(source.includes('maskAllInputs: false'), false);
});

test('analytics properties drop names, emails, and phone numbers', () => {
  assert.deepEqual(tracking.sanitizeProps({
    email: 'ada@example.com',
    name: 'Ada',
    phone: '9555909094',
    interest: 'Practice',
    source: 'linkedin',
    note: 'reach me at ada@example.com'
  }), { interest: 'Practice', source: 'linkedin' });
});

test('buy, intro, download, and cta clicks use the taxonomy and carry no personal fields', () => {
  const base = { pageUrl: 'https://www.raghvendrasingh.com/decision-evaluator/', pagePath: '/decision-evaluator/', source: 'linkedin', campaign: 'de-launch' };
  const buy = tracking.classifyLink('https://rzp.io/rzp/O9NhPGpb', Object.assign({ inHero: true }, base));
  assert.equal(buy.event, 'de_buy_click');
  assert.equal(buy.props.product, 'decision-evaluator');
  assert.equal(buy.props.location, 'hero');
  assert.equal(buy.props.source, 'linkedin');
  assert.equal(buy.props.campaign, 'de-launch');
  const dock = tracking.classifyLink('https://rzp.io/rzp/O9NhPGpb', Object.assign({ inDock: true, inHero: true, inHeader: true }, base));
  assert.equal(dock.props.location, 'dock');
  const pill = {
    nodeType: 1,
    id: '',
    className: 'dock-pill is-off',
    parentElement: {
      nodeType: 1,
      id: '',
      className: 'dock',
      parentElement: { nodeType: 1, id: '', className: 'dock-root', parentElement: null, getAttribute() { return null; } },
      getAttribute(name) { return name === 'aria-label' ? 'Quick actions' : null; }
    },
    getAttribute(name) { return name === 'data-state' ? 'buy' : null; }
  };
  assert.equal(tracking.isDockLink(pill), true);
  const headerBuy = {
    nodeType: 1,
    id: '',
    className: 'button sun js-razorpay',
    parentElement: { nodeType: 1, id: '', className: 'site-header', parentElement: null, getAttribute() { return null; } },
    getAttribute() { return null; }
  };
  assert.equal(tracking.isDockLink(headerBuy), false);
  const navCta = tracking.classifyLink('/resources/', { pageUrl: 'https://www.raghvendrasingh.com/', pagePath: '/', inNav: true });
  assert.equal(navCta.event, 'cta_click');
  assert.equal(navCta.props.location, 'nav');
  const heroCta = tracking.classifyLink('/decision-evaluator/', { pageUrl: 'https://www.raghvendrasingh.com/', pagePath: '/', cta: 'decision-evaluator', ctaLocation: 'hero' });
  assert.equal(heroCta.props.location, 'hero');
  const worksheet = tracking.classifyLink('https://rzp.io/rzp/6zN91wN', {
    pageUrl: 'https://www.raghvendrasingh.com/resources/',
    pagePath: '/resources/',
    subject: 'ai-workflow',
    source: 'direct',
    campaign: 'organic'
  });
  assert.equal(worksheet.event, 'resource_buy_click');
  assert.equal(worksheet.props.product, 'ai-workflow');
  assert.equal(worksheet.props.rzp_id, '6zN91wN');
  const intro = tracking.classifyLink('https://calendly.com/raghvendradesign2012/20-min-intro-call', Object.assign({ inHeader: true }, base));
  assert.equal(intro.event, 'intro_call_click');
  assert.equal(intro.props.location, 'header');
  assert.equal(intro.props.page_path, '/decision-evaluator/');
  const download = tracking.classifyLink('/downloads/ai-opportunity-audit.pdf', {
    pageUrl: 'https://www.raghvendrasingh.com/resources/access/',
    pagePath: '/resources/access/',
    source: 'newsletter'
  });
  assert.equal(download.event, 'resource_download');
  assert.equal(download.props.resource, 'ai-opportunity-audit.pdf');
  const gated = { hasAttribute(name) { return name === 'data-lead-gate'; } };
  const storage = { value: null, getItem() { return this.value; } };
  assert.equal(tracking.leadGateWillIntercept(gated, { sessionStorage: storage }), true);
  storage.value = '1';
  assert.equal(tracking.leadGateWillIntercept(gated, { sessionStorage: storage }), false);
  assert.equal(tracking.leadGateWillIntercept({ hasAttribute() { return false; } }, { sessionStorage: storage }), false);
  const cta = tracking.classifyLink('/services/#enquiry', {
    pageUrl: 'https://www.raghvendrasingh.com/work/verizon/',
    pagePath: '/work/verizon/',
    ctaLike: true
  });
  assert.equal(cta.event, 'cta_click');
  assert.equal(cta.props.cta_id, 'services');
  assert.equal(cta.props.location, 'section');
  const demo = tracking.classifyLink('decision-evaluator.html?demo=review', Object.assign({ sectionId: 'hero' }, base));
  assert.equal(demo.event, 'de_demo_start');
  assert.equal(demo.props.demo, 'review');
  for (const event of [buy, dock, worksheet, intro, download, cta, demo]) {
    assert.equal(JSON.stringify(event).includes('@'), false);
    assert.equal(Object.hasOwn(event.props, 'email'), false);
    assert.equal(Object.hasOwn(event.props, 'name'), false);
  }
});

test('a case study is recorded once after 75% scroll and 30 seconds visible', () => {
  assert.equal(tracking.caseStudySlug('/work/'), '');
  assert.equal(tracking.caseStudySlug('/work/strike-money/'), 'strike-money');
  assert.equal(tracking.caseStudyReady({ pathname: '/work/strike-money/', scrollRatio: 0.74, visibleMs: 30000, sent: false }), null);
  assert.equal(tracking.caseStudyReady({ pathname: '/work/strike-money/', scrollRatio: 0.75, visibleMs: 29999, sent: false }), null);
  assert.deepEqual(tracking.caseStudyReady({ pathname: '/work/strike-money/', scrollRatio: 0.9, visibleMs: 30000, sent: false }), { case_study: 'strike-money' });
  assert.equal(tracking.caseStudyReady({ pathname: '/work/strike-money/', scrollRatio: 0.9, visibleMs: 30000, sent: true }), null);
});

test('visitor attribution is one event and newsletter signup waits for a successful subscribe', () => {
  const storage = new Map();
  const win = {
    location: { search: '?utm_source=linkedin&utm_medium=social&utm_campaign=de-launch', pathname: '/decision-evaluator/', hostname: 'www.raghvendrasingh.com' },
    document: { referrer: 'https://www.linkedin.com/feed' },
    sessionStorage: {
      getItem(key) { return storage.has(key) ? storage.get(key) : null; },
      setItem(key, value) { storage.set(key, value); }
    }
  };
  const data = tracking.attributionFrom(win);
  assert.equal(data.source, 'linkedin');
  assert.equal(data.campaign, 'de-launch');
  assert.equal(data.landingPage, '/decision-evaluator/');
  assert.equal(Object.hasOwn(data, 'email'), false);
  const kept = tracking.attributionFrom(win);
  assert.equal(kept.source, 'linkedin');
  assert.equal(tracking.subscribeSucceeded({ ok: true }, { ok: true, subscribed: true }), true);
  assert.equal(tracking.subscribeSucceeded({ ok: false }, { ok: false }), false);
  assert.equal(tracking.subscribeSucceeded({ ok: true }, { ok: false }), false);
  const newsletter = fs.readFileSync(path.join(root, 'newsletter.js'), 'utf8');
  const closer = fs.readFileSync(path.join(root, 'studio-closer.js'), 'utf8');
  assert.match(newsletter, /newsletter_signup/);
  assert.equal(newsletter.includes('newsletter_subscribe'), false);
  assert.equal(closer.includes('newsletter_subscribed'), false);
  assert.equal(/capture\([^)]*email/.test(newsletter), false);
});

test('public pages load speed insights, decision evaluator pages load analytics, and search exclusions stay out of the sitemap', () => {
  function walk(dir, acc) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'scripts' || entry.name === 'content' || entry.name.includes('_backup')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, acc);
      else if (entry.name.endsWith('.html')) acc.push(full);
    }
    return acc;
  }
  const pages = walk(root, []);
  const de = [
    'decision-evaluator/index.html',
    'decision-evaluator/decision-evaluator.html',
    'decision-evaluator/feedback.html',
    'decision-evaluator/privacy.html',
    'decision-evaluator/ten-heuristic-evaluation.html'
  ];
  for (const rel of de) {
    const html = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.match(html, /\/_vercel\/insights\/script\.js/, rel);
    assert.match(html, /\/_vercel\/speed-insights\/script\.js/, rel);
    assert.match(html, /\/tracking\.js/, rel);
    assert.equal(html.includes('https://rzp.io/rzp/O9NhPGpb') || rel !== 'decision-evaluator/index.html', true);
  }
  const landing = fs.readFileSync(path.join(root, 'decision-evaluator/index.html'), 'utf8');
  assert.equal((landing.match(/https:\/\/rzp\.io\/rzp\/O9NhPGpb/g) || []).length >= 4, true);
  const app = fs.readFileSync(path.join(root, 'decision-evaluator/decision-evaluator.html'), 'utf8');
  const access = fs.readFileSync(path.join(root, 'resources/access/index.html'), 'utf8');
  assert.match(app, /<meta name="robots" content="noindex">/);
  assert.match(access, /<meta name="robots" content="noindex">/);
  for (const file of pages) {
    const html = fs.readFileSync(file, 'utf8');
    if (html.includes('_backup')) continue;
    assert.equal(html.includes('lead_attribution'), false, file);
    assert.match(html, /\/_vercel\/speed-insights\/script\.js/, file);
  }
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const locs = sitemap.match(/<loc>/g) || [];
  const mods = sitemap.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g) || [];
  assert.equal(locs.length, mods.length);
  assert.equal(sitemap.includes('/decision-evaluator/decision-evaluator.html'), false);
  assert.equal(sitemap.includes('/resources/access/'), false);
  assert.equal(fs.readFileSync(path.join(root, 'site.js'), 'utf8').includes('lead_attribution'), false);
});

test('a gated worksheet click does not count until the file download runs', () => {
  const resources = fs.readFileSync(path.join(root, 'resources/index.html'), 'utf8');
  assert.equal((resources.match(/data-lead-gate/g) || []).length, 4);
  assert.equal((resources.match(/tempLink\.click\(\)/g) || []).length, 1);
  const access = fs.readFileSync(path.join(root, 'resources/access/index.html'), 'utf8');
  const paid = [
    'ai-workflow-starter-kit',
    'design-process-workshop',
    'concept-design-workshop',
    'ux-ui-design-workshop',
    'design-elective-workshop',
    'game-design-workshop',
    'data-visualisation-workshop'
  ];
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  for (const slug of paid) {
    assert.equal(access.includes('/downloads/' + slug + '.pdf'), false, slug);
    assert.equal(access.includes('/downloads/' + slug + '.html'), false, slug);
    assert.match(access, new RegExp("pdf: '/resources/" + slug + "/'"));
    assert.match(access, new RegExp("html: '/resources/" + slug + "/'"));
    for (const ext of ['pdf', 'html']) {
      const rule = vercel.redirects.find(entry => entry.source === '/downloads/' + slug + '.' + ext);
      assert.ok(rule, slug + '.' + ext);
      assert.equal(rule.destination, '/resources/' + slug + '/');
      assert.equal(rule.permanent, false);
    }
  }

  const events = [];
  const listeners = [];
  const storage = {
    getItem(key) { return Object.prototype.hasOwnProperty.call(this.data, key) ? this.data[key] : null; },
    setItem(key, value) { this.data[key] = String(value); },
    data: {}
  };
  const doc = {
    documentElement: {},
    visibilityState: 'hidden',
    referrer: '',
    body: { scrollHeight: 1 },
    addEventListener(type, fn) { listeners.push({ type, fn }); }
  };
  const win = {
    document: doc,
    location: { pathname: '/resources/', search: '', href: 'https://www.raghvendrasingh.com/resources/', hostname: 'www.raghvendrasingh.com' },
    sessionStorage: storage,
    va(kind, payload) { if (kind === 'event') events.push(payload.name); },
    fetch() { return Promise.resolve({ ok: false, json() { return Promise.resolve({}); } }); },
    addEventListener() {},
    setInterval() { return 0; }
  };
  function link(href, gated) {
    const node = {
      nodeType: 1,
      id: '',
      className: gated ? 'rp-quick-download' : '',
      parentElement: null,
      ownerDocument: doc,
      getAttribute(name) {
        if (name === 'href') return href;
        if (name === 'class') return node.className;
        return null;
      },
      hasAttribute(name) { return gated && name === 'data-lead-gate'; },
      setAttribute() {},
      closest(selector) {
        if (selector === 'a[href]') return node;
        return null;
      }
    };
    return node;
  }
  tracking.mount(doc, win);
  const click = listeners.find(entry => entry.type === 'click').fn;
  click({ target: link('/downloads/ai-opportunity-audit.pdf', true) });
  assert.equal(events.includes('resource_download'), false);
  click({ target: link('/downloads/ai-opportunity-audit.pdf', false) });
  assert.equal(events.filter(name => name === 'resource_download').length, 1);
});
