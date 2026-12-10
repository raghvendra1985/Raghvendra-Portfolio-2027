const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const products = {
  'ai-workflow-starter-kit': 'https://rzp.io/rzp/6zN91wN',
  'design-process-workshop': 'https://rzp.io/rzp/Yy6HgAeg',
  'concept-design-workshop': 'https://rzp.io/rzp/XQj1XObi',
  'design-elective-workshop': 'https://rzp.io/rzp/aa9H00Eh',
  'ux-ui-design-workshop': 'https://rzp.io/rzp/r1eReINi',
  'game-design-workshop': 'https://rzp.io/rzp/nJA6cJNr',
  'data-visualisation-workshop': 'https://rzp.io/rzp/bWPB47es'
};

function walk(dir) {
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.name === 'node_modules' || entry.name === '.git') return [];
    return entry.isDirectory() ? walk(full) : [full];
  });
}

test('each paid worksheet keeps India Razorpay and hides test checkout', () => {
  const index = fs.readFileSync(__dirname + '/resources/index.html', 'utf8');
  assert.equal(index.includes('Get access · ₹399'), false);
  assert.equal(index.includes('dodopayments.com'), false);
  assert.equal(index.includes('Dodo'), false);
  assert.match(index, /International checkout is not available yet/);
  assert.match(index, /emailed after payment/);
  for (const [slug, india] of Object.entries(products)) {
    const page = fs.readFileSync(__dirname + '/resources/' + slug + '/index.html', 'utf8');
    const gate = page.slice(page.indexOf('class="paid-gate"'), page.indexOf('</section>', page.indexOf('class="paid-gate"')));
    assert.equal(gate.includes('mailto:'), false, slug);
    assert.match(gate, new RegExp('href="' + india.replace(/[?]/g, '\\?') + '" target="_blank"'));
    assert.match(gate, /India · ₹399/);
    assert.equal(gate.includes('International · $4.99'), false, slug);
    assert.equal(gate.includes('dodopayments.com'), false, slug);
    assert.match(gate, /International checkout is not available yet/);
    assert.match(gate, /emailed after payment/);
    assert.equal(page.includes('dodopayments.com'), false, slug);
    assert.equal(page.includes('Dodo'), false, slug);
    assert.match(page, new RegExp('href="' + india.replace(/[?]/g, '\\?') + '" target="_blank"'));
    assert.match(index, new RegExp(india.replace(/[?]/g, '\\?') + '" target="_blank"'));
  }
});

test('public pages do not offer a Dodo test checkout', () => {
  const offenders = [];
  for (const file of walk(__dirname)) {
    if (!/\.(html|js|mjs|css|xml|json|md|txt)$/.test(file)) continue;
    if (file.endsWith('payments.test.cjs')) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (text.includes('dodopayments.com') || text.includes('Dodo Test Mode') || text.includes('Dodo')) offenders.push(path.relative(__dirname, file));
  }
  assert.deepEqual(offenders, []);
  const services = fs.readFileSync(__dirname + '/services/index.html', 'utf8');
  assert.equal(services.includes('rzp.io/rzp/6zN91wN'), false);
  assert.equal(services.includes('Book Session — India · ₹9,999'), false);
  assert.match(services, /₹9,999/);
  assert.match(services, /International checkout is not available yet/);
});

test('free worksheets do not gain payment links', () => {
  for (const slug of ['ai-opportunity-audit', 'design-thinking-workshop', 'portfolio-development-workshop', 'product-decision-canvas']) {
    const page = fs.readFileSync(__dirname + '/resources/' + slug + '/index.html', 'utf8');
    assert.equal(page.includes('rzp.io'), false, slug);
    assert.equal(page.includes('dodopayments.com'), false, slug);
  }
});
