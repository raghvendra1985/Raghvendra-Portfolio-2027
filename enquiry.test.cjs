const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {validateLead, deliverLead, enquiryHandler, resetEnquiryLimits} = require('./lib/enquiry.cjs');

const lead = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  phone: '',
  organisation: 'Northwind',
  interest: 'Product Design',
  challenge: 'The quoting step is too long.',
  intent: 'client',
  source: '/services/?for=client',
  consent: { reply: true, updates: false, whatsapp: false }
};

function response() {
  return { statusCode: 0, headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(body) { this.body = body; } };
}

test('a valid enquiry keeps the three consents and does not invent a phone', () => {
  const result = validateLead(lead);
  assert.equal(result.ok, true);
  assert.equal(result.lead.phone, '');
  assert.deepEqual(result.lead.consent, { reply: true, updates: false, whatsapp: false });
  assert.equal(result.lead.intent, 'client');
  assert.equal(result.lead.source, '/services/?for=client');
});

test('reply consent is required and WhatsApp needs a phone', () => {
  assert.equal(validateLead(Object.assign({}, lead, { consent: { reply: false, updates: true, whatsapp: false } })).error, 'consent_reply_required');
  assert.equal(validateLead(Object.assign({}, lead, { consent: { reply: true, updates: false, whatsapp: true } })).error, 'whatsapp_needs_phone');
  assert.equal(validateLead(Object.assign({}, lead, { phone: '98', consent: { reply: true, updates: false, whatsapp: true } })).error, 'invalid_phone');
});

test('source and webhook URLs cannot leave the site by trickery', () => {
  assert.equal(validateLead(Object.assign({}, lead, { source: 'https://evil.example' })).error, 'invalid_source');
  assert.equal(validateLead(Object.assign({}, lead, { source: '//evil.example' })).error, 'invalid_source');
});

test('without a sheet URL nothing is fetched or echoed', async () => {
  let called = false;
  const result = await deliverLead(lead, {}, () => { called = true; });
  assert.equal(called, false);
  assert.equal(result.stored, false);
  assert.equal(result.delivery, 'unconfigured');
  const res = response();
  resetEnquiryLimits();
  await enquiryHandler({ method: 'POST', headers: { host: 'www.raghvendrasingh.com', origin: 'https://www.raghvendrasingh.com', 'x-forwarded-for': '203.0.113.10' }, body: lead }, res, { env: {}, fetchImpl() { throw new Error('no'); } });
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.includes('asha@example.com'), false);
  assert.equal(JSON.parse(res.body).stored, false);
});

test('a https sheet webhook receives the lead and an http URL is refused', async () => {
  let sent;
  const res = response();
  resetEnquiryLimits();
  await enquiryHandler({ method: 'POST', headers: { host: 'preview.vercel.app', origin: 'https://preview.vercel.app', 'x-forwarded-for': '203.0.113.11' }, body: lead }, res, {
    env: { GOOGLE_SHEET_WEBHOOK_URL: 'https://script.google.com/macros/s/abc/exec', ENQUIRY_TO: 'hello@raghvendrasingh.com' },
    fetchImpl: async (url, init) => { sent = { url, body: JSON.parse(init.body), init }; return { ok: true }; }
  });
  assert.equal(res.statusCode, 200);
  assert.equal(sent.url, 'https://script.google.com/macros/s/abc/exec');
  assert.equal(sent.body.email, 'asha@example.com');
  assert.equal(sent.body.to, 'hello@raghvendrasingh.com');
  assert.equal(sent.body.consent.updates, false);
  const blocked = await deliverLead(lead, { GOOGLE_SHEET_WEBHOOK_URL: 'http://sheet.example/hook' }, () => { throw new Error('fetched'); });
  assert.equal(blocked.delivery, 'misconfigured');
  assert.equal(sent.init.redirect, 'manual');
});

function webhookReply(status, location) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get(name) { return name.toLowerCase() === 'location' ? location : null; } }
  };
}

