
(function () {
  const overlay = document.getElementById('hx-overlay');
  const drawer  = document.getElementById('hx-drawer');
  const openBtns = document.querySelectorAll('#open-drawer-btn, #hero-recruiter-btn, #card-recruiter-btn');
  const closeBtn  = document.getElementById('close-drawer-btn');

  let previouslyFocused=null;
  function openDrawer(event) {
    previouslyFocused=event?.currentTarget || document.activeElement;
    overlay.inert=false;
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    openBtns.forEach(b => b.setAttribute('aria-expanded', 'true'));
    closeBtn.focus();
  }
  function closeDrawer() {
    if(!overlay.classList.contains('open'))return;
    overlay.classList.remove('open');
    overlay.inert=true;
    document.body.style.overflow = '';
    openBtns.forEach(b => b.setAttribute('aria-expanded', 'false'));
    if(previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected)previouslyFocused.focus();
    previouslyFocused=null;
  }

  openBtns.forEach(btn => btn.addEventListener('click', openDrawer));
  closeBtn.addEventListener('click', closeDrawer);
  drawer.querySelector('.preview-hiring-link').addEventListener('click',()=>{ closeDrawer(); window.scrollTo(0,0); });
  overlay.addEventListener('click', e => { if (e.target === overlay) closeDrawer(); });
  document.addEventListener('keydown', e => {
    if(!overlay.classList.contains('open'))return;
    if(e.key==='Escape'){e.preventDefault();closeDrawer();return;}
    if(e.key!=='Tab')return;
    const f=[...drawer.querySelectorAll('a[href],button:not([disabled])')].filter(n=>n.getClientRects().length);
    if(!f.length)return;
    if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus();}
    else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus();}
  });
}());



