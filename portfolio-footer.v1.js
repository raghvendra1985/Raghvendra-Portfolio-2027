(() => {
  const footer = document.getElementById('portfolio-footer');
  if (!footer) return;
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      document.documentElement.classList.toggle('portfolio-footer-in-view', entry.isIntersecting);
    });
    observer.observe(footer);
  }

  const copy = footer.querySelector('[data-copy-email]');
  if (copy) {
    copy.addEventListener('click', async () => {
      const email = copy.getAttribute('data-copy-email') || copy.textContent.trim();
      try {
        await navigator.clipboard.writeText(email);
      } catch (error) {
        const field = document.createElement('textarea');
        field.value = email;
        document.body.appendChild(field);
        field.select();
        document.execCommand('copy');
        field.remove();
      }
      copy.dataset.copied = 'true';
      copy.textContent = 'Copied';
      window.setTimeout(() => {
        copy.dataset.copied = 'false';
        copy.textContent = email;
      }, 1600);
    });
  }

  const clock = footer.querySelector('[data-ist-clock]');
  if (clock) {
    const paint = () => {
      clock.textContent = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date()) + ' IST';
    };
    paint();
    window.setInterval(paint, 30000);
  }
})();