test('a sheet webhook 302 to the Apps Script result host is stored', async () => {
  const logs = [];
  const original = console.info;
  console.info = (line) => logs.push(String(line));
  let calls = 0;
  try {
    const result = await deliverLead(lead, { GOOGLE_SHEET_WEBHOOK_URL: 'https://script.google.com/macros/s/abc/exec' }, async (url, init) => {
      calls += 1;
      assert.equal(init.method, 'POST');
      assert.equal(init.redirect, 'manual');
      assert.equal(url, 'https://script.google.com/macros/s/abc/exec');
      return webhookReply(302, 'https://script.googleusercontent.com/macros/echo?user_content_key=example');
    });
    assert.equal(calls, 1);
    assert.equal(result.stored, true);
    assert.equal(result.status, 200);
    assert.equal(result.delivery, 'sheet');
    assert.deepEqual(logs.map((line) => JSON.parse(line)), [{ enquiry_upstream_status: 302 }]);
    assert.equal(logs[0].includes('user_content_key'), false);
    assert.equal(logs[0].includes('asha@'), false);
    assert.equal(logs[0].includes('script.google'), false);
  } finally {
    console.info = original;
  }
});

test('a sheet webhook redirect to a sign-in host is not stored', async () => {
  const logs = [];
  const original = console.info;
  console.info = (line) => logs.push(String(line));
  try {
    const result = await deliverLead(lead, { GOOGLE_SHEET_WEBHOOK_URL: 'https://script.google.com/macros/s/abc/exec' }, async () => webhookReply(302, 'https://accounts.google.com/ServiceLogin'));
    assert.equal(result.stored, false);
    assert.equal(result.status, 502);
    assert.deepEqual(JSON.parse(logs[0]), { enquiry_upstream_status: 302 });
    assert.equal(logs[0].includes('accounts.google.com'), false);
    assert.equal(logs[0].includes('asha@'), false);
  } finally {
    console.info = original;
  }
});

test('a sheet webhook 500 is not stored and the log is only the status', async () => {
  const logs = [];
  const original = console.info;
  console.info = (line) => logs.push(String(line));
  try {
    const result = await deliverLead(lead, { GOOGLE_SHEET_WEBHOOK_URL: 'https://script.google.com/macros/s/abc/exec' }, async () => webhookReply(500));
    assert.equal(result.stored, false);
    assert.equal(result.delivery, 'upstream');
    assert.deepEqual(JSON.parse(logs[0]), { enquiry_upstream_status: 500 });
  } finally {
    console.info = original;
  }
});

test('a sheet webhook that does not answer is not stored', async () => {
  const logs = [];
  const original = console.info;
  console.info = (line) => logs.push(String(line));
  try {
    const result = await deliverLead(lead, { GOOGLE_SHEET_WEBHOOK_URL: 'https://script.google.com/macros/s/abc/exec' }, async () => { throw new Error('https://script.google.com/macros/s/abc/exec refused'); });
    assert.equal(result.stored, false);
    assert.equal(result.status, 502);
    assert.deepEqual(JSON.parse(logs[0]), { enquiry_upstream_status: 0 });
    assert.equal(logs[0].includes('script.google'), false);
  } finally {
    console.info = original;
  }
});

test('another site cannot post an enquiry', async () => {
  const res = response();
  resetEnquiryLimits();
  await enquiryHandler({ method: 'POST', headers: { host: 'www.raghvendrasingh.com', origin: 'https://evil.example', 'x-forwarded-for': '203.0.113.12' }, body: lead }, res, { env: {} });
  assert.equal(res.statusCode, 403);
});

const sheetEnv = { GOOGLE_SHEET_WEBHOOK_URL: 'https://script.google.com/macros/s/abc/exec' };
const now = 1_700_000_000_000;

function postEnquiry(body, fetchImpl, ip) {
  const res = response();
  return enquiryHandler({
    method: 'POST',
    headers: { host: 'www.raghvendrasingh.com', origin: 'https://www.raghvendrasingh.com', 'x-forwarded-for': ip },
    body
  }, res, { env: sheetEnv, fetchImpl, now }).then(() => res);
}

test('a filled honeypot is not delivered and still looks accepted', async () => {
  const logs = [];
  const original = console.info;
  console.info = (line) => logs.push(String(line));
  let called = false;
  try {
    resetEnquiryLimits();
    const res = await postEnquiry(Object.assign({}, lead, { company_website: 'https://spam.example', form_loaded_at: now - 10000 }), async () => { called = true; return { ok: true }; }, '203.0.113.21');
    assert.equal(called, false);
    assert.equal(res.statusCode >= 200 && res.statusCode < 300, true);
    const body = JSON.parse(res.body);
    assert.deepEqual(body, { ok: true, stored: false, dropped: true });
    assert.equal(res.body.includes('asha@example.com'), false);
    assert.equal(res.body.includes('spam.example'), false);
    assert.equal(logs.length, 1);
    const entry = JSON.parse(logs[0]);
    assert.deepEqual(Object.keys(entry).sort(), ['count', 'enquiry_dropped']);
    assert.equal(entry.enquiry_dropped, 'honeypot');
    assert.equal(entry.count, 1);
    assert.equal(logs[0].includes('asha@'), false);
    assert.equal(logs[0].includes('spam.example'), false);
  } finally {
    console.info = original;
  }
});