(function(){
const copy={
hiring:['Enterprise SaaS, Fintech & AI. Remote from India (IST) · Open to Dubai relocation from April 2027.','Principal Product Designer and design leader','I design complex workflows for fintech, B2B SaaS, and AI products.','Download CV','/cv.pdf','Book 20-min intro call','https://calendly.com/raghvendradesign2012/20-min-intro-call'],
build:['Elevate Thrive, for founders and product teams','Design and prototype the workflows your product depends on.','I work with product teams on B2B onboarding, complex workflows and design systems. Start with one flow and use a prototype to decide what’s worth building.','Discuss your project','#contact','See product examples','#ai-work'],
teaching:['Visiting design educator, DTU, NIFT and NID','Learn design by making, testing and defending decisions.','I teach UX, interaction design and applied AI through studio briefs, prototypes and critique, from university modules to workshops for product teams.','Explore workshops','/learning/','See teaching experience','#teaching']
};
const buttons=[...document.querySelectorAll('[data-preview-path]')], hero=document.querySelector('.hx-hero');
const title=document.getElementById('hero-title'), loc=hero.querySelector('.hx-hero-eyebrow .hx-location'), lede=hero.querySelector('.hx-lede'), actions=hero.querySelectorAll('.hx-actions a');
const routeKeys={ 'portfolio-hiring':'hiring','portfolio-build':'build','portfolio-teaching':'teaching','work':'hiring','case-notes':'hiring','case-nye-money':'hiring','case-sagacito':'hiring','case-shuttl':'hiring','about':'hiring','how-i-lead':'hiring','contact':'build','ai-work':'build','offer':'build','teaching':'teaching','practice-strip':'teaching' };
function set(path,write){
if(!Object.hasOwn(copy,path))return;
const [label,heading,detail,first,firstURL,second,secondURL]=copy[path];
const changed=document.body.dataset.previewView!==path;
document.body.dataset.previewView=path;
loc.textContent=label;
 if(path==='hiring'){
   const line=document.createElement('span');line.className='taste-role-line';line.textContent='Principal Product Designer';
   const sub=document.createElement('span');sub.className='taste-role-sub';sub.textContent='and design leader';
   title.replaceChildren(line,sub);
 }else{title.textContent=heading;}
 lede.textContent=detail;
actions[0].textContent=first;actions[0].setAttribute('href',firstURL);actions[1].textContent=second;actions[1].setAttribute('href',secondURL);
if(secondURL.startsWith('http')){actions[1].setAttribute('target','_blank');actions[1].setAttribute('rel','noopener noreferrer');}
else{actions[1].removeAttribute('target');actions[1].removeAttribute('rel');}
buttons.forEach(btn=>{const selected=btn.dataset.previewPath===path;btn.className=selected?'btn-cobalt':'btn-outline';btn.setAttribute('aria-pressed',String(selected));btn.setAttribute('aria-selected',String(selected));});
const modeSub=document.getElementById('bs-mode-sub');
const modeCopy={hiring:'Case studies, CV and recruiter briefing',build:'Audits, prototypes and redesigns',teaching:'Workshops and design modules'};
if(modeSub)modeSub.textContent=modeCopy[path];
const track=document.querySelector('.bs-mode-track');
if(track)track.style.setProperty('--bs-mode-index', path==='build'?'1':path==='teaching'?'2':'0');
if(changed){const status=hero.querySelector('.path-announcement');const pathTitle=document.querySelector('[data-preview-path="'+path+'"] .path-title');if(status&&pathTitle)status.textContent=pathTitle.textContent+' selected. '+heading;}
if(write&&location.hash!=='#portfolio-'+path)history.pushState(null,'','#portfolio-'+path);
if(changed&&write&&window.matchMedia('(max-width: 860px)').matches){
  const header=hero.querySelector('.taste-opening')||hero;
  const top=header.getBoundingClientRect().top;
  if(top<72||top>window.innerHeight*0.45){
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    header.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
  }
}
}
function restore(){const path=routeKeys[location.hash.slice(1)];if(path){set(path,false);const id=location.hash.slice(1);if(id.startsWith('case-'))requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'}));}else if(!location.hash)set('hiring',false);}
buttons.forEach((btn,i)=>{
btn.addEventListener('click',()=>set(btn.dataset.previewPath,true));
btn.addEventListener('keydown',e=>{
  const move={ArrowRight:(i+1)%buttons.length,ArrowLeft:(i+buttons.length-1)%buttons.length,Home:0,End:buttons.length-1};
  if(!Object.hasOwn(move,e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  buttons[move[e.key]].focus();
  set(buttons[move[e.key]].dataset.previewPath,true);
});
});
window.addEventListener('popstate',restore);
window.addEventListener('hashchange',restore);
restore();
})();



(() => {
 const story=document.querySelector('.nye-story'), diagram=story.querySelector('.nye-figure');
 const steps=[...story.querySelectorAll('.nye-step')], contact=document.querySelector('.nye-contact');
 const screen=matchMedia('(min-width: 880px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)');
 const toggle=document.getElementById('motion-toggle');
 // Retain the existing accessible footer toggle if a preview has no site-wide script.
 toggle?.addEventListener('click',() => {
     toggle.setAttribute('aria-pressed',String(toggle.getAttribute('aria-pressed')!=='true'));
 });
 let pending=false;
 function draw(){
   pending=false;
   if(!screen.matches || toggle?.getAttribute('aria-pressed')==='true' || !story.getClientRects().length)return;
   const target=innerHeight*.53;
   const stage=steps.reduce((pick,step,i)=> step.getBoundingClientRect().top<=target?i+1:pick,1);
   diagram.dataset.stage=stage;
 }
 function queue(){if(!pending){pending=true;requestAnimationFrame(draw)}}
 story.setAttribute('data-ready','');
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
 screen.addEventListener('change',queue);
 if(toggle) new MutationObserver(queue).observe(toggle,{attributes:true,attributeFilter:['aria-pressed']});
 new MutationObserver(queue).observe(document.body,{attributes:true,attributeFilter:['data-preview-view']});
 if('IntersectionObserver' in window){
   const reveal=new IntersectionObserver(([entry])=>{if(entry.isIntersecting && screen.matches && toggle?.getAttribute('aria-pressed')!=='true'){contact.dataset.entered='';reveal.disconnect()}},{threshold:.25});
   reveal.observe(contact);
 }
 queue();
})();
