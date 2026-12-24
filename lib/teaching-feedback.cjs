/* Teaching feedback domain logic. No secrets live here. */
'use strict';

const DEFAULT_COURSE = {
  slug: 'nift-delhi-evening-class',
  name: 'NIFT Delhi — Evening Class',
  institution: 'NIFT Delhi',
  term: 'Evening Class',
  intro: 'Thank you for spending this evening class with me. Your notes help me teach the next session more clearly.',
  status: 'active',
  is_default: true
};

const STATUSES = ['pending', 'approved', 'archived'];
const COURSE_STATUSES = ['active', 'archived'];
const PICTURE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};
const VIDEO_TYPES = {
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm'
};
const PICTURE_MAX = 3.5 * 1024 * 1024;
const VIDEO_MAX = 4 * 1024 * 1024;

function clean(value, max) {
  return String(value == null ? '' : value).replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max);
}

function digits(value) {
  return (value.match(/\d/g) || []).length;
}

function slugify(value) {
  return clean(value, 80)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function isSlug(value) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 72;
}

function publicCourse(course) {
  if (!course) return null;
  return {
    slug: course.slug,
    name: course.name,
    institution: course.institution || '',
    term: course.term || '',
    intro: course.intro || '',
    status: course.status,
    is_default: !!course.is_default
  };
}

function publicTestimonial(row) {
  if (!row) return null;
  if (row.approval_status !== 'approved' || row.website_permission !== true) return null;
  const item = {
    id: row.id,
    name: row.name,
    course: row.course_name,
    course_slug: row.course_slug,
    rating: row.rating,
    comment: row.comment
  };
  if (row.linkedin_url) item.linkedin_url = row.linkedin_url;
  if (row.picture_path) item.picture_url = `/api/teaching-media?id=${encodeURIComponent(row.id)}&kind=picture`;
  if (row.video_path) item.video_url = `/api/teaching-media?id=${encodeURIComponent(row.id)}&kind=video`;
  return item;
}

function adminSubmission(row) {
  return {
    id: row.id,
    course_id: row.course_id,
    course_slug: row.course_slug,
    course_name: row.course_name,
    name: row.name,
    email: row.email,
    phone: row.phone,
    rating: row.rating,
    comment: row.comment,
    linkedin_url: row.linkedin_url || '',
    website_permission: row.website_permission === true,
    picture_url: row.picture_path ? `/api/teaching-media?id=${encodeURIComponent(row.id)}&kind=picture` : '',
    video_url: row.video_path ? `/api/teaching-media?id=${encodeURIComponent(row.id)}&kind=video` : '',
    picture_name: row.picture_name || '',
    video_name: row.video_name || '',
    approval_status: row.approval_status,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

function validateCourseInput(input, { partial } = {}) {
  const name = clean(input && input.name, 120);
  const institution = clean(input && input.institution, 120);
  const term = clean(input && input.term, 80);
  const intro = clean(input && input.intro, 600);
  const status = clean(input && input.status, 20).toLowerCase() || 'active';
  let slug = clean(input && input.slug, 72).toLowerCase();
  if (!slug && name) slug = slugify(name);
  if (!partial || input.name != null) {
    if (name.length < 2) return { ok: false, error: 'invalid_name' };
  }
  if (!partial || input.slug != null || input.name != null) {
    if (!isSlug(slug)) return { ok: false, error: 'invalid_slug' };
  }
  if (status && !COURSE_STATUSES.includes(status)) return { ok: false, error: 'invalid_status' };
  return {
    ok: true,
    course: { name, institution, term, intro, status, slug }
  };
}

function validateSubmission(input) {
  const name = clean(input && input.name, 120);
  const email = clean(input && input.email, 180).toLowerCase();
  const phone = clean(input && input.phone, 40);
  const comment = clean(input && input.comment, 2400);
  const linkedin = clean(input && (input.linkedin_url || input.linkedin), 300);
  const slug = clean(input && (input.course_slug || input.slug), 72).toLowerCase();
  const rating = Number(input && input.rating);
  const permissionRaw = input && (input.website_permission ?? input.permission);
  const website_permission = permissionRaw === true || permissionRaw === 'true' || permissionRaw === 'on' || permissionRaw === '1';

  if (name.length < 2) return { ok: false, error: 'invalid_name' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'invalid_email' };
  if (digits(phone) < 7 || !/^[0-9+().\-\s]+$/.test(phone)) return { ok: false, error: 'invalid_phone' };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: 'invalid_rating' };
  if (comment.length < 8) return { ok: false, error: 'invalid_comment' };
  if (!isSlug(slug)) return { ok: false, error: 'invalid_course' };
  if (linkedin && !/^https:\/\/[^\s]+$/i.test(linkedin)) return { ok: false, error: 'invalid_linkedin' };

  return {
    ok: true,
    submission: {
      name, email, phone, comment, rating, website_permission,
      linkedin_url: linkedin,
      course_slug: slug
    }
  };
}

function sniffType(buffer, allowed) {
  if (!buffer || buffer.length < 12) return null;
  if (allowed === PICTURE_TYPES) {
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'image/png';
    if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
    return null;
  }
  if (buffer.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buffer.toString('ascii', 8, 12);
    if (brand.startsWith('qt')) return 'video/quicktime';
    return 'video/mp4';
  }
  if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) return 'video/webm';
  return null;
}

function validateMedia(file, kind) {
  if (!file || !file.buffer || !file.buffer.length) return { ok: true, media: null };
  const allowed = kind === 'video' ? VIDEO_TYPES : PICTURE_TYPES;
  const max = kind === 'video' ? VIDEO_MAX : PICTURE_MAX;
  if (file.buffer.length > max) return { ok: false, error: kind === 'video' ? 'video_too_large' : 'picture_too_large' };
  const mime = sniffType(file.buffer, allowed);
  if (!mime || !allowed[mime]) return { ok: false, error: kind === 'video' ? 'invalid_video' : 'invalid_picture' };
  return {
    ok: true,
    media: {
      buffer: file.buffer,
      mime,
      ext: allowed[mime],
      name: clean(file.filename || `${kind}.${allowed[mime]}`, 120)
    }
  };
}

function csvEscape(value) {
  const text = String(value == null ? '' : value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function toCsv(rows) {
  const header = ['id', 'created_at', 'course', 'name', 'email', 'phone', 'rating', 'comment', 'linkedin_url', 'website_permission', 'approval_status', 'picture', 'video'];
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push([
      row.id, row.created_at, row.course_name, row.name, row.email, row.phone, row.rating, row.comment,
      row.linkedin_url || '', row.website_permission ? 'yes' : 'no', row.approval_status,
      row.picture_path ? 'yes' : 'no', row.video_path ? 'yes' : 'no'
    ].map(csvEscape).join(','));
  }
  return lines.join('\n') + '\n';
}

function containsPrivateFields(payload) {
  const text = JSON.stringify(payload);
  return /"email"\s*:/.test(text) || /"phone"\s*:/.test(text);
}

module.exports = {
  DEFAULT_COURSE,
  STATUSES,
  COURSE_STATUSES,
  PICTURE_TYPES,
  VIDEO_TYPES,
  PICTURE_MAX,
  VIDEO_MAX,
  clean,
  slugify,
  isSlug,
  publicCourse,
  publicTestimonial,
  adminSubmission,
  validateCourseInput,
  validateSubmission,
  validateMedia,
  toCsv,
  containsPrivateFields
};