test('a submit under 3 seconds is not delivered', async () => {
  let called = false;
  const original = console.info;
  console.info = () => {};
  try {
    resetEnquiryLimits();
    const res = await postEnquiry(Object.assign({}, lead, { company_website: '', form_loaded_at: now - 2999 }), async () => { called = true; return { ok: true }; }, '203.0.113.22');
    assert.equal(called, false);
    assert.equal(res.statusCode >= 200 && res.statusCode < 300, true);
    assert.deepEqual(JSON.parse(res.body), { ok: true, stored: false, dropped: true });
    assert.equal(res.body.includes('asha@example.com'), false);
  } finally {
    console.info = original;
  }
});

test('a normal submit after the form has been open is delivered', async () => {
  let sent;
  resetEnquiryLimits();
  const res = await postEnquiry(Object.assign({}, lead, { company_website: '', form_loaded_at: now - 10000 }), async (url, init) => { sent = JSON.parse(init.body); return { ok: true }; }, '203.0.113.23');
  assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(res.body).stored, true);
  assert.equal(sent.email, 'asha@example.com');
  assert.equal(sent.company_website, undefined);
  assert.equal(sent.form_loaded_at, undefined);
});

test('a missing form load time is still delivered', async () => {
  let called = false;
  resetEnquiryLimits();
  const res = await postEnquiry(lead, async () => { called = true; return { ok: true }; }, '203.0.113.24');
  assert.equal(called, true);
  assert.equal(JSON.parse(res.body).stored, true);
});

function bootEnquiryClient(reply) {
  const tracked = [];
  const form = {
    elements: { interest: { options: [{ value: 'Product Design' }], value: 'Product Design' }, form_loaded_at: { value: '' } },
    reportValidity: () => true,
    reset() { this.resetCalled = true; },
    addEventListener(type, fn) { this.listeners[type] = fn; },
    listeners: {}
  };
  const nodes = {
    '.menu': { attributes: { 'aria-expanded': 'false' }, getAttribute(k) { return this.attributes[k]; }, setAttribute(k, v) { this.attributes[k] = v; }, addEventListener() {}, focus() {} },
    '#navigation': { classList: { toggle() {}, remove() {}, contains() { return false; } }, addEventListener() {} },
    '#project-brief': form,
    '#email-fallback': { hidden: true },
    '#brief-status': {}
  };
  const context = {
    document: { querySelector: (selector) => nodes[selector], addEventListener() {} },
    location: { search: '', href: '', pathname: '/services/' },
    URLSearchParams,
    encodeURIComponent,
    FormData: class { get(key) { return { name: 'Asha Rao', email: 'asha@example.com', interest: 'Product Design', challenge: 'The quoting step is too long.', company_website: '', form_loaded_at: '1' }[key] || ''; } },
    fetch: async () => ({ ok: reply.ok, status: reply.status, json: async () => reply.body }),
    Promise,
    Date,
    JSON,
    window: { etTrack(name) { tracked.push(name); } },
    sessionStorage: { getItem: () => '{}' },
    localStorage: { getItem: () => '' }
  };
  vm.runInNewContext(fs.readFileSync(__dirname + '/site.js', 'utf8'), context);
  return { form, nodes, context, tracked };
}

async function submitEnquiry(reply) {
  const client = bootEnquiryClient(reply);
  client.form.listeners.submit({ preventDefault() {} });
  await new Promise((resolve) => setTimeout(resolve, 0));
  return client;
}

test('a dropped reply shows success without a submit event, a fallback event, or a mailto draft', async () => {
  const client = await submitEnquiry({ ok: true, status: 200, body: { ok: true, stored: false, dropped: true } });
  assert.deepEqual(client.tracked, []);
  assert.equal(client.context.location.href, '');
  assert.equal(client.nodes['#email-fallback'].hidden, true);
  assert.equal(client.nodes['#brief-status'].textContent, 'Enquiry received. It will be used only for the choices you ticked.');
  assert.equal(client.form.resetCalled, true);
});

