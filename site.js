/* Shared navigation and enquiry behavior for the first-release pages. */
const menu = document.querySelector('.menu');
const nav = document.querySelector('#navigation');
function closeMenu() {
  if (!nav || !menu) return;
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded','false');
}
if (menu && nav) {
  menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; nav.classList.toggle('open',open); menu.setAttribute('aria-expanded',String(open)); });
  nav.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); } });
}
const brief = document.querySelector('#project-brief');
if (brief) {
  const params = new URLSearchParams(location.search);
  if ([...brief.elements.interest.options].some(o => o.value === params.get('interest'))) brief.elements.interest.value = params.get('interest');
  const workshopTopic = params.get('topic');
  if (params.get('interest') === 'Team Workshop' &&
      ['AI for Business Teams', 'AI for Designers'].includes(workshopTopic) &&
      brief.elements.challenge && !brief.elements.challenge.value) {
    brief.elements.challenge.value = 'Workshop topic: ' + workshopTopic + '\n\n';
  }
  brief.addEventListener('submit', e => {
    e.preventDefault();
    if (!brief.reportValidity()) return;
    const status = document.querySelector('#brief-status');
    const reply = brief.elements.consent_reply;
    if (reply && !reply.checked) {
      status.textContent = 'Tick “You may reply to this enquiry” before sending. Updates and WhatsApp stay optional.';
      return;
    }
    const data = new FormData(brief);
    if (data.get('consent_whatsapp') === 'yes' && !String(data.get('phone') || '').trim()) {
      status.textContent = 'Add a phone number for WhatsApp, or leave that box unticked.';
      return;
    }
    fillLeadContext(brief);
    if (typeof fetch !== 'function') { openDraft(new FormData(brief)); return; }
    const button = brief.querySelector && brief.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    sendLead(new FormData(brief)).finally(() => { if (button) button.disabled = false; });
  });
  function fillLeadContext(form) {
    let stored = '';
    try { stored = localStorage.getItem('et-intent') || ''; } catch (error) { stored = ''; }
    const fromQuery = new URLSearchParams(location.search).get('for') || '';
    if (form.elements.intent) form.elements.intent.value = fromQuery || stored;
    if (form.elements.source) {
      const path = location.pathname || '/services/';
      const intent = fromQuery || stored;
      let attrTag = '';
      try {
        const attr = JSON.parse(sessionStorage.getItem('ht_attribution') || '{}');
        if (attr.source && attr.source !== 'direct') {
          attrTag = ' [' + attr.source + (attr.campaign && attr.campaign !== 'organic' ? '/' + attr.campaign : '') + ']';
        }
      } catch (e) {}
      form.elements.source.value = (intent ? path + '?for=' + intent : path) + attrTag;
    }
  }
  function trackAdvisory(delivery, data) {
    let source = '';
    let campaign = '';
    try {
      const store = typeof sessionStorage !== 'undefined' ? sessionStorage : null;
      const attr = store ? JSON.parse(store.getItem('ht_attribution') || '{}') : {};
      source = attr.source || '';
      campaign = attr.campaign || '';
    } catch (error) {}
    if (typeof window === 'undefined' || !window.etTrack) return;
    window.etTrack('advisory_enquiry_submit', {
      interest: data.get('interest') || '',
      intent: data.get('intent') || '',
      source: source,
      campaign: campaign,
      delivery: delivery
    });
  }
  function openDraft(data) {
    trackAdvisory('mailto_fallback', data);
    const phone = String(data.get('phone') || '').trim();
    const body = `Hello Raghvendra,\n\nI'd like to discuss ${data.get('interest')}.\n\nName: ${data.get('name')}\nEmail: ${data.get('email')}\n${phone ? 'Phone: ' + phone + '\n' : ''}Organisation: ${data.get('organisation') || 'Not provided'}\n\nMy challenge:\n${data.get('challenge')}\n\nThank you,\n${data.get('name')}`;
    const href = `mailto:hello@raghvendrasingh.com?subject=${encodeURIComponent('Elevate Thrive — '+data.get('interest'))}&body=${encodeURIComponent(body)}`;
    location.href = href;
    const fallback = document.querySelector('#email-fallback');
    fallback.href = href; fallback.hidden = false;
    document.querySelector('#brief-status').textContent = 'Your email draft is ready to open. Review and send it in your email app. If the app did not open, use the email draft link below.';
  }
  async function sendLead(data) {
    const status = document.querySelector('#brief-status');
    const payload = {
      name: data.get('name') || '',
      email: data.get('email') || '',
      phone: data.get('phone') || '',
      organisation: data.get('organisation') || '',
      interest: data.get('interest') || '',
      challenge: data.get('challenge') || '',
      intent: data.get('intent') || '',
      source: data.get('source') || location.pathname || '/services/',
      consent: {
        reply: data.get('consent_reply') === 'yes',
        updates: data.get('consent_updates') === 'yes',
        whatsapp: data.get('consent_whatsapp') === 'yes'
      }
    };
    try {
      const response = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.stored) {
        status.textContent = 'Enquiry received. It will be used only for the choices you ticked.';
        if (brief.reset) brief.reset();
        trackAdvisory('stored', data);
        return;
      }
      const blocked = {
        consent_reply_required: 'Tick “You may reply to this enquiry” before sending. Updates and WhatsApp stay optional.',
        whatsapp_needs_phone: 'Add a phone number for WhatsApp, or leave that box unticked.',
        invalid_email: 'Enter an email address we can reply to.',
        rate_limited: 'Too many enquiries from this network just now. Email hello@raghvendrasingh.com instead.'
      };
      if (blocked[result.error]) { status.textContent = blocked[result.error]; return; }
      openDraft(data);
      if (result.delivery === 'unconfigured' || response.status === 404 || response.status === 405) {
        status.textContent = 'The sheet is not connected on this deploy yet. ' + status.textContent;
      }
      return;
    } catch (error) { /* draft below */ }
    openDraft(data);
    status.textContent = 'The sheet is not connected on this deploy yet. ' + status.textContent;
  }
}
if (typeof document.createElement === 'function') {
  if (document.head && !document.querySelector('script[data-analytics="vercel"]') && !document.querySelector('script[src*="/_vercel/insights/script.js"]')) {
    const queue = document.createElement('script');
    queue.dataset.analytics = 'vercel';
    queue.textContent = 'window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };';
    const insights = document.createElement('script');
    insights.defer = true;
    insights.src = '/_vercel/insights/script.js';
    document.head.append(queue, insights);
  }
  if (document.head && !document.querySelector('script[src*="/_vercel/speed-insights/script.js"]')) {
    const speed = document.createElement('script');
    speed.defer = true;
    speed.src = '/_vercel/speed-insights/script.js';
    document.head.appendChild(speed);
  }
  if (document.head && !document.querySelector('script[src*="/tracking.js"]')) {
    const tracking = document.createElement('script');
    tracking.src = '/tracking.js';
    tracking.defer = true;
    document.head.appendChild(tracking);
  }
}
if (typeof document.createElement === 'function' && document.head && !document.querySelector('script[src*="/intent.js"]')) {
  const intentStyle = document.createElement('link');
  intentStyle.rel = 'stylesheet';
  intentStyle.href = '/intent.css?v=tour-autoplay';
  document.head.appendChild(intentStyle);
  const intentScript = document.createElement('script');
  intentScript.src = '/intent.js?v=tour-autoplay';
  intentScript.dataset.etIntent = '1';
  document.head.appendChild(intentScript);
}
if (typeof document.createElement === 'function' && document.head && !document.querySelector('link[href*="mascot.css"]')) {
  const mascotCss = document.createElement('link');
  mascotCss.rel = 'stylesheet';
  mascotCss.href = '/mascot.css';
  const delightCss = document.createElement('link');
  delightCss.rel = 'stylesheet';
  delightCss.href = '/delights.css';
  const mascotJs = document.createElement('script');
  mascotJs.src = '/mascot.js';
  mascotJs.defer = true;
  document.head.append(mascotCss, delightCss, mascotJs);
}
if (typeof document.createElement === 'function' && document.head && !document.querySelector('link[href*="/tokens.css"]')) {
  const tokensCss = document.createElement('link');
  tokensCss.rel = 'stylesheet';
  tokensCss.href = '/tokens.css?v=audit-v10';
  document.head.insertBefore(tokensCss, document.head.firstChild);
}
if (typeof document.createElement === 'function' && document.head && !document.querySelector('link[href*="/audit-v8.css"]') && !document.querySelector('link[href*="/audit-v8.css"]')) {
  const auditCss = document.createElement('link');
  auditCss.rel = 'stylesheet';
  auditCss.href = '/audit-v8.css?v=audit-v10';
  document.head.append(auditCss);
}
if (typeof document.createElement === 'function' && document.head && !document.querySelector('script[src*="/audit-v8.js"]') && !document.querySelector('script[src*="/audit-v8.js"]')) {
  const auditJs = document.createElement('script');
  auditJs.src = '/audit-v8.js?v=audit-v10';
  auditJs.defer = true;
  document.head.append(auditJs);
}
if (typeof document.createElement === 'function' && document.head && !document.querySelector('script[src*="/theme.js"]')) {
  const themeCss = document.createElement('link');
  themeCss.rel = 'stylesheet';
  themeCss.href = '/theme.css';
  const extra = ['/surprise.css', '/chapters.css'].map(function (href) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    return link;
  });
  const themeJs = document.createElement('script');
  themeJs.src = '/theme.js?v=basement-v3';
  themeJs.defer = true;
  const surpriseJs = document.createElement('script');
  surpriseJs.src = '/surprise.js';
  surpriseJs.defer = true;
  const chaptersJs = document.createElement('script');
  chaptersJs.src = '/chapters.js';
  chaptersJs.defer = true;
  document.head.append(themeCss, extra[0], extra[1], themeJs, surpriseJs, chaptersJs);
}
document.addEventListener('click', function (event) {
  const node = event.target && event.target.closest ? event.target : (event.target && event.target.parentElement);
  const link = node && node.closest ? node.closest('[data-affiliate]') : null;
  if (!link || typeof link.getAttribute !== 'function') return;
  const data = {
    partner: link.getAttribute('data-affiliate') || '',
    placement: link.getAttribute('data-affiliate-placement') || ''
  };
  if (typeof window !== 'undefined' && window.va) {
    window.va('event', { name: 'affiliate_click', data: data });
  }
  if (typeof window !== 'undefined' && window.posthog && typeof window.posthog.capture === 'function') {
    window.posthog.capture('affiliate_click', data);
  }
});
