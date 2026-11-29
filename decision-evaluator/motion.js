/* Editorial motion for index + heuristic sheet. Vanilla, no libraries, native scroll only.
   - [data-lines]: line-by-line reveal (words grouped by measured line, 90 ms stagger), once, then original markup restored.
   - [data-grow] fallback: scroll progress var --p where CSS scroll-driven animations are unsupported.
   - .marquee-toggle: pause/play for the marquee band (WCAG 2.2.2).
   Does nothing under prefers-reduced-motion: all content is plain, visible HTML. */
(function(){
  'use strict';
  var d=document,root=d.documentElement;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* marquee pause control (works with or without reduced motion; hidden by CSS when static) */
  [].forEach.call(d.querySelectorAll('.marquee-toggle'),function(b){
    b.addEventListener('click',function(){
      var band=b.closest('.marquee-band'),paused=band.classList.toggle('is-paused');
      b.setAttribute('aria-pressed',String(paused));b.querySelector('span').textContent=paused?'Play':'Pause';
    });
  });

  if(reduce||!('IntersectionObserver' in window))return;

  /* ---------- line reveal ---------- */
  function wrapWords(el){
    var walker=d.createTreeWalker(el,NodeFilter.SHOW_TEXT,null),nodes=[],n;
    while((n=walker.nextNode()))nodes.push(n);
    nodes.forEach(function(t){
      var parts=t.nodeValue.split(/(\s+)/);if(parts.length===1&&!parts[0])return;
      var frag=d.createDocumentFragment();
      parts.forEach(function(p){
        if(!p)return;
        if(/^\s+$/.test(p)){frag.appendChild(d.createTextNode(p));return;}
        var w=d.createElement('span');w.className='lw';var i=d.createElement('span');i.className='lwi';i.textContent=p;w.appendChild(i);frag.appendChild(w);
      });
      t.parentNode.replaceChild(frag,t);
    });
  }
  function measure(el){
    var ws=el.querySelectorAll('.lw'),line=-1,lastTop=null;
    for(var k=0;k<ws.length;k++){var top=Math.round(ws[k].getBoundingClientRect().top);
      if(lastTop===null||Math.abs(top-lastTop)>4){line++;lastTop=top;}
      ws[k].firstChild.style.setProperty('--l',line);}
    el._lines=line+1;
  }
  var heads=[].slice.call(d.querySelectorAll('[data-lines]')),ready=[];
  try{
    heads.forEach(function(el){el._orig=el.innerHTML;wrapWords(el);measure(el);el.classList.add('lines-ready');ready.push(el);});
    root.classList.add('motion-on');
  }catch(err){heads.forEach(function(el){if(el._orig!=null){el.innerHTML=el._orig;el.classList.remove('lines-ready');}});return;}
  function done(el){if(el._done)return;el._done=true;el.innerHTML=el._orig;el.classList.remove('lines-ready','is-in');}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting)return;var el=e.target;io.unobserve(el);el.classList.add('is-in');
    setTimeout(function(){done(el);},800+90*el._lines+150);
  });},{rootMargin:'0px 0px -6% 0px',threshold:0});
  ready.forEach(function(el){io.observe(el);});
  var rt=0;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){ready.forEach(function(el){if(!el._done&&!el.classList.contains('is-in'))measure(el);});},150);});
  window.addEventListener('beforeprint',function(){ready.forEach(done);});
  /* safety: a hash jump (e.g. #pilot) past headings still reveals them when scrolled back; nothing stays hidden after 8 s */
  setTimeout(function(){ready.forEach(function(el){var r=el.getBoundingClientRect();if(r.bottom<0)done(el);});},8000);

  /* ---------- scroll-driven fallback (Safari/Firefox without animation-timeline) ---------- */
  var sda=window.CSS&&CSS.supports&&CSS.supports('animation-timeline: scroll()');
  if(!sda){
    root.classList.add('no-sda');
    var grow=[].slice.call(d.querySelectorAll('[data-grow],[data-drift],[data-zoom]')),tick=false;
    function upd(){tick=false;var vh=window.innerHeight;
      grow.forEach(function(el){var r=el.getBoundingClientRect(),p;
        if(el.hasAttribute('data-grow'))p=Math.min(1,Math.max(0,window.scrollY/(vh*.6)));
        else p=Math.min(1,Math.max(0,(vh-r.top)/(vh+r.height)));
        el.style.setProperty('--p',p.toFixed(3));});}
    window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(upd);}},{passive:true});
    window.addEventListener('resize',upd);upd();
  }
})();
