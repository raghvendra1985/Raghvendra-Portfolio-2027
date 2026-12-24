(function () {
  const TOKEN_KEY = 'tf_admin_token';
  const login = document.getElementById('tf-login');
  const app = document.getElementById('tf-admin-app');
  const loginForm = document.getElementById('tf-login-form');
  const courseForm = document.getElementById('tf-course-form');
  let token = sessionStorage.getItem(TOKEN_KEY) || '';
  let state = { courses: [], selected: null, submissions: [] };

  function headers(extra) {
    return Object.assign({ Authorization: 'Bearer ' + token }, extra || {});
  }

  async function api(url, options) {
    const response = await fetch(url, options);
    const type = response.headers.get('content-type') || '';
    const data = type.includes('application/json') ? await response.json() : await response.text();
    if (!response.ok) {
      const error = new Error((data && data.error) || 'request_failed');
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  function formLink(slug) {
    return location.origin + '/teaching/feedback/' + slug;
  }

  function setStatus(message) {
    const node = document.getElementById('tf-admin-status');
    if (node) node.textContent = message || '';
  }

  async function refresh() {
    const course = document.getElementById('tf-filter-course').value;
    const status = document.getElementById('tf-filter-status').value;
    const params = new URLSearchParams();
    if (course) params.set('course', course);
    if (status) params.set('status', status);
    const data = await api('/api/teaching-admin?' + params.toString(), { headers: headers() });
    state.courses = data.courses || [];
    state.selected = data.selected;
    state.submissions = data.submissions || [];
    renderCourses();
    renderSelected();
    renderInbox();
    document.getElementById('tf-store-mode').textContent = data.store === 'supabase'
      ? 'Durable store: Supabase'
      : 'Preview store: local files. Set Supabase env vars before collecting classroom feedback on Vercel.';
  }

  function renderCourses() {
    const select = document.getElementById('tf-course-select');
    const filter = document.getElementById('tf-filter-course');
    const current = (state.selected && state.selected.slug) || '';
    [select, filter].forEach(function (node, index) {
      const keep = node.value;
      node.replaceChildren();
      if (index === 1) {
        const all = document.createElement('option');
        all.value = '';
        all.textContent = 'All courses';
        node.appendChild(all);
      }
      state.courses.forEach(function (course) {
        const option = document.createElement('option');
        option.value = course.slug;
        option.textContent = course.name + (course.status === 'archived' ? ' (archived)' : '');
        node.appendChild(option);
      });
      node.value = keep || current;
    });
  }

  async function renderSelected() {
    const course = state.courses.find(function (item) { return item.slug === document.getElementById('tf-course-select').value; }) || state.selected;
    if (!course) return;
    state.selected = course;
    document.getElementById('tf-course-select').value = course.slug;
    const link = formLink(course.slug);
    document.getElementById('tf-form-link').value = link;
    document.getElementById('tf-qr-course').textContent = course.name;
    document.getElementById('tf-qr-meta').textContent = [course.institution, course.term].filter(Boolean).join(' · ');
    document.getElementById('tf-qr-url').textContent = link;
    const qr = document.getElementById('tf-qr-image');
    qr.src = '/api/teaching-qr?slug=' + encodeURIComponent(course.slug) + '&url=' + encodeURIComponent(link);
    courseForm.name.value = course.name;
    courseForm.institution.value = course.institution || '';
    courseForm.term.value = course.term || '';
    courseForm.intro.value = course.intro || '';
    courseForm.slug.value = course.slug;
    courseForm.status.value = course.status;
    courseForm.is_default.checked = !!course.is_default;
  }

  function renderInbox() {
    const root = document.getElementById('tf-inbox');
    root.replaceChildren();
    if (!state.submissions.length) {
      const empty = document.createElement('p');
      empty.className = 'tf-empty';
      empty.textContent = 'No submissions match these filters yet.';
      root.appendChild(empty);
      return;
    }
    state.submissions.forEach(function (item) {
      const card = document.createElement('article');
      card.className = 'tf-card';
      card.innerHTML = '';
      const title = document.createElement('h3');
      title.textContent = item.name;
      const meta = document.createElement('p');
      meta.innerHTML = '';
      const badge = document.createElement('span');
      badge.className = 'tf-status ' + item.approval_status;
      badge.textContent = item.approval_status === 'approved' ? 'Approved & live' : item.approval_status === 'archived' ? 'Archived / private' : 'Pending approval';
      const course = document.createElement('span');
      course.className = 'tf-badge';
      course.textContent = item.course_name;
      meta.append(badge, document.createTextNode(' '), course);
      const rating = document.createElement('p');
      rating.className = 'tf-stars';
      rating.textContent = 'Rating: ' + item.rating + ' / 5';
      const comment = document.createElement('p');
      comment.textContent = item.comment;
      const priv = document.createElement('div');
      priv.className = 'tf-private-box';
      priv.textContent = 'Private · Email: ' + item.email + ' · Phone: ' + item.phone + ' · Website permission: ' + (item.website_permission ? 'yes' : 'no');
      card.append(title, meta, rating, comment, priv);
      if (item.picture_url) {
        const img = document.createElement('img');
        img.alt = item.name + ' picture';
        card.appendChild(img);
        hydrateMedia(item.picture_url, img);
        const download = document.createElement('button');
        download.type = 'button';
        download.className = 'tf-btn';
        download.textContent = 'Download picture';
        download.addEventListener('click', function () {
          downloadMedia(item.picture_url + '&download=1', item.picture_name || 'picture');
        });
        card.appendChild(download);
      }
      if (item.video_url) {
        const video = document.createElement('video');
        video.controls = true;
        card.appendChild(video);
        hydrateMedia(item.video_url, video);
        const download = document.createElement('button');
        download.type = 'button';
        download.className = 'tf-btn';
        download.textContent = 'Download video';
        download.addEventListener('click', function () {
          downloadMedia(item.video_url + '&download=1', item.video_name || 'video');
        });
        card.appendChild(download);
      }
      const actions = document.createElement('div');
      actions.className = 'tf-actions';
      if (item.approval_status !== 'approved') {
        const approve = document.createElement('button');
        approve.type = 'button';
        approve.className = 'tf-btn tf-btn-primary';
        approve.textContent = 'Approve & publish to Teaching section';
        approve.addEventListener('click', function () { setApproval(item.id, 'approved'); });
        actions.appendChild(approve);
      }
      const hide = document.createElement('button');
      hide.type = 'button';
      hide.className = 'tf-btn';
      hide.textContent = 'Unapprove / keep private';
      hide.addEventListener('click', function () { setApproval(item.id, 'archived'); });
      actions.appendChild(hide);
      card.appendChild(actions);
      root.appendChild(card);
    });
  }

  async function hydrateMedia(url, node) {
    const response = await fetch(url, { headers: headers() });
    if (!response.ok) return;
    node.src = URL.createObjectURL(await response.blob());
  }

  async function downloadMedia(url, name) {
    const response = await fetch(url, { headers: headers() });
    const blob = await response.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
  }

  async function setApproval(id, approval_status) {
    try {
      await api('/api/teaching-admin', {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'set_status', id: id, approval_status: approval_status })
      });
      setStatus(approval_status === 'approved' ? 'Published to the Teaching section.' : 'Kept private.');
      await refresh();
    } catch (error) {
      setStatus(error.data && error.data.error === 'permission_required'
        ? 'This student did not grant website permission, so it cannot be published.'
        : 'Could not update that submission.');
    }
  }

  async function drawCard(plain) {
    const course = state.selected;
    const link = formLink(course.slug);
    const qrImg = await loadImage('/api/teaching-qr?slug=' + encodeURIComponent(course.slug) + '&url=' + encodeURIComponent(link));
    const canvas = document.createElement('canvas');
    if (plain) {
      canvas.width = 720;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 720, 720);
      ctx.drawImage(qrImg, 0, 0, 720, 720);
    } else {
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#111214';
      ctx.fillRect(0, 0, 1080, 1350);
      ctx.fillStyle = '#ffe100';
      ctx.fillRect(0, 0, 1080, 16);
      try {
        const logo = await loadImage('/assets/logo-elevate-thrive-dark.svg');
        ctx.drawImage(logo, 80, 64, 424, 102);
      } catch (error) {}
      ctx.fillStyle = '#ffe100';
      ctx.font = '700 28px Inter, sans-serif';
      ctx.fillText('TEACHING FEEDBACK', 80, 230);
      ctx.fillStyle = '#F5F5F7';
      ctx.font = '650 54px "Space Grotesk", Inter, sans-serif';
      wrapText(ctx, course.name, 80, 310, 920, 62);
      ctx.fillStyle = '#A9AEB8';
      ctx.font = '400 28px Inter, sans-serif';
      ctx.fillText([course.institution, course.term].filter(Boolean).join(' · '), 80, 460);
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 250, 520, 580, 580, 28);
      ctx.fill();
      ctx.drawImage(qrImg, 280, 550, 520, 520);
      ctx.fillStyle = '#A9AEB8';
      ctx.font = '400 24px Inter, sans-serif';
      wrapText(ctx, link, 80, 1160, 920, 32);
      ctx.fillStyle = '#ffe100';
      ctx.font = '600 26px Inter, sans-serif';
      ctx.fillText('Scan to share feedback on raghvendrasingh.com', 80, 1260);
    }
    const blob = await new Promise(function (resolve) { canvas.toBlob(resolve, 'image/png'); });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (plain ? 'qr-' : 'elevate-thrive-qr-card-') + course.slug + '.png';
    a.click();
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(' ');
    let line = '';
    let top = y;
    words.forEach(function (word) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth) {
        ctx.fillText(line, x, top);
        line = word;
        top += lineHeight;
      } else {
        line = test;
      }
    });
    ctx.fillText(line, x, top);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  loginForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    token = document.getElementById('tf-admin-token').value.trim();
    try {
      await api('/api/teaching-admin', { headers: headers() });
      sessionStorage.setItem(TOKEN_KEY, token);
      login.hidden = true;
      app.hidden = false;
      await refresh();
    } catch (error) {
      document.getElementById('tf-login-error').hidden = false;
      document.getElementById('tf-login-error').textContent = error.status === 503
        ? 'Set TEACHING_ADMIN_TOKEN on the server, then reload this page.'
        : 'That passcode did not match.';
    }
  });

  document.getElementById('tf-course-select').addEventListener('change', function () {
    const course = state.courses.find(function (item) { return item.slug === document.getElementById('tf-course-select').value; });
    state.selected = course;
    renderSelected();
  });
  document.getElementById('tf-copy-link').addEventListener('click', async function () {
    await navigator.clipboard.writeText(document.getElementById('tf-form-link').value);
    setStatus('Form link copied.');
  });
  document.getElementById('tf-download-card').addEventListener('click', function () { drawCard(false); });
  document.getElementById('tf-download-qr').addEventListener('click', function () { drawCard(true); });
  document.getElementById('tf-filter-course').addEventListener('change', refresh);
  document.getElementById('tf-filter-status').addEventListener('change', refresh);
  document.getElementById('tf-export').addEventListener('click', async function () {
    const params = new URLSearchParams({ export: 'csv' });
    const course = document.getElementById('tf-filter-course').value;
    const status = document.getElementById('tf-filter-status').value;
    if (course) params.set('course', course);
    if (status) params.set('status', status);
    const csv = await api('/api/teaching-admin?' + params.toString(), { headers: headers() });
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'teaching-feedback.csv';
    a.click();
  });
  document.getElementById('tf-new-course').addEventListener('click', function () {
    courseForm.reset();
    courseForm.slug.value = '';
    courseForm.status.value = 'active';
    setStatus('Fill in the new course, then save.');
  });
  courseForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    const payload = {
      action: 'save_course',
      name: courseForm.name.value,
      institution: courseForm.institution.value,
      term: courseForm.term.value,
      intro: courseForm.intro.value,
      slug: courseForm.slug.value,
      status: courseForm.status.value,
      is_default: courseForm.is_default.checked
    };
    const data = await api('/api/teaching-admin', {
      method: 'POST',
      headers: headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    setStatus('Course saved.');
    await refresh();
    document.getElementById('tf-course-select').value = data.course.slug;
    state.selected = data.course;
    renderSelected();
  });

  if (token) {
    api('/api/teaching-admin', { headers: headers() }).then(function () {
      login.hidden = true;
      app.hidden = false;
      return refresh();
    }).catch(function () {
      sessionStorage.removeItem(TOKEN_KEY);
    });
  }
})();
