(() => {
  const footer = document.getElementById('portfolio-footer');
  if (!footer || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(([entry]) => {
    document.documentElement.classList.toggle('portfolio-footer-in-view', entry.isIntersecting);
  });
  observer.observe(footer);
})();
