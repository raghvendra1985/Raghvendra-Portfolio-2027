/* Decision Evaluator: motion on the results only.
   When a run completes (the score panel goes from hidden to shown) and the panel is on screen:
   400 ms clip reveal of the panel, one count-up of the score figure, driver bars grow with scaleX.
   Never runs while a text/number field is focused or a pointer drag is in progress; later edits update instantly.
   Instant (no motion) under prefers-reduced-motion. Screen readers get the final score once from the
   existing #result-announcement live region and the ring's aria-label; this script never touches either. */
(function(){
  'use strict';
  var story=document.getElementById('score-story'),fig=document.getElementById('score-figure'),ring=document.getElementById('score-ring');
  if(!story||!fig||!ring||!('IntersectionObserver' in window)||!('MutationObserver' in window))return;
  var mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  var pending=!story.hidden,dragging=false,raf=0,last=null,endT=0,target=0;
  function typing(){var a=document.activeElement;return !!(a&&a.matches&&a.matches('textarea,input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color]),[contenteditable="true"]'));}
  document.addEventListener('pointerdown',function(){dragging=true;},true);
  ['pointerup','pointercancel','dragend'].forEach(function(t){document.addEventListener(t,function(){dragging=false;},true);});
  function stop(){if(raf&&fig.textContent===last)fig.textContent=String(target);cancelAnimationFrame(raf);raf=0;clearTimeout(endT);story.classList.remove('et-play');ring.style.removeProperty('--score-anim');}
  function play(){
    pending=false;
    if(mq.matches||typing()||dragging)return;
    target=parseInt(fig.textContent,10);if(isNaN(target))return;
    stop();story.classList.add('et-play');
    var t0=performance.now(),dur=700;
    (function step(t){var k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3),v=Math.round(target*e);
      last=String(v);fig.textContent=last;ring.style.setProperty('--score-anim',(target*e)+'%');
      if(k<1)raf=requestAnimationFrame(step);else{raf=0;ring.style.removeProperty('--score-anim');}
    })(t0);
    endT=setTimeout(function(){story.classList.remove('et-play');},1000);
  }
  /* any re-render (typing, rating change) while animating: jump to the final state */
  new MutationObserver(function(){if(raf&&fig.textContent!==last){last=null;stop();}}).observe(fig,{childList:true,characterData:true,subtree:true});
  var onScreen=false;
  new IntersectionObserver(function(es){onScreen=es[es.length-1].isIntersecting;if(onScreen&&pending&&!story.hidden)play();},{threshold:.35}).observe(story);
  new MutationObserver(function(){
    if(story.hidden){pending=false;stop();return;}
    pending=true;
    if(typing()||dragging){pending=false;return;}           /* result appeared because of typing/dragging: show instantly */
    requestAnimationFrame(function(){if(onScreen&&pending)play();});
  }).observe(story,{attributes:true,attributeFilter:['hidden']});
})();
