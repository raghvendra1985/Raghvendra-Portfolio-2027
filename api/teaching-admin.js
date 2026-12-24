const {
  publicCourse,
  adminSubmission,
  validateCourseInput,
  toCsv,
  STATUSES
} = require('../lib/teaching-feedback.cjs');
const store = require('../lib/teaching-store.cjs');
const { json, text, parseBody, queryOf, authorizeAdmin, sameOrigin } = require('../lib/teaching-http.cjs');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  const auth = authorizeAdmin(req, process.env);
  if (!auth.ok) return json(res, auth.status, { ok: false, error: auth.error, store: store.storeMode(process.env) });

  try {
    if (req.method === 'GET') {
      const query = queryOf(req);
      if (query.export === 'csv') {
        const filters = {};
        if (query.course) filters.course_slug = String(query.course);
        if (query.status) filters.approval_status = String(query.status);
        const rows = await store.listSubmissions(process.env, filters);
        return text(res, 200, toCsv(rows), {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="teaching-feedback.csv"',
          'Cache-Control': 'no-store'
        });
      }
      const courses = await store.listCourses(process.env);
      const filters = {};
      if (query.course) filters.course_slug = String(query.course);
      if (query.status) filters.approval_status = String(query.status);
      const submissions = (await store.listSubmissions(process.env, filters)).map(adminSubmission);
      const selected = query.course
        ? courses.find((course) => course.slug === query.course)
        : (courses.find((course) => course.is_default) || courses[0]);
      return json(res, 200, {
        ok: true,
        store: store.storeMode(process.env),
        courses: courses.map((course) => ({ ...publicCourse(course), id: course.id })),
        selected: selected ? { ...publicCourse(selected), id: selected.id } : null,
        submissions
      });
    }

    if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'method_not_allowed' });
    if (!sameOrigin(req)) return json(res, 403, { ok: false, error: 'bad_origin' });
    const { fields } = await parseBody(req);
    const action = String(fields.action || '');

    if (action === 'save_course') {
      const checked = validateCourseInput(fields);
      if (!checked.ok) return json(res, 400, checked);
      const makeDefault = fields.is_default === true || fields.is_default === 'true' || fields.is_default === 'on';
      const course = await store.upsertCourse(process.env, checked.course, { makeDefault });
      return json(res, 200, { ok: true, course: { ...publicCourse(course), id: course.id } });
    }

    if (action === 'set_status') {
      const id = String(fields.id || '');
      const status = String(fields.approval_status || '');
      if (!STATUSES.includes(status)) return json(res, 400, { ok: false, error: 'invalid_status' });
      const current = await store.getSubmission(process.env, id);
      if (!current) return json(res, 404, { ok: false, error: 'not_found' });
      if (status === 'approved' && current.website_permission !== true) {
        return json(res, 400, { ok: false, error: 'permission_required' });
      }
      const updated = await store.updateSubmission(process.env, id, { approval_status: status });
      return json(res, 200, { ok: true, submission: adminSubmission(updated) });
    }

    return json(res, 400, { ok: false, error: 'invalid_action' });
  } catch (error) {
    return json(res, 500, { ok: false, error: 'store_unavailable' });
  }
};
