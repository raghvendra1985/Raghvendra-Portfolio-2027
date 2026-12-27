/* Preview-only typeface switcher. Sets html[data-type], persists in localStorage, honors ?type=. */
(function(){
  var KEY='et-type-preview';
  var OK=/^(current|a|b|c)$/;
  var OPTIONS=[
    {id:'current', short:'Now', title:'Current: Instrument Serif + Inter Tight + Syncopate'},
    {id:'a', short:'A', title:'A (recommended): Space Grotesk + Inter'},
    {id:'b', short:'B', title:'B: Source Serif 4 + Inter'},
    {id:'c', short:'C', title:'C: Manrope + Atkinson Hyperlegible'}
  ];
  function read(){
    try{
      var q=new URLSearchParams(location.search).get('type');
      if(q&&OK.test(q)) return q;
      var s=null; try{s=localStorage.getItem(KEY)}catch(e){}
      if(s&&OK.test(s)) return s;
    }catch(e){}
    return 'a';
  }
  function apply(t, persist){
    if(!OK.test(t)) t='a';
    document.documentElement.setAttribute('data-type', t);
    if(persist!==false){
      try{localStorage.setItem(KEY,t)}catch(e){}
    }
    document.querySelectorAll('[data-type-set]').forEach(function(btn){
      btn.setAttribute('aria-pressed', btn.getAttribute('data-type-set')===t?'true':'false');
    });
  }
  function mount(){
    if(document.querySelector('.type-switcher')) return;
    var el=document.createElement('div');
    el.className='type-switcher';
    el.setAttribute('role','group');
    el.setAttribute('aria-label','Typeface preview');
    el.innerHTML='<p class="type-switcher-kicker">Type preview</p><div class="type-switcher-row"></div>';
    var row=el.querySelector('.type-switcher-row');
    OPTIONS.forEach(function(o){
      var b=document.createElement('button');
      b.type='button';
      b.setAttribute('data-type-set', o.id);
      b.title=o.title;
      b.setAttribute('aria-label', o.title);
      b.textContent=o.short;
      b.addEventListener('click', function(){ apply(o.id, true); });
      row.appendChild(b);
    });
    document.body.appendChild(el);
    apply(read(), false);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
