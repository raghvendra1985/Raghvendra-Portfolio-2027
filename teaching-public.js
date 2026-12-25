(function () {
  function stars(rating) {
    return '★★★★★'.slice(0, rating) + '☆☆☆☆☆'.slice(0, 5 - rating);
  }

  function card(item) {
    const article = document.createElement('article');
    article.className = 'tf-card';
    const name = document.createElement('h3');
    name.textContent = item.name;
    const badge = document.createElement('span');
    badge.className = 'tf-badge';
    badge.textContent = item.course;
    const rating = document.createElement('p');
    rating.className = 'tf-stars';
    rating.setAttribute('aria-label', item.rating + ' out of 5');
    rating.textContent = stars(item.rating);
    const comment = document.createElement('p');
    comment.textContent = item.comment;
    article.append(name, badge, rating, comment);
    if (item.picture_url) {
      const img = document.createElement('img');
      img.src = item.picture_url;
      img.alt = item.name;
      img.loading = 'lazy';
      article.appendChild(img);
    }
    if (item.video_url) {
      const video = document.createElement('video');
      video.src = item.video_url;
      video.controls = true;
      video.preload = 'metadata';
      article.appendChild(video);
    }
    return article;
  }

  async function load(root) {
    const grid = root.querySelector('[data-testimonial-grid]');
    const empty = root.querySelector('[data-testimonial-empty]');
    const filters = root.querySelector('[data-testimonial-filters]');
    if (!grid) return;
    root.hidden = true;
    let testimonials = [];
    try {
      const response = await fetch('/api/teaching-testimonials');
      const data = await response.json();
      testimonials = Array.isArray(data.testimonials) ? data.testimonials : [];
    } catch (error) {
      testimonials = [];
    }
    const courses = [];
    testimonials.forEach(function (item) {
      if (!courses.some(function (course) { return course.slug === item.course_slug; })) {
        courses.push({ slug: item.course_slug, name: item.course });
      }
    });
    let active = '';
    function render() {
      const visible = testimonials.filter(function (item) { return !active || item.course_slug === active; });
      grid.replaceChildren();
      visible.forEach(function (item) { grid.appendChild(card(item)); });
      if (empty) empty.hidden = visible.length > 0;
      grid.hidden = visible.length === 0;
    }
    if (filters) {
      filters.replaceChildren();
      if (courses.length > 1) {
        const all = document.createElement('button');
        all.type = 'button';
        all.textContent = 'All courses';
        all.setAttribute('aria-pressed', 'true');
        all.addEventListener('click', function () {
          active = '';
          filters.querySelectorAll('button').forEach(function (button) { button.setAttribute('aria-pressed', button === all ? 'true' : 'false'); });
          render();
        });
        filters.appendChild(all);
        courses.forEach(function (course) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = course.name;
          button.setAttribute('aria-pressed', 'false');
          button.addEventListener('click', function () {
            active = course.slug;
            filters.querySelectorAll('button').forEach(function (item) { item.setAttribute('aria-pressed', item === button ? 'true' : 'false'); });
            render();
          });
          filters.appendChild(button);
        });
      }
    }
    render();
    root.hidden = testimonials.length === 0;
  }

  document.querySelectorAll('[data-teaching-testimonials]').forEach(load);
})();
