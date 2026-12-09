/* Loads a prototype only after Play is chosen. No request before that click. */
(function () {
  document.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest(".obz-play") : null;
    if (!button) return;
    var stage = button.closest(".obz-stage");
    if (!stage || stage.querySelector("iframe")) return;
    var src = stage.getAttribute("data-embed-src");
    if (!src) return;
    var poster = stage.innerHTML;
    var frame = document.createElement("iframe");
    frame.className = "obz-iframe";
    frame.title = stage.getAttribute("data-embed-title") || "Obzrv prototype";
    frame.setAttribute("allowfullscreen", "");
    frame.loading = "lazy";
    frame.allow = "fullscreen; clipboard-write";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.tabIndex = 0;
    var timer = window.setTimeout(function () {
      stage.innerHTML = poster;
    }, 8000);
    frame.addEventListener("load", function () {
      window.clearTimeout(timer);
    });
    frame.src = src;
    stage.replaceChildren(frame);
    frame.focus();
  });
})();