test('a stored reply still records advisory_enquiry_submit and a failure still opens the draft', async () => {
  const stored = await submitEnquiry({ ok: true, status: 200, body: { ok: true, stored: true, delivery: 'sheet' } });
  assert.deepEqual(stored.tracked, ['advisory_enquiry_submit']);
  assert.equal(stored.context.location.href, '');
  const failed = await submitEnquiry({ ok: false, status: 503, body: { ok: false, stored: false, delivery: 'unconfigured' } });
  assert.deepEqual(failed.tracked, ['advisory_enquiry_fallback']);
  assert.match(failed.context.location.href, /^mailto:hello@raghvendrasingh\.com/);
  assert.equal(failed.nodes['#email-fallback'].hidden, false);
});

test('the services form keeps the honeypot off screen and out of the mailto draft', () => {
  const html = fs.readFileSync(__dirname + '/services/index.html', 'utf8');
  const form = html.slice(html.indexOf('<form id="project-brief"'), html.indexOf('</form>', html.indexOf('<form id="project-brief"')));
  const honeypot = form.match(/<div class="hp-field"[\s\S]*?<\/div>/)[0];
  assert.match(honeypot, /aria-hidden="true"/);
  assert.match(honeypot, /name="company_website"/);
  assert.match(honeypot, /tabindex="-1"/);
  assert.match(honeypot, /autocomplete="off"/);
  assert.equal(/display:\s*none/.test(honeypot), false);
  assert.match(form, /name="form_loaded_at"/);
  const css = fs.readFileSync(__dirname + '/forms.css', 'utf8');
  const rule = css.slice(css.indexOf('#project-brief .hp-field{'), css.indexOf('}', css.indexOf('#project-brief .hp-field{')) + 1);
  assert.match(rule, /left:-10000px/);
  assert.equal(/display:\s*none/.test(rule), false);
  const site = fs.readFileSync(__dirname + '/site.js', 'utf8');
  const draft = site.slice(site.indexOf('function openDraft'), site.indexOf('async function sendLead'));
  assert.match(draft, /advisory_enquiry_fallback/);
  assert.equal(draft.includes('company_website'), false);
  assert.equal(draft.includes('advisory_enquiry_submit'), false);
  const stored = site.slice(site.indexOf('if (response.ok && result.stored)'), site.indexOf('const blocked'));
  assert.match(stored, /advisory_enquiry_submit/);
  assert.match(site, /company_website: data\.get\('company_website'\)/);
  assert.match(site, /form_loaded_at: data\.get\('form_loaded_at'\)/);
});

test('the services form has an optional phone, three unticked consents, and a privacy link', () => {
  const html = fs.readFileSync(__dirname + '/services/index.html', 'utf8');
  assert.match(html, /id="phone"[^>]*name="phone"/);
  assert.equal(html.includes('id="phone" required'), false);
  for (const name of ['consent_reply', 'consent_updates', 'consent_whatsapp']) {
    const field = html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`))[0];
    assert.equal(field.includes('checked'), false, name);
  }
  assert.equal(html.includes('href="/privacy/"'), false);
});

test('privacy, robots, sitemap, and llms.txt are public drafts without invented claims', () => {
  const privacy = fs.readFileSync(__dirname + '/privacy/index.html', 'utf8');
  assert.match(privacy, /not legal advice/i);
  assert.match(privacy, /Digital Personal Data Protection Act, 2023/);
  assert.match(privacy, /Draft/);
  const robots = fs.readFileSync(__dirname + '/robots.txt', 'utf8');
  assert.match(robots, /Sitemap: https:\/\/www\.raghvendrasingh\.com\/sitemap\.xml/);
  const sitemap = fs.readFileSync(__dirname + '/sitemap.xml', 'utf8');
  for (const path of ['/', '/work/', '/services/', '/about/', '/learning/', '/newsletter/', '/resources/', '/tools/']) {
    assert.match(sitemap, new RegExp('https://www\\.raghvendrasingh\\.com' + path.replace(/[/?]/g, '\\$&')));
  }
  assert.equal(sitemap.includes('https://www.raghvendrasingh.com/privacy/'), false);
  const llms = fs.readFileSync(__dirname + '/llms.txt', 'utf8');
  assert.match(llms, /hello@raghvendrasingh\.com/);
  assert.match(llms, /https:\/\/www\.raghvendrasingh\.com\/cv\.pdf/);
  assert.equal(llms.includes('/privacy/'), false);
  const site = fs.readFileSync(__dirname + '/site.js', 'utf8');
  assert.match(site, /\/_vercel\/insights\/script\.js/);
  assert.equal(site.includes('googletagmanager'), false);
});
