/* Conversion events for PostHog and Vercel Web Analytics.
   The default key is the public project token for PostHog project 819853 (US cloud).
   POSTHOG_KEY and POSTHOG_HOST, from /api/analytics-config or window, override it.
   Event properties never include names, emails, or phone numbers. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  const doc = typeof document !== 'undefined' ? document : null;
  const win = typeof window !== 'undefined' ? window : null;
  if (doc && win && doc.documentElement && !win.__etTrackingMounted) {
    win.__etTrackingMounted = true;
    api.mount(doc, win);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DE_PAY = 'https://rzp.io/rzp/O9NhPGpb';
  const INTRO = 'calendly.com/raghvendradesign2012/20-min-intro-call';
  const DEFAULT_POSTHOG_KEY = 'phc_supLL72hxU9qTfMQ5LF3mERsXrZiBdGMWRUN4xkDkArr';
  const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';
  const BLOCKED_KEYS = /^(email|e-mail|name|full_name|firstname|lastname|phone|telephone|tel|message|challenge|comments|body)$/i;

  function sanitizeProps(props) {
    const out = {};
    Object.keys(props || {}).forEach(function (key) {
      if (BLOCKED_KEYS.test(key)) return;
      const value = props[key];
      if (value == null || value === '') return;
      if (typeof value === 'string') {
        const text = value.trim();
        if (!text || text.length > 180) return;
        if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(text)) return;
        out[key] = text;
        return;
      }
      if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
      if (typeof value === 'boolean') out[key] = value;
    });
    return out;
  }

  function publicPosthogKey(value) {
    const key = String(value || '').trim();
    if (!key || key.length > 200 || /^phx_/i.test(key)) return '';
    return key;
  }

  function publicPosthogHost(value) {
    const host = String(value || '').trim();
    if (!host) return 'https://us.i.posthog.com';
    try {
      const url = new URL(host);
      if (url.protocol !== 'https:') return 'https://us.i.posthog.com';
      return url.origin;
    } catch (error) {
      return 'https://us.i.posthog.com';
    }
  }

  function subscribeSucceeded(response, result) {
    if (!response || response.ok !== true) return false;
    const body = result || {};
    if (body.ok === false || body.subscribed === false) return false;
    return true;
  }

  function pathOf(href, base) {
    const raw = String(href || '').trim();
    if (!raw || raw.charAt(0) === '#') return '';
    try {
      const url = new URL(raw, base || 'https://www.raghvendrasingh.com/');
      let path = url.pathname || '/';
      if (path.length > 1 && path.charAt(path.length - 1) === '/') path = path.slice(0, -1);
      return path || '/';
    } catch (error) {
      return '';
    }
  }

  function readStoredAttribution(storage) {
    try {
      return JSON.parse(storage.getItem('ht_attribution') || 'null');
    } catch (error) {
      return null;
    }
  }

  function attributionFrom(win) {
    const params = new URLSearchParams((win.location && win.location.search) || '');
    let rawRef = 'direct';
    try {
      rawRef = win.document && win.document.referrer ? new URL(win.document.referrer).hostname.toLowerCase() : 'direct';
    } catch (error) { rawRef = 'direct'; }
    const host = (win.location && win.location.hostname) || '';
    let detected = 'direct';
    if (rawRef.includes('linkedin')) detected = 'linkedin';
    else if (rawRef.includes('instagram')) detected = 'instagram';
    else if (rawRef.includes('google')) detected = 'google_search';
    else if (rawRef.includes('twitter') || rawRef.includes('t.co') || rawRef === 'x.com' || rawRef.endsWith('.x.com')) detected = 'twitter';
    else if (rawRef.includes('substack')) detected = 'substack';
    else if (rawRef !== 'direct' && host && !rawRef.includes(host)) detected = rawRef;
    const stored = win.sessionStorage ? readStoredAttribution(win.sessionStorage) : null;
    const legacy = !!(stored && !stored.landingPage);
    const replace = !stored || legacy || !!params.get('utm_source');
    const source = (!replace && stored && stored.source) || params.get('utm_source') || detected;
    const medium = (!replace && stored && stored.medium) || params.get('utm_medium') || (source === 'direct' ? 'direct' : 'referral');
    const campaign = (!replace && stored && stored.campaign) || params.get('utm_campaign') || 'organic';
    const landingPage = (!replace && stored && stored.landingPage) || (win.location && win.location.pathname) || '/';
    const data = {
      source: source,
      medium: medium,
      campaign: campaign,
      landingPage: landingPage,
      referrerHost: (!replace && stored && stored.referrerHost) || rawRef
    };
    if (replace && win.sessionStorage) {
      try { win.sessionStorage.setItem('ht_attribution', JSON.stringify(data)); } catch (error) {}
    }
    return data;
  }

  function channel(win) {
    const data = win && win.sessionStorage ? readStoredAttribution(win.sessionStorage) : null;
    return {
      source: (data && data.source) || 'direct',
      campaign: (data && data.campaign) || 'organic'
    };
  }

  function caseStudySlug(pathname) {
    const path = String(pathname || '');
    const match = path.match(/^\/work\/([^/]+)\/?$/);
    if (!match || match[1] === 'index.html') return '';
    return match[1];
  }

  function caseStudyReady(state) {
    const slug = caseStudySlug(state.pathname);
    if (!slug || state.sent) return null;
    if (!(state.scrollRatio >= 0.75) || !(state.visibleMs >= 30000)) return null;
    return { case_study: slug };
  }

  function classText(node) {
    if (!node) return '';
    if (typeof node.className === 'string') return node.className;
    if (node.getAttribute) return node.getAttribute('class') || '';
    return '';
  }

  function isDockLink(link) {
    let node = link;
    while (node && node.nodeType === 1) {
      if (node.getAttribute && node.getAttribute('data-track-location') === 'dock') return true;
      if (node.getAttribute && node.getAttribute('data-state') === 'buy') return true;
      if (node.getAttribute && node.getAttribute('aria-label') === 'Quick actions') return true;
      if (node.id === 'dock-menu') return true;
      const cls = classText(node);
      if (/(?:^|\s)(?:dock-pill|dock-root|dock-menu|dock-label|dock-long|dock-short|dock)(?:\s|$)/.test(cls)) return true;
      node = node.parentElement;
    }
    return false;
  }

  function ancestorMatches(link, pattern) {
    let node = link;
    while (node && node.nodeType === 1) {
      const cls = classText(node);
      const id = node.id || '';
      if (pattern.test(cls) || pattern.test(id)) return true;
      if (node.tagName && pattern.test(String(node.tagName).toLowerCase())) return true;
      node = node.parentElement;
    }
    return false;
  }

  function leadGateWillIntercept(link, win) {
    if (!link || typeof link.hasAttribute !== 'function' || !link.hasAttribute('data-lead-gate')) return false;
    try {
      return !(win && win.sessionStorage && win.sessionStorage.getItem('et_lead_captured'));
    } catch (error) {
      return true;
    }
  }

  function classifyLink(href, hints) {
    const ctx = hints || {};
    const base = ctx.pageUrl || 'https://www.raghvendrasingh.com/';
    let url;
    try { url = new URL(String(href || ''), base); } catch (error) { return null; }
    const absolute = url.origin + url.pathname;
    const channelSource = ctx.source || 'direct';
    const campaign = ctx.campaign || 'organic';
    const pagePath = ctx.pagePath || '/';

    if (absolute === DE_PAY || url.href.indexOf('rzp.io/rzp/O9NhPGpb') !== -1) {
      let location = 'section';
      if (ctx.inDock || ctx.trackLocation === 'dock') location = 'dock';
      else if (ctx.inPlans) location = 'pricing';
      else if (ctx.inPilot) location = 'pilot';
      else if (ctx.inHero || ctx.inHeader) location = 'hero';
      return {
        event: 'de_buy_click',
        props: { product: 'decision-evaluator', location: location, source: channelSource, campaign: campaign }
      };
    }

    if (/rzp\.io|razorpay\.me|pages\.razorpay\.com/.test(url.hostname)) {
      const parts = url.pathname.split('/').filter(Boolean);
      const rzpId = parts[parts.length - 1] || '';
      const product = ctx.subject || ctx.pageSlug || 'worksheet';
      return {
        event: 'resource_buy_click',
        props: { product: product, rzp_id: rzpId, page_path: pagePath }
      };
    }

    if (url.hostname.endsWith('calendly.com') && url.pathname.indexOf('/raghvendradesign2012/20-min-intro-call') !== -1) {
      const location = ctx.inFooter ? 'footer' : ctx.inHeader ? 'header' : 'section';
      return {
        event: 'intro_call_click',
        props: { location: location, page_path: pagePath, source: channelSource }
      };
    }

    if (url.pathname.indexOf('/downloads/') !== -1 && /\.(pdf|html)$/i.test(url.pathname)) {
      const file = url.pathname.split('/').pop();
      return {
        event: 'resource_download',
        props: { resource: file, page_path: pagePath, source: channelSource }
      };
    }

    if (/decision-evaluator\.html$/i.test(url.pathname) && url.searchParams.get('demo')) {
      return {
        event: 'de_demo_start',
        props: { demo: url.searchParams.get('demo'), location: ctx.inDock ? 'dock' : (ctx.sectionId || 'section') }
      };
    }

    if (url.protocol === 'mailto:') {
      const subject = (url.searchParams.get('subject') || '').toLowerCase();
      let subjectType = 'general';
      if (subject.indexOf('pilot') !== -1) subjectType = 'de_pilot';
      else if (subject.indexOf('broke') !== -1 || subject.indexOf('feedback') !== -1 || subject.indexOf('support') !== -1) subjectType = 'de_support';
      return { event: 'email_click', props: { subject_type: subjectType, page_path: pagePath } };
    }

    const path = pathOf(url.pathname, base);
    const hub = path === '/services' || path.indexOf('/services/') === 0
      || path === '/decision-evaluator'
      || path === '/resources';
    if (ctx.cta || hub) {
      const id = ctx.cta || (path.indexOf('/services') === 0 ? 'services' : path.indexOf('/decision-evaluator') === 0 ? 'decision-evaluator' : 'resources');
      const loc = ctx.ctaLocation || (ctx.inFooter ? 'footer' : ctx.inNav ? 'nav' : ctx.inHero ? 'hero' : 'section');
      if (ctx.cta || ctx.inFooter || ctx.inNav || ctx.inHero || ctx.ctaLike) {
        return { event: 'cta_click', props: { cta_id: id, location: loc, page_path: pagePath } };
      }
    }
    return null;
  }

  function hintsFor(link, win) {
    const doc = link.ownerDocument;
    const attr = channel(win);
    const pagePath = (win.location && win.location.pathname) || '/';
    const section = link.closest && link.closest('section[id], main section');
    const card = link.closest && link.closest('[data-subject]');
    const slugMatch = pagePath.match(/^\/resources\/([^/]+)\/?$/);
    return {
      pageUrl: (win.location && win.location.href) || 'https://www.raghvendrasingh.com/',
      pagePath: pagePath,
      pageSlug: slugMatch ? slugMatch[1] : '',
      source: attr.source,
      campaign: attr.campaign,
      subject: (card && card.getAttribute('data-subject')) || link.getAttribute('data-subject') || '',
      cta: link.getAttribute('data-cta') || '',
      ctaLocation: link.getAttribute('data-cta-location') || '',
      trackLocation: link.getAttribute('data-track-location') || '',
      ctaLike: /button|btn-|cta|chip|pilot|discovery/i.test(classText(link)),
      inDock: isDockLink(link),
      inFooter: ancestorMatches(link, /(?:^|\s)(?:centered-footer|site-footer|footer)(?:\s|$)|footer/),
      inHeader: ancestorMatches(link, /(?:^|\s)(?:site-header|hn-bar)(?:\s|$)|header/),
      inNav: ancestorMatches(link, /(?:^|\s)(?:hn-nav|hn-bar|hx-drawer|site-nav|dn-mega|dn-drop|dn-sheet-list|dn-grow-panel|dn-compact|dn-feature|dn-acc)(?:\s|$)/),
      inHero: ancestorMatches(link, /(?:^|\s)(?:hx-hero|hx-offer|inner-hero|case-hero|hero)(?:\s|$)/) || /(?:^|\s)hx-pilot-link(?:\s|$)/.test(classText(link)),
      inPlans: !!(link.closest && link.closest('#plans, .plans-bg')),
      inPilot: !!(link.closest && link.closest('#pilot')),
      sectionId: section && section.id ? section.id : ''
    };
  }

  function installPosthogStub(doc, win, host) {
    if (win.posthog && win.posthog.__SV) return;
    (function (t, e) {
      var o, n, p, r;
      if (e.__SV) return;
      win.posthog = e;
      e._i = [];
      e.init = function (i, s, a) {
        function g(target, method) {
          var parts = method.split('.');
          if (parts.length === 2) { target = target[parts[0]]; method = parts[1]; }
          target[method] = function () { target.push([method].concat(Array.prototype.slice.call(arguments, 0))); };
        }
        p = t.createElement('script');
        p.type = 'text/javascript';
        p.crossOrigin = 'anonymous';
        p.async = true;
        p.src = s.api_host.replace('.i.posthog.com', '-assets.i.posthog.com') + '/static/array.js';
        r = t.getElementsByTagName('script')[0];
        r.parentNode.insertBefore(p, r);
        var u = e;
        if (a !== undefined) u = e[a] = [];
        else a = 'posthog';
        u.people = u.people || [];
        u.toString = function (flag) {
          var name = 'posthog';
          if (a !== 'posthog') name += '.' + a;
          if (!flag) name += ' (stub)';
          return name;
        };
        u.people.toString = function () { return u.toString(1) + '.people (stub)'; };
        o = 'init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags on onFeatureFlags get_distinct_id get_session_id alias set_config startSessionRecording stopSessionRecording captureException opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing debug'.split(' ');
        for (n = 0; n < o.length; n++) g(u, o[n]);
        e._i.push([i, s, a]);
      };
      e.__SV = 1;
    })(doc, win.posthog || []);
    void host;
  }

  function mount(doc, win) {
    const queue = [];
    let posthogState = 'pending';

    function track(name, props) {
      const safe = sanitizeProps(props);
      try {
        if (win.va) win.va('event', { name: name, data: safe });
      } catch (error) {}
      try {
        if (posthogState === 'on' && win.posthog && typeof win.posthog.capture === 'function') win.posthog.capture(name, safe);
        else if (posthogState === 'pending') queue.push([name, safe]);
      } catch (error) {}
    }
    win.etTrack = track;

    function rememberAttribution() {
      let data;
      try { data = attributionFrom(win); } catch (error) { return; }
      let sent = false;
      try { sent = win.sessionStorage.getItem('ht_visitor_attribution_sent') === '1'; } catch (error) { sent = false; }
      const params = new URLSearchParams((win.location && win.location.search) || '');
      if (!sent || params.get('utm_source')) {
        track('visitor_attribution', {
          source: data.source,
          medium: data.medium,
          campaign: data.campaign,
          landingPage: data.landingPage,
          referrerHost: data.referrerHost
        });
        try { win.sessionStorage.setItem('ht_visitor_attribution_sent', '1'); } catch (error) {}
      }
      if (posthogState === 'on' && win.posthog && typeof win.posthog.register === 'function') {
        win.posthog.register({
          initial_source: data.source,
          initial_medium: data.medium,
          initial_campaign: data.campaign,
          landing_page: data.landingPage
        });
      }
    }

    function onClick(event) {
      const node = event.target && event.target.closest ? event.target : (event.target && event.target.parentElement);
      const link = node && node.closest ? node.closest('a[href]') : null;
      if (!link) return;
      if (leadGateWillIntercept(link, win)) return;
      const href = link.getAttribute('href');
      if (!href) return;
      const classified = classifyLink(href, hintsFor(link, win));
      if (!classified) return;
      if (classified.event === 'cta_click') {
        if (!link.getAttribute('data-cta')) link.setAttribute('data-cta', classified.props.cta_id);
        if (!link.getAttribute('data-cta-location')) link.setAttribute('data-cta-location', classified.props.location);
      }
      track(classified.event, classified.props);
    }

    function watchCaseStudy() {
      const slug = caseStudySlug((win.location && win.location.pathname) || '');
      if (!slug) return;
      let visibleMs = 0;
      let last = doc.visibilityState === 'visible' ? Date.now() : 0;
      let sent = false;
      function tick() {
        const now = Date.now();
        if (doc.visibilityState === 'visible') {
          if (last) visibleMs += now - last;
          last = now;
        } else last = 0;
        const height = Math.max(doc.documentElement.scrollHeight || 0, doc.body ? doc.body.scrollHeight : 0, 1);
        const scrollRatio = ((win.scrollY || win.pageYOffset || 0) + (win.innerHeight || 0)) / height;
        const ready = caseStudyReady({
          pathname: win.location.pathname,
          scrollRatio: scrollRatio,
          visibleMs: visibleMs,
          sent: sent
        });
        if (!ready) return;
        sent = true;
        const attr = channel(win);
        track('case_study_read', { case_study: ready.case_study, source: attr.source });
      }
      doc.addEventListener('visibilitychange', tick);
      win.addEventListener('scroll', tick, { passive: true });
      win.setInterval(tick, 1000);
    }

    doc.addEventListener('click', onClick, true);
    rememberAttribution();
    watchCaseStudy();

    const preset = publicPosthogKey(win.POSTHOG_KEY || win.POSTHOG_API_KEY);
    function startPosthog(key, host) {
      const safeKey = publicPosthogKey(key);
      if (!safeKey) {
        posthogState = 'off';
        queue.length = 0;
        return;
      }
      const safeHost = publicPosthogHost(host || win.POSTHOG_HOST);
      try {
        installPosthogStub(doc, win, safeHost);
        win.posthog.init(safeKey, {
          api_host: safeHost,
          person_profiles: 'identified_only',
          capture_pageview: true,
          capture_pageleave: true,
          autocapture: {
            dom_event_allowlist: ['click'],
            element_allowlist: ['a', 'button'],
            capture_copied_text: false
          },
          session_recording: { maskAllInputs: true }
        });
        posthogState = 'on';
        const pending = queue.splice(0);
        pending.forEach(function (item) { win.posthog.capture(item[0], item[1]); });
        const data = readStoredAttribution(win.sessionStorage) || {};
        if (typeof win.posthog.register === 'function') {
          win.posthog.register({
            initial_source: data.source || '',
            initial_medium: data.medium || '',
            initial_campaign: data.campaign || '',
            landing_page: data.landingPage || (win.location && win.location.pathname) || '/'
          });
        }
      } catch (error) {
        posthogState = 'off';
        queue.length = 0;
      }
    }

    function resolvedConfig(remote) {
      const remoteKey = publicPosthogKey(remote && remote.key);
      const key = preset || remoteKey || DEFAULT_POSTHOG_KEY;
      const host = win.POSTHOG_HOST || (remote && remote.host) || DEFAULT_POSTHOG_HOST;
      return { key: key, host: host };
    }
    if (preset) {
      const chosen = resolvedConfig(null);
      startPosthog(chosen.key, chosen.host);
      return;
    }
    const fetchImpl = win.fetch;
    if (typeof fetchImpl !== 'function') {
      const chosen = resolvedConfig(null);
      startPosthog(chosen.key, chosen.host);
      return;
    }
    fetchImpl.call(win, '/api/analytics-config', { headers: { accept: 'application/json' } })
      .then(function (response) {
        if (!response || !response.ok) return { key: '', host: '' };
        return response.json().catch(function () { return { key: '', host: '' }; });
      })
      .then(function (config) {
        const chosen = resolvedConfig(config);
        startPosthog(chosen.key, chosen.host);
      })
      .catch(function () {
        const chosen = resolvedConfig(null);
        startPosthog(chosen.key, chosen.host);
      });
  }

  return {
    sanitizeProps: sanitizeProps,
    publicPosthogKey: publicPosthogKey,
    publicPosthogHost: publicPosthogHost,
    subscribeSucceeded: subscribeSucceeded,
    classifyLink: classifyLink,
    leadGateWillIntercept: leadGateWillIntercept,
    isDockLink: isDockLink,
    attributionFrom: attributionFrom,
    caseStudySlug: caseStudySlug,
    caseStudyReady: caseStudyReady,
    mount: mount,
    INTRO: INTRO,
    DEFAULT_POSTHOG_KEY: DEFAULT_POSTHOG_KEY,
    DEFAULT_POSTHOG_HOST: DEFAULT_POSTHOG_HOST
  };
});
