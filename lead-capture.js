/* Inline email capture for practice tools and /learning/.
   Posts only to /api/subscribe. The form stays in normal flow so it
   does not stack on the WhatsApp community prompt. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const doc = typeof document !== 'undefined' ? document : null;
  if (typeof window !== 'undefined') window.leadCapture = api;
  if (doc && doc.querySelector) {
    const start = function () { api.mountMarked(doc); };
    if (doc.readyState === 'complete') start();
    else doc.addEventListener('DOMContentLoaded', start);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const CONSENT = 'I would like Practical Progress delivered every two weeks via Beehiiv. You can unsubscribe anytime in 1 click.';
  const SUCCESS = 'You’re subscribed! Welcome to Practical Progress. Check your inbox to confirm your welcome edition.';
  const FREE_WORKSHEETS = {
    'product-decision-canvas': { href: '/resources/product-decision-canvas/', name: 'Product Decision & Experiment Canvas' },
    'portfolio-development-workshop': { href: '/resources/portfolio-development-workshop/', name: 'Portfolio Development Workshop' },
    'design-thinking-workshop': { href: '/resources/design-thinking-workshop/', name: 'Design Thinking Workshop' },
    'ai-opportunity-audit': { href: '/resources/ai-opportunity-audit/', name: 'AI Opportunity & Workflow Audit' }
  };

  function isValidEmail(email) {
    return EMAIL.test(String(email || '').trim());
  }

  function subscribeBody(email, source) {
    return {
      email: String(email || '').trim(),
      interest: 'Both',
      source: source || 'organic'
    };
  }

  function linkedInShareUrl(pageUrl) {
    return 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(pageUrl || '');
  }

  function leadIntersectsViewport(rect, viewportHeight) {
    if (!rect || !(viewportHeight > 0)) return false;
    return rect.height > 0 && rect.width > 0 && rect.bottom > 0 && rect.top < viewportHeight;
  }

  function escapeHtml(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  function worksheetOffer(slug) {
    return FREE_WORKSHEETS[slug] || null;
  }

  function slugId(source) {
    return String(source || 'lead').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'lead';
  }

  function storedCampaign(view) {
    try {
      const storage = view && view.sessionStorage;
      if (!storage || typeof storage.getItem !== 'function') return 'organic';
      const attr = JSON.parse(storage.getItem('ht_attribution') || 'null');
      if (attr && attr.campaign) return String(attr.campaign);
    } catch (error) {}
    return 'organic';
  }

  function track(view, name, data) {
    if (view && view.va) view.va('event', { name: name, data: data });
    if (view && view.posthog && typeof view.posthog.capture === 'function') view.posthog.capture(name, data);
  }

  function pageUrl(doc) {
    const view = doc.defaultView;
    if (view && view.location && view.location.href) return view.location.href;
    return 'https://www.raghvendrasingh.com/tools/';
  }

  async function submitLead(form, deps) {
    const view = (deps && deps.view) || (form.ownerDocument && form.ownerDocument.defaultView) || null;
    const fetchImpl = deps && deps.fetch;
    const source = form.getAttribute('data-source') || 'organic';
    const emailInput = form.querySelector('input[type="email"]');
    const consent = form.querySelector('input[name="consent"]');
    const status = form.querySelector('[role="status"]');
    const button = form.querySelector('button[type="submit"]');
    const email = emailInput ? emailInput.value : '';
    function say(text) { if (status) status.textContent = text; }
    if (!isValidEmail(email)) {
      if (emailInput) {
        emailInput.setAttribute('aria-invalid', 'true');
        emailInput.focus();
      }
      say('Enter an email address we can use.');
      return { ok: false, error: 'invalid_email' };
    }
    if (emailInput) emailInput.removeAttribute('aria-invalid');
    if (consent && !consent.checked) {
      consent.focus();
      say('Tick the box to get Practical Progress. You can unsubscribe anytime.');
      return { ok: false, error: 'consent_required' };
    }
    const body = subscribeBody(email, source);
    if (button) button.disabled = true;
    say('Subscribing you to Practical Progress via Beehiiv...');
    let response;
    try {
      response = await fetchImpl('/api/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body)
      });
    } catch (error) {
      if (button) button.disabled = false;
      say('Could not subscribe just now. Try again in a moment.');
      return { ok: false, error: 'network' };
    }
    const result = await response.json().catch(function () { return {}; });
    if (!response.ok || result.ok === false) {
      if (button) button.disabled = false;
      if (result.error === 'invalid_email') {
        if (emailInput) {
          emailInput.setAttribute('aria-invalid', 'true');
          emailInput.focus();
        }
        say('Enter an email address we can use.');
      } else {
        say('Could not subscribe just now. Try again in a moment.');
      }
      return { ok: false, error: result.error || 'failed' };
    }
    track(view, 'lead_signup', { source: source });
    const signup = { form: 'lead_magnet', interest: 'Both', source: source, campaign: storedCampaign(view) };
    if (view && view.etTrack) view.etTrack('newsletter_signup', signup);
    else track(view, 'newsletter_signup', signup);
    say(SUCCESS);
    if (form.reset) form.reset();
    if (consent) consent.checked = true;
    if (button) button.disabled = false;
    return { ok: true, body: body };
  }

  function createLeadForm(doc, options) {
    const source = (options && options.source) || 'organic';
    const id = slugId(source);
    const form = doc.createElement('form');
    form.className = 'lead-capture footer-news-form';
    form.id = 'practice-subscribe';
    form.method = 'post';
    form.action = '/api/subscribe';
    form.noValidate = true;
    form.setAttribute('data-source', source);
    const titleId = id + '-title';
    const emailId = id + '-email';
    const statusId = id + '-status';
    const offer = worksheetOffer(options && options.worksheet);
    const heading = options && options.heading === false
      ? ''
      : '<h2 id="' + titleId + '">Get new tools and design-decision notes by email</h2>';
    const worksheetLine = offer
      ? '<p class="lead-extra">The free <a href="' + offer.href + '">' + escapeHtml(offer.name) + '</a> is there if you want the longer worksheet.</p>'
      : '';
    if (options && options.labelledBy) form.setAttribute('aria-labelledby', options.labelledBy);
    else if (heading) form.setAttribute('aria-labelledby', titleId);
    form.innerHTML = heading
      + worksheetLine
      + '<label for="' + emailId + '">Email address</label>'
      + '<input id="' + emailId + '" name="email" type="email" autocomplete="email" inputmode="email" maxlength="180" required aria-describedby="' + statusId + '">'
      + '<label class="check"><input name="consent" type="checkbox" checked required><span>' + CONSENT + '</span></label>'
      + '<button class="button" type="submit">Email me new tools</button>'
      + '<p class="lead-status" id="' + statusId + '" role="status" aria-live="polite"></p>';
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const view = doc.defaultView;
      const send = view && view.fetch ? view.fetch.bind(view) : null;
      if (!send) {
        const status = form.querySelector('[role="status"]');
        if (status) status.textContent = 'Could not subscribe just now. Try again in a moment.';
        return;
      }
      submitLead(form, { fetch: send, view: view });
    });
    return form;
  }

  function createShareRow(doc, options) {
    const source = (options && options.source) || 'tool';
    const title = (options && options.title) || 'Practice tool';
    const row = doc.createElement('div');
    row.className = 'tool-share';
    row.setAttribute('data-tool-share', '1');
    const status = doc.createElement('p');
    status.className = 'tool-share-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    function url() {
      return (options && options.url) || pageUrl(doc);
    }
    function trackShare(method) {
      track(doc.defaultView, 'tool_share', { source: source, method: method });
    }
    async function copy(value) {
      const view = doc.defaultView;
      try {
        if (view && view.navigator && view.navigator.clipboard && view.navigator.clipboard.writeText) {
          await view.navigator.clipboard.writeText(value);
        } else {
          const input = doc.createElement('textarea');
          input.value = value;
          input.setAttribute('aria-hidden', 'true');
          row.appendChild(input);
          input.select();
          doc.execCommand('copy');
          input.remove();
        }
        status.textContent = 'Link copied.';
      } catch (error) {
        status.textContent = 'Copy the address from the browser bar.';
      }
    }
    const share = doc.createElement('button');
    share.type = 'button';
    share.className = 'tool-share-btn';
    share.textContent = 'Share this tool';
    share.addEventListener('click', async function () {
      const payload = { title: title, text: title + ' — a free practice tool', url: url() };
      const nav = doc.defaultView && doc.defaultView.navigator;
      if (nav && typeof nav.share === 'function') {
        try {
          await nav.share(payload);
          trackShare('native');
          status.textContent = 'Share sheet opened.';
          return;
        } catch (error) {
          if (error && error.name === 'AbortError') return;
        }
      }
      await copy(payload.url);
      trackShare('copy');
    });
    const copyBtn = doc.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'tool-share-btn';
    copyBtn.textContent = 'Copy link';
    copyBtn.addEventListener('click', async function () {
      await copy(url());
      trackShare('copy');
    });
    const linked = doc.createElement('a');
    linked.className = 'tool-share-btn';
    linked.textContent = 'Share on LinkedIn';
    linked.target = '_blank';
    linked.rel = 'noopener noreferrer';
    linked.href = linkedInShareUrl(url());
    linked.addEventListener('click', function () {
      linked.href = linkedInShareUrl(url());
      trackShare('linkedin');
    });
    row.append(share, copyBtn, linked, status);
    return row;
  }

  function mountShare(parent, options) {
    if (!parent || parent.querySelector('[data-tool-share]')) return parent && parent.querySelector('[data-tool-share]');
    const row = createShareRow(parent.ownerDocument, options);
    parent.appendChild(row);
    return row;
  }

  function mountMarked(doc) {
    if (!doc.getElementById('practice-subscribe') && !(doc.defaultView && doc.defaultView.studioCloser)) {
      const slot = doc.querySelector('[data-lead-capture]');
      const tool = doc.querySelector('#studio-tool');
      if (slot || tool) {
        const source = (slot && slot.getAttribute('data-lead-source')) || (tool && ('tool:' + (tool.getAttribute('data-tool') || 'tool'))) || 'organic';
        let worksheet = (slot && slot.getAttribute('data-lead-worksheet')) || '';
        if (!worksheet && tool) {
          try {
            const slug = tool.getAttribute('data-tool');
            const cfg = (typeof studioToolData !== 'undefined' ? studioToolData : []).filter(function (item) { return item.slug === slug; })[0];
            worksheet = cfg && cfg.worksheet || '';
          } catch (error) { worksheet = ''; }
        }
        const form = createLeadForm(doc, {
          source: source,
          heading: !(slot && slot.getAttribute('data-lead-heading') === 'false'),
          labelledBy: (slot && slot.getAttribute('data-lead-labelledby')) || '',
          worksheet: worksheet
        });
        const wrap = doc.createElement('div');
        wrap.className = 'practice-subscribe';
        wrap.appendChild(form);
        if (slot) slot.appendChild(wrap);
        else tool.insertAdjacentElement('afterend', wrap);
      }
    }
    doc.querySelectorAll('[data-lead-share]').forEach(function (slot) {
      mountShare(slot, {
        source: slot.getAttribute('data-lead-source') || 'tool',
        title: doc.title || 'Practice tool'
      });
    });
  }

  return {
    isValidEmail: isValidEmail,
    subscribeBody: subscribeBody,
    linkedInShareUrl: linkedInShareUrl,
    leadIntersectsViewport: leadIntersectsViewport,
    submitLead: submitLead,
    createLeadForm: createLeadForm,
    createShareRow: createShareRow,
    mountShare: mountShare,
    mountMarked: mountMarked,
    CONSENT: CONSENT,
    SUCCESS: SUCCESS,
    worksheetOffer: worksheetOffer
  };
});
