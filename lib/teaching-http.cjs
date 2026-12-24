/* Shared HTTP helpers for teaching feedback APIs. */
'use strict';

const crypto = require('node:crypto');

const hits = new Map();

function json(res, status, body) {
  res.statusCode = status;
  if (typeof res.setHeader === 'function') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
  }
  if (typeof res.json === 'function') return res.json(body);
  res.end(JSON.stringify(body));
}

function text(res, status, body, headers) {
  res.statusCode = status;
  if (typeof res.setHeader === 'function') {
    Object.entries(headers || {}).forEach(([key, value]) => res.setHeader(key, value));
  }
  res.end(body);
}

function clientIp(req) {
  const fwd = req && req.headers && (req.headers['x-forwarded-for'] || req.headers['X-Forwarded-For']);
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return (req && req.socket && req.socket.remoteAddress) || 'unknown';
}

function sameOrigin(req) {
  const headers = (req && req.headers) || {};
  const origin = headers.origin || headers.Origin;
  if (!origin) return true;
  const host = headers['x-forwarded-host'] || headers.host;
  try { return new URL(origin).host === host; } catch { return false; }
}

function limited(ip, limit, windowMs) {
  const stamp = Date.now();
  const recent = (hits.get(ip) || []).filter((time) => stamp - time < windowMs);
  if (recent.length >= limit) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(stamp);
  hits.set(ip, recent);
  return false;
}

function resetLimits() {
  hits.clear();
}

function adminToken(env) {
  return String((env && env.TEACHING_ADMIN_TOKEN) || '').trim();
}

function readAdminToken(req) {
  const headers = (req && req.headers) || {};
  const auth = headers.authorization || headers.Authorization || '';
  if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  const header = headers['x-teaching-admin-token'] || headers['X-Teaching-Admin-Token'];
  if (typeof header === 'string' && header.trim()) return header.trim();
  return '';
}

function authorizeAdmin(req, env) {
  const expected = adminToken(env);
  if (!expected) return { ok: false, status: 503, error: 'admin_unconfigured' };
  const given = readAdminToken(req);
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }
  return { ok: true };
}

async function readRawBody(req) {
  if (req.rawBody) return Buffer.isBuffer(req.rawBody) ? req.rawBody : Buffer.from(req.rawBody);
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body);
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body) && !req.headers['content-type']?.includes('multipart/form-data')) {
    return null;
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks);
}

function parseMultipart(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
  if (!match) return { fields: {}, files: {} };
  const boundary = `--${(match[1] || match[2]).trim()}`;
  const parts = buffer.toString('binary').split(boundary);
  const fields = {};
  const files = {};
  for (const part of parts) {
    if (!part || part === '--\r\n' || part === '--') continue;
    const split = part.indexOf('\r\n\r\n');
    if (split < 0) continue;
    const rawHeaders = part.slice(0, split);
    let body = part.slice(split + 4);
    if (body.endsWith('\r\n')) body = body.slice(0, -2);
    const nameMatch = /name="([^"]+)"/i.exec(rawHeaders);
    if (!nameMatch) continue;
    const name = nameMatch[1];
    const filenameMatch = /filename="([^"]*)"/i.exec(rawHeaders);
    const typeMatch = /content-type:\s*([^\r\n]+)/i.exec(rawHeaders);
    if (filenameMatch) {
      files[name] = {
        filename: filenameMatch[1],
        mime: typeMatch ? typeMatch[1].trim() : 'application/octet-stream',
        buffer: Buffer.from(body, 'binary')
      };
    } else {
      fields[name] = Buffer.from(body, 'binary').toString('utf8');
    }
  }
  return { fields, files };
}

async function parseBody(req) {
  const type = String((req.headers && (req.headers['content-type'] || req.headers['Content-Type'])) || '');
  if (type.includes('multipart/form-data')) {
    const raw = await readRawBody(req);
    return parseMultipart(raw || Buffer.alloc(0), type);
  }
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return { fields: req.body, files: {} };
  }
  const raw = await readRawBody(req);
  if (!raw || !raw.length) return { fields: {}, files: {} };
  try {
    return { fields: JSON.parse(raw.toString('utf8')), files: {} };
  } catch {
    return { fields: {}, files: {} };
  }
}

function queryOf(req) {
  if (req.query && typeof req.query === 'object') return req.query;
  try {
    const url = new URL(req.url, 'http://localhost');
    return Object.fromEntries(url.searchParams.entries());
  } catch {
    return {};
  }
}

module.exports = {
  json,
  text,
  clientIp,
  sameOrigin,
  limited,
  resetLimits,
  adminToken,
  authorizeAdmin,
  parseBody,
  queryOf
};
