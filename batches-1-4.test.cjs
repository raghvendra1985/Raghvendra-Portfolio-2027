const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {validateLead} = require('./lib/enquiry.cjs');

const root = __dirname;
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('decision evaluator pages no longer load the Type preview overlay', () => {
  for (const file of [
    'decision-evaluator/index.html',
    'decision-evaluator/decision-evaluator.html',
    'decision-evaluator/ten-heuristic-evaluation.html',
  ]) {
    const html = read(file);
    assert.equal(html.includes('type-switcher.js'), false, file);
    assert.equal(html.includes('Type preview'), false, file);
  }
});

test('hiring hero surfaces the recruiter brief, verified proof, and contact actions', () => {
  const home = read('index.html');
  assert.match(home, /Enterprise SaaS, Fintech &amp; AI/);
  assert.match(home, /Remote from India \(IST\) · Open to Dubai relocation from April 2027/);
  assert.match(home, /14 yrs · Lead \/ Staff \/ Principal/);
  assert.match(home, /10M\+ users · 150K\+ daily txns \(NYE Money\)/);
  assert.match(home, /Built 11-person team · 4-squad design system/);
  assert.match(home, /Leads design systems and product teams by day; teaches design process and critique at NID, DTU, and NIFT/);
  assert.match(home, /href="\/cv\.pdf"[^>]*>Download CV/);
  assert.match(home, /Book 20-min intro call/);
  assert.match(home, /Principal Product Designer and Design Educator/);
  assert.equal(home.includes('I help hiring managers judge a design leader'), false);
  const js = read('home-v8-review.js');
  assert.match(js, /scrollIntoView/);
  assert.match(js, /max-width: 860px/);
});

test('top case studies open with a 60-second executive summary of verified facts', () => {
  const pages = {
    'work/nye-team/index.html': [/11-person/, /10M\+ users/, /150K\+ daily transactions/],
    'work/sagacito/index.html': [/Ymax/, /Pgov/, /RevX/],
    'work/crowley/index.html': [/20-field/, /3-step route, cargo, and contact/],
    'work/shuttl/index.html': [/Data-over-sound/, /failure recovery/],
  };
  for (const [file, patterns] of Object.entries(pages)) {
    const html = read(file);
    const start = html.indexOf('case-exec');
    assert.ok(start > 0, file);
    const block = html.slice(start, start + 1800);
    assert.match(block, /60-second executive summary/);
    assert.match(block, /Role &amp; Scope/);
    assert.match(block, /Verified Outcome/);
    for (const pattern of patterns) assert.match(block, pattern, file);
    assert.equal(block.includes('The portfolio documents the three-step quote design'), false, file);
  }
});

test('teaching page is educator-ready with matrix, formats, enquiry form, and faculty PDF', () => {
  const html = read('teaching/index.html');
  assert.match(html, /<title>Teaching &amp; Design Workshops — Raghvendra Singh<\/title>/);
  assert.match(html, /universities, colleges, and organisers/);
  assert.match(html, /Courses are grounded in 14 years of shipping enterprise SaaS, fintech, and AI products/);
  for (const name of [
    'NID Gandhinagar',
    'NID Haryana, Kurukshetra',
    'DTU · Delhi Technological University',
    'NIFT Delhi',
    'World University of Design (WUD)',
    'Ambedkar University',
    'Chitkara University',
    'MUIT',
  ]) assert.match(html, new RegExp(name.replace(/[()]/g, '\\$&')));
  assert.match(html, /Semester \/ multi-week course module/);
  assert.match(html, /1–2 day intensive workshop/);
  assert.match(html, /Guest lecture, portfolio critique, or jury panel/);
  assert.match(html, /id="project-brief"/);
  assert.match(html, /\/downloads\/raghvendra-singh-faculty-profile\.pdf/);
  assert.match(html, /Industry &amp; Client Workshops/);
  assert.equal(fs.existsSync(path.join(root, 'downloads/raghvendra-singh-faculty-profile.pdf')), true);
});

test('teaching enquiries accept the three faculty formats', () => {
  for (const interest of ['Semester Course Module', 'Intensive Workshop', 'Guest Lecture / Critique / Jury']) {
    const result = validateLead({
      name: 'Dean Rao',
      email: 'dean@example.edu',
      organisation: 'Example Institute',
      interest,
      challenge: 'Need a two-day Figma workshop in March.',
      intent: 'student',
      source: '/teaching/',
      consent: {reply: true, updates: false, whatsapp: false},
    });
    assert.equal(result.ok, true, interest);
  }
});

test('personal pages lead with Raghvendra Singh and privacy title is no longer marked draft', () => {
  assert.match(read('index.html'), /<title>Raghvendra Singh — Principal Product Designer<\/title>/);
  assert.match(read('about/index.html'), /<title>About Raghvendra Singh — Principal Product Designer<\/title>/);
  assert.match(read('about/index.html'), /assets\/og-home\.png/);
  assert.match(read('privacy/index.html'), /<title>Privacy note — Raghvendra Singh<\/title>/);
  assert.equal(read('privacy/index.html').includes('(draft)'), false);
  assert.match(read('services/index.html'), /<title>Services — Elevate Thrive<\/title>/);
  const sitemap = read('sitemap.xml');
  assert.equal(sitemap.includes('<lastmod>2026-12-27</lastmod>'), true);
  assert.equal(/<lastmod>(?!2026-12-27)/.test(sitemap), false);
  const vercel = JSON.parse(read('vercel.json'));
  assert.equal(vercel.redirects[0].has[0].value, 'raghvendrasingh.com');
  assert.equal(vercel.redirects[0].destination, 'https://www.raghvendrasingh.com/:path*');
});

test('public images in assets stay at or under 500 KB', () => {
  const LIMIT = 500 * 1024;
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name.includes('_backup')) continue;
        walk(full);
      } else if (/\.(png|jpe?g|webp|gif)$/i.test(entry.name)) {
        assert.ok(fs.statSync(full).size <= LIMIT, `${path.relative(root, full)} is ${fs.statSync(full).size} bytes`);
      }
    }
  };
  walk(path.join(root, 'assets'));
});

test('teaching footer swaps the hiring CTA for a faculty invitation', async () => {
  const {renderPortfolioFooter} = await import('./lib/portfolio-footer.mjs');
  const output = renderPortfolioFooter(read('teaching/index.html'));
  assert.match(output, /Invite a module, workshop, or critique/);
  assert.match(output, /Faculty profile \(PDF\)/);
  assert.equal(output.includes('Hiring a Principal Product Designer?'), false);
});
