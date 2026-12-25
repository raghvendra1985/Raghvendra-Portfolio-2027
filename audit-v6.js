/* Compatibility shim: stale HTML still requesting audit-v6.js loads the v7 runtime. */
(function () {
  if (document.querySelector('script[src*="/audit-v7.js"]')) return;
  var script = document.createElement('script');
  script.src = '/audit-v7.js?v=audit-v7';
  script.defer = true;
  document.head.appendChild(script);
})();
