(function () {
  const form = document.getElementById('tf-feedback-form');
  const thanks = document.getElementById('tf-thanks');
  const missing = document.getElementById('tf-missing');
  if (!form) return;

  const slugFromPath = (location.pathname.match(/\/teaching\/feedback\/([^/]+)\/?$/) || [])[1] || '';
  const state = { rating: 0, course: null };

  function setText(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = value || '';
  }

  async function loadCourse() {
    let slug = slugFromPath;
    if (!slug) {
      const list = await fetch('/api/teaching-courses').then(function (res) { return res.json(); }).catch(function () { return {}; });
      slug = list.default_slug || 'nift-delhi-evening-class';
      if (!slugFromPath && location.pathname.replace(/\/+$/, '') === '/teaching/feedback') {
        history.replaceState({}, '', '/teaching/feedback/' + slug);
      }
    }
    const response = await fetch('/api/teaching-courses?slug=' + encodeURIComponent(slug));
    const data = await response.json();
    if (!response.ok || !data.course) {
      form.hidden = true;
      if (missing) missing.hidden = false;
      return;
    }
    state.course = data.course;
    setText('tf-course-name', data.course.name);
    setText('tf-course-meta', [data.course.institution, data.course.term].filter(Boolean).join(' · '));
    setText('tf-course-intro', data.course.intro || 'Share a few honest notes from the session. Email and phone stay private.');
    document.getElementById('course_slug').value = data.course.slug;
    document.title = data.course.name + ' feedback — Elevate Thrive';
  }

  function bindStars() {
    const group = document.getElementById('tf-rating');
    group.querySelectorAll('button').forEach(function (button) {
      button.addEventListener('click', function () {
        state.rating = Number(button.dataset.value);
        document.getElementById('rating').value = String(state.rating);
        group.querySelectorAll('button').forEach(function (item) {
          item.setAttribute('aria-checked', Number(item.dataset.value) <= state.rating ? 'true' : 'false');
        });
      });
    });
  }

  function preview(input, target) {
    input.addEventListener('change', function () {
      target.replaceChildren();
      const file = input.files && input.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      if (file.type.startsWith('video/')) {
        const video = document.createElement('video');
        video.src = url;
        video.controls = true;
        target.appendChild(video);
      } else {
        const img = document.createElement('img');
        img.src = url;
        img.alt = 'Selected picture preview';
        target.appendChild(img);
      }
    });
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    const error = document.getElementById('tf-form-error');
    error.hidden = true;
    if (!state.rating) {
      error.hidden = false;
      error.textContent = 'Choose an overall rating from 1 to 5.';
      return;
    }
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const response = await fetch('/api/teaching-feedback', { method: 'POST', body: new FormData(form) });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'submit_failed');
      }
      form.hidden = true;
      thanks.hidden = false;
      thanks.focus();
    } catch (err) {
      error.hidden = false;
      error.textContent = 'The form could not be saved just now. Please try again in a moment.';
    } finally {
      submit.disabled = false;
    }
  });

  bindStars();
  preview(document.getElementById('picture'), document.getElementById('tf-picture-preview'));
  preview(document.getElementById('video'), document.getElementById('tf-video-preview'));
  loadCourse();
})();
