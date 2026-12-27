/* Compatibility shim: stale HTML still requesting audit-v7.js loads the v8 runtime. */
(function () {
  if (document.querySelector('script[src*="/audit-v8.js"]')) return;
  var script = document.createElement('script');
  script.src = '/audit-v8.js?v=audit-v10';
  script.defer = true;
  document.head.appendChild(script);
})();
