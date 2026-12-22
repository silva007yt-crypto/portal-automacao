(function () {
  "use strict";

  function createViewer() {
    var existing = document.getElementById("sapger-avatar-dialog");
    if (existing) return existing;

    var dialog = document.createElement("dialog");
    dialog.id = "sapger-avatar-dialog";
    dialog.className = "sapger-avatar-dialog";
    dialog.setAttribute("aria-labelledby", "sapger-avatar-dialog-title");
    dialog.innerHTML =
      '<div class="sapger-avatar-dialog-head">' +
        '<div>' +
          '<span class="sapger-avatar-dialog-eyebrow">Perfil</span>' +
          '<strong id="sapger-avatar-dialog-title">Foto do usuário</strong>' +
        '</div>' +
        '<button type="button" class="sapger-avatar-dialog-close" aria-label="Fechar foto">' +
          '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>' +
        '</button>' +
      '</div>' +
      '<div class="sapger-avatar-dialog-body">' +
        '<img alt="" loading="eager">' +
      '</div>';

    dialog.querySelector(".sapger-avatar-dialog-close").addEventListener("click", function () {
      dialog.close();
    });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    document.body.appendChild(dialog);
    return dialog;
  }

  document.addEventListener("click", function (event) {
    var trigger = event.target.closest("[data-avatar-view]");
    if (!trigger) return;

    var source = trigger.getAttribute("data-avatar-view");
    var thumbnail = trigger.querySelector("img");
    if (!source || !thumbnail) return;

    event.preventDefault();
    var dialog = createViewer();
    var image = dialog.querySelector(".sapger-avatar-dialog-body img");
    var title = dialog.querySelector("#sapger-avatar-dialog-title");
    title.textContent = thumbnail.alt || "Foto do usuário";
    image.alt = thumbnail.alt || "Foto ampliada do usuário";
    image.src = source;

    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  });
})();
