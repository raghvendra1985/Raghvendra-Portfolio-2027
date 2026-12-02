const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const key = '716209245cccf7a400db73c14a3f76e2';

test('the IndexNow key file matches the workflow and skips the markdown rewrite', async () => {
  const keyFile = path.join(root, `${key}.txt`);
  assert.equal(fs.readFileSync(keyFile, 'utf8').trim(), key);
  assert.match(key, /^[a-zA-Z0-9-]{8,128}$/);
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/indexnow.yml'), 'utf8');
  assert.match(workflow, new RegExp(`INDEXNOW_KEY:\\s*${key}`));
  assert.match(workflow, /INDEXNOW_HOST:\s*www\.raghvendrasingh\.com/);
  assert.match(workflow, /https:\/\/api\.indexnow\.org\/indexnow/);
  assert.match(workflow, /keyLocation/);
  assert.match(workflow, /sitemap\.xml/);
  assert.match(workflow, /branches:\s*\[main\]/);
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const rewrite = vercel.rewrites.find(rule => rule.destination === '/api/markdown/$1');
  assert.match(rewrite.source, /\\.txt\$/);
  assert.equal(new RegExp(rewrite.source).test(`/${key}.txt`), false);
  const {walkPublic} = await import('./lib/public-tree.mjs');
  const files = await walkPublic(root);
  assert.equal(files.includes(`${key}.txt`), true);
});
