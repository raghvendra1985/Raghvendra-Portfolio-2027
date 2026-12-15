/* Optional override for the public PostHog token committed in tracking.js.
   POSTHOG_KEY (or POSTHOG_API_KEY) must be a project key, never a personal secret.
   An empty key means the client keeps its committed default. POSTHOG_HOST overrides the host. */
function publicKey(value) {
  const key = String(value || '').trim();
  if (!key || key.length > 200) return '';
  if (/^phx_/i.test(key)) return '';
  return key;
}

function publicHost(value) {
  const host = String(value || '').trim();
  if (!host) return '';
  try {
    const url = new URL(host);
    if (url.protocol !== 'https:') return '';
    return url.origin;
  } catch (error) {
    return '';
  }
}

module.exports = function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    return res.end();
  }
  const key = publicKey(process.env.POSTHOG_KEY || process.env.POSTHOG_API_KEY);
  const host = publicHost(process.env.POSTHOG_HOST);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'HEAD') return res.end();
  return res.end(JSON.stringify({ key: key, host: host }));
};

module.exports.publicKey = publicKey;
module.exports.publicHost = publicHost;
