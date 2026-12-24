/* Dual store: Supabase when configured, otherwise a local/preview file store. */
'use strict';

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { DEFAULT_COURSE } = require('./teaching-feedback.cjs');

function nowIso() {
  return new Date().toISOString();
}

function newId() {
  return crypto.randomUUID();
}

function supabaseConfig(env) {
  // Require an explicit teaching-store URL. Preview already has unrelated
  // NEXT_PUBLIC_SUPABASE_URL values, and those must not capture this data.
  const url = String((env && env.SUPABASE_URL) || '').replace(/\/$/, '');
  const key = String((env && env.SUPABASE_SERVICE_ROLE_KEY) || '');
  if (url.startsWith('https://') && key) return { url, key };
  return null;
}

function dataRoot(env) {
  if (env && env.TEACHING_DATA_DIR) return env.TEACHING_DATA_DIR;
  if (env && (env.VERCEL || env.VERCEL_ENV || env.AWS_LAMBDA_FUNCTION_NAME)) {
    return path.join('/tmp', 'teaching-feedback');
  }
  return path.join(process.cwd(), '.data', 'teaching-feedback');
}

async function withStore(env, supabaseFn, localFn) {
  const cfg = supabaseConfig(env);
  if (cfg) {
    try {
      return await supabaseFn(cfg);
    } catch (error) {
      console.error('Teaching Supabase store failed; using preview file fallback.', error && error.message);
    }
  }
  return localFn();
}

function storeMode(env) {
  return supabaseConfig(env) ? 'supabase' : 'local';
}

async function ensureLocal(root) {
  await fsp.mkdir(path.join(root, 'media'), { recursive: true });
  const dbPath = path.join(root, 'db.json');
  try {
    await fsp.access(dbPath);
  } catch {
    const stamp = nowIso();
    const course = {
      id: newId(),
      ...DEFAULT_COURSE,
      created_at: stamp,
      updated_at: stamp
    };
    await fsp.writeFile(dbPath, JSON.stringify({ courses: [course], submissions: [] }, null, 2));
  }
  return dbPath;
}

async function readLocal(root) {
  const dbPath = await ensureLocal(root);
  const raw = await fsp.readFile(dbPath, 'utf8');
  const db = JSON.parse(raw);
  if (!Array.isArray(db.courses)) db.courses = [];
  if (!Array.isArray(db.submissions)) db.submissions = [];
  if (!db.courses.some((course) => course.slug === DEFAULT_COURSE.slug)) {
    const stamp = nowIso();
    db.courses.unshift({ id: newId(), ...DEFAULT_COURSE, created_at: stamp, updated_at: stamp });
    await fsp.writeFile(dbPath, JSON.stringify(db, null, 2));
  }
  return db;
}

async function writeLocal(root, db) {
  const dbPath = path.join(root, 'db.json');
  const tmp = dbPath + '.tmp';
  await fsp.writeFile(tmp, JSON.stringify(db, null, 2));
  await fsp.rename(tmp, dbPath);
}

function sbHeaders(key, extra) {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
    ...extra
  };
}

async function sbFetch(cfg, pathname, options) {
  const response = await fetch(cfg.url + pathname, options);
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }
  if (!response.ok) {
    const error = new Error('supabase_error');
    error.status = response.status;
    error.detail = data;
    throw error;
  }
  return data;
}

async function seedSupabase(cfg) {
  const existing = await sbFetch(cfg, `/rest/v1/teaching_courses?slug=eq.${encodeURIComponent(DEFAULT_COURSE.slug)}&select=*`, {
    headers: sbHeaders(cfg.key)
  });
  if (Array.isArray(existing) && existing.length) return;
  await sbFetch(cfg, '/rest/v1/teaching_courses', {
    method: 'POST',
    headers: sbHeaders(cfg.key),
    body: JSON.stringify({
      ...DEFAULT_COURSE,
      id: newId()
    })
  });
}

async function listCourses(env) {
  return withStore(env, async (cfg) => {
    await seedSupabase(cfg);
    return sbFetch(cfg, '/rest/v1/teaching_courses?select=*&order=created_at.asc', { headers: sbHeaders(cfg.key) });
  }, async () => {
    const db = await readLocal(dataRoot(env));
    return db.courses.slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  });
}

async function getCourseBySlug(env, slug) {
  const courses = await listCourses(env);
  return courses.find((course) => course.slug === slug) || null;
}

async function getDefaultCourse(env) {
  const courses = await listCourses(env);
  return courses.find((course) => course.is_default && course.status === 'active')
    || courses.find((course) => course.status === 'active')
    || courses[0]
    || null;
}

