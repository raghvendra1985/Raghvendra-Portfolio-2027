const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const origin = 'https://www.raghvendrasingh.com';
const github = 'https://github.com/raghvendra1985';
const linkedin = 'https://www.linkedin.com/in/raghvendrasingh23/';
const instagram = 'https://www.instagram.com/elevatethrive/';

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function jsonLd(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
}

function visible(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
}

function textOf(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function walkHtml(dir, files = []) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (entry.name.startsWith('.') || entry.name.includes('_backup')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, files);
    else if (entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

test('homepage Person sameAs adds GitHub and keeps visible profiles', () => {
  const home = read('index.html');
  const about = read('about/index.html');
  const person = jsonLd(home).find(block => block['@type'] === 'Person');
  assert.ok(person, 'Person JSON-LD parses');
  assert.equal(person['@context'], 'https://schema.org');
  assert.equal(person.name, 'Raghvendra Singh');
  assert.deepEqual(person.sameAs, [linkedin, github, instagram]);
  const shown = visible(home) + visible(about);
  for (const url of person.sameAs) assert.equal(shown.includes(url), true, url);
  assert.equal(/wikipedia|wikidata|crunchbase/i.test(JSON.stringify(person.sameAs)), false);
  const social = home.match(/<nav class="footer-social"[\s\S]*?<\/nav>/)[0];
  assert.equal(social.includes(github), true);
  assert.match(social, /aria-label="GitHub \(opens in a new tab\)"/);
  assert.equal(social.includes('<span'), false);
});

test('the social row keeps one GitHub icon wherever that row already exists', () => {
  const pages = walkHtml(root).filter(file => read(path.relative(root, file)).includes('footer-social'));
  assert.ok(pages.length >= 50);
  for (const file of pages) {
    const html = read(path.relative(root, file));
    const social = html.match(/<nav class="footer-social"[\s\S]*?<\/nav>/)[0];
    assert.equal(social.split(github).length - 1, 1, file);
    assert.equal(social.includes('instagram.com/elevatethrive'), true, file);
  }
});

test('decision evaluator Service and FAQPage JSON-LD match the visible pilot and FAQ', () => {
  const html = read('decision-evaluator/index.html');
  const blocks = jsonLd(html);
  assert.equal(blocks.length, 2);
  const service = blocks.find(block => block['@type'] === 'Service');
  const faq = blocks.find(block => block['@type'] === 'FAQPage');
  assert.ok(service && faq);
  assert.equal(service['@context'], 'https://schema.org');
  assert.equal(service.name, 'Team pilot');
  assert.equal(service.url, `${origin}/decision-evaluator/`);
  assert.equal(service.description, 'One branded review run with Raghvendra, a baseline and test plan, and a follow-up readout of what changed.');
  assert.equal(service.provider['@type'], 'Person');
  assert.equal(service.provider.name, 'Raghvendra Singh');
  assert.equal(service.provider.url, `${origin}/`);
  assert.equal(service.offers['@type'], 'Offer');
  assert.equal(service.offers.price, '15000');
  assert.equal(service.offers.priceCurrency, 'INR');
  assert.equal(service.offers.url, service.url);
  const serviceJson = JSON.stringify(service);
  assert.equal(/gst|tax/i.test(serviceJson), false);
  const page = visible(html);
  assert.equal(page.includes('Team pilot'), true);
  assert.equal(page.includes('₹15,000'), true);
  assert.equal(page.includes(service.description), true);
  assert.equal(page.includes('Raghvendra Singh'), true);

  assert.equal(faq['@context'], 'https://schema.org');
  const questions = [...html.matchAll(/<button type="button" class="faq-q"[^>]*>([\s\S]*?)<\/button>[\s\S]*?<p>([\s\S]*?)<\/p>/g)].map(match => ({
    name: textOf(match[1]),
    text: textOf(match[2]),
  }));
  assert.equal(questions.length, 12);
  assert.equal(faq.mainEntity.length, questions.length);
  faq.mainEntity.forEach((entity, index) => {
    assert.equal(entity['@type'], 'Question');
    assert.equal(entity.name, questions[index].name);
    assert.equal(entity.acceptedAnswer['@type'], 'Answer');
    assert.equal(entity.acceptedAnswer.text, questions[index].text);
  });
  const faqJson = JSON.stringify(faq);
  assert.match(faqJson, /GST is not charged at this time/);
  assert.match(faqJson, /GST at 18%/);
  assert.match(faqJson, /full refund if cancelled before work starts|cancel before work starts/i);
});

test('llms.txt and negotiated markdown stay valid after the discoverability markup', async () => {
  const llms = read('llms.txt');
  assert.match(llms.split('\n')[0], /^# \S/);
  assert.match(llms, /₹15,000 one-time/);
  assert.equal(/GST/i.test(llms), false);
  const sitemap = read('sitemap.xml');
  assert.equal(sitemap.includes('github.com'), false);
  assert.equal(sitemap.includes(`${origin}/llms.txt`), true);
  const {htmlToMarkdown} = await import('./lib/html-to-markdown.mjs');
  const landing = read('decision-evaluator/index.html');
  const markdown = htmlToMarkdown(landing, {pageUrl: `${origin}/decision-evaluator/`});
  assert.match(markdown, /^\[Skip to main content\]/);
  assert.match(markdown, /^# Stop collecting design opinions/m);
  assert.equal(markdown.includes('<script'), false);
  assert.equal(markdown.includes('application/ld+json'), false);
  assert.match(markdown, /One branded review run with Raghvendra, a baseline and test plan, and a follow-up readout of what changed/);
  assert.match(markdown, /₹15,000/);
  const {buildManifest} = await import('./lib/agent-pages.mjs');
  const manifest = (await import('./lib/agent-manifest.mjs')).default;
  const fresh = await buildManifest(root);
  assert.equal(fresh.pages['/'].markdown, manifest.pages['/'].markdown);
  assert.equal(fresh.pages['/decision-evaluator/'].markdown, manifest.pages['/decision-evaluator/'].markdown);
  assert.equal(fresh.pages['/'].html, manifest.pages['/'].html);
  assert.equal(fresh.pages['/decision-evaluator/'].html, manifest.pages['/decision-evaluator/'].html);
});
