/* Compatibility shim: stale HTML still requesting audit-v5.js loads the v6 runtime. */
(function () {
  if (document.querySelector('script[src*="/audit-v6.js"]')) return;
  var script = document.createElement('script');
  script.src = '/audit-v6.js?v=audit-v6';
  script.defer = true;
  document.head.appendChild(script);
})();