async function upsertCourse(env, course, { makeDefault } = {}) {
  const cfg = supabaseConfig(env);
  const stamp = nowIso();
  if (cfg) {
    await seedSupabase(cfg);
    if (makeDefault) {
      await sbFetch(cfg, '/rest/v1/teaching_courses?is_default=eq.true', {
        method: 'PATCH',
        headers: sbHeaders(cfg.key),
        body: JSON.stringify({ is_default: false, updated_at: stamp })
      });
    }
    const existing = await getCourseBySlug(env, course.slug);
    if (existing) {
      const updated = await sbFetch(cfg, `/rest/v1/teaching_courses?id=eq.${existing.id}`, {
        method: 'PATCH',
        headers: sbHeaders(cfg.key),
        body: JSON.stringify({ ...course, is_default: makeDefault ? true : existing.is_default, updated_at: stamp })
      });
      return Array.isArray(updated) ? updated[0] : updated;
    }
    const created = await sbFetch(cfg, '/rest/v1/teaching_courses', {
      method: 'POST',
      headers: sbHeaders(cfg.key),
      body: JSON.stringify({ id: newId(), ...course, is_default: !!makeDefault, created_at: stamp, updated_at: stamp })
    });
    return Array.isArray(created) ? created[0] : created;
  }

  const root = dataRoot(env);
  const db = await readLocal(root);
  if (makeDefault) db.courses.forEach((item) => { item.is_default = false; });
  const index = db.courses.findIndex((item) => item.slug === course.slug);
  if (index >= 0) {
    db.courses[index] = {
      ...db.courses[index],
      ...course,
      is_default: makeDefault ? true : db.courses[index].is_default,
      updated_at: stamp
    };
    await writeLocal(root, db);
    return db.courses[index];
  }
  const created = { id: newId(), ...course, is_default: !!makeDefault, created_at: stamp, updated_at: stamp };
  db.courses.push(created);
  await writeLocal(root, db);
  return created;
}

async function saveMedia(env, submissionId, kind, media) {
  if (!media) return '';
  const filename = `${submissionId}-${kind}.${media.ext}`;
  const cfg = supabaseConfig(env);
  if (cfg) {
    const objectPath = `${submissionId}/${kind}.${media.ext}`;
    const response = await fetch(`${cfg.url}/storage/v1/object/teaching-feedback/${objectPath}`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': media.mime,
        'x-upsert': 'true'
      },
      body: media.buffer
    });
    if (!response.ok) {
      const error = new Error('storage_error');
      error.status = response.status;
      throw error;
    }
    return objectPath;
  }
  const root = dataRoot(env);
  await ensureLocal(root);
  const filePath = path.join(root, 'media', filename);
  await fsp.writeFile(filePath, media.buffer);
  return filename;
}

async function readMedia(env, storedPath) {
  if (!storedPath) return null;
  const cfg = supabaseConfig(env);
  if (cfg) {
    const response = await fetch(`${cfg.url}/storage/v1/object/teaching-feedback/${storedPath}`, {
      headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` }
    });
    if (!response.ok) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    return { buffer, mime: response.headers.get('content-type') || 'application/octet-stream' };
  }
  const filePath = path.join(dataRoot(env), 'media', path.basename(storedPath));
  try {
    const buffer = await fsp.readFile(filePath);
    return { buffer, mime: null };
  } catch {
    return null;
  }
}

async function insertSubmission(env, row) {
  const cfg = supabaseConfig(env);
  if (cfg) {
    const created = await sbFetch(cfg, '/rest/v1/teaching_feedback', {
      method: 'POST',
      headers: sbHeaders(cfg.key),
      body: JSON.stringify(row)
    });
    return Array.isArray(created) ? created[0] : created;
  }
  const root = dataRoot(env);
  const db = await readLocal(root);
  db.submissions.unshift(row);
  await writeLocal(root, db);
  return row;
}

async function listSubmissions(env, filters) {
  return withStore(env, async (cfg) => {
    const params = new URLSearchParams({ select: '*', order: 'created_at.desc' });
    if (filters && filters.course_slug) params.set('course_slug', `eq.${filters.course_slug}`);
    if (filters && filters.approval_status) params.set('approval_status', `eq.${filters.approval_status}`);
    return sbFetch(cfg, `/rest/v1/teaching_feedback?${params.toString()}`, { headers: sbHeaders(cfg.key) });
  }, async () => {
    const db = await readLocal(dataRoot(env));
    let rows = db.submissions.slice();
    if (filters && filters.course_slug) rows = rows.filter((row) => row.course_slug === filters.course_slug);
    if (filters && filters.approval_status) rows = rows.filter((row) => row.approval_status === filters.approval_status);
    return rows;
  });
}

async function getSubmission(env, id) {
  const cfg = supabaseConfig(env);
  if (cfg) {
    const rows = await sbFetch(cfg, `/rest/v1/teaching_feedback?id=eq.${encodeURIComponent(id)}&select=*`, {
      headers: sbHeaders(cfg.key)
    });
    return Array.isArray(rows) ? rows[0] || null : null;
  }
  const db = await readLocal(dataRoot(env));
  return db.submissions.find((row) => row.id === id) || null;
}

async function updateSubmission(env, id, patch) {
  const stamp = nowIso();
  const cfg = supabaseConfig(env);
  if (cfg) {
    const updated = await sbFetch(cfg, `/rest/v1/teaching_feedback?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: sbHeaders(cfg.key),
      body: JSON.stringify({ ...patch, updated_at: stamp })
    });
    return Array.isArray(updated) ? updated[0] : updated;
  }
  const root = dataRoot(env);
  const db = await readLocal(root);
  const index = db.submissions.findIndex((row) => row.id === id);
  if (index < 0) return null;
  db.submissions[index] = { ...db.submissions[index], ...patch, updated_at: stamp };
  await writeLocal(root, db);
  return db.submissions[index];
}

function resetLocalStoreForTests(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

module.exports = {
  supabaseConfig,
  storeMode,
  dataRoot,
  listCourses,
  getCourseBySlug,
  getDefaultCourse,
  upsertCourse,
  saveMedia,
  readMedia,
  insertSubmission,
  listSubmissions,
  getSubmission,
  updateSubmission,
  newId,
  nowIso,
  resetLocalStoreForTests
};
