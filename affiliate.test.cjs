const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function boot(window) {
  let handler;
  const context = {
    document: {
      querySelector() { return null; },
      addEventListener(type, fn) { if (type === 'click') handler = fn; }
    },
    window
  };
  vm.runInNewContext(fs.readFileSync(__dirname + '/site.js', 'utf8'), context);
  return handler;
}

const link = {
  getAttribute(name) {
    return {'data-affiliate': 'coolors', 'data-affiliate-placement': 'tools'}[name] || '';
  }
};

test('affiliate click reports partner and placement when analytics are present', () => {
  const va = [];
  const captured = [];
  const handler = boot({
    va(kind, payload) { va.push([kind, payload]); },
    posthog: {capture(name, data) { captured.push([name, data]); }}
  });
  handler({target: {closest: sel => sel === '[data-affiliate]' ? link : null}});
  assert.equal(va.length, 1);
  assert.equal(va[0][0], 'event');
  assert.equal(va[0][1].name, 'affiliate_click');
  assert.equal(va[0][1].data.partner, 'coolors');
  assert.equal(va[0][1].data.placement, 'tools');
  assert.equal(captured.length, 1);
  assert.equal(captured[0][0], 'affiliate_click');
  assert.equal(captured[0][1].partner, 'coolors');
  assert.equal(captured[0][1].placement, 'tools');
});

test('affiliate click does nothing without a marked link or analytics', () => {
  const handler = boot({});
  assert.doesNotThrow(() => handler({target: {closest: () => link}}));
  assert.doesNotThrow(() => handler({target: {closest: () => null}}));
});
