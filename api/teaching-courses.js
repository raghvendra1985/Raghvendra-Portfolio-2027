const { publicCourse } = require('../lib/teaching-feedback.cjs');
const store = require('../lib/teaching-store.cjs');
const { json, queryOf } = require('../lib/teaching-http.cjs');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== 'GET') return json(res, 405, { ok: false, error: 'method_not_allowed' });
  try {
    const query = queryOf(req);
    const courses = (await store.listCourses(process.env)).filter((course) => course.status === 'active' || query.all === '1');
    const slug = String(query.slug || '').trim();
    if (slug) {
      const course = courses.find((item) => item.slug === slug) || await store.getCourseBySlug(process.env, slug);
      if (!course || (course.status !== 'active' && query.all !== '1')) {
        return json(res, 404, { ok: false, error: 'course_not_found' });
      }
      return json(res, 200, { ok: true, course: publicCourse(course), store: store.storeMode(process.env) });
    }
    const fallback = await store.getDefaultCourse(process.env);
    return json(res, 200, {
      ok: true,
      default_slug: fallback ? fallback.slug : 'nift-delhi-evening-class',
      courses: courses.filter((course) => course.status === 'active').map(publicCourse),
      store: store.storeMode(process.env)
    });
  } catch (error) {
    const { DEFAULT_COURSE, publicCourse } = require('../lib/teaching-feedback.cjs');
    return json(res, 200, {
      ok: true,
      default_slug: DEFAULT_COURSE.slug,
      course: publicCourse(DEFAULT_COURSE),
      courses: [publicCourse(DEFAULT_COURSE)],
      store: 'fallback',
      fallback: true
    });
  }
};
