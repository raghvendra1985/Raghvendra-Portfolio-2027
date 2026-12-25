const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');const {makeDesignPrompts,chooseDifferent,diagnosticResult,juryQuestions,critiqueDeck}=require('./tools.js');
test('prompt library has exactly 100 unique usable prompts across ten contexts',()=>{const p=makeDesignPrompts();assert.equal(p.length,100);assert.equal(new Set(p.map(x=>x.text)).size,100);assert.equal(new Set(p.map(x=>x.context)).size,10);assert.deepEqual(p.map(x=>x.id),Array.from({length:100},(_,i)=>i+1))});
test('draw avoids immediately repeating a prompt and handles a one-card deck',()=>{assert.equal(chooseDifferent(['a','b'],'a',()=>0),'b');assert.equal(chooseDifferent(['a'],'a',()=>0),'a');assert.equal(chooseDifferent([],null),null)});
test('reflection recommends least-practised dimensions and preserves ties',()=>{const r=diagnosticResult([0,0,3,3,2,2,0,0]);assert.deepEqual(r.next,['Observation','Reflection']);assert.equal(r.scores[1].value,6)});
test('rehearsal and critique have distinct original questions',()=>{assert.equal(juryQuestions.length,12);assert.equal(new Set(juryQuestions).size,12);assert.equal(critiqueDeck.length,24);assert.equal(new Set(critiqueDeck).size,24)});
test('approved tool posters are wired on the hub and matching tool pages',()=>{
  const hub=fs.readFileSync(__dirname+'/tools/index.html','utf8');
  assert.match(hub,/property="og:image" content="https:\/\/www\.raghvendrasingh\.com\/assets\/covers\/tools\/tools-hub\.png"/);
  assert.match(hub,/name="twitter:image" content="https:\/\/www\.raghvendrasingh\.com\/assets\/covers\/tools\/tools-hub\.png"/);
  assert.match(hub,/src="\/assets\/covers\/tools\/tools-hub\.png"/);
  const posters=['portfolio-roast','jury-me','crit-card','design-entrance-simulator','ai-readiness-scorecard','decision-evaluator','brief-me','100-design-prompts','design-dare','design-detective','design-iq','design-roulette','idea-gym','sketch-roulette','what-should-i-design'];
  for(const slug of posters){
    assert.equal(fs.existsSync(__dirname+'/assets/covers/tools/'+slug+'.png'),true,slug);
    assert.match(hub,new RegExp('src="/assets/covers/tools/'+slug+'\\.png"[^>]*alt="[^"]+"'));
    const page=fs.readFileSync(__dirname+'/tools/'+slug+'/index.html','utf8');
    assert.match(page,new RegExp('property="og:image" content="https://www\\.raghvendrasingh\\.com/assets/covers/tools/'+slug+'\\.png"'));
    assert.match(page,new RegExp('name="twitter:image" content="https://www\\.raghvendrasingh\\.com/assets/covers/tools/'+slug+'\\.png"'));
    assert.match(page,new RegExp('src="/assets/covers/tools/'+slug+'\\.png"[^>]*alt="[^"]+"'));
  }
  assert.equal(fs.existsSync(__dirname+'/assets/covers/tools/tools-hub.png'),true);
});
test('tools page inline scripts parse',()=>{const fs=require('node:fs'),vm=require('node:vm');const html=fs.readFileSync(__dirname+'/tools/index.html','utf8');const re=/<script(?![^>]*\bsrc=)(?![^>]*type=)[^>]*>([\s\S]*?)<\/script>/g;let match,count=0;while((match=re.exec(html))){count+=1;new vm.Script(match[1],{filename:'tools-inline-'+count})}assert.ok(count>=2)});
test('coolors affiliate card is outside the filtered practice grid',()=>{const html=fs.readFileSync(__dirname+'/tools/index.html','utf8');const main=html.slice(html.indexOf('<main'),html.indexOf('</main>'));const affiliateAt=main.indexOf('class="wrap tp-affiliate"');const gridAt=main.indexOf('class="resource-grid tp-grid"');assert.ok(gridAt>0&&affiliateAt>gridAt);const grid=main.slice(gridAt,affiliateAt);const affiliate=main.slice(affiliateAt);assert.equal((html.match(/data-tool-card/g)||[]).length,15);assert.equal(grid.includes('coolors.co'),false);assert.equal(affiliate.includes('data-tool-card'),false);assert.match(affiliate,/href="https:\/\/coolors\.co\/\?ref=5e9c752e18a3f413571b951f"/);assert.match(affiliate,/target="_blank"/);assert.match(affiliate,/rel="sponsored noopener"/);assert.match(affiliate,/data-affiliate="coolors"/);assert.match(affiliate,/data-affiliate-placement="tools"/);assert.match(affiliate,/class="visually-hidden"> \(affiliate link, opens in a new tab\)/);assert.match(affiliate,/Affiliate link: if you subscribe through it, I may earn a small commission at no extra cost to you\./);assert.match(affiliate,/Try Coolors/);});
