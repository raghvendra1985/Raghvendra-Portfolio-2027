/* Grid and List stay the default, including the services project list.
   Gallery and the in-page preview mount only on main.work-index. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const doc = root && root.document;
  if (doc && typeof doc.querySelector === 'function') api.mount(doc, root);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const CURATED = [
    { href: '/work/nye-team/', label: 'NYE design org' },
    { href: '/work/nye/', label: 'NYE product' },
    { href: '/work/sagacito/', label: 'Sagacito' },
    { href: '/work/shuttl/', label: 'Shuttl' },
    { href: '/work/crowley/', label: 'Freight quoting' }
  ];

  function canon(href) {
    const path = String(href || '').trim().split('?')[0].split('#')[0];
    if (!path) return '';
    if (path.length > 1 && path.charAt(path.length - 1) === '/') return path;
    return path + '/';
  }

  function resolveView(stored, galleryEnabled) {
    if (stored === 'list' || stored === 'grid') return stored;
    if (stored === 'gallery' && galleryEnabled) return 'gallery';
    return 'grid';
  }

  function stepIndex(index, delta, length) {
    const next = index + delta;
    if (next < 0 || next >= length) return index;
    return next;
  }

  function formatCount(index, total) {
    return String(index + 1).padStart(2, '0') + ' / ' + total;
  }

  function caseIndexByHref(cases, href) {
    const target = canon(href);
    for (let i = 0; i < cases.length; i++) {
      if (canon(cases[i].href) === target) return i;
    }
    return -1;
  }

  function motionOff(doc, win) {
    let media = false;
    try { media = win.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (error) { media = false; }
    const toggle = doc.getElementById('motion-toggle');
    return media || !!(toggle && toggle.getAttribute('aria-pressed') === 'true');
  }

  function textOf(node) {
    return node && node.textContent ? node.textContent.trim() : '';
  }

  function readCard(card) {
    const img = card.querySelector('.wi-thumb img');
    const thumb = card.querySelector('.wi-thumb');
    return {
      href: card.getAttribute('href') || '',
      title: textOf(card.querySelector('.wi-title')),
      role: textOf(card.querySelector('.wi-role')),
      dek: textOf(card.querySelector('.wi-blurb')),
      src: img ? (img.getAttribute('src') || '') : '',
      alt: img ? (img.getAttribute('alt') || '') : '',
      bg: thumb ? (thumb.getAttribute('style') || '') : ''
    };
  }

  function mount(doc, win) {
    const lists = Array.prototype.slice.call(doc.querySelectorAll('.wi-grid'));
    const list = lists[0];
    const buttons = Array.prototype.slice.call(doc.querySelectorAll('.wi-toggle [data-view]'));
    if (!list || !buttons.length) return;
    const page = doc.querySelector('main.work-index');
    const galleryEnabled = !!(page && page.querySelector('.wi-toggle [data-view="gallery"]'));
    let gallery = null;

    function paint(view) {
      lists.forEach(function (grid) { grid.dataset.view = view; });
      if (page) page.dataset.view = view;
      buttons.forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.dataset.view === view));
      });
      if (gallery) gallery.hidden = view !== 'gallery';
    }

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        const next = resolveView(button.dataset.view, galleryEnabled);
        paint(next);
        try { win.localStorage.setItem('work-view', next); } catch (error) {}
      });
    });

    let stored = null;
    try { stored = win.localStorage.getItem('work-view'); } catch (error) { stored = null; }
    const initial = resolveView(stored, galleryEnabled);

    if (!galleryEnabled) {
      paint(initial);
      return;
    }

    const cases = lists.reduce(function (items, grid) {
      return items.concat(Array.prototype.slice.call(grid.querySelectorAll('.wi-item')));
    }, []).map(function (item, index) {
      const card = item.querySelector('.wi-card');
      const data = readCard(card);
      data.index = index;
      const opener = doc.createElement('button');
      opener.type = 'button';
      opener.className = 'wi-preview-open';
      opener.textContent = 'Preview';
      opener.setAttribute('aria-haspopup', 'dialog');
      opener.setAttribute('aria-label', 'Preview ' + data.title);
      item.appendChild(opener);
      data.opener = opener;
      return data;
    });

    const curated = CURATED.map(function (entry) {
      const full = caseIndexByHref(cases, entry.href);
      return full < 0 ? null : { entry: entry, full: full, data: cases[full] };
    }).filter(Boolean);

    function node(tag, className, text) {
      const el = doc.createElement(tag);
      if (className) el.className = className;
      if (text != null) el.textContent = text;
      return el;
    }

    gallery = node('div', 'wi-gallery');
    gallery.hidden = true;
    const side = node('div', 'wi-gallery-side');
    const kicker = node('p', 'wi-kicker', 'Selected work');
    const index = node('ul', 'wi-gallery-index');
    index.setAttribute('aria-label', 'Curated work');
    const role = node('p', 'wi-role');
    const dek = node('p', 'wi-gallery-dek');
    const read = node('a', 'wi-gallery-read', 'Read the case study →');
    const status = node('p', 'wi-sr');
    status.setAttribute('aria-live', 'polite');
    const film = node('div', 'wi-gallery-film');
    const stack = node('div', 'wi-gallery-stack');
    const indexButtons = [];
    const coverButtons = [];
    let galleryIndex = 0;

    curated.forEach(function (row, i) {
      const item = node('li');
      const button = node('button');
      button.type = 'button';
      const num = node('span', 'wi-gallery-num', String(i + 1).padStart(2, '0'));
      const name = node('span', 'wi-gallery-name', row.entry.label);
      button.append(num, name);
      button.addEventListener('click', function () { selectGallery(i, 'index'); });
      item.appendChild(button);
      index.appendChild(item);
      indexButtons.push(button);

      const cover = node('button', 'wi-gallery-card');
      cover.type = 'button';
      const img = node('img');
      img.src = row.data.src;
      img.alt = '';
      img.decoding = 'async';
      if (/\.svg(?:$|\?)/.test(row.data.src)) img.classList.add('is-svg');
      if (row.data.bg) cover.setAttribute('style', row.data.bg);
      else if (img.classList.contains('is-svg')) cover.style.background = '#0b1430';
      cover.appendChild(img);
      cover.addEventListener('click', function () {
        if (cover.dataset.pos === '0') openPreview(row.full, cover);
        else if (cover.dataset.pos !== 'off') selectGallery(i, 'cover');
      });
      stack.appendChild(cover);
      coverButtons.push(cover);
    });

    side.append(kicker, index, role, dek, read, status);
    film.appendChild(stack);
    gallery.append(side, film);
    const galleryAnchor = lists[lists.length - 1].closest('.wi-group') || lists[lists.length - 1];
    galleryAnchor.insertAdjacentElement('afterend', gallery);

    function still() {
      gallery.classList.toggle('is-still', motionOff(doc, win));
      dialog.classList.toggle('is-still', motionOff(doc, win));
    }

    function selectGallery(nextIndex, focusTarget) {
      if (!curated.length) return;
      galleryIndex = Math.max(0, Math.min(curated.length - 1, nextIndex));
      const row = curated[galleryIndex];
      indexButtons.forEach(function (button, i) {
        const on = i === galleryIndex;
        if (on) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
        button.setAttribute('aria-label', (on ? 'Showing ' : 'Show ') + curated[i].entry.label);
      });
      coverButtons.forEach(function (cover, i) {
        const delta = i - galleryIndex;
        const current = delta === 0;
        cover.dataset.pos = Math.abs(delta) > 2 ? 'off' : String(delta);
        cover.tabIndex = current ? 0 : -1;
        cover.setAttribute('aria-hidden', current ? 'false' : 'true');
        const img = cover.querySelector('img');
        img.alt = current ? row.data.alt : '';
        cover.setAttribute('aria-label', current ? ('Preview ' + row.data.title) : ('Show ' + curated[i].entry.label));
      });
      role.textContent = row.data.role;
      dek.textContent = row.data.dek;
      read.href = row.data.href;
      read.setAttribute('aria-label', 'Read the case study: ' + row.data.title);
      status.textContent = row.entry.label + ', ' + (galleryIndex + 1) + ' of ' + curated.length;
      still();
      if (focusTarget === 'index' && indexButtons[galleryIndex]) indexButtons[galleryIndex].focus();
      if (focusTarget === 'cover' && coverButtons[galleryIndex]) coverButtons[galleryIndex].focus();
    }

    function moveGallery(delta, focusTarget) {
      const next = stepIndex(galleryIndex, delta, curated.length);
      if (next === galleryIndex) return;
      selectGallery(next, focusTarget);
    }

    index.addEventListener('keydown', function (event) {
      if (!dialog.hidden) return;
      const delta = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : (event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0);
      if (!delta) return;
      event.preventDefault();
      moveGallery(delta, 'index');
    });
    stack.addEventListener('keydown', function (event) {
      if (!dialog.hidden) return;
      const delta = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : (event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0);
      if (!delta) return;
      event.preventDefault();
      moveGallery(delta, 'cover');
    });

    const dialog = node('div', 'wi-preview');
    dialog.hidden = true;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'wi-preview-title');
    const top = node('div', 'wi-preview-top');
    const count = node('p', 'wi-preview-count');
    const countNum = node('span', 'wi-preview-num');
    const countRest = node('span', 'wi-preview-total');
    count.append(countNum, countRest);
    const closeBtn = node('button', 'wi-preview-close', 'Close ✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close preview');
    const mid = node('div', 'wi-preview-mid');
    const prevBtn = node('button', 'wi-preview-nav', '← Prev');
    prevBtn.type = 'button';
    prevBtn.setAttribute('aria-label', 'Previous project');
    const frame = node('div', 'wi-preview-frame');
    const frameImg = node('img');
    frameImg.alt = '';
    frame.appendChild(frameImg);
    const nextBtn = node('button', 'wi-preview-nav', 'Next →');
    nextBtn.type = 'button';
    nextBtn.setAttribute('aria-label', 'Next project');
    const bottom = node('div', 'wi-preview-bottom');
    const meta = node('div', 'wi-preview-meta');
    const previewRole = node('p', 'wi-role');
    const title = node('h2', 'wi-preview-title');
    title.id = 'wi-preview-title';
    const previewDek = node('p', 'wi-preview-dek');
    const cta = node('a', 'wi-preview-read', 'Read the case study →');
    meta.append(previewRole, title, previewDek);
    bottom.append(meta, cta);
    mid.append(prevBtn, frame, nextBtn);
    top.append(count, closeBtn);
    dialog.append(top, mid, bottom);
    doc.body.appendChild(dialog);

    let previewIndex = 0;
    let opener = null;
    let locked = [];

    function renderPreview() {
      const item = cases[previewIndex];
      const label = formatCount(previewIndex, cases.length);
      const parts = label.split(' / ');
      countNum.textContent = parts[0];
      countRest.textContent = ' / ' + parts[1];
      previewRole.textContent = item.role;
      title.textContent = item.title;
      previewDek.textContent = item.dek;
      cta.href = item.href;
      cta.setAttribute('aria-label', 'Read the case study: ' + item.title);
      frameImg.src = item.src;
      frameImg.alt = item.alt;
      const svg = /\.svg(?:$|\?)/.test(item.src);
      frame.classList.toggle('is-svg', svg);
      if (item.bg) frame.setAttribute('style', item.bg);
      else if (svg) frame.setAttribute('style', 'background:#0b1430');
      else frame.removeAttribute('style');
      prevBtn.disabled = previewIndex <= 0;
      nextBtn.disabled = previewIndex >= cases.length - 1;
      still();
    }

    function openPreview(index, source) {
      if (index < 0 || index >= cases.length) return;
      previewIndex = index;
      opener = source || doc.activeElement;
      renderPreview();
      dialog.hidden = false;
      doc.documentElement.classList.add('wi-preview-open');
      locked = [];
      Array.prototype.forEach.call(doc.body.children, function (child) {
        if (child === dialog || child.inert) return;
        child.inert = true;
        locked.push(child);
      });
      closeBtn.focus();
    }

    function closePreview() {
      if (dialog.hidden) return;
      dialog.hidden = true;
      doc.documentElement.classList.remove('wi-preview-open');
      locked.forEach(function (child) { child.inert = false; });
      locked = [];
      const back = opener;
      opener = null;
      if (back && typeof back.focus === 'function') back.focus();
    }

    function movePreview(delta) {
      const next = stepIndex(previewIndex, delta, cases.length);
      if (next === previewIndex) return;
      previewIndex = next;
      renderPreview();
    }

    cases.forEach(function (item) {
      item.opener.addEventListener('click', function () { openPreview(item.index, item.opener); });
    });
    closeBtn.addEventListener('click', closePreview);
    prevBtn.addEventListener('click', function () { movePreview(-1); });
    nextBtn.addEventListener('click', function () { movePreview(1); });
    doc.addEventListener('keydown', function (event) {
      if (dialog.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closePreview();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        movePreview(-1);
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        movePreview(1);
      } else if (event.key === 'Tab') {
        const focusable = Array.prototype.filter.call(dialog.querySelectorAll('button, a[href]'), function (el) {
          return !el.disabled;
        });
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && doc.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && doc.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }, true);

    const media = win.matchMedia('(prefers-reduced-motion: reduce)');
    if (media && media.addEventListener) media.addEventListener('change', still);
    const motionToggle = doc.getElementById('motion-toggle');
    if (motionToggle && typeof MutationObserver === 'function') {
      new MutationObserver(still).observe(motionToggle, { attributes: true, attributeFilter: ['aria-pressed'] });
    }

    selectGallery(0);
    paint(initial);
  }

  return {
    CURATED: CURATED,
    resolveView: resolveView,
    stepIndex: stepIndex,
    formatCount: formatCount,
    caseIndexByHref: caseIndexByHref,
    mount: mount
  };
});
