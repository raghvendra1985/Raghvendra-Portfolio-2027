const store = require('../lib/teaching-store.cjs');
const { json, queryOf, authorizeAdmin } = require('../lib/teaching-http.cjs');

const MIME = {
  picture: { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' },
  video: { mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' }
};

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { ok: false, error: 'method_not_allowed' });
  try {
    const query = queryOf(req);
    const id = String(query.id || '');
    const kind = query.kind === 'video' ? 'video' : 'picture';
    const row = await store.getSubmission(process.env, id);
    if (!row) return json(res, 404, { ok: false, error: 'not_found' });

    const isPublic = row.approval_status === 'approved' && row.website_permission === true;
    if (!isPublic) {
      const auth = authorizeAdmin(req, process.env);
      if (!auth.ok) return json(res, 404, { ok: false, error: 'not_found' });
    }

    const stored = kind === 'video' ? row.video_path : row.picture_path;
    const mimeHint = kind === 'video' ? row.video_mime : row.picture_mime;
    const downloadName = kind === 'video' ? (row.video_name || 'feedback-video') : (row.picture_name || 'feedback-picture');
    if (!stored) return json(res, 404, { ok: false, error: 'not_found' });
    const media = await store.readMedia(process.env, stored);
    if (!media) return json(res, 404, { ok: false, error: 'not_found' });
    const ext = String(stored).split('.').pop();
    const mime = mimeHint || media.mime || (MIME[kind][ext] || 'application/octet-stream');
    res.statusCode = 200;
    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', isPublic ? 'public, max-age=300' : 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (query.download === '1') {
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName.replace(/"/g, '')}"`);
    }
    if (req.method === 'HEAD') return res.end();
    return res.end(media.buffer);
  } catch (error) {
    return json(res, 500, { ok: false, error: 'store_unavailable' });
  }
};
