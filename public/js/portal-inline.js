
    (function () {
      var MAX_SHORTCUTS = 5;
      var CSRF = "";
      var savedShortcuts = window.__PORTAL_SHORTCUTS__ || null;
      var grid = document.getElementById("quickGrid");
      var dialog = document.getElementById("shortcutDialog");
      var form = document.getElementById("shortcutForm");
      var options = document.getElementById("shortcutOptions");
      var limit = document.getElementById("shortcutLimit");
      var toast = document.getElementById("portalToast");

      var applications = Array.prototype.map.call(
        document.querySelectorAll(".application-card[data-app-id]"),
        function (card) {
          return {
            id: card.getAttribute("data-app-id"),
            href: card.getAttribute("href"),
            title: card.querySelector("h3").textContent.trim(),
            icon: card.querySelector(".app-icon").innerHTML
          };
        }
      );

      MAX_SHORTCUTS = Math.min(MAX_SHORTCUTS, applications.length);
      var knownIds = applications.map(function (app) { return app.id; });
      var selected = Array.isArray(savedShortcuts)
        ? savedShortcuts.filter(function (id) { return knownIds.indexOf(id) !== -1; }).slice(0, MAX_SHORTCUTS)
        : knownIds.slice(0, MAX_SHORTCUTS);

      function renderQuickLinks() {
        grid.innerHTML = "";
        var chosen = applications.filter(function (app) { return selected.indexOf(app.id) !== -1; });
        if (!chosen.length) {
          var empty = document.createElement("div");
          empty.className = "quick-empty";
          empty.textContent = "Você ainda não escolheu atalhos. Use Personalizar para montar esta área.";
          grid.appendChild(empty);
          return;
        }
        chosen.forEach(function (app) {
          var link = document.createElement("a");
          link.className = "quick-link";
          link.href = app.href;
          link.setAttribute("data-app-id", app.id);
          var icon = document.createElement("span");
          icon.innerHTML = app.icon;
          var title = document.createElement("strong");
          title.textContent = app.title;
          link.appendChild(icon);
          link.appendChild(title);
          grid.appendChild(link);
        });
      }

      function refreshLimit() {
        var checked = options.querySelectorAll('input[type="checkbox"]:checked').length;
        limit.textContent = checked + " de " + MAX_SHORTCUTS + " selecionadas";
        Array.prototype.forEach.call(options.querySelectorAll('input[type="checkbox"]'), function (input) {
          input.disabled = checked >= MAX_SHORTCUTS && !input.checked;
        });
      }

      function renderOptions() {
        options.innerHTML = "";
        applications.forEach(function (app) {
          var label = document.createElement("label");
          label.className = "shortcut-option";
          var icon = document.createElement("span");
          icon.className = "shortcut-option-icon";
          icon.innerHTML = app.icon;
          var title = document.createElement("strong");
          title.textContent = app.title;
          var input = document.createElement("input");
          input.type = "checkbox";
          input.value = app.id;
          input.checked = selected.indexOf(app.id) !== -1;
          input.addEventListener("change", refreshLimit);
          label.appendChild(icon);
          label.appendChild(title);
          label.appendChild(input);
          options.appendChild(label);
        });
        refreshLimit();
      }

      function openDialog() {
        renderOptions();
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }

      function closeDialog() {
        if (typeof dialog.close === "function") dialog.close();
        else dialog.removeAttribute("open");
      }

      function showToast(message) {
        toast.textContent = message;
        toast.hidden = false;
        window.clearTimeout(showToast.timer);
        showToast.timer = window.setTimeout(function () { toast.hidden = true; }, 3600);
      }

      document.getElementById("openShortcutDialog").addEventListener("click", openDialog);
      document.getElementById("closeShortcutDialog").addEventListener("click", closeDialog);
      document.getElementById("cancelShortcutDialog").addEventListener("click", closeDialog);
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) closeDialog();
      });

      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var next = Array.prototype.map.call(
          options.querySelectorAll('input[type="checkbox"]:checked'),
          function (input) { return input.value; }
        ).slice(0, MAX_SHORTCUTS);

        fetch("/api/auth/preferences/shortcuts", {
          method: "PUT",
          credentials: "same-origin",
          headers: {
            "Accept": "application/json",
            "Content-Type": "application/json",
            "X-CSRF-Token": CSRF
          },
          body: JSON.stringify({ shortcuts: next })
        }).then(function (response) {
          if (!response.ok) throw new Error("Não foi possível salvar os atalhos.");
          return response.json();
        }).then(function (data) {
          selected = Array.isArray(data.shortcuts) ? data.shortcuts : next;
          renderQuickLinks();
          closeDialog();
          showToast("Seus atalhos foram atualizados.");
        }).catch(function (error) {
          limit.textContent = error.message;
        });
      });

      renderQuickLinks();

      if (new URLSearchParams(window.location.search).get("aviso") === "sap-manutencao") {
        showToast("O Gerador de Materiais SAP está em manutenção e disponível apenas para administradores.");
        window.history.replaceState(null, "", "/#aplicacoes");
      }

      if (new URLSearchParams(window.location.search).get("retorno") === "aplicacoes") {
        window.addEventListener("load", function () {
          window.setTimeout(function () {
            var catalogue = document.getElementById("aplicacoes");
            if (catalogue) catalogue.scrollIntoView({ behavior: "auto", block: "center" });
            window.history.replaceState(null, "", "/#aplicacoes");
          }, 0);
        });
      }
    })();
  
