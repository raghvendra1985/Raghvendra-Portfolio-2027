const {
  validateSubmission,
  validateMedia
} = require('../lib/teaching-feedback.cjs');
const store = require('../lib/teaching-store.cjs');
const { json, parseBody, sameOrigin, clientIp, limited } = require('../lib/teaching-http.cjs');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'method_not_allowed' });
  if (!sameOrigin(req)) return json(res, 403, { ok: false, error: 'bad_origin' });
  if (limited(clientIp(req), 8, 10 * 60 * 1000)) return json(res, 429, { ok: false, error: 'rate_limited' });

  try {
    const { fields, files } = await parseBody(req);
    const checked = validateSubmission(fields);
    if (!checked.ok) return json(res, 400, checked);

    const course = await store.getCourseBySlug(process.env, checked.submission.course_slug);
    if (!course || course.status !== 'active') return json(res, 404, { ok: false, error: 'course_not_found' });

    const picture = validateMedia(files.picture || files.photo, 'picture');
    if (!picture.ok) return json(res, 400, picture);
    const video = validateMedia(files.video, 'video');
    if (!video.ok) return json(res, 400, video);

    const id = store.newId();
    const stamp = store.nowIso();
    const picturePath = await store.saveMedia(process.env, id, 'picture', picture.media);
    const videoPath = await store.saveMedia(process.env, id, 'video', video.media);

    const row = {
      id,
      course_id: course.id,
      course_slug: course.slug,
      course_name: course.name,
      name: checked.submission.name,
      email: checked.submission.email,
      phone: checked.submission.phone,
      rating: checked.submission.rating,
      comment: checked.submission.comment,
      linkedin_url: checked.submission.linkedin_url,
      website_permission: checked.submission.website_permission,
      picture_path: picturePath,
      picture_mime: picture.media ? picture.media.mime : '',
      picture_name: picture.media ? picture.media.name : '',
      video_path: videoPath,
      video_mime: video.media ? video.media.mime : '',
      video_name: video.media ? video.media.name : '',
      approval_status: 'pending',
      created_at: stamp,
      updated_at: stamp
    };
    await store.insertSubmission(process.env, row);
    return json(res, 200, {
      ok: true,
      id,
      approval_status: 'pending',
      message: 'Thank you. Your feedback is saved for review and is not published yet.'
    });
  } catch (error) {
    return json(res, 500, { ok: false, error: 'store_unavailable' });
  }
};
