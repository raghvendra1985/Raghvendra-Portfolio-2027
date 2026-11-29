/* First-visit coach-mark tour. Forced with ?coach=1. Completing or skipping sets localStorage et_coach_seen_v1. */
(function () {
  var KEY = 'et_coach_seen_v1';
  var params = new URLSearchParams(location.search);
  var force = params.get('coach') === '1' || (params.get('coach') || '').toLowerCase() === 'true';
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (seen && !force) return;

  var steps = [
    { target: '[data-coach="nav"]', title: 'Start up here', body: "How it works, metrics, pricing and a short FAQ. Request a pilot whenever you're ready." },
    { target: '[data-coach="evaluator"]', title: 'Or try it now', body: 'Bring a screenshot, rate four criteria, and leave with one fix to test. Free, no sign-up.' },
    { target: '[data-coach="heuristics"]', title: 'We used the tool on itself', body: 'Ten usability heuristics, written up as a review. Open it when you want the detail.' },
    { target: '[data-coach="feedback"]', title: 'And this seat is empty', body: 'If you liked what you tried, leave a short note. Quotes go up only with your say-so.' }
  ];

  var interacted = false;
  var startY = window.scrollY || 0;
  function flag() { interacted = true; }
  window.addEventListener('pointerdown', flag, { passive: true });
  window.addEventListener('touchmove', flag, { passive: true });
  window.addEventListener('wheel', flag, { passive: true });
  window.addEventListener('scroll', function () {
    if (Math.abs((window.scrollY || 0) - startY) > 8) interacted = true;
  }, { passive: true });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Tab' || e.key === 'PageDown' || e.key === 'PageUp' || e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === ' ') flag();
  }, { passive: true });

  var index = 0;
  var root, spot, tip, titleEl, bodyEl, countEl, nextBtn, skipBtn, lastFocus, activeTarget;

  function markSeen() {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }

  function close() {
    markSeen();
    window.removeEventListener('resize', onMove);
    window.removeEventListener('scroll', onMove);
    document.removeEventListener('keydown', onKey, true);
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null;
    if (lastFocus && lastFocus.focus) {
      try { lastFocus.focus(); } catch (e) {}
    }
  }

  function onKey(e) {
    if (!root) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); return; }
    if (e.key === 'ArrowLeft' && index > 0) { e.preventDefault(); index -= 1; show(index); return; }
    if (e.key !== 'Tab') return;
    var focusable = [skipBtn, nextBtn];
    var first = focusable[0], last = focusable[1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function onMove() { if (root) place(); }

  function next() {
    if (index >= steps.length - 1) close();
    else show(index + 1);
  }

  function resolvedSteps() {
    return steps.filter(function (step) { return document.querySelector(step.target); });
  }

  function show(i) {
    var list = resolvedSteps();
    if (!list.length) { close(); return; }
    index = Math.max(0, Math.min(i, list.length - 1));
    var step = list[index];
    var target = document.querySelector(step.target);
    activeTarget = target;
    countEl.textContent = (index + 1) + ' of ' + list.length;
    titleEl.textContent = step.title;
    bodyEl.textContent = step.body;
    nextBtn.textContent = index === list.length - 1 ? 'Got it' : 'Next';
    target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    var wait = reduce ? 40 : 380;
    setTimeout(function () {
      place();
      nextBtn.focus();
    }, wait);
  }

  function place() {
    if (!root || !activeTarget) return;
    var pad = 8;
    var rect = activeTarget.getBoundingClientRect();
    var top = Math.max(8, rect.top - pad);
    var left = Math.max(8, rect.left - pad);
    var width = Math.min(window.innerWidth - left - 8, rect.width + pad * 2);
    var height = Math.min(window.innerHeight - top - 8, rect.height + pad * 2);
    spot.style.top = top + 'px';
    spot.style.left = left + 'px';
    spot.style.width = Math.max(0, width) + 'px';
    spot.style.height = Math.max(0, height) + 'px';
    var radius = Math.min(16, Math.round(Math.min(width, height) / 6) || 16);
    spot.style.borderRadius = radius + 'px';

    tip.style.visibility = 'hidden';
    tip.style.top = '0px';
    tip.style.left = '0px';
    var tipH = tip.offsetHeight || 180;
    var tipW = tip.offsetWidth || Math.min(360, window.innerWidth - 24);
    var gap = 14;
    var tipTop = rect.bottom + pad + gap;
    if (tipTop + tipH > window.innerHeight - 10 && rect.top - gap - tipH > 10) {
      tipTop = rect.top - pad - gap - tipH;
    }
    tipTop = Math.max(8, Math.min(tipTop, window.innerHeight - tipH - 8));
    var tipLeft = rect.left;
    tipLeft = Math.max(12, Math.min(tipLeft, window.innerWidth - tipW - 12));
    tip.style.top = tipTop + 'px';
    tip.style.left = tipLeft + 'px';
    tip.style.visibility = 'visible';
  }

  function build() {
    lastFocus = document.activeElement;
    root = document.createElement('div');
    root.className = 'coach-root';
    root.innerHTML = '<div class="coach-spot" aria-hidden="true"></div>' +
      '<div class="coach-tip" role="dialog" aria-modal="false" aria-labelledby="coach-title" aria-describedby="coach-body" tabindex="-1">' +
      '<p class="coach-count" id="coach-count"></p>' +
      '<p class="coach-title" id="coach-title"></p>' +
      '<p class="coach-body" id="coach-body"></p>' +
      '<div class="coach-actions">' +
      '<button type="button" class="coach-skip">Skip</button>' +
      '<button type="button" class="coach-next">Next</button>' +
      '</div></div>';
    document.body.appendChild(root);
    spot = root.querySelector('.coach-spot');
    tip = root.querySelector('.coach-tip');
    titleEl = root.querySelector('#coach-title');
    bodyEl = root.querySelector('#coach-body');
    countEl = root.querySelector('#coach-count');
    nextBtn = root.querySelector('.coach-next');
    skipBtn = root.querySelector('.coach-skip');
    nextBtn.addEventListener('click', next);
    skipBtn.addEventListener('click', close);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, { passive: true });
    show(0);
  }

  function start() {
    if (!force && interacted) return;
    if (!resolvedSteps().length) return;
    build();
  }

  setTimeout(start, 1200);
})();
