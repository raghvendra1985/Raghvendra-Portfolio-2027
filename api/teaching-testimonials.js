const { publicTestimonial, containsPrivateFields } = require('../lib/teaching-feedback.cjs');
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
    const filters = { approval_status: 'approved' };
    if (query.course) filters.course_slug = String(query.course);
    const rows = await store.listSubmissions(process.env, filters);
    const testimonials = rows.map(publicTestimonial).filter(Boolean);
    const payload = { ok: true, testimonials, courses: [...new Set(testimonials.map((item) => item.course_slug))] };
    if (containsPrivateFields(payload)) return json(res, 500, { ok: false, error: 'privacy_guard' });
    return json(res, 200, payload);
  } catch (error) {
    return json(res, 200, { ok: true, testimonials: [], courses: [], fallback: true });
  }
};
