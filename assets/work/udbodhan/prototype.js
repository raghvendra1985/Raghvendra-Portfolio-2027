/* Loads a Figma prototype only after Play is chosen. No request before that click. */
(function () {
  var stages = document.querySelectorAll(".udb-stage");
  Array.prototype.forEach.call(stages, function (stage) {
    var button = stage.querySelector(".udb-play");
    if (!button) return;
    button.addEventListener("click", function () {
      var src = stage.getAttribute("data-embed-src");
      if (!src) return;
      var frame = document.createElement("iframe");
      frame.className = "udb-iframe";
      frame.src = src;
      frame.title = stage.getAttribute("data-embed-title") || "Udbodhan prototype";
      frame.setAttribute("allowfullscreen", "");
      frame.loading = "lazy";
      frame.allow = "fullscreen; clipboard-write";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.tabIndex = 0;
      stage.replaceChildren(frame);
      frame.focus();
    });
  });
})();
