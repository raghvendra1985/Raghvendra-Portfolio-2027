/* Audit v7 runtime: Principal wordmark, in-flow lens switcher, Hallmark copy cleanup. */
(function () {
  var ARROW = /[\u2190-\u21FF\u2794\u27A1\u2B95\u00BB\u203A]+/g;
  var DOT = /\s*[·•]\s*/g;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function paintWordmark() {
    document.querySelectorAll('.hn-identity').forEach(function (link) {
      if (link.querySelector('.hn-wordmark')) return;
      var mark = document.createElement('span');
      mark.className = 'hn-wordmark';
      mark.innerHTML = '<span class="hn-wordmark-name">Raghvendra Singh</span><span class="hn-wordmark-role">Principal Product Designer</span>';
      link.appendChild(mark);
      link.setAttribute('aria-label', 'Raghvendra Singh, Principal Product Designer');
    });
  }

  function dockLensInFlow() {
    var dock = document.querySelector('.ed-paths');
    var hero = document.querySelector('.hx-hero');
    if (!dock || !hero) return;
    if (dock.previousElementSibling !== hero) hero.insertAdjacentElement('afterend', dock);
  }

  function stripDecorative(root) {
    var walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var parent = node.parentElement;
      if (!parent || parent.closest('script,style,code,pre,textarea')) continue;
      var next = node.nodeValue;
      if (!next) continue;
      if (ARROW.test(next)) next = next.replace(ARROW, '');
      ARROW.lastIndex = 0;
      if (parent.matches('.eyebrow, .pf-label, .wi-kicker, .case-eyebrow, .sw-kicker, .tf-kicker, figcaption span, .ed-hero-proof, .career-org, .hx-location')) {
        next = next.replace(DOT, ' ');
      }
      next = next.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:])/g, '$1');
      if (next !== node.nodeValue) node.nodeValue = next;
    }
    document.querySelectorAll('[aria-hidden="true"]').forEach(function (el) {
      var text = (el.textContent || '').trim();
      if (/^[\u2190-\u21FF\u2794\u27A1↗→←↓↑⚡●]+$/.test(text)) el.remove();
    });
  }

  function sentenceCaseLabels() {
    document.querySelectorAll('.eyebrow, .pf-label, .wi-kicker, .case-eyebrow, .tf-kicker, .bundle-eyebrow, .bundle-save-pill, .bs-status span:last-child').forEach(function (el) {
      var text = (el.textContent || '').trim();
      if (!text) return;
      if (text === text.toUpperCase() && /[A-Z]/.test(text)) {
        el.textContent = text.charAt(0) + text.slice(1).toLowerCase();
      }
    });
  }

  function flattenItalicHeadings() {
    document.querySelectorAll('h1 em, h2 em, h3 em').forEach(function (em) {
      var span = document.createElement('span');
      span.textContent = em.textContent;
      em.replaceWith(span);
    });
  }

  function unifyHeadings() {
    document.querySelectorAll('h1 span, h2 span, .tone-line, .tone-word').forEach(function (span) {
      span.style.color = 'inherit';
    });
    document.querySelectorAll('h1, h2').forEach(function (heading) {
      heading.childNodes.forEach(function (node) {
        if (node.nodeType === 3) node.nodeValue = node.nodeValue.replace(/\.\s*$/, '');
      });
    });
  }

  function restyleBanners() {
    document.querySelectorAll('[style*="linear-gradient"]').forEach(function (el) {
      if (el.classList.contains('grid-pulse-wrap')) return;
      if ((el.getAttribute('style') || '').indexOf('mask-image') !== -1) return;
      el.classList.add('rs-eval-banner');
    });
    document.querySelectorAll('.rs-eval-banner, .all-access-bundle-banner, .advisory-checkout-section > div').forEach(function (el) {
      if (el.classList.contains('grid-pulse-wrap')) return;
      el.style.background = '#111214';
      el.style.color = '#f5f5f7';
      el.style.boxShadow = 'none';
      el.style.borderRadius = '2px';
    });
    document.querySelectorAll('.grid-pulse-wrap').forEach(function (el) {
      el.style.background = 'transparent';
      el.style.color = 'inherit';
      el.style.borderRadius = '0';
      el.classList.remove('rs-eval-banner');
    });
  }

  function hideTour() {
    document.querySelectorAll('#et-tour-pill, .thrive, .rs-charm').forEach(function (el) {
      el.hidden = true;
      el.setAttribute('aria-hidden', 'true');
    });
  }

  function boot() {
    paintWordmark();
    dockLensInFlow();
    stripDecorative(document.body);
    sentenceCaseLabels();
    flattenItalicHeadings();
    unifyHeadings();
    restyleBanners();
    hideTour();
    var observer = new MutationObserver(function () {
      paintWordmark();
      hideTour();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  ready(boot);
  window.addEventListener('load', function () {
    dockLensInFlow();
    hideTour();
    paintWordmark();
  });
})();
