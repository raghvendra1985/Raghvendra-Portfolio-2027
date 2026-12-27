const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const institutions = ['NIFT Delhi', 'NID Gandhinagar', 'NID Kurukshetra', 'Chitkara University', 'Delhi Technological University (Department of Design)', 'Ambedkar University', 'UID', 'World University of Design (WUD)', 'Maharishi University of Information Technology (MUIT)', 'Lexicon University', 'Jain University'];

function section(html) {
  const start = html.indexOf('id="teaching"');
  assert.equal(start > 0, true);
  const next = html.indexOf('<section', start + 20);
  return html.slice(start, next > start ? next : start + 12000);
}

test('homepage and about teaching blocks use the supplied copy', () => {
  for (const page of ['index.html']) {
    const block = section(fs.readFileSync(__dirname + '/' + page, 'utf8'));
    assert.match(block, /Teach what you practice\./);
    assert.match(block, /Mentor who will ship\./);
    assert.match(block, /Guest faculty across design schools and universities/);
    assert.match(block, /Associate Professor, Communication Design at the Indian Institute of Art &amp; Design \(IIAD\)/);
    for (const name of institutions) assert.match(block, new RegExp(name.replace(/[()]/g, '\\$&')));
    assert.match(block, /Design craft/);
    assert.match(block, /Product &amp; AI/);
    assert.match(block, /For faculty &amp; teams/);
    assert.match(block, /Same practice, three rooms/);
    assert.match(block, /href="\/learning\/"/);
    assert.match(block, /href="\/resources\/"/);
    assert.match(block, /href="\/tools\/"/);
    assert.match(block, /href="https:\/\/calendly\.com\/raghvendradesign2012\/20-min-intro-call"/);
    assert.match(block, /href="mailto:hello@raghvendrasingh.com"/);
    assert.equal(/500\+|1,000|1000 students/.test(block), false);
    for (const file of ['nift.png', 'nid-mark.png', 'chitkara.png', 'dtu.png', 'dtu-design.png', 'uid.png', 'wud.png', 'lexicon.png']) {
      assert.match(block, new RegExp('/assets/teaching/' + file));
    }
    assert.equal(block.includes('nid-lockup'), false);
    assert.equal(block.includes('outskill'), false);
    assert.equal(block.includes('udit'), false);
    assert.match(block, /alt="National Institute of Fashion Technology, Delhi"/);
    assert.match(block, /alt="Unitedworld Institute of Design \(UID\)"/);
    assert.match(block, /class="text-only"><span>Ambedkar University/);
    assert.match(block, /class="text-only"><span>Jain University/);
  }
});

test('about keeps one teaching section with the core schools', () => {
  const about = fs.readFileSync(__dirname + '/about/index.html', 'utf8');
  assert.match(about, /id="teaching"/);
  assert.match(about, /NIFT Delhi/);
  assert.match(about, /DTU/);
  assert.match(about, /NID Gandhinagar/);
  assert.match(about, /MUIT/);
  assert.match(about, /href="\/teaching\/"/);
  assert.match(about, /href="\/learning\/"/);
  assert.match(about, /href="\/tools\/"/);
  assert.equal((about.match(/id="teaching"/g) || []).length, 1);
});

test('teaching pages keep college albums and the client workshop labelled apart', () => {
  const teaching = fs.readFileSync(__dirname + '/teaching/index.html', 'utf8');
  const home = fs.readFileSync(__dirname + '/index.html', 'utf8');
  const collegePhotos = [
    'nid-kurukshetra-open-elective-studio-sketching.webp',
    'nid-kurukshetra-open-elective-moodboard-presentation.webp',
    'nid-kurukshetra-open-elective-classroom-lecture.webp',
    'nid-kurukshetra-form-3-course-group.webp',
    'chitkara-university-ug-ux-ui-classroom-teaching.webp',
    'chitkara-university-ug-ux-ui-wireframe-sketches.webp',
    'chitkara-university-ug-ux-ui-group-on-steps.webp',
    'wud-figma-course-lecture-hall-group.webp',
    'wud-figma-course-studio-group.webp',
    'ambedkar-university-class-studio-session.webp',
    'ambedkar-university-class-group.webp',
  ];
  const clientPhotos = [
    'ux-workshop-team-working-session.webp',
    'ux-workshop-persona-review.webp',
    'ux-workshop-wireframe-critique.webp',
  ];
  const existing = [
    'nid-pg-design-process-critique.webp',
    'dtu-mdes-playtesting.webp',
    'dtu-mdes-deep-space-critique.webp',
    'nift-delhi-evening-ux-class.webp',
    'nift-delhi-evening-ux-wireframes.webp',
    'nift-fc-empathy-map.webp',
    'nift-fc-interface-design.webp',
  ];
  for (const file of [...collegePhotos, ...clientPhotos, ...existing]) {
    assert.match(teaching, new RegExp('/assets/evidence/' + file.replace('.', '\\.')));
    assert.equal(fs.existsSync(__dirname + '/assets/evidence/' + file), true);
  }
  for (const file of existing) assert.match(home, new RegExp('/assets/evidence/' + file.replace('.', '\\.')));
  assert.match(teaching, /World University of Design \(WUD\)/);
  assert.match(teaching, /UG Fashion Design &amp; Communication Design/);
  assert.match(teaching, /Figma &amp; Self-Awareness Workshop/);
  assert.match(teaching, /Industry &amp; Client Workshops/);
  assert.match(teaching, /Client Discovery &amp; MVP Workshop — Gaming App/);
  const albums = teaching.slice(teaching.indexOf('tg-albums'), teaching.indexOf('tg-client-workshop'));
  for (const file of clientPhotos) assert.equal(albums.includes(file), false);
  const homeTeaching = home.slice(home.indexOf('id="teaching"'), home.indexOf('id="teaching-close-title"') > 0 ? home.indexOf('teaching-close') : home.indexOf('id="teaching"') + 20000);
  for (const file of clientPhotos) assert.equal(homeTeaching.includes(file), false);
  assert.match(home, /id="ai-work"[\s\S]*Client Discovery &amp; MVP Workshop — Gaming App/);
  for (const file of clientPhotos) assert.match(home, new RegExp('/assets/evidence/' + file.replace('.', '\\.')));
  assert.match(home, /nid-kurukshetra-open-elective-classroom-lecture\.webp/);
  assert.match(home, /See the full college gallery/);
});

test('the learning intent opens the teaching block, then tools and resources', () => {
  const home = fs.readFileSync(__dirname + '/index.html', 'utf8');
  assert.match(home, /href="\/\?for=student#teaching"/);
  const intent = fs.readFileSync(__dirname + '/intent.js', 'utf8');
  assert.match(intent, /id: 'teaching', path: '\/', hash: '#teaching'/);
});
