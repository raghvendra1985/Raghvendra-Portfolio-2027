const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');

test('one stable, static footer across portfolio shells', async () => {
  const {renderPortfolioFooter} = await import('./lib/portfolio-footer.mjs');
  let layout;
  for (const file of ['index.html','work/obzrv/index.html','about/index.html','learning/index.html','404.html','resources/access/index.html','newsletter/index.html']) {
    const original = readFileSync(path.join(__dirname,file),'utf8');
    const output = renderPortfolioFooter(original);
    assert.match(output, /href="\/portfolio-footer\.v1\.css\?v=audit-v10"/, file);
    assert.match(output, /href="\/basement-chrome\.css\?v=audit-v10"/, file);
    assert.match(output, /src="\/portfolio-footer\.v1\.js\?v=audit-v10"/, file);
    assert.match(output, /RAGHVENDRA\.27/, file);
    assert.equal(output.includes('RAGHVENDRA.26'), false, file);
    assert.match(output, /© Raghvendra Singh · Elevate Thrive 2027/, file);
    assert.equal(output.includes('Elevate Thrive 2026'), false, file);
    assert.match(output, /hello@raghvendrasingh\.com/, file);
    assert.match(output, /Delhi NCR · Global Remote · Dubai Relocation Apr 2027/, file);
    assert.equal(output.includes('Delhi NCR · IST · Global Remote'), false, file);
    assert.match(output, /id="top"/, file);
    assert.equal(output.match(/id="portfolio-footer"/g).length, 1, file);
    assert.equal((output.match(/id="motion-toggle"/g)||[]).length, (original.match(/id="motion-toggle"/g)||[]).length, file);
    const nav = output.match(/<div class="pf-main">[\s\S]*?<div class="pf-bottom">/)[0];
    layout ??= nav;
    assert.equal(nav, layout, file);
    assert.equal(renderPortfolioFooter(output), output, file);
  }
});

test('standalone tool and document interfaces do not get a portfolio footer', async () => {
  const {renderPortfolioFooter} = await import('./lib/portfolio-footer.mjs');
  for (const file of ['decision-evaluator/index.html','decision-evaluator/decision-evaluator.html','downloads/product-decision-canvas.html','about/directions/index.html']) {
    const original = readFileSync(path.join(__dirname,file),'utf8');
    assert.equal(renderPortfolioFooter(original), original, file);
  }
});
