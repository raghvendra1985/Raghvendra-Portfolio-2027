const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const lead = require('./lead-capture.js');

function jsonLd(html) {
  return [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
}

function fakeForm(email, consentChecked, source) {
  const emailInput = {
    value: email,
    attrs: {},
    setAttribute(key, value) { this.attrs[key] = value; },
    removeAttribute(key) { delete this.attrs[key]; },
    focus() { this.focused = true; }
  };
  const consent = { checked: consentChecked, focus() { this.focused = true; } };
  const status = { textContent: '' };
  const button = { disabled: false };
  return {
    emailInput, consent, status, button,
    getAttribute(name) { return name === 'data-source' ? source : null; },
    querySelector(sel) {
      if (sel.includes('email')) return emailInput;
      if (sel.includes('consent')) return consent;
      if (sel.includes('status')) return status;
      if (sel.includes('submit')) return button;
      return null;
    },
    reset() { emailInput.value = ''; }
  };
}

test('home practice strip sits below the work and links both destinations', () => {
  const home = read('index.html');
  const hero = home.indexOf('class="hx-hero"');
  const work = home.indexOf('id="work"');
  const strip = home.indexOf('id="practice-strip"');
  const quotes = home.indexOf('class="hx-quotes"');
  assert.ok(hero >= 0 && work > hero && strip > work && quotes > strip);
  const block = home.slice(strip, quotes);
  assert.match(block, /href="\/tools\/portfolio-roast\/"/);
  assert.match(block, /See which of 8 evidence checks your case study is missing/);
  assert.match(block, /href="\/tools\/brief-me\/"/);
  assert.match(block, /Turn a vague idea into a one-week project brief/);
  assert.match(block, /href="\/tools\/design-entrance-simulator\/"/);
  assert.match(block, /Timed, unofficial design entrance practice/);
  assert.match(block, /href="\/learning\/"/);
  assert.match(block, /Self-paced learning/);
  assert.match(home, /href="\/tools\/" class="hx-work-more"/);
  assert.equal(block.includes('display:none'), false);
  assert.equal(block.includes('position:fixed'), false);
});

test('contextual links point at tools and learning without replacing the footer', () => {
  const about = read('about/index.html');
  assert.match(about, /href="\/tools\/"/);
  assert.match(about, /href="\/learning\/"/);
  const work = read('work/index.html');
  assert.match(work, /class="wi-also"[\s\S]*href="\/tools\/"[\s\S]*href="\/learning\/"/);
  const teaching = read('newsletter/notes/teaching-design-through-decisions/index.html');
  assert.match(teaching, /href="\/learning\/"/);
  assert.match(teaching, /href="\/tools\/"/);
  const decision = read('newsletter/notes/stop-designing-screens/index.html');
  assert.match(decision, /href="\/tools\/decision-evaluator\/"/);
  const footer = read('index.html').match(/<nav class="footer-pages"[\s\S]*?<\/nav>/)[0];
  assert.match(footer, /href="\/tools\/"/);
  assert.match(footer, /href="\/learning\/"/);
});

test('subscribe payload is email plus a source tag and reports lead_signup only on success', async () => {
  assert.equal(lead.isValidEmail('ada@example.com'), true);
  assert.equal(lead.isValidEmail('not-an-email'), false);
  assert.deepEqual(lead.subscribeBody('ada@example.com', 'tool:brief-me'), {
    email: 'ada@example.com',
    interest: 'Both',
    source: 'tool:brief-me'
  });
  const events = [];
  const calls = [];
  const form = fakeForm('ada@example.com', true, 'tool:brief-me');
  const ok = await lead.submitLead(form, {
    view: { va(kind, payload) { events.push([kind, payload]); } },
    fetch(url, options) {
      calls.push([url, JSON.parse(options.body)]);
      return Promise.resolve({ ok: true, json: async () => ({ ok: true, subscribed: true }) });
    }
  });
  assert.equal(ok.ok, true);
  assert.equal(calls[0][0], '/api/subscribe');
  assert.equal(calls[0][1].source, 'tool:brief-me');
  assert.equal(calls[0][1].email, 'ada@example.com');
  assert.equal(Object.hasOwn(calls[0][1], 'name'), false);
  assert.deepEqual(events, [
    ['event', { name: 'lead_signup', data: { source: 'tool:brief-me' } }],
    ['event', { name: 'newsletter_signup', data: { form: 'lead_magnet', interest: 'Both', source: 'tool:brief-me', campaign: 'organic' } }]
  ]);
  assert.match(form.status.textContent, /You’re subscribed/);
  assert.match(read('lead-capture.js'), /Practical Progress delivered every two weeks via Beehiiv/);
  assert.equal(read('lead-capture.js').includes('/api/enquiry'), false);
  const stored = [];
  await lead.submitLead(fakeForm('ada@example.com', true, 'tool:brief-me'), {
    view: {
      sessionStorage: { getItem() { return JSON.stringify({ source: 'linkedin', campaign: 'de-launch' }); } },
      va(kind, payload) { stored.push(payload); }
    },
    fetch() { return Promise.resolve({ ok: true, json: async () => ({ ok: true, subscribed: true }) }); }
  });
  const signup = stored.find(payload => payload.name === 'newsletter_signup');
  assert.equal(signup.data.campaign, 'de-launch');
});

test('subscribe announces invalid email and API failure without a success event', async () => {
  const events = [];
  const bad = fakeForm('nope', true, 'learning');
  const invalid = await lead.submitLead(bad, {
    view: { va() { events.push('nope'); } },
    fetch() { throw new Error('should not send'); }
  });
  assert.equal(invalid.error, 'invalid_email');
  assert.equal(bad.emailInput.attrs['aria-invalid'], 'true');
  assert.match(bad.status.textContent, /email address/i);
  const form = fakeForm('ada@example.com', true, 'learning');
  const failed = await lead.submitLead(form, {
    view: { va() { events.push('nope'); } },
    fetch() { return Promise.resolve({ ok: false, json: async () => ({ ok: false, error: 'invalid_email' }) }); }
  });
  assert.equal(failed.ok, false);
  assert.deepEqual(events, []);
  assert.match(form.status.textContent, /email address/i);
});

test('share link uses LinkedIn and the email form stays in normal flow', () => {
  const url = lead.linkedInShareUrl('https://www.raghvendrasingh.com/tools/brief-me/');
  assert.equal(url, 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent('https://www.raghvendrasingh.com/tools/brief-me/'));
  assert.equal(lead.leadIntersectsViewport({ top: 20, bottom: 180, height: 160, width: 300 }, 390), true);
  assert.equal(lead.leadIntersectsViewport({ top: 420, bottom: 700, height: 280, width: 300 }, 390), false);
  const css = read('lead-capture.css');
  assert.match(css, /\.lead-capture\{[^}]*position:static/);
  assert.match(css, /#practice-subscribe\{visibility:hidden\}/);
  assert.equal(/\.lead-capture\{[^}]*position:\s*fixed/.test(css), false);
  const tools = read('tools.js');
  assert.equal(tools.includes('createLeadForm'), false);
  assert.match(read('studio-closer.js'), /placeInlineForm/);
  assert.match(read('studio-closer.js'), /emailOnly/);
  assert.match(read('studio-closer.js'), /#practice-subscribe/);
  assert.equal(read('studio-closer.js').includes('₹'), false);
  assert.match(tools, /mountShare\(result,\{source:'tool:'\+cfg\.slug/);
  const prompt = read('tools-community-prompt.js');
  assert.match(prompt, /Elevate Thrive Students/);
  assert.match(prompt, /setTimeout\(show,25000\)/);
  assert.match(prompt, /function leadVisible\(\)/);
  assert.match(prompt, /form\.lead-capture/);
  assert.match(prompt, /practice-subscribe/);
  assert.match(prompt, /footer-news-form/);
  assert.match(prompt, /#studio-tool \.tool-result/);
  const homeNav = read('index.html').match(/<nav class="hn-nav"[\s\S]*?<\/nav>/)[0];
  assert.match(homeNav, /href="\/work\/"[\s\S]*href="\/about\/"[\s\S]*href="\/cv\.pdf"[\s\S]*href="\/tools\/"[\s\S]*href="\/learning\/"/);
  const menu = read('direction-nav.js');
  assert.match(menu, /accordion\(doc, 'Work'[\s\S]*destLink\(doc, 'About', '\/about\/'\)[\s\S]*destLink\(doc, 'CV', '\/cv\.pdf'\)[\s\S]*accordion\(doc, 'Tools'[\s\S]*destLink\(doc, 'Learning', '\/learning\/'\)/);
});

test('tool and learning pages have unique titles, canonical, OG and valid JSON-LD', () => {
  const titles = new Set();
  const sitemap = read('sitemap.xml');
  assert.match(sitemap, /https:\/\/www\.raghvendrasingh\.com\/tools\/</);
  assert.match(sitemap, /https:\/\/www\.raghvendrasingh\.com\/learning\/</);
  const slugs = fs.readdirSync(path.join(root, 'tools')).filter((name) => fs.existsSync(path.join(root, 'tools', name, 'index.html')));
  assert.ok(slugs.length >= 15);
  for (const slug of slugs) {
    const html = read(`tools/${slug}/index.html`);
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    assert.match(title, /— Raghvendra Singh$/);
    assert.equal(titles.has(title), false, title);
    titles.add(title);
    const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(description.length > 40, slug);
    const canonical = `https://www.raghvendrasingh.com/tools/${slug}/`;
    assert.match(html, new RegExp(`<link rel="canonical" href="${canonical}">`));
    assert.match(html, new RegExp(`<meta property="og:title" content="${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">`));
    assert.match(sitemap, new RegExp(canonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    const blocks = jsonLd(html);
    assert.equal(blocks.length, 1, slug);
    if (slug !== 'index' && !html.includes('id="tools-library-title"')) {
      const app = blocks.find((block) => block['@type'] === 'WebApplication');
      assert.ok(app, slug);
      assert.equal(app['@context'], 'https://schema.org');
      assert.equal(app.isAccessibleForFree, true);
      assert.equal(app.offers['@type'], 'Offer');
      assert.equal(app.offers.price, '0');
      assert.equal(app.offers.priceCurrency, 'INR');
      assert.equal(app.url, canonical);
      assert.match(html, /src="\/lead-capture\.js"/);
      assert.ok(html.indexOf('/lead-capture.js') < html.indexOf('/tools.js') || !html.includes('/tools.js'));
    }
  }
  const index = read('tools/index.html');
  const indexLd = jsonLd(index).find((block) => block['@type'] === 'ItemList');
  assert.ok(indexLd);
  assert.equal(indexLd.itemListElement.length, 15);
  const learning = read('learning/index.html');
  const learningLd = jsonLd(learning).find((block) => block['@type'] === 'ItemList');
  assert.equal(learningLd.itemListElement.length, 8);
  learningLd.itemListElement.forEach((entry) => {
    assert.equal(entry.item['@type'], 'Course');
    assert.equal(learning.includes(entry.item.name), true, entry.item.name);
    assert.equal(learning.includes(entry.item.description), true);
  });
  assert.match(learning, /data-lead-source="learning"/);
  assert.equal(learning.includes('data-lead-worksheet'), false);
  const howTo = {
    'tools/portfolio-roast/index.html': 'free portfolio case study checklist for designers',
    'tools/brief-me/index.html': 'free design brief generator',
    'tools/jury-me/index.html': 'design jury practice'
  };
  for (const [file, phrase] of Object.entries(howTo)) {
    const page = read(file);
    const section = page.match(/<section class="tool-next" aria-labelledby="how-to-[^"]+">[\s\S]*?<\/section>/);
    assert.ok(section, file);
    assert.match(section[0], /<h2[^>]*>How to use it<\/h2>/);
    assert.match(section[0], new RegExp(phrase));
    const words = section[0].match(/<p>([\s\S]*?)<\/p>/)[1].replace(/<[^>]+>/g, ' ').trim().split(/\s+/);
    assert.ok(words.length >= 80 && words.length <= 120, file + ' ' + words.length);
  }
  const roast = read('tools/portfolio-roast/index.html');
  assert.match(roast, /Nothing here is an AI critique/);
  assert.match(roast, /not a quality score/);
  assert.equal(lead.worksheetOffer('portfolio-development-workshop').name, 'Portfolio Development Workshop');
  assert.equal(lead.worksheetOffer('design-thinking-workshop').href, '/resources/design-thinking-workshop/');
  assert.equal(lead.worksheetOffer('product-decision-canvas').href, '/resources/product-decision-canvas/');
  assert.equal(lead.worksheetOffer('ai-opportunity-audit').href, '/resources/ai-opportunity-audit/');
  assert.equal(lead.worksheetOffer('design-process-workshop'), null);
  assert.match(read('tools/ai-readiness-scorecard/index.html'), /data-lead-worksheet="ai-opportunity-audit"/);
  assert.match(learning, /aria-live="polite"|data-lead-capture/);
  assert.match(sitemap, /https:\/\/www\.raghvendrasingh\.com\/learning\/</);
});
