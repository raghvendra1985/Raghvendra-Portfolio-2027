const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'decision-evaluator');
const html=fs.readFileSync(path.join(root,'decision-evaluator.html'),'utf8');
const readFileSync=fs.readFileSync;
const script = html.split('<script>').find((block) => block.includes('const criteria = ')).split('</script>')[0];
const take = (start, end) => {
  const from = script.indexOf(start);
  const to = script.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, start);
  return script.slice(from, to);
};
const state = {
  input: {
    flow: 'Sample checkout', values: ['2', '2', '1', '1'],
    evidence: ['', '', '', 'Pending state is unclear.'],
    sources: ['', '', '', 'usability'], notes: 'Recheck with participants.',
    business: { goal: 'Completion', rating: 'below', evidence: '6 of 10 against a target of 8.' }
  },
  recommendation: { title: 'Prioritize status', fix: 'Show pending state.', test: 'Introduce a delay.' }
};
const context = vm.createContext({
  URL, state, readInputs: () => state.input, guidance: () => state.recommendation
});
vm.runInContext([
  take('const criteria = ', 'const benchmarks = '),
  take('const sourceLabels = ', 'const key = '),
  take('const businessLabels = ', 'const bookmarkKey = '),
  take('function calculate(', 'function readInputs('),
  take('const countFields = ', 'const businessLabels = '),
  take('function businessStatus(', 'function updateBookmarks('),
  take('function markdown(', 'function restore('),
  take('function parseReference(', 'function updateReference('),
  take('function attentionCsv(', "element('attention-download').addEventListener")
].join('\n'), context);
const run = expression => vm.runInContext(expression, context);

test('build parses and both pages have unique static IDs', () => {
  new vm.Script(script);
  for (const source of [html, readFileSync(path.join(root,'index.html'),'utf8')]) {
    const ids = [...source.split('<script>')[0].matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length);
  }
});
test('score handles extremes, partial, and excluded criteria', () => {
  assert.equal(run("calculate(['0','0','0','0']).score"), 0);
  assert.equal(run("calculate(['2','2','2','2']).score"), 100);
  assert.equal(run("calculate(['2','na','1','na']).score"), 75);
  assert.equal(run("calculate(['na','na','na','na'])"), null);
  assert.equal(run("calculate(['2','','1','1'])"), null);
});
test('hard-to-undo recovery overrides a tie without altering the score', () => {
  assert.equal(run("calculate(['0','0','2','2']).priorities[0]"), 0);
  assert.equal(run("calculate(['0','0','2','2'],true).priorities[0]"), 1);
  assert.equal(run("calculate(['0','0','2','2'],true).score"), 50);
});
test('business rating requires a goal and evidence', () => {
  assert.equal(run("businessStatus({goal:'Orders',rating:'below',evidence:''})"), 'Evidence needed');
  assert.equal(run("businessStatus({goal:'',rating:'below',evidence:'6/10'})"), 'Not measured');
  assert.equal(run('businessStatus(state.input.business)'), 'Below target');
});
test('critique export includes current score, observation, and business evidence', () => {
  run('var result = calculate(state.input.values)');
  const markdown = run('markdown()');
  for (const expected of ['75/100','Prioritize status','Participant test','Pending state is unclear.','Below target','6 of 10 against a target of 8.']) {
    assert.ok(markdown.includes(expected), expected);
  }
});
test('only complete HTTP(S) URLs without embedded credentials are accepted', () => {
  for (const url of ['javascript:alert(1)','https://username:password@example.com','https:example.com','example.com']) {
    assert.equal(run('parseReference(' + JSON.stringify(url) + ')'), null);
  }
  assert.equal(run("parseReference('https://example.com/path').hostname"), 'example.com');
});
test('heatmap CSV includes headers and normalized coordinates in order', () => {
  assert.equal(run('attentionCsv([{x:0,y:100},{x:49.5,y:25}])'), 'x_percent,y_percent\n0,100\n49.5,25\n');
});
test('refreshing a plan updates its generated rule and preserves a custom rule', () => {
  const fields = new Map();
  const element = id => {
    if (!fields.has(id)) fields.set(id, { value:'', hidden:true, focus() {} });
    return fields.get(id);
  };
  const model = vm.createContext({
    element,
    flow:{value:'Sample checkout'}, notes:{value:''}, render() {},
    guidance:() => state.recommendation,
    readInputs:() => state.input,
    planSignature:() => JSON.stringify(state.input.values),
    benchmarks:[['','Clarity rule'],['','Recovery rule'],['','Effort rule'],['','Feedback rule']]
  });
  vm.runInContext("let result={weakest:0,priorities:[1]};let planSource='';let generatedSuccessRule='';\n" +
    take('function populatePlan(', "element('plan-button').addEventListener"),model);
  vm.runInContext('populatePlan()',model);
  assert.equal(element('plan-rule').value,'Recovery rule');
  vm.runInContext('result.priorities=[3];populatePlan()',model);
  assert.equal(element('plan-rule').value,'Feedback rule');
  element('plan-rule').value = 'A team-authored rule';
  vm.runInContext('result.priorities=[0];populatePlan()',model);
  assert.equal(element('plan-rule').value,'A team-authored rule');
});

test('quantifies comparable outcome counts and rejects invalid totals', () => {
  assert.equal(run("describeOutcome(calculateOutcome({beforeWins:'120',beforeTotal:'200',afterWins:'150',afterTotal:'200'}))"),'60.0% (120/200) → 75.0% (150/200), +15.0 percentage points.');
  assert.ok(run("calculateOutcome({beforeWins:'3',beforeTotal:'2',afterWins:'1',afterTotal:'2'}).error"));
  assert.equal(run("calculateOutcome({})"),null);
});
