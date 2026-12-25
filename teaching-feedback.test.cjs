const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  publicTestimonial,
  validateSubmission,
  containsPrivateFields,
  DEFAULT_COURSE
} = require('./lib/teaching-feedback.cjs');
const store = require('./lib/teaching-store.cjs');
const {authorizeAdmin} = require('./lib/teaching-http.cjs');

test('public testimonials omit email and phone and require approval plus permission', () => {
  const pending = publicTestimonial({
    id: '1', name: 'A Student', course_name: DEFAULT_COURSE.name, course_slug: DEFAULT_COURSE.slug,
    rating: 5, comment: 'Clear critique in studio.', email: 'hidden@example.com', phone: '9999999999',
    approval_status: 'pending', website_permission: true, picture_path: 'x.jpg'
  });
  assert.equal(pending, null);
  const approved = publicTestimonial({
    id: '2', name: 'A Student', course_name: DEFAULT_COURSE.name, course_slug: DEFAULT_COURSE.slug,
    rating: 5, comment: 'Clear critique in studio.', email: 'hidden@example.com', phone: '9999999999',
    approval_status: 'approved', website_permission: true, picture_path: 'x.jpg'
  });
  assert.equal(approved.email, undefined);
  assert.equal(approved.phone, undefined);
  assert.equal(containsPrivateFields({testimonials: [approved]}), false);
  const denied = publicTestimonial({
    id: '3', name: 'A Student', course_name: DEFAULT_COURSE.name, course_slug: DEFAULT_COURSE.slug,
    rating: 4, comment: 'Useful session.', approval_status: 'approved', website_permission: false
  });
  assert.equal(denied, null);
});

test('feedback validation requires private contact fields and a 1-5 rating', () => {
  const bad = validateSubmission({name: 'A', email: 'nope', phone: '12', rating: 9, comment: 'short', course_slug: DEFAULT_COURSE.slug});
  assert.equal(bad.ok, false);
  const good = validateSubmission({
    name: 'A Student', email: 'student@example.com', phone: '9876543210', rating: 5,
    comment: 'The evening critique helped me defend the decision.', course_slug: DEFAULT_COURSE.slug,
    website_permission: 'true'
  });
  assert.equal(good.ok, true);
  assert.equal(good.submission.website_permission, true);
});

test('supabase stays off unless SUPABASE_URL is set explicitly', () => {
  assert.equal(store.supabaseConfig({
    NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role'
  }), null);
  assert.deepEqual(store.supabaseConfig({
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role'
  }), { url: 'https://example.supabase.co', key: 'service-role' });
});

test('admin auth rejects missing tokens and accepts the configured secret', () => {
  assert.equal(authorizeAdmin({headers: {}}, {}).error, 'admin_unconfigured');
  assert.equal(authorizeAdmin({headers: {}}, {TEACHING_ADMIN_TOKEN: 'secret-token'}).status, 401);
  assert.equal(authorizeAdmin({headers: {authorization: 'Bearer secret-token'}}, {TEACHING_ADMIN_TOKEN: 'secret-token'}).ok, true);
});

test('local store seeds the NIFT evening class and keeps pending notes off the public list', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-store-'));
  const env = {TEACHING_DATA_DIR: dir};
  const courses = await store.listCourses(env);
  assert.equal(courses.some(course => course.slug === 'nift-delhi-evening-class'), true);
  await store.insertSubmission(env, {
    id: 'sub-1', course_id: courses[0].id, course_slug: courses[0].slug, course_name: courses[0].name,
    name: 'A Student', email: 'student@example.com', phone: '9876543210', rating: 5,
    comment: 'Clear evening critique.', website_permission: true, approval_status: 'pending',
    picture_path: '', video_path: '', created_at: new Date().toISOString(), updated_at: new Date().toISOString()
  });
  const approved = (await store.listSubmissions(env, {approval_status: 'approved'})).map(publicTestimonial).filter(Boolean);
  assert.equal(approved.length, 0);
  await store.updateSubmission(env, 'sub-1', {approval_status: 'approved'});
  const live = (await store.listSubmissions(env, {approval_status: 'approved'})).map(publicTestimonial).filter(Boolean);
  assert.equal(live.length, 1);
  assert.equal(JSON.stringify(live).includes('student@example.com'), false);
  store.resetLocalStoreForTests(dir);
});

test('teaching pages keep private fields off public markup and document the admin secret', () => {
  const teaching = fs.readFileSync(__dirname + '/teaching/index.html', 'utf8');
  const form = fs.readFileSync(__dirname + '/teaching/feedback/index.html', 'utf8');
  const admin = fs.readFileSync(__dirname + '/admin/teaching-feedback/index.html', 'utf8');
  const envExample = fs.readFileSync(__dirname + '/.env.example', 'utf8');
  assert.match(teaching, /Approved student notes will appear here/);
  assert.match(teaching, /src="\/site\.js\?v=basement-v3"/);
  assert.match(teaching, /teaching-feedback\.css\?v=basement-v4/);
  assert.match(fs.readFileSync(__dirname + '/teaching-feedback.css', 'utf8'), /html\[data-theme="light"\] \.tf-page\{background:#F7F7F8/);
  assert.equal(/fake testimonial|500\+|1,000 students/i.test(teaching), false);
  assert.match(form, /Private — never published/);
  assert.match(form, /Email ID and Contact Number stay private/);
  assert.match(admin, /TEACHING_ADMIN_TOKEN/);
  assert.match(admin, /Download Branded QR Card/);
  assert.match(envExample, /TEACHING_ADMIN_TOKEN=/);
  assert.match(envExample, /SUPABASE_SERVICE_ROLE_KEY=/);
  assert.equal(admin.includes('local-preview-teaching-admin'), false);
});
