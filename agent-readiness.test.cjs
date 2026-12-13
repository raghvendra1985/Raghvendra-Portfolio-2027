const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {spawn} = require('node:child_process');

const root = __dirname;
const browserAccept = 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8';

async function load() {
  const negotiate = await import('./lib/negotiate.mjs');
  const pages = await import('./lib/agent-pages.mjs');
  const tree = await import('./lib/public-tree.mjs');
  const manifest = (await import('./lib/agent-manifest.mjs')).default;
  return {negotiate, pages, tree, manifest};
}

function invoke(handler, {url, headers, method = 'GET'}) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 0,
      headers: {},
      setHeader(key, value) { this.headers[key] = value; },
      end(body) {
        const text = Buffer.isBuffer(body) ? body.toString('utf8') : (body == null ? '' : String(body));
        resolve({status: this.statusCode, headers: this.headers, body: text});
      },
    };
    Promise.resolve(handler({method, url, headers}, res)).catch(reject);
  });
}

function request(port, urlPath, headers) {
  return new Promise((resolve, reject) => {
    const req = http.request({hostname: '127.0.0.1', port, path: urlPath, method: 'GET', headers}, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('Accept q-values prefer markdown only when it outranks HTML', async () => {
  const {preferredType} = await import('./lib/negotiate.mjs');
  assert.equal(preferredType('text/markdown'), 'text/markdown');
  assert.equal(preferredType('text/markdown, text/html;q=0.9'), 'text/markdown');
  assert.equal(preferredType('text/html;q=0, text/markdown'), 'text/markdown');
  assert.equal(preferredType('text/markdown, text/html'), 'text/markdown');
  assert.equal(preferredType('text/html'), 'text/html');
  assert.equal(preferredType('text/html, text/markdown;q=0.9'), 'text/html');
  assert.equal(preferredType(browserAccept), 'text/html');
  assert.equal(preferredType('*/*'), 'text/html');
  assert.equal(preferredType(null), 'text/html');
  assert.equal(preferredType(''), 'text/html');
  assert.equal(preferredType('application/json'), null);
});

test('homepage markdown reflects visible copy and skips hidden legacy blocks', async () => {
  const {manifest} = await load();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const page = manifest.pages['/'];
  assert.equal(page.html, html);
  assert.equal(page.markdown.includes('<script'), false);
  assert.equal(page.markdown.includes('<!doctype'), false);
  assert.match(page.markdown, /Principal Product Designer and design leader/);
  assert.match(page.markdown, /₹15,000/);
  assert.match(page.markdown, /one branded review, a baseline and test plan, and a follow-up readout/);
  assert.match(page.markdown, /19 projects/);
  assert.match(page.markdown, /NID, NIFT, and IIAD/);
  assert.match(page.markdown, /https:\/\/www\.raghvendrasingh\.com\/decision-evaluator\//);
  assert.match(page.markdown, /What brings you here\?/);
  assert.equal(page.markdown.includes('Design better products'), false);
  assert.equal(page.markdown.includes('He built'), false);
  assert.equal(page.markdown.includes('measurement window'), false);
  assert.ok(page.markdown.length > 200);
});

test('checked-in negotiated pages stay in sync with the HTML', async () => {
  const {pages, manifest} = await load();
  const fresh = await pages.buildManifest(root);
  assert.deepEqual(Object.keys(fresh.pages).sort(), Object.keys(manifest.pages).sort());
  for (const key of Object.keys(fresh.pages)) {
    assert.equal(fresh.pages[key].markdown, manifest.pages[key].markdown, `${key} markdown is stale; run npm run build`);
    assert.equal(fresh.pages[key].html, manifest.pages[key].html, `${key} html is stale; run npm run build`);
    assert.equal(fresh.pages[key].canonical, manifest.pages[key].canonical);
  }
  assert.deepEqual(fresh.aliases, manifest.aliases);
  assert.deepEqual(fresh.paths, manifest.paths);
});

test('text/markdown and text/html negotiate without mixing bodies', async () => {
  const {negotiate: negotiator, manifest} = await load();
  const negotiate = negotiator.negotiate;
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const markdown = negotiate({pathname: '/', accept: 'text/markdown', manifest});
  assert.equal(markdown.pass, false);
  assert.equal(markdown.status, 200);
  assert.equal(markdown.headers['Content-Type'], 'text/markdown; charset=utf-8');
  assert.equal(markdown.headers.Vary, 'Accept');
  assert.match(markdown.headers['Cache-Control'], /s-maxage=\d+/);
  assert.equal(markdown.headers['Vercel-CDN-Cache-Control'].includes('s-maxage'), true);
  assert.match(markdown.body, /# Principal Product Designer and design leader/);
  assert.equal(markdown.body.includes('<html'), false);

  const browser = negotiate({pathname: '/', accept: browserAccept, manifest});
  const explicit = negotiate({pathname: '/', accept: 'text/html', manifest});
  const missing = negotiate({pathname: '/', accept: null, manifest});
  for (const result of [browser, explicit, missing]) {
    assert.equal(result.pass, false);
    assert.equal(result.status, 200);
    assert.equal(result.variant, 'html');
    assert.equal(result.headers['Content-Type'], 'text/html; charset=utf-8');
    assert.equal(result.headers.Vary, 'Accept');
    assert.match(result.headers['Cache-Control'], /s-maxage=\d+/);
    assert.equal(result.body, html);
  }
  assert.notEqual(markdown.body, explicit.body);

  const work = negotiate({pathname: '/work', accept: 'text/markdown', manifest});
  assert.equal(work.status, 200);
  assert.equal(work.headers['Content-Type'], 'text/markdown; charset=utf-8');
  assert.match(work.body, /#|##/);
  const about = negotiate({pathname: '/about/', accept: 'text/html', manifest});
  assert.equal(about.body, fs.readFileSync(path.join(root, 'about/index.html'), 'utf8'));
});

test('missing paths return markdown 404s and leave HTML 404s to the platform', async () => {
  const {negotiate: negotiator, manifest} = await load();
  const {negotiate, markdownNotFound} = negotiator;
  const missing = '/some-path-that-does-not-exist';
  const markdown = negotiate({pathname: missing, accept: 'text/markdown', manifest});
  assert.equal(markdown.pass, false);
  assert.equal(markdown.status, 404);
  assert.equal(markdown.headers['Content-Type'], 'text/markdown; charset=utf-8');
  assert.equal(markdown.headers.Vary, 'Accept');
  assert.equal(markdown.headers['Cache-Control'], 'private, no-store');
  assert.equal(markdown.headers['Vercel-CDN-Cache-Control'], 'no-store');
  assert.ok(markdown.body.length >= 20);
  assert.match(markdown.body, /not found/i);
  assert.match(markdown.body, /\/llms\.txt/);
  assert.match(markdown.body, /\/sitemap\.xml/);
  assert.match(markdown.body, /https:\/\/www\.raghvendrasingh\.com\//);
  assert.equal(markdown.body, markdownNotFound(missing));

  for (const accept of ['text/html', browserAccept, null, 'application/json']) {
    const html = negotiate({pathname: missing, accept, manifest});
    assert.equal(html.pass, true, String(accept));
    assert.equal(html.headers.Vary, 'Accept');
  }

  const realCase = negotiate({pathname: '/work/nye-team/', accept: 'text/markdown', manifest});
  assert.equal(realCase.pass, true);
  const css = negotiate({pathname: '/styles.css', accept: 'text/markdown', manifest});
  assert.equal(css.pass, true);
  assert.deepEqual(css.headers, {});
  const escape = negotiate({pathname: '/../package.json', accept: 'text/markdown', manifest});
  assert.equal(escape.status, 404);
});

test('llms.txt follows the llmstxt.org shape and names the published jobs', () => {
  const llms = fs.readFileSync(path.join(root, 'llms.txt'), 'utf8');
  const lines = llms.split('\n');
  assert.match(lines[0], /^# \S/);
  assert.equal(lines[1], '');
  assert.match(lines[2], /^> \S/);
  assert.match(llms, /^## When to use this$/m);
  assert.match(llms, /^## Pages$/m);
  assert.match(llms, /^- \[[^\]]+\]\(https:\/\/www\.raghvendrasingh\.com\/[^)]*\): /m);
  assert.match(llms, /₹15,000 one-time/);
  assert.match(llms, /one branded review, a baseline and test plan, and a follow-up readout/);
  assert.match(llms, /clarity, recovery, effort, and feedback/);
  assert.match(llms, /https:\/\/www\.raghvendrasingh\.com\/decision-evaluator\//);
  assert.match(llms, /buy button/);
  assert.match(llms, /no purchase API/i);
  assert.match(llms, /https:\/\/www\.raghvendrasingh\.com\/tools\/decision-evaluator\//);
  assert.match(llms, /stay in the browser/i);
  assert.match(llms, /https:\/\/www\.raghvendrasingh\.com\/work\//);
  assert.match(llms, /19 projects/);
  assert.match(llms, /NID, NIFT, and IIAD/);
  assert.match(llms, /Link the user to the page/);
  assert.equal(/GST/i.test(llms), false);
  assert.match(llms, /hello@raghvendrasingh\.com/);
  assert.match(llms, /https:\/\/www\.raghvendrasingh\.com\/cv\.pdf/);
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.equal(sitemap.includes('https://www.raghvendrasingh.com/llms.txt'), false);
  const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
  assert.match(robots, /Sitemap: https:\/\/www\.raghvendrasingh\.com\/sitemap\.xml/);
  assert.match(robots, /https:\/\/www\.raghvendrasingh\.com\/llms\.txt/);
});

test('homepage Person JSON-LD description matches the visible hero', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(block, 'JSON-LD block');
  const data = JSON.parse(block[1]);
  assert.equal(data['@context'], 'https://schema.org');
  assert.equal(data['@type'], 'Person');
  assert.equal(data.name, 'Raghvendra Singh');
  const visible = html.replace(block[0], '');
  for (const part of [
    'Principal Product Designer and design leader: 14+ years building design teams, design systems and AI-assisted products.',
    'I help hiring managers judge a design leader, and I help product teams ship design systems and AI-assisted products.',
  ]) {
    assert.ok(data.description.includes(part), part);
    assert.ok(visible.includes(part), part);
  }
});

test('edge middleware rewrites markdown before the filesystem, and the API still renders it', async () => {
  assert.equal(fs.existsSync(path.join(root, 'middleware.mjs')), false);
  assert.equal(fs.existsSync(path.join(root, 'proxy.js')), false);
  const middleware = fs.readFileSync(path.join(root, 'middleware.js'), 'utf8');
  assert.match(middleware, /runtime:\s*'edge'/);
  assert.equal(middleware.includes('agent-manifest'), false);
  assert.match(middleware, /from '@vercel\/functions'/);
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  assert.equal(vercel.proxy, undefined);
  assert.equal(vercel.cleanUrls, false);
  assert.equal(/edge/.test(JSON.stringify(vercel)), false);
  assert.equal(vercel.functions['api/enquiry.js'].maxDuration, 10);
  assert.equal(vercel.functions['api/markdown.js'].includeFiles, 'lib/**');
  assert.equal(vercel.rewrites.some(rule => String(rule.destination).startsWith('/api/markdown')), false);
  assert.equal(vercel.rewrites[0].source, '/decision-evaluator');
  assert.equal(vercel.rewrites[0].destination, '/decision-evaluator/index.html');
  assert.equal(vercel.headers[0].headers[0].key, 'Vary');
  assert.equal(vercel.headers[0].headers[0].value, 'Accept');
  const stripCors = vercel.routes.find(rule =>
    rule.transforms?.some(transform => transform.op === 'delete' && transform.target?.key === 'Access-Control-Allow-Origin')
  );
  assert.equal(stripCors?.continue, true);
  assert.equal(stripCors?.src, '^/(?!api/markdown/?$).*$');
  const {markdownApiPath} = await import('./lib/negotiate.mjs');
  const browser = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';
  assert.equal(markdownApiPath('/', 'text/markdown'), '/api/markdown?path=%2F');
  assert.equal(markdownApiPath('/work/', 'text/markdown'), '/api/markdown?path=%2Fwork%2F');
  assert.equal(markdownApiPath('/some-path-that-does-not-exist', 'text/markdown'), '/api/markdown?path=%2Fsome-path-that-does-not-exist');
  assert.equal(markdownApiPath('/', 'text/html'), null);
  assert.equal(markdownApiPath('/', browser), null);
  assert.equal(markdownApiPath('/716209245cccf7a400db73c14a3f76e2.txt', 'text/markdown'), null);
  assert.equal(markdownApiPath('/llms.txt', 'text/markdown'), null);
  assert.equal(markdownApiPath('/styles.css', 'text/markdown'), null);
  const {requestPath} = require('./api/markdown.js');
  assert.equal(requestPath('/api/markdown'), '/');
  assert.equal(requestPath('/api/markdown?path=%2Fwork%2F'), '/work/');
  assert.equal(requestPath('/api/markdown?path=%2Fsome-path-that-does-not-exist'), '/some-path-that-does-not-exist');
  assert.equal(requestPath('/api/markdown/some-path-that-does-not-exist'), '/some-path-that-does-not-exist');
  const handler = require('./api/markdown.js');
  const {negotiate, manifest} = await load();
  const home = await invoke(handler, {url: '/api/markdown', headers: {accept: 'text/markdown'}});
  assert.equal(home.status, 200);
  assert.equal(home.headers['Content-Type'], 'text/markdown; charset=utf-8');
  assert.equal(home.headers.Vary, 'Accept');
  assert.match(home.body, /# Principal Product Designer and design leader/);
  const html = await invoke(handler, {url: '/api/markdown', headers: {accept: 'text/html'}});
  assert.equal(html.status, 200);
  assert.equal(html.headers['Content-Type'], 'text/html; charset=utf-8');
  assert.equal(html.body, manifest.pages['/'].html);
  const missing = await invoke(handler, {url: '/api/markdown?path=%2Fsome-path-that-does-not-exist', headers: {accept: 'text/markdown'}});
  assert.equal(missing.status, 404);
  assert.match(missing.headers['Content-Type'], /^text\/markdown/);
  assert.ok(missing.body.length >= 20);
  assert.match(missing.body, /not found/i);
  assert.match(missing.body, /https:\/\/www\.raghvendrasingh\.com\//);
  assert.match(missing.body, /\/llms\.txt/);
  assert.match(missing.body, /\/sitemap\.xml/);
  assert.equal(negotiate.preferredType('text/markdown'), 'text/markdown');
  const {tree} = await load();
  const files = await tree.walkPublic(root);
  assert.equal(files.includes('middleware.js'), false);
  assert.equal(files.includes('api/markdown.js'), false);
  assert.equal(files.includes('lib/agent-manifest.mjs'), false);
  assert.equal(files.includes('api/enquiry.js'), false);
  assert.equal(files.includes('index.html'), true);
  assert.equal(files.includes('llms.txt'), true);
  assert.ok(fs.readFileSync(path.join(root, 'package.json'), 'utf8').includes('@vercel/functions'));
});

test('the dev server negotiates markdown, keeps HTML bytes, and 404s in markdown', {timeout: 15000}, async () => {
  const port = 4591;
  const child = spawn(process.execPath, ['scripts/serve.mjs', '--port', String(port)], {cwd: root, stdio: ['ignore', 'pipe', 'pipe']});
  let logs = '';
  child.stdout.on('data', chunk => { logs += chunk; });
  child.stderr.on('data', chunk => { logs += chunk; });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`server did not start\n${logs}`)), 8000);
      child.stdout.on('data', () => {
        if (logs.includes(`127.0.0.1:${port}`)) {
          clearTimeout(timer);
          resolve();
        }
      });
      child.on('exit', code => {
        clearTimeout(timer);
        reject(new Error(`server exited ${code}\n${logs}`));
      });
    });
    const htmlFile = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const markdown = await request(port, '/', {Accept: 'text/markdown'});
    assert.equal(markdown.status, 200);
    assert.equal(markdown.headers['content-type'], 'text/markdown; charset=utf-8');
    assert.match(markdown.headers.vary, /Accept/);
    assert.match(markdown.body, /₹15,000/);
    assert.equal(markdown.body.includes('<html'), false);
    const html = await request(port, '/', {Accept: 'text/html'});
    assert.equal(html.status, 200);
    assert.equal(html.headers['content-type'], 'text/html; charset=utf-8');
    assert.match(html.headers.vary, /Accept/);
    assert.equal(html.body, htmlFile);
    const browser = await request(port, '/', {Accept: browserAccept});
    assert.equal(browser.body, htmlFile);
    const missing = await request(port, '/some-path-that-does-not-exist', {Accept: 'text/markdown'});
    assert.equal(missing.status, 404);
    assert.equal(missing.headers['content-type'], 'text/markdown; charset=utf-8');
    assert.match(missing.headers.vary, /Accept/);
    assert.ok(missing.body.length >= 20);
    assert.match(missing.body, /\/llms\.txt/);
    assert.match(missing.body, /\/sitemap\.xml/);
    const html404 = await request(port, '/some-path-that-does-not-exist', {Accept: 'text/html'});
    assert.equal(html404.status, 404);
    assert.equal(html404.headers['content-type'], 'text/plain; charset=utf-8');
    assert.equal(html404.body, 'Page not found');
    assert.match(html404.headers.vary, /Accept/);
  } finally {
    child.kill();
  }
});
