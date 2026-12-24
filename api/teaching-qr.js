const QRCode = require('qrcode');
const { isSlug } = require('../lib/teaching-feedback.cjs');
const { json, queryOf } = require('../lib/teaching-http.cjs');

function allowedUrl(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return false;
    return /^\/teaching\/feedback\/[a-z0-9-]+\/?$/.test(url.pathname);
  } catch {
    return false;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return json(res, 405, { ok: false, error: 'method_not_allowed' });
  const query = queryOf(req);
  const slug = String(query.slug || '');
  let target = String(query.url || '');
  if (!target && isSlug(slug)) {
    const host = (req.headers['x-forwarded-host'] || req.headers.host || 'www.raghvendrasingh.com');
    const proto = (req.headers['x-forwarded-proto'] || 'https');
    target = `${proto}://${host}/teaching/feedback/${slug}`;
  }
  if (!allowedUrl(target)) return json(res, 400, { ok: false, error: 'invalid_url' });
  const png = await QRCode.toBuffer(target, {
    type: 'png',
    width: 720,
    margin: 2,
    color: { dark: '#111214', light: '#FFFFFF' },
    errorCorrectionLevel: 'M'
  });
  res.statusCode = 200;
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'no-store');
  res.end(png);
};
