document.querySelectorAll('.demo-form button[type=submit]').forEach(button=>button.disabled=false);
document.querySelectorAll('[data-library]').forEach(library=>{
  const subject=library.querySelector('[data-subject-filter]'),access=library.querySelector('[data-access-filter]');
  const search=library.querySelector('[data-search]'),filter=library.querySelector('[data-filter]'),items=[...library.querySelectorAll('[data-item]')];
  function update(){
    let count=0;
    items.forEach(item=>{
      const audience=filter.value==='all'||item.dataset.topic==='both'||item.dataset.topic===filter.value;
      item.hidden=!(audience&&(!subject||subject.value==='all'||item.dataset.subject===subject.value)&&(!access||access.value==='all'||item.dataset.access===access.value)&&item.textContent.toLowerCase().includes(search.value.trim().toLowerCase()));
      if(!item.hidden)count++;
    });
    library.querySelector('[data-count]').textContent=count+' result'+(count===1?'':'s');
  }
  search?.addEventListener('input',update);
  function syncInterest(value){
    const select=document.getElementById('nl-interest');
    if(select) select.value=value;
    document.querySelectorAll('#newsletter-form input[type="radio"]').forEach(radio=>{
      radio.checked=radio.value===value;
    });
  }
  filter?.addEventListener('change',()=>{
    document.querySelectorAll('[data-path]').forEach(button=>{
      button.setAttribute('aria-pressed', button.dataset.path===filter.value ? 'true' : 'false');
    });
    syncInterest(filter.value==='business'?'Business':filter.value==='practice'?'Practice':'Both');
    update();
  });
  document.querySelectorAll('[data-path]').forEach(button=>{
    button.addEventListener('click',()=>{
      if(!filter) return;
      const next=button.getAttribute('aria-pressed')==='true'?'all':button.dataset.path;
      filter.value=next;
      filter.dispatchEvent(new Event('change'));
    });
  });
  subject?.addEventListener('change',update);
  access?.addEventListener('change',update);
  update();
});

const nlForm = document.getElementById('newsletter-form');
if (nlForm) {
  nlForm.addEventListener('submit', function(e) {
    e.preventDefault();
    if (!nlForm.reportValidity()) return;
    const email = document.getElementById('nl-email')?.value;
    const name = document.getElementById('nl-name')?.value || '';
    const interest = document.getElementById('nl-interest')?.value || 'Both';
    const status = document.getElementById('nl-status');
    const btn = document.getElementById('nl-submit-btn');

    if (btn) btn.disabled = true;
    if (status) status.textContent = 'Subscribing you to Practical Progress via Beehiiv...';

    let attrData = {};
    try { attrData = JSON.parse(sessionStorage.getItem('ht_attribution') || '{}'); } catch(err) {}

    const analytics = {
      form: 'newsletter_page',
      interest: interest,
      source: attrData.source || 'direct',
      campaign: attrData.campaign || 'organic'
    };
    fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        name: name,
        email: email,
        interest: interest,
        source: analytics.source
      })
    }).then(response => response.json().catch(() => ({})).then(result => ({ response, result })))
      .then(({ response, result }) => {
        const succeeded = response.ok && result.ok !== false && result.subscribed !== false;
        if (!succeeded) {
          if (status) status.textContent = 'Could not subscribe just now. Try again in a moment.';
          if (btn) btn.disabled = false;
          return;
        }
        if (window.etTrack) window.etTrack('newsletter_signup', analytics);
        else {
          if (window.va) window.va('event', { name: 'newsletter_signup', data: analytics });
          if (window.posthog && typeof window.posthog.capture === 'function') window.posthog.capture('newsletter_signup', analytics);
        }
        fetch('/api/enquiry', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            name: name || email.split('@')[0],
            email: email,
            interest: 'Workflow Automation',
            challenge: 'Newsletter Subscription (Beehiiv): ' + interest + ' track. Referrer: ' + analytics.source,
            consent: { reply: true, updates: true, whatsapp: false }
          })
        }).catch(() => {});
        if (status) {
          status.innerHTML = '🎉 <strong>You’re subscribed!</strong> Welcome to Practical Progress. Check your inbox to confirm your welcome edition.';
          status.style.color = '#0022cb';
        }
        if (btn) btn.disabled = false;
        nlForm.reset();
      })
      .catch(() => {
        if (status) status.textContent = 'Could not subscribe just now. Try again in a moment.';
        if (btn) btn.disabled = false;
      });
  });
}