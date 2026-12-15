const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = __dirname;
const product = path.join(root, 'decision-evaluator');
const read = file => fs.readFileSync(file, 'utf8');
const landing = read(path.join(product, 'index.html'));
const review = read(path.join(product, 'decision-evaluator.html'));
const feedback = read(path.join(product, 'feedback.html'));
const privacy = read(path.join(product, 'privacy.html'));
const pay = 'https://rzp.io/rzp/O9NhPGpb';

function walk(dir) {
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

test('the product site is public and the studio tool is unchanged', () => {
  for (const file of [
    'index.html', 'decision-evaluator.html', 'feedback.html', 'privacy.html',
    'ten-heuristic-evaluation.html', 'dock.js', 'coach.js', 'motion.js',
    'evaluator-motion.js', 'data/site-data.js', 'fonts/inter-latin-normal-100900.woff2'
  ]) assert.equal(fs.existsSync(path.join(product, file)), true, file);
  assert.match(landing, /\/assets\/logo-elevate-thrive-light\.svg/);
  assert.match(landing, /href="\/favicon\.svg"/);
  assert.equal(landing.includes('c-cobalt-thrive'), false);
  for (const file of ['type-specimen.html', 'ux-qa-report.md', 'ten-heuristic-evaluation.md', 'evaluator-qa.mjs', 'data/README.md', 'product-infographics/SKILL.md']) {
    assert.equal(fs.existsSync(path.join(product, file)), false, file);
  }
  const studio = read(path.join(root, 'tools/decision-evaluator/index.html'));
  const home = read(path.join(root, 'index.html'));
  assert.match(studio, /Original practice implementation/);
  assert.equal(studio.includes(pay), false);
  assert.equal(studio.includes('XMBzdzwk'), false);
  assert.match(studio, /href="\/decision-evaluator\/">The founder-led pilot offer<\/a>/);
  assert.match(home, /href="\/work\/" class="btn-cobalt">View selected work/);
  assert.match(home, /href="\/decision-evaluator\/" class="hx-pilot-link">Start the pilot/);
  assert.match(home, /href="\/decision-evaluator\/" class="btn-outline">See the pilot/);
  assert.equal(home.includes('class="btn-cobalt">Start the pilot'), false);
  assert.equal(home.includes('XMBzdzwk'), false);
  assert.equal(home.includes('hx-eval-widget'), false);
  assert.match(home, /View all 19 projects/);
  assert.equal(read(path.join(root, 'navigation.js')).includes('/decision-evaluator'), false);
  assert.equal(read(path.join(root, 'privacy/index.html')).includes('Decision Evaluator'), false);
});

test('buy buttons use only the reusable payment page', () => {
  for (const file of walk(product)) {
    assert.equal(read(file).includes('XMBzdzwk'), false, file);
    assert.equal(read(file).includes('paste your Razorpay'), false, file);
  }
  assert.equal(landing.includes('PASTE_RAZORPAY'), false);
  assert.equal((landing.match(/https:\/\/rzp\.io\/rzp\/[A-Za-z0-9]+/g) || []).every(link => link === pay), true);
  assert.match(landing, new RegExp('id="razorpay-buy"[^>]*data-razorpay-link="' + pay.replace(/[.]/g, '\\.') + '"'));
  assert.equal(landing.includes('[Add: pilot duration, taxes/GST note, payment terms]'), false);
  assert.equal(landing.includes('GSTIN'), false);
  const pilotTerms = [
    'The team pilot is a founder-led, one-time engagement, not a subscription. It runs for 14 days from the agreed start date after payment. It includes one branded review of a chosen flow, a baseline and written test plan, and one follow-up readout, delivered directly by me. The Decision Evaluator is still being built, so this is an early pilot of a product in development, not a finished platform.',
    'The fee is ₹15,000, payable in full. GST is not charged at this time, as I am a solo entrepreneur and GST registration is in process. A receipt will be issued for the payment. Once GST registration is complete, this page and future invoices will be updated to include GST at 18%, as applicable.',
    'Payment is due in full at checkout, before the pilot starts, through the Razorpay payment page. If you cancel before work starts, you will receive a full refund to the original payment method, usually within 7–14 working days. Because this is an early pilot of a platform still being built, you will also receive a full refund if the pilot cannot be delivered as described, or if the product does not work as presented. Once work has started and the pilot is delivered as described, the fee is otherwise not refundable for a change of mind. For refunds or invoice questions, write to hello@raghvendrasingh.com.'
  ];
  for (const sentence of pilotTerms) assert.equal(landing.split(sentence).length - 1, 1, sentence.slice(0, 48));
  assert.equal(landing.split('International checkout is not available yet.').length - 1, 1);
  for (const retired of [
    'The team pilot is a one-time engagement, not a subscription.',
    'as GST registration is in process.',
    'refunds are given if the service is not delivered, is deficient, or is not as described'
  ]) assert.equal(landing.includes(retired), false, retired);
  const termsBeforeBuy = landing.indexOf('id="pilot-terms"') < landing.indexOf('id="razorpay-buy"');
  assert.equal(termsBeforeBuy, true);
  const vercel = read(path.join(root, 'vercel.json'));
  assert.match(vercel, /"source": "\/decision-evaluator"/);
  assert.match(vercel, /"destination": "\/decision-evaluator\/index\.html"/);
  const sitemap = read(path.join(root, 'sitemap.xml'));
  for (const url of [
    'https://www.raghvendrasingh.com/decision-evaluator/',
    'https://www.raghvendrasingh.com/decision-evaluator/feedback.html',
    'https://www.raghvendrasingh.com/decision-evaluator/privacy.html'
  ]) assert.ok(sitemap.includes(url), url);
  assert.equal(sitemap.includes('https://www.raghvendrasingh.com/decision-evaluator/decision-evaluator.html'), false);
  assert.equal(sitemap.includes('https://www.raghvendrasingh.com/resources/access/'), false);
});

test('a finished review offers a prominent feedback link', () => {
  assert.match(review, /id="review-feedback-cta"/);
  assert.match(review, /class="review-feedback-button" href="feedback\.html"/);
  assert.match(review, /element\('review-feedback-cta'\)\.hidden = !result/);
  assert.match(review, /class="micro" href="feedback\.html"/);
});

test('the tester form keeps the working fields and adds the tester loop', () => {
  assert.match(feedback, /You tried it\. Tell me what broke — and what you’d keep\. This takes a few minutes, and it comes only to me\./);
  assert.match(feedback, /id="fb-rating"/);
  assert.match(feedback, /name="rating"/);
  assert.match(feedback, /id="fb-problem"/);
  assert.match(feedback, /id="fb-changed"/);
  assert.match(feedback, /id="fb-quote"/);
  assert.match(feedback, /id="fb-name"/);
  assert.match(feedback, /id="fb-role"/);
  assert.match(feedback, /id="fb-email"/);
  assert.match(feedback, /I won’t add you to a list/);
  assert.match(feedback, /id="fb-comments"[^>]*required/);
  assert.match(feedback, /What worked, what broke, what confused you\. Be blunt\./);
  assert.match(feedback, /<input type="file" id="fb-upload"/);
  assert.match(feedback, /Would you recommend this to others in your community\?/);
  assert.match(feedback, /0 = not at all, 10 = absolutely\./);
  for (const score of ['0', '10']) assert.match(feedback, new RegExp('name="recommend" value="' + score + '"'));
  assert.match(feedback, /id="fb-community"/);
  assert.match(feedback, /Would you be willing to share this with that community\?/);
  assert.match(feedback, /No pressure\. If yes, I’ll send you a short share kit\. You stay in control of whether and when you post\./);
  assert.match(feedback, /name="repost" value="yes" required/);
  assert.match(feedback, /name="repost" value="no"/);
  assert.match(feedback, /You may quote the words I wrote, with my name and role as I entered them, on raghvendrasingh\.com or in a post about the Decision Evaluator\. I understand I can ask for a quote to be taken down at any time \(see the <a href="privacy\.html">privacy page<\/a>\)\./);
  const quote = feedback.match(/<input[^>]*id="fb-consent-quote"[^>]*>/)[0];
  const tag = feedback.match(/<input[^>]*id="fb-consent-tag"[^>]*>/)[0];
  assert.equal(quote.includes('checked'), false);
  assert.equal(tag.includes('checked'), false);
  assert.equal(feedback.includes('id="fb-consent"'), false);
  assert.match(feedback, /quoteBlocked\(val\('quote'\), f\['consent_quote'\]\.checked\)/);
  assert.match(privacy, /Saying you would share this with a community is not consent to quote/);
});

test('thank-you follows the score and does not invent a tester price', () => {
  const start = feedback.indexOf('function feedbackThanks');
  const end = feedback.indexOf('function quoteBlocked');
  const context = {};
  vm.runInNewContext(feedback.slice(start, end) + '\nthis.feedbackThanks=feedbackThanks;', context);
  const quoteStart = feedback.indexOf('function quoteBlocked');
  vm.runInNewContext(feedback.slice(quoteStart, feedback.indexOf('(function()', quoteStart)) + '\nthis.quoteBlocked=quoteBlocked;', context);
  for (const score of [7, 8, 9, 10]) {
    const high = context.feedbackThanks(score, false);
    assert.match(high.message, /tester-only offer on the founder-led pilot/);
    assert.match(high.message, /Price on request/);
    assert.equal(high.paymentUrl, pay);
    assert.equal(high.message.includes('₹'), false);
    assert.equal(high.shareKit, '');
  }
  for (const score of [0, 6]) {
    const low = context.feedbackThanks(score, true);
    assert.match(low.message, /Thank you for being direct/);
    assert.equal(low.paymentUrl, null);
    assert.equal(JSON.stringify(low).includes('rzp.io'), false);
    assert.match(low.shareNote, /short share kit/);
    assert.match(low.shareKit, /Suggested post \(edit freely\)/);
    assert.match(low.shareKit, /Free demo: https:\/\/www\.raghvendrasingh\.com\/decision-evaluator\/decision-evaluator\.html\?demo=review/);
  }
  const quiet = context.feedbackThanks(9, false);
  assert.equal(quiet.shareNote, '');
  assert.equal(context.quoteBlocked('A useful line.', false), true);
  assert.equal(context.quoteBlocked('A useful line.', true), false);
  assert.equal(context.quoteBlocked('   ', false), false);
});
