/* Corner dock: fixed bottom-right quick actions + menu. Vanilla JS, no libraries.
   Page config (data attributes):
     <body data-dock-page="index">            landing page: dock appears after ~60% of the hero is scrolled past
     <body data-dock-default="review|feedback"> other pages: pill state when no section sets one
     <section data-dock="none|review|report|buy|pilot|feedback">  active state (IntersectionObserver, middle 10% band)
     data-dock-theme="dark"                    dock switches to its light-on-dark variant over this element
     data-dock-hide-pill                       on a form: pill hides while the form is in view
     data-dock-header-cta                      header button that "moves into" the dock (index)
   Buy pill reuses the single data-razorpay-link on #razorpay-buy (same validation as the page script). */
(function(){
  'use strict';
  var doc=document,root=doc.documentElement,body=doc.body;
  if(!body||!('IntersectionObserver' in window))return;
  var isIndex=body.getAttribute('data-dock-page')==='index';
  var home=isIndex?'':'index.html';
  var RZP=/^https:\/\/(rzp\.io|razorpay\.me|pages\.razorpay\.com)\//;
  var mqReduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqSmall=window.matchMedia('(max-width: 640px)');

  function razorpayLink(){
    var src=doc.getElementById('razorpay-buy');
    var link=src?(src.getAttribute('data-razorpay-link')||'').trim():'';
    return RZP.test(link)?link:null;
  }
  var STATES={
    review:{label:'Try a sample review',short:'Sample review',arrow:'→',href:'decision-evaluator.html?demo=review'},
    report:{label:'See the sample report',short:'Sample report',arrow:'→',href:'decision-evaluator.html?demo=retail#business-result'},
    buy:{label:'Buy pilot · ₹15,000',short:'Buy · ₹15,000',arrow:'',href:'#pilot',variant:'sun'},
    pilot:{label:'Request a pilot',short:'Request pilot',arrow:'',href:home+'#pilot'},
    feedback:{label:'Send feedback',short:'Send feedback',arrow:'↓',href:'#fb-form'}
  };
  var MENU=[['How it works','#how'],['Metrics','#metrics'],['Pricing','#plans'],['FAQ','#faq'],['Request a pilot','#pilot']];

  /* ---------- markup ---------- */
  var items=MENU.map(function(m,i){
    return '<li style="--i:'+i+'"><a href="'+home+m[1]+'"><small aria-hidden="true">0'+(i+1)+'</small><span>'+m[0]+'</span></a></li>';
  }).join('')+'<li style="--i:'+MENU.length+'"><a href="feedback.html"><small aria-hidden="true">0'+(MENU.length+1)+'</small><span>Share feedback</span></a></li>';
  var wrap=doc.createElement('div');
  wrap.className='dock-root';
  wrap.innerHTML=
    '<div class="dock-overlay" aria-hidden="true"></div>'+
    '<div class="dock-menu" id="dock-menu">'+
      '<nav class="dock-menu-nav" aria-label="Menu">'+
        '<p class="dock-menu-title" aria-hidden="true">Decision Evaluator</p>'+
        '<ul class="dock-links">'+items+'</ul>'+
        '<p class="dock-meta" style="--i:'+(MENU.length+1)+'"><a href="privacy.html">Privacy</a><a href="mailto:hello@raghvendrasingh.com">hello@raghvendrasingh.com</a></p>'+
      '</nav>'+
    '</div>'+
    '<nav class="dock" aria-label="Quick actions" data-theme="light">'+
      '<a class="dock-pill is-off" href="#"><span class="dock-label"><span class="dock-long"></span><span class="dock-short"></span></span><span class="dock-arrow" aria-hidden="true"></span></a>'+
      '<button class="dock-btn" type="button" aria-expanded="false" aria-controls="dock-menu" aria-label="Open menu"><span class="dock-bars" aria-hidden="true"><i></i><i></i></span></button>'+
    '</nav>';
  body.appendChild(wrap);
  root.classList.add('has-dock');

  var dock=wrap.querySelector('nav.dock'),pill=dock.querySelector('.dock-pill'),btn=dock.querySelector('.dock-btn');
  var lLong=pill.querySelector('.dock-long'),lShort=pill.querySelector('.dock-short'),lArrow=pill.querySelector('.dock-arrow');
  var overlay=wrap.querySelector('.dock-overlay'),menu=wrap.querySelector('.dock-menu');

  /* ---------- state ---------- */
  var st={past:!isIndex,footer:false,section:null,formInView:false,fieldFocus:false,keyboard:false,open:false};
  var current=null,swapTimer=0;

  function applyState(key){
    var s=STATES[key];
    lLong.textContent=s.label;lShort.textContent=s.short;lArrow.textContent=s.arrow;
    var href=s.href,external=false;
    if(key==='buy'){var l=razorpayLink();if(l){href=l;external=true;}}
    pill.setAttribute('href',href);
    if(key==='buy' && external) pill.setAttribute('data-track-location','dock');
    else pill.removeAttribute('data-track-location');
    if(external){pill.target='_blank';pill.rel='noopener';}else{pill.removeAttribute('target');pill.removeAttribute('rel');}
    if(s.variant)pill.setAttribute('data-variant',s.variant);else pill.removeAttribute('data-variant');
    pill.setAttribute('data-state',key);
  }
  function setPill(key){
    if(key===current)return;
    var wasOff=current===null;current=key;
    clearTimeout(swapTimer);pill.classList.remove('is-swapping');
    if(key===null){pill.classList.add('is-off');return;}
    if(wasOff||mqReduce.matches){applyState(key);pill.classList.remove('is-off');return;}
    pill.classList.add('is-swapping');
    swapTimer=setTimeout(function(){applyState(key);pill.classList.remove('is-swapping');},120);
  }
  function render(){
    var shown=st.open||(st.past&&!st.footer&&!st.keyboard&&!(mqSmall.matches&&st.fieldFocus));
    dock.classList.toggle('is-shown',shown);
    if(isIndex)root.classList.toggle('dock-cta-moved',st.past&&!st.footer);
    var key=st.section||body.getAttribute('data-dock-default')||'none';
    var pillOn=shown&&!!STATES[key]&&!st.formInView&&!st.fieldFocus;
    setPill(pillOn?key:null);
  }

  /* ---------- active section: one IO, middle 10% band ---------- */
  var sections=[].slice.call(doc.querySelectorAll('[data-dock]'));
  var hit=new Set();
  if(sections.length){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){if(e.isIntersecting)hit.add(e.target);else hit.delete(e.target);});
      var active=null;sections.forEach(function(s){if(hit.has(s))active=s;});
      if(active){st.section=active.getAttribute('data-dock');render();}
    },{rootMargin:'-45% 0px -45% 0px'});
    sections.forEach(function(s){io.observe(s);});
  }
  /* forms that hide the pill while in view */
  var forms=[].slice.call(doc.querySelectorAll('[data-dock-hide-pill]')),formsIn=new Set();
  if(forms.length){
    var fio=new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        var vis=e.isIntersecting&&e.intersectionRect.height>=Math.min(160,e.boundingClientRect.height*.25);
        if(vis)formsIn.add(e.target);else formsIn.delete(e.target);
      });
      st.formInView=formsIn.size>0;render();
    },{threshold:[0,.05,.1,.2,.25,.3,.4,.5,.75,1]});
    forms.forEach(function(f){fio.observe(f);});
  }
  /* footer in view: whole dock hides */
  var footer=doc.querySelector('.site-footer')||doc.querySelector('body>footer');
  if(footer){
    new IntersectionObserver(function(entries){st.footer=entries[entries.length-1].isIntersecting;render();}).observe(footer);
  }

  /* ---------- scroll: hero progress, theme under the dock, bottom shift ---------- */
  var hero=isIndex?(doc.querySelector('[data-dock-hero]')||doc.querySelector('.hero')):null;
  var darks=[].slice.call(doc.querySelectorAll('[data-dock-theme="dark"]'));
  var ticking=false;
  function onScroll(){
    ticking=false;
    if(hero){var r=hero.getBoundingClientRect();st.past=r.bottom<r.height*.4;}
    var y=window.innerHeight-40,dark=false;
    for(var i=0;i<darks.length;i++){var b=darks[i].getBoundingClientRect();if(b.top<=y&&b.bottom>=y){dark=true;break;}}
    dock.setAttribute('data-theme',dark?'dark':'light');
    root.classList.toggle('dock-scrolled',window.scrollY>40);
    render();
  }
  function requestTick(){if(!ticking){ticking=true;requestAnimationFrame(onScroll);}}
  window.addEventListener('scroll',requestTick,{passive:true});
  window.addEventListener('resize',requestTick);

  /* ---------- form fields and on-screen keyboard ---------- */
  var FIELD='input,select,textarea';
  doc.addEventListener('focusin',function(e){
    if(wrap.contains(e.target))return;
    var f=!!(e.target.matches&&e.target.matches(FIELD));
    if(f!==st.fieldFocus){st.fieldFocus=f;render();}
  });
  doc.addEventListener('focusout',function(){
    setTimeout(function(){
      var a=doc.activeElement,f=!!(a&&a.matches&&a.matches(FIELD)&&!wrap.contains(a));
      if(f!==st.fieldFocus){st.fieldFocus=f;render();}
    },0);
  });
  if(window.visualViewport){
    var vv=window.visualViewport;
    vv.addEventListener('resize',function(){
      var kb=vv.scale<=1.01&&(window.innerHeight-vv.height)>150;
      if(kb!==st.keyboard){st.keyboard=kb;render();}
    });
  }
  if(mqSmall.addEventListener)mqSmall.addEventListener('change',render);

  /* ---------- menu ---------- */
  function inertTargets(){return [].slice.call(doc.querySelectorAll('body>header,body>main,body>footer,body>.skip-link'));}
  function focusables(){return [].slice.call(menu.querySelectorAll('a[href]')).concat(btn);}
  function openMenu(){
    if(st.open)return;st.open=true;
    root.style.setProperty('--dock-sbw',(window.innerWidth-root.clientWidth)+'px');
    root.classList.add('dock-lock','dock-open');
    inertTargets().forEach(function(el){el.inert=true;el.setAttribute('inert','');});
    btn.setAttribute('aria-expanded','true');btn.setAttribute('aria-label','Close menu');
    render();
    var first=menu.querySelector('a[href]');if(first)first.focus({preventScroll:true});
  }
  function closeMenu(returnFocus){
    if(!st.open)return;st.open=false;
    root.classList.remove('dock-lock','dock-open');root.style.removeProperty('--dock-sbw');
    inertTargets().forEach(function(el){el.inert=false;el.removeAttribute('inert');});
    btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-label','Open menu');
    render();
    if(returnFocus)btn.focus({preventScroll:true});
  }
  btn.addEventListener('click',function(){if(st.open)closeMenu(true);else openMenu();});
  overlay.addEventListener('click',function(){closeMenu(true);});
  menu.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(a)closeMenu(false);});
  doc.addEventListener('keydown',function(e){
    if(!st.open)return;
    if(e.key==='Escape'){e.preventDefault();closeMenu(true);return;}
    if(e.key!=='Tab')return;
    var list=focusables(),i=list.indexOf(doc.activeElement);
    e.preventDefault();
    var n=e.shiftKey?(i<=0?list.length-1:i-1):(i<0||i>=list.length-1?0:i+1);
    list[n].focus();
  });

  onScroll();
})();
