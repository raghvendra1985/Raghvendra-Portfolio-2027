/* Shared Basement-inspired header for every portfolio shell. */
(function () {
  var WORK_COUNT = 19;
  var CONTACT = 'mailto:hello@raghvendrasingh.com?subject=Product%20design%20role';
  var MORE = [
    ['/resources/', 'Resources'],
    ['/tools/', 'Tools'],
    ['/learning/', 'Learning'],
    ['/teaching/', 'Teaching'],
    ['/services/', 'Services'],
    ['/newsletter/', 'Newsletter']
  ];

  function here() {
    return (location.pathname || '/').replace(/\/+$/, '') || '/';
  }

  function activeFor(href) {
    var path = here();
    if (href === '/work/') return path === '/work' || path.indexOf('/work/') === 0;
    if (href === '/about/') return path === '/about' || path.indexOf('/about/') === 0;
    if (href === '/cv.pdf') return false;
    return false;
  }

  function link(href, label, count) {
    var a = document.createElement('a');
    a.href = href;
    a.appendChild(document.createTextNode(label));
    if (count) {
      var sup = document.createElement('sup');
      sup.className = 'hn-count';
      sup.textContent = '(' + count + ')';
      a.appendChild(sup);
    }
    if (activeFor(href)) a.className = 'active';
    return a;
  }

  function buildNav() {
    var nav = document.createElement('nav');
    nav.className = 'hn-nav';
    nav.setAttribute('aria-label', 'Main navigation');
    nav.appendChild(link('/work/', 'Work', WORK_COUNT));
    nav.appendChild(link('/about/', 'About'));
    var cv = link('/cv.pdf', 'CV');
    cv.className = (cv.className ? cv.className + ' ' : '') + 'hn-cv';
    nav.appendChild(cv);
    var more = document.createElement('details');
    more.className = 'hn-more';
    var summary = document.createElement('summary');
    summary.textContent = 'More';
    var panel = document.createElement('div');
    panel.className = 'hn-more-panel';
    MORE.forEach(function (item) {
      panel.appendChild(link(item[0], item[1]));
    });
    more.appendChild(summary);
    more.appendChild(panel);
    nav.appendChild(more);
    return nav;
  }

  function drawerLinks() {
    return [
      ['/work/', 'Work'],
      ['/about/', 'About'],
      ['/cv.pdf', 'CV'],
      [CONTACT, 'Contact'],
      ['/resources/', 'Resources'],
      ['/tools/', 'Tools'],
      ['/learning/', 'Learning'],
      ['/teaching/', 'Teaching']
    ];
  }

  function ensureDrawer() {
    var existing = document.getElementById('bs-drawer');
    if (existing) return existing;
    var drawer = document.createElement('div');
    drawer.id = 'bs-drawer';
    drawer.className = 'bs-drawer';
    drawer.hidden = true;
    var panel = document.createElement('div');
    panel.className = 'bs-drawer-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Site menu');
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'bs-drawer-close';
    close.textContent = 'Close';
    panel.appendChild(close);
    drawerLinks().forEach(function (item) {
      var a = document.createElement('a');
      a.href = item[0];
      a.textContent = item[1];
      panel.appendChild(a);
    });
    drawer.appendChild(panel);
    document.body.appendChild(drawer);
    function shut() {
      drawer.classList.remove('is-open');
      drawer.hidden = true;
      document.body.style.overflow = '';
      var btn = document.querySelector('.bs-menu');
      if (btn) {
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    }
    close.addEventListener('click', shut);
    drawer.addEventListener('click', function (event) {
      if (event.target === drawer) shut();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && drawer.classList.contains('is-open')) shut();
    });
    drawer._shut = shut;
    return drawer;
  }

  function placeTools(bar, actions) {
    var tools = bar.querySelector('.rs-head-tools');
    if (tools && tools.parentElement !== actions) actions.insertBefore(tools, actions.querySelector('.bs-contact'));
  }

  function mountBar(bar) {
    if (!bar || bar.dataset.bsReady === '1') return;
    bar.dataset.bsReady = '1';
    bar.classList.add('bs-bar');
    var compact = bar.querySelector('.dn-compact');
    if (compact) compact.hidden = true;
    var inner = bar.querySelector('.hn-inner');
    if (!inner) return;
    var oldNav = inner.querySelector('.hn-nav');
    var nav = buildNav();
    if (oldNav) oldNav.replaceWith(nav);
    else inner.appendChild(nav);

    var actions = inner.querySelector('.hn-actions');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'hn-actions';
      inner.appendChild(actions);
    }

    if (!actions.querySelector('.bs-status')) {
      var status = document.createElement('p');
      status.className = 'bs-status';
      status.innerHTML = '<span>Open to roles</span>';
      actions.insertBefore(status, actions.firstChild);
    }
    if (!actions.querySelector('.bs-contact')) {
      var contact = document.createElement('a');
      contact.className = 'bs-contact';
      contact.href = CONTACT;
      contact.textContent = 'Contact';
      actions.appendChild(contact);
    }
    if (!actions.querySelector('.bs-menu')) {
      var menu = document.createElement('button');
      menu.type = 'button';
      menu.className = 'bs-menu';
      menu.setAttribute('aria-expanded', 'false');
      menu.setAttribute('aria-controls', 'bs-drawer');
      menu.textContent = 'Menu';
      actions.appendChild(menu);
      menu.addEventListener('click', function () {
        var drawer = ensureDrawer();
        drawer.hidden = false;
        drawer.classList.add('is-open');
        document.body.style.overflow = 'hidden';
        menu.setAttribute('aria-expanded', 'true');
        drawer.querySelector('.bs-drawer-close').focus();
      });
    }
    placeTools(bar, actions);
    if (!bar.querySelector('.rs-head-tools')) {
      var observer = new MutationObserver(function () {
        if (bar.querySelector('.rs-head-tools')) {
          observer.disconnect();
          placeTools(bar, actions);
        }
      });
      observer.observe(bar, { childList: true, subtree: true });
    }
  }

  function syncMode(path) {
    var track = document.querySelector('.bs-mode-track');
    if (!track) return;
    var index = path === 'build' ? 1 : path === 'teaching' ? 2 : 0;
    track.style.setProperty('--bs-mode-index', String(index));
    var copy = {
      hiring: 'Case studies, CV and recruiter briefing',
      build: 'Audits, prototypes and redesigns',
      teaching: 'Workshops and design modules'
    };
    var sub = document.getElementById('bs-mode-sub');
    if (sub) sub.textContent = copy[path] || copy.hiring;
  }

  function mountMode() {
    var dock = document.querySelector('.home-page .ed-paths');
    var hero = document.querySelector('.home-page .hx-hero');
    if (dock && hero && dock.previousElementSibling !== hero) hero.insertAdjacentElement('afterend', dock);
    var track = document.querySelector('.preview-paths');
    if (!track) return;
    track.classList.add('bs-mode-track');
    track.setAttribute('role', 'tablist');
    if (!track.querySelector('.bs-mode-thumb')) {
      var thumb = document.createElement('span');
      thumb.className = 'bs-mode-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      track.insertBefore(thumb, track.firstChild);
    }
    var buttons = track.querySelectorAll('[data-preview-path]');
    buttons.forEach(function (btn) {
      btn.setAttribute('role', 'tab');
    });
    var current = document.body.dataset.previewView || 'hiring';
    syncMode(current);
    new MutationObserver(function () {
      syncMode(document.body.dataset.previewView || 'hiring');
    }).observe(document.body, { attributes: true, attributeFilter: ['data-preview-view'] });
  }

  function boot() {
    document.querySelectorAll('.dn-grow-panel[data-kind="drop"], .dn-backdrop').forEach(function (node) {
      if (node.classList.contains('dn-backdrop') || (node.id && node.id.indexOf('dn-panel-') === 0 && node.id !== 'dn-panel-sheet' && node.id !== 'dn-panel-rail')) {
        node.remove();
      }
    });
    document.querySelectorAll('.hn-bar').forEach(function (bar) {
      bar.dataset.bsReady = '';
      mountBar(bar);
    });
    mountMode();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', function () {
    window.setTimeout(boot, 0);
  });
})();
