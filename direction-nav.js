/* Direction nav: one grow-panel implementation for the compact menu,
   the section rail, and the Work / Resources / Tools dropdowns. */
(function (root) {
  var MIN_SECTIONS = 3;
  var SPY_ROOT_MARGIN = '-45% 0px -45% 0px';
  var HOME_LABELS = { work: 'Work', offer: 'Pilot', teaching: 'Teaching', about: 'About', contact: 'Contact' };

  /* Work groups come from the work-index lede and the card roles.
     Product leadership: Senior Manager, Lead UX, Senior Product Designer, Founding Design Partner.
     Enterprise systems: Staff UX Consultant (Crowley and Verizon are the Nagarro enterprise work; Hempel shares that role).
     Founder-built: Founder, Cofounder, Solo founder.
     Freelance & independent: Designer and Freelance designer. */
  var WORK_GROUPS = [
    { id: 'all', label: 'All work' },
    { id: 'leadership', label: 'Product leadership' },
    { id: 'enterprise', label: 'Enterprise systems' },
    { id: 'founder', label: 'Founder-built' },
    { id: 'independent', label: 'Freelance & independent' }
  ];

  var WORK = [
    { href: '/work/', title: 'All selected work', thumb: '/assets/covers/nav/all-work.png' },
    { href: '/work/nye-team/', group: 'leadership', role: 'Senior Manager UX · RapiPay', title: 'Building the NYE design org: nine hires, one design language, three platforms in fourteen months', dek: 'Built the design function and unified the NYE experience across web, iOS and Android.', thumb: '/assets/work/nye-team/cover-card.webp' },
    { href: '/work/nye/', group: 'leadership', role: 'Senior Manager UX', title: 'A shared design language for payments, banking and investments', dek: 'NYE Money shipped on web, iOS and Android with a shared design language across payments, banking and investments.', thumb: '/assets/work/nye/cover-card.webp' },
    { href: '/work/sagacito/', group: 'leadership', role: 'Lead UX Designer', title: 'An AI-driven revenue suite for perishable media inventory', dek: 'Ymax, Pgov, and RevX designed as one pre-sales-to-revenue pipeline for print, TV, and digital inventory.', thumb: '/assets/work/sagacito/cover-card.webp' },
    { href: '/work/shuttl/', group: 'leadership', role: 'Lead UX Designer', title: 'An end-to-end design system for urban mobility at scale', dek: 'Rider, driver, and corporate surfaces on one system, plus the Shuttl for Enterprise website.', thumb: '/assets/work/shuttl/cover-card.webp' },
    { href: '/work/crowley/', group: 'enterprise', role: 'Staff UX Consultant · Nagarro', title: 'Unifying freight quoting across a fragmented supply chain', dek: 'Documented a three-step freight quoting flow and its design-system patterns.', thumb: '/assets/work/crowley/cover-card.webp' },
    { href: '/work/strike-money/', group: 'leadership', role: 'Freelance Senior Product Designer', title: 'Strike Money — design system and trading product UI', dek: 'How I designed and shipped trading product UI and a reusable design system, then refined monitoring workflows after launch.', thumb: '/assets/work/strike-money/cover-card.webp' },
    { href: '/work/verizon/', group: 'enterprise', role: 'Staff UX Consultant', title: 'Turnkey digital signage across distributed locations', dek: 'Nagarro client engagement — a compact media-player architecture and cloud portal for campaign playback across retail, transit, and campus screens without depending on site Wi-Fi.', thumb: '/assets/work/verizon/gallery-01.svg' },
    { href: '/work/hempel/', group: 'enterprise', role: 'Staff UX Consultant', title: 'Workshop insights into digitized coatings procurement', dek: 'A three-month advisory that ranked procurement friction by ROI and informed MyHempel’s core feature set.', thumb: '/assets/work/hempel/gallery-01.svg' },
    { href: '/work/obzrv/', group: 'independent', role: 'Design Consultant', title: 'Obzrv: a production-ready design system and screens for food-delivery market intelligence', dek: 'Designed the Obzrv MVP with Raed Elkotb, the founder: a food-delivery market-intelligence web app for Saudi Arabia and the UAE.', thumb: '/assets/work/obzrv/cover-card.webp' },
    { href: '/work/gwk-ghostwriter/', group: 'founder', role: 'Founder / product builder', title: 'A personal AI LinkedIn studio — memory, voice, and a research-to-post workflow', dek: 'Built a runnable research-to-post prototype with persistent voice and source handling.', thumb: '/assets/work/gwk-ghostwriter/cover-card.webp' },
    { href: '/work/growing-with-kid/', group: 'founder', role: 'Solo founder', title: 'Small moments. Big yaadein.', dek: 'Activities, stories, rituals and keepsakes for Indian families, ages 3–9.', thumb: '/assets/work/growing-with-kid/cover-card.webp' },
    { href: '/work/bolo-buddy/', group: 'founder', role: 'Cofounder', title: 'Culturally rooted bedtime stories for Indian children', dek: 'Live product at bolobuddy.in for Indian families seeking culturally rooted, screen-free bedtime stories.', thumb: '/assets/work/bolo-buddy/cover.webp' },
    { href: '/work/urban-prakriti/', group: 'founder', role: 'Cofounder', title: 'A health brand for city residents, built as a founder', dek: 'Positioning, identity, and D2C e-commerce for plant-based superfoods with transparent sourcing.', thumb: '/assets/work/urban-prakriti/cover-card.webp' },
    { href: '/work/ottara/', group: 'independent', role: 'Designer · Self-initiated concept', title: 'Coffee with a place in it', dek: 'A self-initiated concept for a fictional premium Indian specialty-coffee brand: identity, packaging, and an e-commerce website.', thumb: '/assets/work/ottara/cover-card.webp' },
    { href: '/work/2886/', group: 'independent', role: 'Designer', title: 'Craft technique, modern cut', dek: 'Artisan-led fashion brand named after the founder’s ancestral weaving village — traditional craft with minimal modern design.', thumb: '/assets/work/2886/cover-card.webp' },
    { href: '/work/pacific-design-house/', group: 'independent', role: 'Designer', title: 'Ethical garment manufacturing, on the web', dek: 'Site for a New Delhi / Jaipur design, sourcing, and manufacturing house — 70,000+ garments a month, SEDEX-certified.', thumb: '/assets/work/pacific-design-house/cover-card.webp' },
    { href: '/work/udbodhan/', group: 'independent', role: 'Design consultant', title: 'Redesigning the Udbodhan website: a magazine, a book shop and a heritage site', dek: 'Website redesign for Udbodhan, the Ramakrishna Math magazine and publishing house: design system, desktop and mobile screens, and a clickable prototype.', thumb: '/assets/work/udbodhan/cover-card.webp' },
    { href: '/work/viralops/', group: 'independent', role: 'Freelance / independent designer', title: 'Redesigning the ViralOps website as a gateway to four verticals', dek: 'Website redesign for ViralOps, a hospitality-tech platform serving hotels, cinema, corporates and airlines — desktop and mobile.', thumb: '/assets/work/viralops/cover-card.webp' },
    { href: '/work/eqty/', group: 'leadership', role: 'Founding Design Partner', title: 'A modular fintech operating system, from strategy to architecture', dek: 'Founding design partnership for a modular fintech OS — trust, workflows, and clarity across complex financial systems.', thumb: '/assets/work/eqty/gallery-01.svg' }
  ];

  /* Resource groups follow the library filters: free/paid access, and the
     "AI & product decisions" topic versus the eight design workshops. */
  var KNOWLEDGE_GROUPS = [
    { id: 'all', label: 'All resources' },
    { id: 'free', label: 'Free worksheets' },
    { id: 'paid', label: 'Paid worksheets' },
    { id: 'consulting', label: 'AI & product decisions' },
    { id: 'workshops', label: 'Design workshops' }
  ];

  var KNOWLEDGE = [
    { href: '/resources/', title: 'All resources', thumb: '/assets/covers/nav/all-knowledge.png' },
    { href: '/resources/ai-opportunity-audit/', groups: ['free', 'consulting'], title: 'AI Opportunity & Workflow Audit', dek: 'Identify one workflow worth improving.', thumb: '/assets/covers/knowledge/ai-opportunity-audit-thumb.png' },
    { href: '/resources/product-decision-canvas/', groups: ['free', 'consulting'], title: 'Product Decision & Experiment Canvas', dek: 'Frame a problem and choose a test.', thumb: '/assets/covers/knowledge/product-decision-canvas-thumb.png' },
    { href: '/resources/ai-workflow-starter-kit/', groups: ['paid', 'consulting'], title: 'Practical AI Workflow Starter Kit', dek: 'Build and evaluate one repeatable workflow.', thumb: '/assets/covers/knowledge/ai-workflow-starter-kit-thumb.png' },
    { href: '/resources/design-thinking-workshop/', groups: ['free', 'workshops'], title: 'Design Thinking Workshop', dek: 'Frame a human-centred problem and test a small response.', thumb: '/assets/covers/knowledge/design-thinking-workshop-thumb.png' },
    { href: '/resources/design-process-workshop/', groups: ['paid', 'workshops'], title: 'Design Process Workshop', dek: 'Make the path from question to evidence visible.', thumb: '/assets/covers/knowledge/design-process-workshop-thumb.png' },
    { href: '/resources/concept-design-workshop/', groups: ['paid', 'workshops'], title: 'Concept Design Workshop', dek: 'Develop distinct concepts and choose one using explicit criteria.', thumb: '/assets/covers/knowledge/concept-design-workshop-thumb.png' },
    { href: '/resources/design-elective-workshop/', groups: ['paid', 'workshops'], title: 'Design Elective Workshop', dek: 'Plan a focused cross-disciplinary design exploration.', thumb: '/assets/covers/knowledge/design-elective-workshop-thumb.png' },
    { href: '/resources/portfolio-development-workshop/', groups: ['free', 'workshops'], title: 'Portfolio Development Workshop', dek: 'Turn one project into an evidence-led case study.', thumb: '/assets/covers/knowledge/portfolio-development-workshop-thumb.png' },
    { href: '/resources/ux-ui-design-workshop/', groups: ['paid', 'workshops'], title: 'UX / UI Design Workshop', dek: 'Connect one user task to a clear, testable interface.', thumb: '/assets/covers/knowledge/ux-ui-design-workshop-thumb.png' },
    { href: '/resources/game-design-workshop/', groups: ['paid', 'workshops'], title: 'Game Design Workshop', dek: 'Prototype and playtest one meaningful game loop.', thumb: '/assets/covers/knowledge/game-design-workshop-thumb.png' },
    { href: '/resources/data-visualisation-workshop/', groups: ['paid', 'workshops'], title: 'Data Visualisation Workshop', dek: 'Choose and test an honest visual explanation of data.', thumb: '/assets/covers/knowledge/data-visualisation-workshop-thumb.png' }
  ];

  /* Tool groups follow the practice-set filters in tools.js. Design Detective
     is only in All tools, matching that map. */
  var SYSTEMS_GROUPS = [
    { id: 'all', label: 'All tools' },
    { id: 'diagnostic', label: 'Diagnostics & audit' },
    { id: 'critique', label: 'Critique & rehearsal' },
    { id: 'ideation', label: 'Ideation & prompts' },
    { id: 'timed', label: 'Timed drills' }
  ];

  var SYSTEMS = [
    { href: '/tools/', title: 'All tools', thumb: '/assets/covers/nav/all-tools.png' },
    { href: '/tools/ai-readiness-scorecard/', groups: ['diagnostic'], title: 'AI Readiness Diagnostic', dek: 'Evaluate team AI maturity and workflow guardrails in 2 min.', thumb: '/assets/covers/tools/ai-readiness-scorecard-thumb.png' },
    { href: '/tools/decision-evaluator/', groups: ['diagnostic'], title: 'Decision Evaluator', dek: 'Free practice version of the Product Decision Evaluator. The founder-led pilot is a separate offer.', thumb: '/assets/covers/tools/decision-evaluator-thumb.png' },
    { href: '/tools/jury-me/', groups: ['critique', 'timed'], title: 'Jury Me', dek: 'Rehearse the decisions behind your project.', thumb: '/assets/covers/tools/jury-me-thumb.png' },
    { href: '/tools/portfolio-roast/', groups: ['diagnostic', 'critique'], title: 'Portfolio Roast', dek: 'Audit the evidence in one case study.', thumb: '/assets/covers/tools/portfolio-roast-thumb.png' },
    { href: '/tools/brief-me/', groups: ['ideation'], title: 'Brief Me', dek: 'Turn a vague opportunity into a bounded project brief.', thumb: '/assets/covers/tools/brief-me-thumb.png' },
    { href: '/tools/design-roulette/', groups: ['ideation'], title: 'Design Roulette', dek: 'Draw a focused challenge and start making.', thumb: '/assets/covers/tools/design-roulette-thumb.png' },
    { href: '/tools/design-iq/', groups: ['diagnostic'], title: 'Design IQ', dek: 'Reflect on your practice and choose what to work on next.', thumb: '/assets/covers/tools/design-iq-thumb.png' },
    { href: '/tools/sketch-roulette/', groups: ['ideation', 'timed'], title: 'Sketch Roulette', dek: 'Combine an object, a user and a constraint into a sketch drill.', thumb: '/assets/covers/tools/sketch-roulette-thumb.png' },
    { href: '/tools/crit-card/', groups: ['critique'], title: 'Crit Card', dek: 'Draw a question that helps a stuck project move forward.', thumb: '/assets/covers/tools/crit-card-thumb.png' },
    { href: '/tools/idea-gym/', groups: ['ideation', 'timed'], title: 'Idea Gym', dek: 'Build range through three timed creative rounds.', thumb: '/assets/covers/tools/idea-gym-thumb.png' },
    { href: '/tools/what-should-i-design/', groups: ['ideation'], title: 'What Should I Design?', dek: 'Choose a project that matches your goal, medium and available time.', thumb: '/assets/covers/tools/what-should-i-design-thumb.png' },
    { href: '/tools/design-dare/', groups: ['critique', 'timed'], title: 'Design Dare', dek: 'Make and defend a point of view under a constraint.', thumb: '/assets/covers/tools/design-dare-thumb.png' },
    { href: '/tools/design-detective/', groups: [], title: 'Design Detective', dek: 'Separate what you observed from what you inferred.', thumb: '/assets/covers/tools/design-detective-thumb.png' },
    { href: '/tools/design-entrance-simulator/', groups: ['timed'], title: 'Design Entrance Simulator', dek: 'Try a timed, original practice set and review your reasoning.', thumb: '/assets/covers/tools/design-entrance-simulator-thumb.png' },
    { href: '/tools/100-design-prompts/', groups: ['ideation'], title: '100 Design Prompts', dek: 'Explore one hundred original practice prompts across ten contexts.', thumb: '/assets/covers/tools/100-design-prompts-thumb.png' }
  ];

  var OFFER_BUY = 'https://rzp.io/rzp/O9NhPGpb';

  var MENUS = {
    work: {
      groups: WORK_GROUPS,
      items: WORK,
      intro: 'Case studies covering product design leadership, enterprise systems, and founder-built products.',
      featured: {
        href: '/work/nye-team/',
        kicker: 'Design leadership · Employment',
        title: 'Building the NYE design org: nine hires, one design language, three platforms in fourteen months',
        meta: 'Senior Manager UX · RapiPay',
        dek: 'Built the design function and unified the NYE experience across web, iOS and Android.',
        image: '/assets/work/nye-team/cover-card.webp',
        cta: 'Read the case study'
      }
    },
    knowledge: {
      groups: KNOWLEDGE_GROUPS,
      items: KNOWLEDGE,
      intro: 'Practical worksheets for AI, product decisions and eight design workshop topics.',
      featured: {
        href: '/decision-evaluator/',
        kicker: 'Founder-led pilot · ₹15,000 one-time',
        title: 'Decision Evaluator',
        dek: 'One branded review, a baseline and test plan, and a follow-up readout.',
        image: '/assets/covers/tools/decision-evaluator-thumb.png',
        cta: 'Open the offer',
        buy: { href: OFFER_BUY, label: 'Buy the pilot · ₹15,000' }
      }
    },
    systems: {
      groups: SYSTEMS_GROUPS,
      items: SYSTEMS,
      intro: 'Decision Evaluator is the product. These are free practice starts.',
      featured: {
        href: '/decision-evaluator/',
        kicker: 'Founder-led pilot · ₹15,000 one-time',
        title: 'Decision Evaluator',
        dek: 'One branded review, a baseline and test plan, and a follow-up readout.',
        image: '/assets/covers/tools/decision-evaluator-thumb.png',
        cta: 'Open the offer',
        buy: { href: OFFER_BUY, label: 'Buy the pilot · ₹15,000' }
      }
    }
  };

  var HOVER_OPEN_MS = 180;
  var HOVER_CLOSE_MS = 320;

  function shouldHideNav(state) {
    if (state.scrollY < 80) return false;
    if (state.scrollY < state.previousY) return false;
    var past = state.heroBottom < state.heroHeight * 0.4;
    if (!past) return false;
    if (state.scrollY > state.previousY) return true;
    return !!state.wasHidden;
  }

  function headerHidden(state) {
    if (state.menuOpen) return false;
    return shouldHideNav(state);
  }

  function sectionInBand(entries) {
    var hits = [];
    for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) hits.push(entries[i]);
    if (!hits.length) return '';
    hits.sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; });
    return hits[0].id;
  }

  function railEnabled(sections) {
    return !!(sections && sections.length >= MIN_SECTIONS);
  }

  function focusWithoutScroll(el) {
    if (!el || !el.focus) return;
    try { el.focus({ preventScroll: true }); }
    catch (error) { el.focus(); }
  }

  function clean(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
  }

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function reducedMotion(win, doc) {
    var media = false;
    try { media = win.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (error) { media = false; }
    var toggle = doc && doc.getElementById && doc.getElementById('motion-toggle');
    return media || !!(toggle && toggle.getAttribute('aria-pressed') === 'true');
  }

  function focusable(rootEl) {
    if (!rootEl || !rootEl.querySelectorAll) return [];
    var nodes = rootEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.hidden || el.getAttribute('aria-hidden') === 'true') continue;
      if (el.closest && el.closest('[hidden]')) continue;
      list.push(el);
    }
    return list;
  }

  function trapTab(event, panel, extra) {
    if (!event || event.key !== 'Tab' || !panel) return false;
    var nodes = [];
    if (extra && (!panel.contains || !panel.contains(extra))) nodes.push(extra);
    var inner = focusable(panel);
    for (var i = 0; i < inner.length; i++) nodes.push(inner[i]);
    if (event.preventDefault) event.preventDefault();
    if (!nodes.length) return true;
    var doc = panel.ownerDocument;
    var active = doc && doc.activeElement;
    var index = nodes.indexOf(active);
    var nextIndex = event.shiftKey
      ? (index <= 0 ? nodes.length - 1 : index - 1)
      : (index === -1 || index >= nodes.length - 1 ? 0 : index + 1);
    focusWithoutScroll(nodes[nextIndex]);
    return true;
  }

  function clipClosed(ox, oy, w, h) {
    var top = oy < h / 2;
    var left = ox < w / 2;
    if (top && left) return '0 100% 100% 0';
    if (top && !left) return '0 0 100% 100%';
    if (!top && left) return '100% 100% 0 0';
    return '100% 0 0 100%';
  }

  function clamp(n, min, max) {
    return Math.min(Math.max(n, min), max);
  }

  function placePanel(panel, trigger) {
    if (!panel || !trigger || !trigger.getBoundingClientRect) return;
    var view = (panel.ownerDocument && panel.ownerDocument.defaultView) || root;
    var t = trigger.getBoundingClientRect();
    if (panel.dataset && panel.dataset.kind === 'sheet') {
      var sheet = panel.getBoundingClientRect();
      var sox = clamp(t.right - sheet.left, 0, sheet.width || 1);
      var soy = clamp(t.bottom - sheet.top, 0, sheet.height || 1);
      panel.style.transformOrigin = sox + 'px ' + soy + 'px';
      panel.style.setProperty('--dn-clip', clipClosed(sox, soy, sheet.width || 1, sheet.height || 1));
      return;
    }
    panel.style.position = 'fixed';
    var pw = panel.offsetWidth || 320;
    var ph = panel.offsetHeight || 240;
    var left;
    var top;
    if (panel.dataset && panel.dataset.kind === 'rail') {
      left = Math.max(12, t.left - pw - 12);
      top = Math.min(Math.max(12, t.top - 8), (view.innerHeight || 800) - ph - 12);
    } else if (panel.dataset && panel.dataset.kind === 'drop') {
      var vw = view.innerWidth || 1200;
      var vh = view.innerHeight || 800;
      pw = panel.offsetWidth || Math.min(1080, vw - 32);
      ph = panel.offsetHeight || 480;
      left = Math.max(16, Math.round((vw - pw) / 2));
      if (left + pw > vw - 16) left = Math.max(16, vw - 16 - pw);
      top = Math.max(t.bottom + 8, 78);
      if (top + ph > vh - 12) top = Math.max(12, vh - 12 - ph);
    } else {
      left = t.left;
      top = Math.max(t.bottom + 8, 80);
      if (left + pw > (view.innerWidth || 1200) - 12) left = (view.innerWidth || 1200) - 12 - pw;
      if (left < 12) left = 12;
      if (top + ph > (view.innerHeight || 800) - 12) top = Math.max(12, t.top - 8 - ph);
    }
    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
    var rect = panel.getBoundingClientRect();
    var corners = [[t.left, t.top], [t.right, t.top], [t.left, t.bottom], [t.right, t.bottom]];
    var best = corners[0];
    var bestD = Infinity;
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    for (var i = 0; i < corners.length; i++) {
      var d = Math.pow(corners[i][0] - cx, 2) + Math.pow(corners[i][1] - cy, 2);
      if (d < bestD) { bestD = d; best = corners[i]; }
    }
    var ox = clamp(best[0] - rect.left, 0, rect.width || pw);
    var oy = clamp(best[1] - rect.top, 0, rect.height || ph);
    panel.style.transformOrigin = ox + 'px ' + oy + 'px';
    panel.style.setProperty('--dn-clip', clipClosed(ox, oy, rect.width || pw, rect.height || ph));
  }

  function stampStagger(panel) {
    var bits = panel.querySelectorAll ? panel.querySelectorAll('.dn-stagger') : [];
    for (var i = 0; i < bits.length; i++) {
      bits[i].style.setProperty('--i', String(i));
      bits[i].style.setProperty('--n', String(bits.length));
    }
    return bits.length;
  }

  function openGrow(panel, trigger, opts) {
    if (!panel || !trigger) return null;
    opts = opts || {};
    var doc = panel.ownerDocument || root.document;
    var view = (doc && doc.defaultView) || root;
    var wasClosed = !panel.classList.contains('is-open') && !panel.classList.contains('is-closing');
    if (doc) {
      var open = doc.querySelectorAll ? doc.querySelectorAll('.dn-grow-panel.is-open') : [];
      for (var i = 0; i < open.length; i++) if (open[i] !== panel) closeGrow(open[i]);
    }
    panel.hidden = false;
    placePanel(panel, trigger);
    var count = stampStagger(panel);
    var closeBtn = (panel.querySelector && panel.querySelector('[data-dn-close]')) || trigger;
    panel._dn = { trigger: trigger, closeBtn: closeBtn, count: count };
    trigger.setAttribute('aria-expanded', 'true');
    if (doc && doc.body) doc.body.classList.add('is-menu-open');
    var bar = doc && doc.querySelector && doc.querySelector('.hn-bar');
    if (bar) {
      bar.classList.add('is-menu-open');
      bar.classList.remove('is-away');
    }
    if (panel.dataset && panel.dataset.kind === 'sheet' && doc && doc.documentElement) doc.documentElement.classList.add('dn-lock');
    var backdrop = doc && doc.querySelector && doc.querySelector('.dn-backdrop');
    if (backdrop) {
      backdrop.hidden = false;
      backdrop.classList.add('is-open');
    }
    function show() {
      panel.classList.add('is-open');
      panel.classList.remove('is-closing');
      if (wasClosed && panel._selectGroup) panel._selectGroup('all');
      if (opts.focus === false) return;
      focusWithoutScroll(opts.focusEl || closeBtn);
    }
    var raf = view.requestAnimationFrame;
    if (raf) raf(function () { raf(show); });
    else show();
    return closeBtn;
  }

  function finishClose(panel) {
    if (!panel) return;
    var state = panel._dn || {};
    panel.classList.remove('is-closing');
    panel.hidden = true;
    var doc = panel.ownerDocument;
    var still = doc && doc.querySelector && doc.querySelector('.dn-grow-panel.is-open, .dn-grow-panel.is-closing');
    if (!still && doc && doc.body) {
      doc.body.classList.remove('is-menu-open');
      var bar = doc.querySelector('.hn-bar');
      if (bar) bar.classList.remove('is-menu-open');
      if (doc.documentElement) doc.documentElement.classList.remove('dn-lock');
      var backdrop = doc.querySelector('.dn-backdrop');
      if (backdrop) {
        backdrop.classList.remove('is-open');
        backdrop.hidden = true;
      }
      if (state.trigger && doc.activeElement !== state.trigger) focusWithoutScroll(state.trigger);
      var view = doc.defaultView;
      if (view && view.dispatchEvent) view.dispatchEvent(new view.Event('scroll'));
    }
  }

  function closeGrow(panel) {
    if (!panel) return;
    var state = panel._dn || {};
    if (state.trigger) state.trigger.setAttribute('aria-expanded', 'false');
    if (!panel.classList.contains('is-open') && !panel.classList.contains('is-closing')) {
      panel.hidden = true;
      return;
    }
    panel.classList.remove('is-open');
    panel.classList.add('is-closing');
    var doc = panel.ownerDocument;
    var view = (doc && doc.defaultView) || root;
    var reduce = reducedMotion(view, doc);
    var wait = reduce ? 160 : 160 + ((state.count || 0) * 35);
    var timer = view.setTimeout || root.setTimeout;
    if (timer) timer(function () { finishClose(panel); }, wait);
    else finishClose(panel);
  }

  function iconEl(doc, alreadyX) {
    var icon = doc.createElement('span');
    icon.className = 'dn-icon' + (alreadyX ? ' is-x' : '');
    icon.setAttribute('aria-hidden', 'true');
    icon.appendChild(doc.createElement('span'));
    icon.appendChild(doc.createElement('span'));
    return icon;
  }

  function menuButton(doc, className) {
    var btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.setAttribute('aria-expanded', 'false');
    var swap = doc.createElement('span');
    swap.className = 'dn-swap';
    var open = doc.createElement('span');
    open.className = 'dn-label-menu';
    open.textContent = 'Menu';
    var shut = doc.createElement('span');
    shut.className = 'dn-label-close';
    shut.textContent = 'Close';
    swap.appendChild(open);
    swap.appendChild(shut);
    btn.appendChild(swap);
    btn.appendChild(iconEl(doc, false));
    return btn;
  }

  function buildChooser(doc, items) {
    var chooser = doc.createElement('div');
    chooser.className = 'dn-chooser';
    var stage = doc.createElement('div');
    stage.className = 'dn-chooser-stage';
    var shot = doc.createElement('img');
    shot.className = 'dn-chooser-shot';
    shot.alt = '';
    shot.hidden = true;
    shot.setAttribute('aria-hidden', 'true');
    shot.width = 176;
    shot.height = 110;
    var fallback = doc.createElement('div');
    fallback.className = 'dn-chooser-fallback';
    fallback.setAttribute('aria-hidden', 'true');
    fallback.textContent = 'Preview';
    var copy = doc.createElement('div');
    copy.className = 'dn-chooser-copy';
    var caption = doc.createElement('p');
    caption.className = 'dn-chooser-caption';
    caption.setAttribute('aria-hidden', 'true');
    var hint = doc.createElement('p');
    hint.className = 'dn-chooser-hint';
    hint.textContent = 'Hover or focus a name';
    copy.appendChild(caption);
    copy.appendChild(hint);
    stage.appendChild(shot);
    stage.appendChild(fallback);
    stage.appendChild(copy);
    var names = doc.createElement('div');
    names.className = 'dn-chooser-names';
    items.forEach(function (item, index) {
      var a = doc.createElement('a');
      a.href = item.href;
      a.className = 'dn-pick dn-stagger' + (index === 0 ? ' dn-all' : '');
      a.setAttribute('data-title', item.title);
      if (item.thumb) a.setAttribute('data-thumb', item.thumb);
      var name = doc.createElement('span');
      name.className = 'dn-pick-name';
      name.textContent = item.title;
      a.appendChild(name);
      names.appendChild(a);
    });
    chooser.appendChild(stage);
    chooser.appendChild(names);

    function show(link) {
      var src = link.getAttribute('data-thumb') || '';
      caption.textContent = link.getAttribute('data-title') || '';
      hint.hidden = true;
      if (src) {
        if (shot.getAttribute('src') !== src) shot.src = src;
        shot.hidden = false;
        fallback.hidden = true;
      } else {
        shot.hidden = true;
        fallback.hidden = false;
      }
      var picks = names.querySelectorAll('.dn-pick');
      for (var i = 0; i < picks.length; i++) picks[i].classList.toggle('is-preview', picks[i] === link);
    }
    function clear() {
      var active = doc.activeElement;
      if (active && names.contains(active) && active.classList && active.classList.contains('dn-pick')) {
        show(active);
        return;
      }
      shot.hidden = true;
      fallback.hidden = false;
      caption.textContent = '';
      hint.hidden = false;
      var picks = names.querySelectorAll('.dn-pick');
      for (var i = 0; i < picks.length; i++) picks[i].classList.remove('is-preview');
    }
    names.addEventListener('mouseover', function (event) {
      var link = event.target.closest && event.target.closest('.dn-pick');
      if (link && names.contains(link)) show(link);
    });
    names.addEventListener('mouseleave', clear);
    names.addEventListener('focusin', function (event) {
      var link = event.target.closest && event.target.closest('.dn-pick');
      if (link) show(link);
    });
    names.addEventListener('focusout', function (event) {
      if (!names.contains(event.relatedTarget)) clear();
    });
    return chooser;
  }

  function linkList(doc, items, className) {
    return buildChooser(doc, items);
  }

  function makePanel(doc, kind, label) {
    var panel = doc.createElement('div');
    panel.className = 'dn-grow-panel';
    panel.dataset.kind = kind;
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', label);
    return panel;
  }

  function boot() {
    var doc = root.document;
    if (!doc || !doc.querySelector) return;
    var bar = doc.querySelector('.hn-bar');
    if (!bar || bar.dataset.dnReady === '1') return;
    bar.dataset.dnReady = '1';
    bar.classList.add('dn-bar');
    var view = doc.defaultView || root;

    var backdrop = doc.createElement('div');
    backdrop.className = 'dn-backdrop';
    backdrop.hidden = true;
    doc.body.appendChild(backdrop);
    backdrop.addEventListener('click', function () {
      var open = doc.querySelectorAll('.dn-grow-panel.is-open');
      for (var i = 0; i < open.length; i++) closeGrow(open[i]);
    });

    buildCompact(doc, bar);
    var triggers = buildDropdowns(doc, bar);
    var rail = buildRail(doc);
    doc.addEventListener('keydown', function (event) {
      var open = doc.querySelector('.dn-grow-panel.is-open');
      if (!open) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeGrow(open);
        return;
      }
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        if (moveInPanel(event, open)) return;
      }
      if (event.key === 'Tab') trapTab(event, open, open._dn && open._dn.trigger);
    });
    doc.addEventListener('click', function (event) {
      var open = doc.querySelector('.dn-grow-panel.is-open');
      if (!open || !open._dn) return;
      if (open.contains(event.target) || (open._dn.trigger && open._dn.trigger.contains(event.target))) return;
      if (event.target.closest && event.target.closest('.dn-glass, .dn-rail-toggle, .dn-rail-mobile, .dn-drop-btn')) return;
      closeGrow(open);
    });

    var previousY = view.scrollY || 0;
    var wasHidden = false;
    function heroBox() {
      var hero = findHero(doc);
      if (hero && hero.getBoundingClientRect) {
        var rect = hero.getBoundingClientRect();
        return { heroBottom: rect.bottom, heroHeight: hero.offsetHeight || rect.height || 1 };
      }
      var height = view.innerHeight || 800;
      return { heroBottom: height - (view.scrollY || 0), heroHeight: height };
    }
    function sync() {
      var box = heroBox();
      var state = {
        scrollY: view.scrollY || 0,
        previousY: previousY,
        heroBottom: box.heroBottom,
        heroHeight: box.heroHeight,
        wasHidden: wasHidden
      };
      wasHidden = shouldHideNav(state);
      previousY = state.scrollY;
      var menuOpen = doc.body.classList.contains('is-menu-open');
      bar.classList.toggle('is-away', wasHidden && !menuOpen);
      doc.body.classList.toggle('dn-nav-away', wasHidden && !!(rail && rail.enabled));
    }
    var box0 = heroBox();
    if ((view.scrollY || 0) >= 80 && box0.heroBottom < box0.heroHeight * 0.4) wasHidden = true;
    sync();
    view.addEventListener('scroll', sync, { passive: true });
    view.addEventListener('resize', function () {
      var wide = view.matchMedia('(min-width: 1100px)').matches;
      var sheet = doc.getElementById('dn-panel-sheet');
      if (wide && sheet && sheet.classList.contains('is-open')) closeGrow(sheet);
      var open = doc.querySelector('.dn-grow-panel.is-open');
      if (open && open._dn) placePanel(open, open._dn.trigger);
      sync();
    });

    if (!doc.querySelector('script[src*="/basement-chrome.js"]')) {
      var chrome = doc.createElement('script');
      chrome.src = '/basement-chrome.js?v=basement-v3';
      chrome.defer = true;
      doc.head.appendChild(chrome);
    }

    triggers.forEach(function (pair) {
      pair.trigger.addEventListener('click', function () {
        clearHover(pair);
        if (pair.panel.classList.contains('is-open')) closeGrow(pair.panel);
        else openGrow(pair.panel, pair.trigger);
      });
      wireHover(view, pair);
      pair.trigger.addEventListener('keydown', function (event) {
        onTriggerKey(doc, pair, event);
      });
    });
  }

  function findHero(doc) {
    var list = doc.querySelectorAll('.hx-hero, .inner-hero, .wi-hero, section.hero');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.getAttribute('aria-hidden') === 'true') continue;
      if (el.closest && el.closest('[hidden], [aria-hidden="true"]') && el.closest('[aria-hidden="true"]') !== el && el.getAttribute('aria-hidden') !== 'true') {
        if (el.closest('[aria-hidden="true"]')) continue;
      }
      if (el.closest && el.closest('[aria-hidden="true"]')) continue;
      if ((el.offsetHeight || 0) < 40) continue;
      return el;
    }
    return null;
  }

  function buildCompact(doc, bar) {
    var identity = bar.querySelector('.hn-identity');
    var compact = doc.createElement('div');
    compact.className = 'dn-compact';
    var pilot = doc.createElement('a');
    pilot.className = 'dn-glass dn-30s';
    pilot.href = '/work/';
    pilot.textContent = 'View work';
    pilot.setAttribute('aria-label', 'View selected work');
    var mark = doc.createElement('a');
    mark.className = 'dn-mark';
    mark.href = (identity && identity.getAttribute('href')) || '/';
    mark.setAttribute('aria-label', (identity && identity.getAttribute('aria-label')) || 'Home');
    var wordmark = identity && identity.querySelector('.hn-wordmark');
    var lockup = identity && identity.querySelector('.hn-name-lockup');
    var picture = identity && identity.querySelector('picture');
    var logo = identity && identity.querySelector('.hn-logo');
    if (lockup) {
      mark.appendChild(lockup.cloneNode(true));
    } else if (wordmark) {
      mark.appendChild(wordmark.cloneNode(true));
    } else if (logo) {
      var logoClone = logo.cloneNode(true);
      logoClone.setAttribute('aria-hidden', 'true');
      mark.appendChild(logoClone);
    } else if (picture) {
      var clone = picture.cloneNode(true);
      var clonedImg = clone.querySelector('img');
      if (clonedImg) clonedImg.alt = '';
      clone.setAttribute('aria-hidden', 'true');
      mark.appendChild(clone);
    }
    var menu = menuButton(doc, 'dn-glass dn-menu-btn');
    menu.id = 'dn-compact-menu';
    menu.setAttribute('data-coach-anchor', 'menu');
    menu.setAttribute('aria-controls', 'dn-panel-sheet');
    menu.setAttribute('aria-label', 'Menu');
    compact.appendChild(pilot);
    compact.appendChild(mark);
    compact.appendChild(menu);
    bar.appendChild(compact);

    var panel = makePanel(doc, 'sheet', 'Menu');
    panel.id = 'dn-panel-sheet';
    var list = doc.createElement('div');
    list.className = 'dn-sheet-list';
    list.appendChild(accordion(doc, 'Work', 'dn-acc-work', MENUS.work));
    list.appendChild(destLink(doc, 'About', '/about/'));
    list.appendChild(destLink(doc, 'CV', '/cv.pdf'));
    list.appendChild(destLink(doc, 'Contact', doc.body.classList.contains('home-page') ? 'mailto:hello@raghvendrasingh.com?subject=Product%20design%20role' : '/#contact'));
    list.appendChild(accordion(doc, 'Resources', 'dn-acc-knowledge', MENUS.knowledge));
    list.appendChild(accordion(doc, 'Tools', 'dn-acc-systems', MENUS.systems));
    list.appendChild(destLink(doc, 'Learning', '/learning/'));
    list.appendChild(destLink(doc, 'Teaching', '/teaching/'));
    list.appendChild(destLink(doc, 'Decision Evaluator', '/decision-evaluator/'));
    var cta = doc.createElement('button');
    cta.type = 'button';
    cta.className = 'dn-recruiter-cta dn-stagger';
    cta.textContent = 'Recruiter View (30s)';
    cta.addEventListener('click', function () {
      closeGrow(panel);
      var opener = doc.getElementById('open-drawer-btn');
      if (opener) viewLater(doc, function () { opener.click(); });
    });
    list.appendChild(cta);
    panel.appendChild(list);
    doc.body.appendChild(panel);
    menu.addEventListener('click', function () {
      if (panel.classList.contains('is-open')) closeGrow(panel);
      else {
        menu.setAttribute('aria-label', 'Close');
        openGrow(panel, menu);
      }
    });
    var originalClose = closeGrow;
    panel.addEventListener('transitionrun', function () {});
    watchCloseLabel(doc, menu, panel);

    void originalClose;
  }

  function watchCloseLabel(doc, menu, panel) {
    if (!root.MutationObserver) return;
    new root.MutationObserver(function () {
      var open = panel.classList.contains('is-open') || panel.classList.contains('is-closing');
      menu.setAttribute('aria-label', open && panel.classList.contains('is-open') ? 'Close' : 'Menu');
    }).observe(panel, { attributes: true, attributeFilter: ['class'] });
  }

  function viewLater(doc, fn) {
    var view = doc.defaultView || root;
    if (view.setTimeout) view.setTimeout(fn, 180);
    else fn();
  }

  function itemGroups(item) {
    if (item.groups && item.groups.length) return item.groups;
    if (item.group) return [item.group];
    return [];
  }

  function matchesGroup(item, group) {
    if (!group || group === 'all') return true;
    var groups = itemGroups(item);
    for (var i = 0; i < groups.length; i++) if (groups[i] === group) return true;
    return false;
  }

  function countInGroup(items, group) {
    var n = 0;
    for (var i = 1; i < items.length; i++) if (matchesGroup(items[i], group)) n += 1;
    return n;
  }

  function gridStep(index, key, length, columns) {
    if (!length) return 0;
    var col = columns || 1;
    var next = index;
    if (key === 'ArrowRight') next = index + 1;
    else if (key === 'ArrowLeft') next = index - 1;
    else if (key === 'ArrowDown') next = index + col;
    else if (key === 'ArrowUp') next = index - col;
    else return index;
    if (next < 0 || next >= length) return index;
    return next;
  }

  function sectionStep(index, key, length) {
    if (!length) return 0;
    if (key === 'ArrowDown' || key === 'ArrowRight') return Math.min(length - 1, index + 1);
    if (key === 'ArrowUp' || key === 'ArrowLeft') return Math.max(0, index - 1);
    return index;
  }

  function canHover(view) {
    try {
      return !!(view.matchMedia('(hover: hover) and (pointer: fine)').matches && view.matchMedia('(min-width: 1100px)').matches);
    } catch (error) {
      return false;
    }
  }

  function clearHover(pair) {
    var view = (pair.trigger.ownerDocument && pair.trigger.ownerDocument.defaultView) || root;
    if (pair._openT) { view.clearTimeout(pair._openT); pair._openT = 0; }
    if (pair._closeT) { view.clearTimeout(pair._closeT); pair._closeT = 0; }
  }

  function wireHover(view, pair) {
    function armClose() {
      if (!canHover(view)) return;
      if (pair._closeT) view.clearTimeout(pair._closeT);
      pair._closeT = view.setTimeout(function () {
        pair._closeT = 0;
        if (pair.panel.classList.contains('is-open')) closeGrow(pair.panel);
      }, HOVER_CLOSE_MS);
    }
    pair.trigger.addEventListener('mouseenter', function () {
      if (!canHover(view)) return;
      if (pair._closeT) { view.clearTimeout(pair._closeT); pair._closeT = 0; }
      if (pair._openT) view.clearTimeout(pair._openT);
      pair._openT = view.setTimeout(function () {
        pair._openT = 0;
        if (!pair.panel.classList.contains('is-open') && !pair.panel.classList.contains('is-closing')) {
          openGrow(pair.panel, pair.trigger, { focus: false });
        }
      }, HOVER_OPEN_MS);
    });
    pair.trigger.addEventListener('mouseleave', function () {
      if (pair._openT) { view.clearTimeout(pair._openT); pair._openT = 0; }
      armClose();
    });
    pair.panel.addEventListener('mouseenter', function () {
      if (pair._closeT) { view.clearTimeout(pair._closeT); pair._closeT = 0; }
    });
    pair.panel.addEventListener('mouseleave', armClose);
  }

  function onTriggerKey(doc, pair, event) {
    var buttons = doc.querySelectorAll('.dn-drop-btn');
    var list = [];
    for (var i = 0; i < buttons.length; i++) list.push(buttons[i]);
    var index = list.indexOf(pair.trigger);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      var first = pair.panel.querySelector('.dn-sec');
      openGrow(pair.panel, pair.trigger, { focusEl: first || null });
      return;
    }
    if ((event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') || index < 0) return;
    var next = event.key === 'ArrowRight' ? list[index + 1] : list[index - 1];
    if (!next) return;
    event.preventDefault();
    if (pair.panel.classList.contains('is-open') && next._dnPanel) openGrow(next._dnPanel, next, { focus: false });
    focusWithoutScroll(next);
  }

  function itemLink(doc, item, featuredHref) {
    var a = doc.createElement('a');
    a.className = 'dn-item';
    a.href = item.href;
    a.setAttribute('data-groups', itemGroups(item).join(' '));
    if (featuredHref && item.href === featuredHref) a.setAttribute('data-feature-dup', '1');
    if (item.thumb) {
      var img = doc.createElement('img');
      img.className = 'dn-item-thumb';
      img.alt = '';
      img.src = item.thumb;
      img.width = 44;
      img.height = 44;
      img.loading = 'lazy';
      img.decoding = 'async';
      a.appendChild(img);
    }
    var copy = doc.createElement('span');
    copy.className = 'dn-item-copy';
    var title = doc.createElement('span');
    title.className = 'dn-item-title';
    title.textContent = item.title;
    copy.appendChild(title);
    if (item.dek) {
      var dek = doc.createElement('span');
      dek.className = 'dn-item-dek';
      dek.textContent = item.dek;
      copy.appendChild(dek);
    }
    a.appendChild(copy);
    return a;
  }

  function featureLine(doc, className, text) {
    var span = doc.createElement('span');
    span.className = className;
    span.textContent = text;
    return span;
  }

  function buildFeature(doc, featured) {
    var box = doc.createElement('div');
    box.className = 'dn-feature';
    var link = doc.createElement('a');
    link.className = 'dn-feature-link dn-stagger';
    link.href = featured.href;
    if (featured.image) {
      var img = doc.createElement('img');
      img.className = 'dn-feature-img';
      img.alt = '';
      img.src = featured.image;
      link.appendChild(img);
    }
    var copy = doc.createElement('span');
    copy.className = 'dn-feature-copy';
    if (featured.kicker) copy.appendChild(featureLine(doc, 'dn-feature-kicker', featured.kicker));
    copy.appendChild(featureLine(doc, 'dn-feature-title', featured.title));
    if (featured.meta) copy.appendChild(featureLine(doc, 'dn-feature-meta', featured.meta));
    if (featured.dek) copy.appendChild(featureLine(doc, 'dn-feature-dek', featured.dek));
    copy.appendChild(featureLine(doc, 'dn-feature-go', (featured.cta || 'Open') + ' →'));
    link.appendChild(copy);
    box.appendChild(link);
    if (featured.buy && featured.buy.href) {
      var buy = doc.createElement('a');
      buy.className = 'dn-buy';
      buy.href = featured.buy.href;
      buy.target = '_blank';
      buy.rel = 'noopener noreferrer';
      buy.textContent = featured.buy.label;
      box.appendChild(buy);
    }
    return box;
  }

  function buildMega(doc, kind, spec) {
    var menu = doc.createElement('div');
    menu.className = 'dn-mega';
    var side = doc.createElement('div');
    side.className = 'dn-mega-side';
    side.setAttribute('role', 'tablist');
    side.setAttribute('aria-orientation', 'vertical');
    var sideNames = { work: 'Work sections', knowledge: 'Resource sections', systems: 'Tool sections' };
    side.setAttribute('aria-label', sideNames[kind] || 'Sections');
    var main = doc.createElement('div');
    main.className = 'dn-mega-main';
    main.id = 'dn-mega-' + kind;
    main.setAttribute('role', 'tabpanel');
    var head = doc.createElement('div');
    head.className = 'dn-mega-head';
    var intro = doc.createElement('p');
    intro.className = 'dn-intro';
    intro.id = 'dn-intro-' + kind;
    intro.textContent = spec.intro;
    head.appendChild(intro);
    var indexLink = doc.createElement('a');
    indexLink.className = 'dn-index dn-side-index dn-stagger';
    indexLink.href = spec.items[0].href;
    indexLink.textContent = spec.items[0].title + ' →';
    var rule = doc.createElement('hr');
    rule.className = 'dn-rule';
    var body = doc.createElement('div');
    body.className = 'dn-mega-body';
    body.appendChild(buildFeature(doc, spec.featured));
    var grid = doc.createElement('div');
    grid.className = 'dn-mega-grid';
    for (var i = 1; i < spec.items.length; i++) grid.appendChild(itemLink(doc, spec.items[i], spec.featured.href));
    body.appendChild(grid);
    main.appendChild(head);
    main.appendChild(rule);
    main.appendChild(body);
    spec.groups.forEach(function (group) {
      var tab = doc.createElement('button');
      tab.type = 'button';
      tab.className = 'dn-sec dn-stagger';
      tab.id = 'dn-tab-' + kind + '-' + group.id;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('data-group', group.id);
      tab.setAttribute('aria-controls', main.id);
      tab.setAttribute('aria-selected', 'false');
      var label = doc.createElement('span');
      label.className = 'dn-sec-label';
      label.textContent = group.label;
      var meta = doc.createElement('span');
      meta.className = 'dn-sec-meta';
      meta.setAttribute('aria-hidden', 'true');
      var count = doc.createElement('span');
      count.className = 'dn-sec-count';
      count.textContent = String(countInGroup(spec.items, group.id));
      var arrow = doc.createElement('span');
      arrow.className = 'dn-sec-arrow';
      arrow.textContent = '→';
      meta.appendChild(count);
      meta.appendChild(arrow);
      tab.appendChild(label);
      tab.appendChild(meta);
      side.appendChild(tab);
    });
    side.appendChild(indexLink);
    menu.appendChild(side);
    menu.appendChild(main);

    function select(id) {
      var tabs = side.querySelectorAll('.dn-sec');
      for (var t = 0; t < tabs.length; t++) {
        var on = tabs[t].getAttribute('data-group') === id;
        tabs[t].classList.toggle('is-active', on);
        tabs[t].setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) main.setAttribute('aria-labelledby', tabs[t].id);
      }
      var items = grid.querySelectorAll('.dn-item');
      for (var n = 0; n < items.length; n++) {
        var item = items[n];
        var groups = String(item.getAttribute('data-groups') || '').split(' ').filter(Boolean);
        var show = id === 'all' || groups.indexOf(id) !== -1;
        if (item.getAttribute('data-feature-dup') === '1') show = false;
        item.hidden = !show;
      }
    }
    var tabs = side.querySelectorAll('.dn-sec');
    for (var t = 0; t < tabs.length; t++) {
      (function (tab) {
        function choose() { select(tab.getAttribute('data-group')); }
        tab.addEventListener('mouseenter', choose);
        tab.addEventListener('focus', choose);
        tab.addEventListener('click', choose);
      })(tabs[t]);
    }
    select('all');
    menu._selectGroup = select;
    return menu;
  }

  function buildStack(doc, spec) {
    var stack = doc.createElement('div');
    stack.className = 'dn-stack';
    var intro = doc.createElement('p');
    intro.className = 'dn-intro';
    intro.textContent = spec.intro;
    stack.appendChild(intro);
    spec.groups.forEach(function (group) {
      var sub = doc.createElement('div');
      sub.className = 'dn-sub';
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'dn-sub-btn';
      btn.setAttribute('aria-expanded', 'false');
      var name = doc.createElement('span');
      name.textContent = group.label;
      var chev = doc.createElement('span');
      chev.className = 'dn-chevron';
      chev.setAttribute('aria-hidden', 'true');
      btn.appendChild(name);
      btn.appendChild(chev);
      var panel = doc.createElement('div');
      panel.className = 'dn-sub-panel';
      panel.hidden = true;
      if (group.id === 'all') {
        panel.appendChild(buildFeature(doc, spec.featured));
        var all = doc.createElement('a');
        all.className = 'dn-index';
        all.href = spec.items[0].href;
        all.textContent = spec.items[0].title + ' →';
        panel.appendChild(all);
      }
      for (var i = 1; i < spec.items.length; i++) {
        if (!matchesGroup(spec.items[i], group.id)) continue;
        panel.appendChild(itemLink(doc, spec.items[i], spec.featured.href));
      }
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        panel.hidden = open;
      });
      btn.addEventListener('keydown', function (event) {
        var buttons = stack.querySelectorAll('.dn-sub-btn');
        var list = [];
        for (var b = 0; b < buttons.length; b++) list.push(buttons[b]);
        var at = list.indexOf(btn);
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          var next = sectionStep(at, event.key, list.length);
          if (next === at) return;
          event.preventDefault();
          event.stopPropagation();
          focusWithoutScroll(list[next]);
        } else if (event.key === 'ArrowRight' && btn.getAttribute('aria-expanded') !== 'true') {
          event.preventDefault();
          btn.click();
        } else if (event.key === 'ArrowLeft' && btn.getAttribute('aria-expanded') === 'true') {
          event.preventDefault();
          btn.click();
        }
      });
      sub.appendChild(btn);
      sub.appendChild(panel);
      stack.appendChild(sub);
    });
    return stack;
  }

  function moveInPanel(event, panel) {
    var doc = panel.ownerDocument;
    var active = doc && doc.activeElement;
    if (!active || !panel.contains || !panel.contains(active)) return false;
    if (panel.dataset && panel.dataset.kind === 'drop') return moveDrop(event, panel, active);
    if (panel.dataset && panel.dataset.kind === 'sheet') return moveSheet(event, panel, active);
    return false;
  }

  function moveDrop(event, panel, active) {
    var key = event.key;
    var side = panel.querySelectorAll('.dn-sec');
    var sideIndex = -1;
    for (var i = 0; i < side.length; i++) if (side[i] === active) sideIndex = i;
    var items = [];
    var nodes = panel.querySelectorAll('.dn-mega-grid .dn-item');
    for (var n = 0; n < nodes.length; n++) if (!nodes[n].hidden) items.push(nodes[n]);
    var feature = panel.querySelector('.dn-feature-link');
    var buy = panel.querySelector('.dn-buy');
    if (sideIndex >= 0) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        focusWithoutScroll(side[sectionStep(sideIndex, key, side.length)]);
        return true;
      }
      if (key === 'ArrowRight') {
        event.preventDefault();
        focusWithoutScroll(feature || items[0]);
        return true;
      }
      return false;
    }
    if (active === feature || active === buy) {
      event.preventDefault();
      if (key === 'ArrowLeft') {
        focusWithoutScroll(panel.querySelector('.dn-sec.is-active') || side[0]);
        return true;
      }
      if (key === 'ArrowUp' && active === buy && feature) {
        focusWithoutScroll(feature);
        return true;
      }
      if (key === 'ArrowDown' && active === feature && buy) {
        focusWithoutScroll(buy);
        return true;
      }
      if ((key === 'ArrowDown' || key === 'ArrowRight') && items[0]) focusWithoutScroll(items[0]);
      return true;
    }
    var gridIndex = items.indexOf(active);
    if (gridIndex < 0) return false;
    if (key === 'ArrowLeft' && gridIndex % 2 === 0) {
      event.preventDefault();
      focusWithoutScroll(panel.querySelector('.dn-sec.is-active') || side[0]);
      return true;
    }
    if (key === 'ArrowUp' && gridIndex < 2) {
      event.preventDefault();
      focusWithoutScroll(buy || feature);
      return true;
    }
    event.preventDefault();
    focusWithoutScroll(items[gridStep(gridIndex, key, items.length, 2)]);
    return true;
  }

  function moveSheet(event, panel, active) {
    if (active.classList && active.classList.contains('dn-sub-btn')) return false;
    var sub = active.closest && active.closest('.dn-sub-panel');
    if (!sub) return false;
    var links = [];
    var nodes = sub.querySelectorAll('a');
    for (var i = 0; i < nodes.length; i++) if (!nodes[i].hidden) links.push(nodes[i]);
    var index = links.indexOf(active);
    if (index < 0) return false;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      var next = sectionStep(index, event.key, links.length);
      if (next === index) return false;
      event.preventDefault();
      focusWithoutScroll(links[next]);
      return true;
    }
    if (event.key === 'ArrowLeft') {
      var btn = sub.parentElement && sub.parentElement.querySelector('.dn-sub-btn');
      if (!btn) return false;
      event.preventDefault();
      focusWithoutScroll(btn);
      return true;
    }
    return false;
  }

  function accordion(doc, label, id, spec) {
    var wrap = doc.createElement('div');
    wrap.className = 'dn-acc dn-stagger';
    var btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'dn-acc-btn';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', id);
    var name = doc.createElement('span');
    name.textContent = label;
    var chev = doc.createElement('span');
    chev.className = 'dn-chevron';
    chev.setAttribute('aria-hidden', 'true');
    btn.appendChild(name);
    btn.appendChild(chev);
    var panel = doc.createElement('div');
    panel.id = id;
    panel.className = 'dn-acc-panel';
    panel.hidden = true;
    panel.appendChild(buildStack(doc, spec));
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      panel.hidden = open;
    });
    wrap.appendChild(btn);
    wrap.appendChild(panel);
    return wrap;
  }

  function destLink(doc, label, href) {
    var a = doc.createElement('a');
    a.className = 'dn-row dn-stagger';
    a.href = href;
    a.textContent = label;
    return a;
  }

  function buildDropdowns(doc, bar) {
    var nav = bar.querySelector('.hn-nav');
    var pairs = [];
    if (!nav) return pairs;
    var links = nav.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      var href = link.getAttribute('href') || '';
      var kind = href === '/work/' ? 'work' : href === '/resources/' ? 'knowledge' : href === '/tools/' ? 'systems' : '';
      if (!kind) continue;
      var wrap = doc.createElement('div');
      wrap.className = 'dn-drop';
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'dn-drop-btn' + (link.classList.contains('active') ? ' active' : '');
      btn.textContent = clean(link.textContent);
      var caret = doc.createElement('span');
      caret.className = 'dn-caret';
      caret.setAttribute('aria-hidden', 'true');
      btn.appendChild(caret);
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-haspopup', 'dialog');
      var labels = { work: 'Work', knowledge: 'Resources', systems: 'Tools' };
      var panel = makePanel(doc, 'drop', labels[kind]);
      panel.id = 'dn-panel-' + kind;
      btn.setAttribute('aria-controls', panel.id);
      var close = doc.createElement('button');
      close.type = 'button';
      close.className = 'dn-close';
      close.dataset.dnClose = 'true';
      close.setAttribute('data-dn-close', '');
      close.setAttribute('aria-label', 'Close');
      close.appendChild(iconEl(doc, true));
      close.addEventListener('click', function (event) {
        closeGrow(event.currentTarget.closest('.dn-grow-panel'));
      });
      var mega = buildMega(doc, kind, MENUS[kind]);
      panel._selectGroup = mega._selectGroup;
      panel.appendChild(close);
      panel.appendChild(mega);
      var intro = panel.querySelector('.dn-intro');
      if (intro && intro.id) panel.setAttribute('aria-describedby', intro.id);
      btn._dnPanel = panel;
      doc.body.appendChild(panel);
      wrap.appendChild(btn);
      link.replaceWith(wrap);
      pairs.push({ trigger: btn, panel: panel });
    }
    return pairs;
  }

  function visibleSection(el) {
    if (!el || el.hidden) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    var node = el;
    while (node) {
      if (node.hidden || (node.getAttribute && node.getAttribute('aria-hidden') === 'true')) return false;
      node = node.parentElement;
    }
    if (el.getClientRects && el.getClientRects().length === 0) return false;
    return true;
  }

  function collectSections(doc) {
    var chapters = [];
    var chapterLinks = doc.querySelectorAll('.case-chapters a[href^="#"]');
    for (var i = 0; i < chapterLinks.length; i++) {
      var id = chapterLinks[i].getAttribute('href').slice(1);
      var target = doc.getElementById(id);
      if (!target || !visibleSection(target)) continue;
      chapters.push({ id: id, label: clean(chapterLinks[i].textContent) || id, el: target });
    }
    if (chapters.length >= MIN_SECTIONS) return chapters;

    var main = doc.querySelector('main');
    if (!main) return [];
    var nodes = main.querySelectorAll('section[id]');
    var items = [];
    for (var n = 0; n < nodes.length; n++) {
      var el = nodes[n];
      if (!visibleSection(el)) continue;
      if (el.classList.contains('hx-hero') || el.classList.contains('inner-hero') || el.classList.contains('hero') || el.classList.contains('wi-hero')) continue;
      var heading = el.querySelector('h1, h2, h3');
      if (!heading || (heading.closest && heading.closest('section[id]') !== el)) continue;
      var label = HOME_LABELS[el.id] || shortLabel(el, clean(heading.textContent));
      items.push({ id: el.id, label: label, el: el });
    }
    return items;
  }

  function shortLabel(el, text) {
    if (text.length <= 22) return text;
    var eye = el.querySelector('.eyebrow, .hx-work-pretitle, .hx-section-label');
    if (eye) {
      var value = clean(eye.textContent).replace(/^\d+\.\s*/, '');
      if (value && value.length <= 24) return value;
    }
    return text.slice(0, 22).replace(/\s+\S*$/, '');
  }

  function buildRail(doc) {
    var sections = collectSections(doc);
    if (!railEnabled(sections)) return { enabled: false, sections: sections };
    var desktop = doc.createElement('nav');
    desktop.className = 'dn-rail dn-rail-desktop';
    desktop.setAttribute('aria-label', 'On this page');
    var list = doc.createElement('ol');
    list.className = 'dn-rail-list';
    var toggle = doc.createElement('button');
    toggle.type = 'button';
    toggle.className = 'dn-rail-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open section menu');
    toggle.appendChild(iconEl(doc, false));

    var mobile = doc.createElement('button');
    mobile.type = 'button';
    mobile.className = 'dn-rail dn-rail-mobile';
    mobile.setAttribute('aria-expanded', 'false');
    var mobileText = doc.createElement('span');
    mobileText.className = 'dn-rail-mobile-text';
    mobileText.textContent = pad(1) + ' ' + sections[0].label;
    mobile.appendChild(mobileText);
    mobile.appendChild(iconEl(doc, false));

    var panel = makePanel(doc, 'rail', 'On this page');
    panel.id = 'dn-panel-rail';
    var links = doc.createElement('div');
    links.className = 'dn-grow-list';
    var items = [];
    sections.forEach(function (section, index) {
      var li = doc.createElement('li');
      li.className = 'dn-rail-item';
      var label = doc.createElement('span');
      label.className = 'dn-rail-label';
      label.textContent = section.label;
      var a = doc.createElement('a');
      a.className = 'dn-rail-num';
      a.href = '#' + section.id;
      a.textContent = pad(index + 1);
      a.setAttribute('aria-label', pad(index + 1) + ' ' + section.label);
      li.appendChild(label);
      li.appendChild(a);
      list.appendChild(li);
      var jump = doc.createElement('a');
      jump.className = 'dn-stagger';
      jump.href = '#' + section.id;
      jump.textContent = pad(index + 1) + '  ' + section.label;
      links.appendChild(jump);
      items.push({ id: section.id, label: section.label, li: li, link: a });
      a.addEventListener('click', function (event) {
        event.preventDefault();
        scrollToId(doc, section.id);
      });
    });
    panel.appendChild(links);
    desktop.appendChild(list);
    desktop.appendChild(toggle);
    doc.body.appendChild(desktop);
    doc.body.appendChild(mobile);
    doc.body.appendChild(panel);

    function setCurrent(id) {
      var current = items[0];
      items.forEach(function (item, index) {
        var on = item.id === id;
        item.li.classList.toggle('is-current', on);
        if (on) {
          item.link.setAttribute('aria-current', 'true');
          current = item;
          mobileText.textContent = pad(index + 1) + ' ' + item.label;
        } else item.link.removeAttribute('aria-current');
      });
      mobile.setAttribute('aria-label', (mobileText.textContent) + ', open sections');
      return current;
    }
    setCurrent(sections[0].id);

    if (root.IntersectionObserver) {
      var observer = new root.IntersectionObserver(function (entries) {
        var mapped = [];
        for (var i = 0; i < entries.length; i++) {
          mapped.push({
            isIntersecting: entries[i].isIntersecting,
            intersectionRatio: entries[i].intersectionRatio,
            id: entries[i].target.id
          });
        }
        var id = sectionInBand(mapped);
        if (id) setCurrent(id);
      }, { root: null, rootMargin: SPY_ROOT_MARGIN, threshold: [0, 0.25, 0.5, 1] });
      sections.forEach(function (section) { observer.observe(section.el); });
    }

    function toggleRail(trigger) {
      if (panel.classList.contains('is-open')) closeGrow(panel);
      else openGrow(panel, trigger);
    }
    toggle.addEventListener('click', function () { toggleRail(toggle); });
    mobile.addEventListener('click', function () { toggleRail(mobile); });
    panel.addEventListener('click', function (event) {
      var link = event.target.closest && event.target.closest('a[href^="#"]');
      if (!link) return;
      event.preventDefault();
      var id = link.getAttribute('href').slice(1);
      closeGrow(panel);
      toggle.setAttribute('aria-expanded', 'false');
      mobile.setAttribute('aria-expanded', 'false');
      scrollToId(doc, id);
    });
    if (root.MutationObserver) {
      new root.MutationObserver(function () {
        var open = panel.classList.contains('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        mobile.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close section menu' : 'Open section menu');
      }).observe(panel, { attributes: true, attributeFilter: ['class'] });
    }
    return { enabled: true, sections: sections };
  }

  function scrollToId(doc, id) {
    var el = doc.getElementById(id);
    if (!el) return;
    var view = doc.defaultView || root;
    var reduce = reducedMotion(view, doc);
    if (el.scrollIntoView) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (view.history && view.history.pushState) view.history.pushState(null, '', '#' + id);
  }

  root.DNNav = {
    MIN_SECTIONS: MIN_SECTIONS,
    SPY_ROOT_MARGIN: SPY_ROOT_MARGIN,
    WORK: WORK,
    KNOWLEDGE: KNOWLEDGE,
    SYSTEMS: SYSTEMS,
    WORK_GROUPS: WORK_GROUPS,
    KNOWLEDGE_GROUPS: KNOWLEDGE_GROUPS,
    SYSTEMS_GROUPS: SYSTEMS_GROUPS,
    MENUS: MENUS,
    HOVER_OPEN_MS: HOVER_OPEN_MS,
    HOVER_CLOSE_MS: HOVER_CLOSE_MS,
    gridStep: gridStep,
    sectionStep: sectionStep,
    matchesGroup: matchesGroup,
    shouldHideNav: shouldHideNav,
    headerHidden: headerHidden,
    sectionInBand: sectionInBand,
    railEnabled: railEnabled,
    collectSections: collectSections,
    openGrow: openGrow,
    closeGrow: closeGrow,
    finishClose: finishClose,
    trapTab: trapTab,
    placePanel: placePanel,
    clipClosed: clipClosed
  };

  if (typeof document !== 'undefined' && document.querySelector) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
