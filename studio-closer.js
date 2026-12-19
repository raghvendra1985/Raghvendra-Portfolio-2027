/* Footer band, case facts order, and staged reveals.
   Does not run on Decision Evaluator pages. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.studioCloser = api;
  const doc = typeof document !== 'undefined' ? document : null;
  const win = typeof window !== 'undefined' ? window : null;
  if (doc && win && doc.querySelector) {
    const start = function () { api.mount(doc, win); };
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
    else start();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const SITE = { '/': true, '/work': true, '/about': true, '/services': true };
  const LEARN = { '/learning': true, '/resources': true, '/tools': true };

  function pathOf(href) {
    const raw = String(href || '').trim();
    if (!raw || raw.charAt(0) === '#') return raw;
    let path = raw;
    try { path = new URL(raw, 'https://www.raghvendrasingh.com').pathname; } catch (error) { path = raw; }
    if (path.length > 1 && path.charAt(path.length - 1) === '/') path = path.slice(0, -1);
    return path || '/';
  }

  function hrefOf(link) {
    if (link && typeof link.getAttribute === 'function') return link.getAttribute('href');
    return link && link.href;
  }

  function groupFooterLinks(links) {
    const site = [];
    const learn = [];
    const newsletter = [];
    (links || []).forEach(function (link) {
      const path = pathOf(hrefOf(link));
      if (path === '/newsletter') newsletter.push(link);
      else if (LEARN[path]) learn.push(link);
      else if (SITE[path]) site.push(link);
      else site.push(link);
    });
    return { site: site, learn: learn, newsletter: newsletter };
  }

  function factRank(label) {
    const key = String(label || '').trim().toLowerCase();
    if (key === 'role') return 0;
    if (key === 'scope') return 1;
    if (key === 'outcome') return 2;
    return 10;
  }

  function orderFacts(labels) {
    return (labels || [])
      .map(function (label, index) { return { label: label, index: index, rank: factRank(label) }; })
      .sort(function (a, b) { return a.rank - b.rank || a.index - b.index; })
      .map(function (item) { return item.label; });
  }

  function motionDisabled(mediaMatches, pressed) {
    return !!mediaMatches || pressed === true || pressed === 'true';
  }

  function subscribePayload(fields) {
    const data = fields || {};
    return {
      name: data.name || '',
      email: data.email || '',
      interest: data.interest || 'Both',
      source: data.source || 'direct'
    };
  }

  function column(doc, label) {
    const nav = doc.createElement(label === 'Newsletter' ? 'div' : 'nav');
    nav.className = 'footer-col' + (label === 'Newsletter' ? ' footer-news' : '');
    if (label !== 'Newsletter') nav.setAttribute('aria-label', label);
    const heading = doc.createElement('p');
    heading.className = 'footer-col-label';
    heading.textContent = label;
    nav.appendChild(heading);
    return nav;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  function worksheetLine(doc, slug) {
    const view = doc.defaultView;
    const offer = view && view.leadCapture && view.leadCapture.worksheetOffer
      ? view.leadCapture.worksheetOffer(slug)
      : null;
    if (!offer) return '';
    return '<p class="footer-news-extra">The free <a href="' + escapeHtml(offer.href) + '">' + escapeHtml(offer.name) + '</a> is there if you want the longer worksheet.</p>';
  }

  function newsForm(doc, options) {
    const opts = options || {};
    const prefix = opts.idPrefix || 'footer-nl';
    const emailOnly = opts.emailOnly === true;
    const form = doc.createElement('form');
    form.className = 'footer-news-form';
    form.id = opts.formId || 'footer-newsletter-form';
    form.setAttribute('action', '/api/subscribe');
    form.method = 'post';
    form.noValidate = false;
    form.setAttribute('data-source', opts.source || '');
    const title = opts.title || 'Subscribe to Practical Progress';
    const titleHtml = opts.hideTitle ? '' : '<p class="footer-news-title" id="' + prefix + '-title">' + escapeHtml(title) + '</p>';
    if (!opts.hideTitle) form.setAttribute('aria-labelledby', prefix + '-title');
    form.innerHTML = titleHtml
      + worksheetLine(doc, opts.worksheet)
      + '<label for="' + prefix + '-email">Email address <span class="nl-req">(required)</span>'
      + '<input type="email" id="' + prefix + '-email" name="email" autocomplete="email" placeholder="alex@company.com" required aria-describedby="' + prefix + '-status"></label>'
      + (emailOnly ? '' : '<label for="' + prefix + '-name">Name (optional)'
        + '<input id="' + prefix + '-name" name="name" autocomplete="given-name" placeholder="Alex Sharma"></label>'
        + '<label for="' + prefix + '-interest">Interest <select id="' + prefix + '-interest" name="interest">'
        + '<option>Business</option><option>Practice</option><option selected>Both</option>'
        + '</select></label>')
      + '<label class="check" for="' + prefix + '-consent"><input type="checkbox" id="' + prefix + '-consent" name="consent" checked required>'
      + '<span>I would like Practical Progress delivered every two weeks via Beehiiv. You can unsubscribe anytime in 1 click.</span></label>'
      + '<button class="button" type="submit" id="' + prefix + '-submit">Subscribe Free via Beehiiv →</button>'
      + '<p class="footer-news-status" id="' + prefix + '-status" role="status" aria-live="polite"></p>';
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const emailInput = doc.getElementById(prefix + '-email');
      const email = (emailInput || {}).value || '';
      const nameInput = doc.getElementById(prefix + '-name');
      const name = nameInput ? nameInput.value || '' : '';
      const interestInput = doc.getElementById(prefix + '-interest');
      const interest = interestInput ? interestInput.value || 'Both' : 'Both';
      const status = doc.getElementById(prefix + '-status');
      const button = doc.getElementById(prefix + '-submit');
      let source = opts.source || 'direct';
      let campaign = 'organic';
      try {
        const stored = JSON.parse(doc.defaultView.sessionStorage.getItem('ht_attribution') || '{}');
        if (!opts.source && stored.source) source = stored.source;
        if (stored.campaign) campaign = stored.campaign;
      } catch (error) { source = opts.source || 'direct'; }
      const payload = subscribePayload({ email: email, name: name, interest: interest, source: source });
      if (button) button.disabled = true;
      if (status) status.textContent = 'Subscribing you to Practical Progress via Beehiiv...';
      const view = doc.defaultView;
      const send = view && view.fetch;
      const finish = function (ok, message) {
        if (button) button.disabled = false;
        if (status) status.innerHTML = message;
        if (!ok) {
          if (emailInput) emailInput.setAttribute('aria-invalid', 'true');
          return;
        }
        if (emailInput) emailInput.removeAttribute('aria-invalid');
        const analytics = {
          form: opts.source ? 'lead_magnet' : 'footer',
          interest: interest,
          source: source,
          campaign: campaign
        };
        if (view && view.etTrack) view.etTrack('newsletter_signup', analytics);
        else if (view && view.va) view.va('event', { name: 'newsletter_signup', data: analytics });
        if (view && !view.etTrack && view.posthog && typeof view.posthog.capture === 'function') {
          view.posthog.capture('newsletter_signup', analytics);
        }
        if (opts.source && view && view.va) view.va('event', { name: 'lead_signup', data: { source: source } });
        if (typeof send === 'function') {
          send('/api/enquiry', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              name: name || email.split('@')[0],
              email: email,
              interest: 'Workflow Automation',
              challenge: 'Newsletter Subscription (Beehiiv): ' + interest + ' track. Referrer: ' + source,
              consent: { reply: true, updates: true, whatsapp: false }
            })
          }).catch(function () {});
        }
        form.reset();
        const consent = doc.getElementById(prefix + '-consent');
        if (consent) consent.checked = true;
        if (interestInput) interestInput.value = 'Both';
      };
      if (typeof send !== 'function') {
        finish(false, 'Could not subscribe just now. Try again in a moment.');
        return;
      }
      send('/api/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (result) {
          if (!response.ok || result.ok === false) {
            finish(false, result.error === 'invalid_email'
              ? 'Enter an email address we can use.'
              : 'Could not subscribe just now. Try again in a moment.');
            return;
          }
          finish(true, '🎉 <strong>You’re subscribed!</strong> Welcome to Practical Progress. Check your inbox to confirm your welcome edition.');
        });
      }).catch(function () {
        finish(false, 'Could not subscribe just now. Try again in a moment.');
      });
    });
    return form;
  }

  function placeInlineForm(doc) {
    if (doc.getElementById('practice-subscribe')) return doc.getElementById('practice-subscribe');
    const slot = doc.querySelector('[data-lead-capture]');
    const tool = doc.querySelector('#studio-tool');
    if (!slot && !tool) return null;
    let source = 'organic';
    let worksheet = '';
    if (slot) {
      source = slot.getAttribute('data-lead-source') || source;
      worksheet = slot.getAttribute('data-lead-worksheet') || '';
    } else {
      const slug = tool.getAttribute('data-tool') || '';
      source = slug ? 'tool:' + slug : source;
      let data = [];
      try { data = typeof studioToolData !== 'undefined' ? studioToolData : []; } catch (error) { data = []; }
      const cfg = data.filter(function (item) { return item.slug === slug; })[0];
      worksheet = cfg && cfg.worksheet || '';
    }
    const form = newsForm(doc, {
      idPrefix: 'practice-nl',
      formId: 'practice-subscribe',
      source: source,
      emailOnly: true,
      worksheet: worksheet,
      hideTitle: !!(slot && slot.getAttribute('data-lead-heading') === 'false'),
      title: 'Get new tools and design-decision notes by email'
    });
    const wrap = doc.createElement('div');
    wrap.className = 'studio-closer practice-subscribe';
    wrap.appendChild(form);
    if (slot) slot.appendChild(wrap);
    else tool.insertAdjacentElement('afterend', wrap);
    return form;
  }

  function newsJump(doc) {
    const wrap = doc.createElement('div');
    wrap.className = 'footer-news-jump';
    const title = doc.createElement('p');
    title.className = 'footer-news-title';
    title.textContent = 'Subscribe to Practical Progress';
    const link = doc.createElement('a');
    link.className = 'button';
    link.href = '#nl-join';
    link.textContent = 'Subscribe on this page';
    wrap.appendChild(title);
    wrap.appendChild(link);
    return wrap;
  }

  function mountFooter(doc, indexSignup) {
    const footer = doc.querySelector('footer.centered-footer');
    if (!footer || footer.dataset.studioCloser === 'on') return;
    const pages = footer.querySelector('.footer-pages');
    if (!pages) return;
    const links = [].slice.call(pages.querySelectorAll('a'));
    const grouped = groupFooterLinks(links);
    const band = doc.createElement('div');
    band.className = 'footer-band';
    const siteCol = column(doc, 'Site');
    const learnCol = column(doc, 'Learn');
    const newsCol = column(doc, 'Newsletter');
    grouped.site.forEach(function (link) { siteCol.appendChild(link); });
    grouped.learn.forEach(function (link) { learnCol.appendChild(link); });
    grouped.newsletter.forEach(function (link) { newsCol.appendChild(link); });
    const inline = placeInlineForm(doc);
    if (indexSignup && doc.getElementById('newsletter-form')) newsCol.appendChild(newsJump(doc));
    else if (inline) {
      const jump = newsJump(doc);
      const link = jump.querySelector('a');
      if (link) link.href = '#practice-subscribe';
      newsCol.appendChild(jump);
    } else newsCol.appendChild(newsForm(doc));
    const social = footer.querySelector('.footer-social');
    if (social) newsCol.appendChild(social);
    band.appendChild(siteCol);
    band.appendChild(learnCol);
    band.appendChild(newsCol);
    pages.replaceWith(band);
    footer.classList.add('studio-closer');
    footer.dataset.studioCloser = 'on';
  }

  function mountFacts(doc) {
    [].slice.call(doc.querySelectorAll('dl.case-meta')).forEach(function (list) {
      const items = [].slice.call(list.children).filter(function (el) {
        return el.querySelector && el.querySelector('dt');
      });
      const labels = items.map(function (el) { return el.querySelector('dt').textContent; });
      const caseStudy = labels.some(function (label) {
        const key = String(label || '').trim().toLowerCase();
        return key === 'role' || key === 'scope';
      });
      if (caseStudy) {
        items
          .map(function (el, index) {
            return { el: el, index: index, rank: factRank(el.querySelector('dt').textContent) };
          })
          .sort(function (a, b) { return a.rank - b.rank || a.index - b.index; })
          .forEach(function (item) { list.appendChild(item.el); });
      }
      list.classList.add('facts-strip');
    });
  }

  function splitWords(doc, heading) {
    if (!heading || heading.dataset.words === 'on' || typeof doc.createTreeWalker !== 'function') return;
    const texts = [];
    const walker = doc.createTreeWalker(heading, 4);
    while (walker.nextNode()) texts.push(walker.currentNode);
    let index = 0;
    texts.forEach(function (node) {
      const parts = node.textContent.split(/(\s+)/);
      if (!parts.some(function (part) { return part && part.trim(); })) return;
      const frag = doc.createDocumentFragment();
      parts.forEach(function (part) {
        if (!part) return;
        if (!part.trim() || /^[.,?!;:]+$/.test(part)) {
          frag.appendChild(doc.createTextNode(part));
          return;
        }
        const word = doc.createElement('span');
        word.className = 'rise-word';
        word.style.setProperty('--i', String(index));
        word.textContent = part;
        index += 1;
        frag.appendChild(word);
      });
      if (node.parentNode) node.parentNode.replaceChild(frag, node);
    });
    heading.dataset.words = 'on';
  }

  function mountReveals(doc, win) {
    if (doc.documentElement.dataset.studioReveals === 'on') return;
    const blocks = [].slice.call(doc.querySelectorAll('main > section, .method, .framework, .framework-strip, .takeaway, .nl-collection, .split-aud'));
    let stagger = 0;
    blocks.forEach(function (el) {
      if (el.classList.contains('hx-hero') || el.classList.contains('hero')) return;
      if (el.getAttribute('aria-hidden') === 'true') return;
      if (el.closest && el.closest('.hx-hero, .hero, footer')) return;
      const top = el.getBoundingClientRect().top;
      if (top < win.innerHeight * 0.9) return;
      el.classList.add('rise-in');
      el.style.setProperty('--rise-delay', (stagger % 4) * 70 + 'ms');
      stagger += 1;
    });
    const hero = doc.getElementById('hero-title');
    if (hero) splitWords(doc, hero);
    doc.documentElement.classList.add('staged-motion');
    doc.documentElement.dataset.studioReveals = 'on';
    if (typeof win.IntersectionObserver !== 'function') {
      [].slice.call(doc.querySelectorAll('.rise-in')).forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    const observer = new win.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
    [].slice.call(doc.querySelectorAll('.rise-in')).forEach(function (el) { observer.observe(el); });
  }

  function clearMotion(doc) {
    doc.documentElement.classList.remove('staged-motion');
  }

  function reducedNow(win, doc) {
    let media = false;
    try { media = win.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (error) { media = false; }
    const toggle = doc.getElementById('motion-toggle');
    const pressed = toggle ? toggle.getAttribute('aria-pressed') === 'true' : false;
    return motionDisabled(media, pressed);
  }

  function applyMotion(doc, win) {
    if (reducedNow(win, doc)) {
      clearMotion(doc);
      return;
    }
    mountReveals(doc, win);
    doc.documentElement.classList.add('staged-motion');
  }

  function mount(doc, win) {
    const path = pathOf((win.location && win.location.pathname) || '');
    if (path.indexOf('decision-evaluator') !== -1) return;
    if (doc.querySelector('.portfolio-footer')) placeInlineForm(doc);
    else mountFooter(doc, path === '/newsletter');
    mountFacts(doc);
    applyMotion(doc, win);
    const toggle = doc.getElementById('motion-toggle');
    if (toggle && !toggle.dataset.studioMotion) {
      toggle.dataset.studioMotion = 'on';
      let mediaOn = false;
      try { mediaOn = win.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (error) { mediaOn = false; }
      if (mediaOn) {
        toggle.disabled = true;
        toggle.setAttribute('aria-pressed', 'true');
        toggle.textContent = 'Reduced motion on';
      }
      toggle.addEventListener('click', function () {
        const before = toggle.getAttribute('aria-pressed');
        win.setTimeout(function () {
          if (toggle.disabled) {
            applyMotion(doc, win);
            return;
          }
          if (toggle.getAttribute('aria-pressed') === before) {
            const next = before !== 'true';
            toggle.setAttribute('aria-pressed', next ? 'true' : 'false');
            toggle.textContent = next ? 'Enable motion' : 'Reduce motion';
          }
          applyMotion(doc, win);
        }, 0);
      });
      if (typeof win.MutationObserver === 'function') {
        new win.MutationObserver(function () { applyMotion(doc, win); }).observe(toggle, {
          attributes: true,
          attributeFilter: ['aria-pressed']
        });
      }
    }
    try {
      const media = win.matchMedia('(prefers-reduced-motion: reduce)');
      if (media && media.addEventListener) media.addEventListener('change', function () { applyMotion(doc, win); });
    } catch (error) { /* no media list */ }
  }

  return {
    mount: mount,
    groupFooterLinks: groupFooterLinks,
    orderFacts: orderFacts,
    motionDisabled: motionDisabled,
    subscribePayload: subscribePayload,
    newsForm: newsForm,
    placeInlineForm: placeInlineForm,
    pathOf: pathOf
  };
});
