/* =====================================================================
 * app-bridge.js — Redireciona a persistencia do rev-04.html para a API
 * do servidor SEM alterar o HTML original.
 *
 * Estrategia:
 *   1. Antes do script principal do rev-04.html rodar, este script
 *      pre-carrega os produtos personalizados via XHR sincrono e os
 *      guarda em um cache em memoria.
 *   2. Intercepta localStorage.getItem/setItem/removeItem apenas para a
 *      chave "toledo.sap.produtos-personalizados.v1", devolvendo o cache
 *      e/ou postando para /api/produtos.
 *   3. Carrega unidades administraveis (/api/unidades) e mescla em
 *      UNIDADES_POR_FAMILIA depois que o app estiver pronto.
 *   4. Se o usuario nao for admin, aplica classe .role-user no <body>
 *      para ocultar botoes de administracao.
 * ===================================================================== */
(function () {
  "use strict";

  var CONFIG = window.__SAPGER_CONFIG__ || { user: { role: "user" }, csrf: "", apiBase: "/api" };
  var API = CONFIG.apiBase || "/api";
  var STORAGE_KEY = "toledo.sap.produtos-personalizados.v1";

  // 1. Cache Firestore carregado antes de iniciar o Gerador SAP.
  // Sem XHR sincrono: Firebase Hosting nao expoe a antiga API Python.
  var cachePacote = { schema: "toledo.sap.regras", schemaVersion: 1, produtos: [] };
  try {
    var local = window.localStorage.getItem(STORAGE_KEY);
    var parsed = JSON.parse(local || '{}');
    if (parsed.schema === 'toledo.sap.regras' && Array.isArray(parsed.produtos)) cachePacote = parsed;
  } catch (_) { /* sem produtos extras */ }

  // ------------------------------------------------------------------
  // 2. Intercepta o localStorage apenas para a chave dos produtos.
  //    Assim, `salvarProdutosNoNavegador()` e `carregarProdutosDoNavegador()`
  //    do rev-04.html funcionam sem qualquer alteracao.
  // ------------------------------------------------------------------
  var _origGet = Storage.prototype.getItem;
  var _origSet = Storage.prototype.setItem;
  var _origDel = Storage.prototype.removeItem;

  Storage.prototype.getItem = function (chave) {
    if (this === window.localStorage && chave === STORAGE_KEY) {
      return JSON.stringify(cachePacote);
    }
    return _origGet.call(this, chave);
  };

  Storage.prototype.setItem = function (chave, valor) {
    if (this === window.localStorage && chave === STORAGE_KEY) {
      // Atualiza cache local e envia diff ao backend
      try {
        var pacote = JSON.parse(valor);
        if (pacote && pacote.schema === "toledo.sap.regras" && Array.isArray(pacote.produtos)) {
          persistirNoBackend(pacote);
        }
      } catch (e) {
        console.error("[bridge] payload invalido para persistir", e);
      }
      return;
    }
    return _origSet.call(this, chave, valor);
  };

  Storage.prototype.removeItem = function (chave) {
    if (this === window.localStorage && chave === STORAGE_KEY) {
      cachePacote = { schema: "toledo.sap.regras", schemaVersion: 1, produtos: [] };
      // Nao apaga no backend por essa via (perigoso). Use o admin/usuarios.
      return;
    }
    return _origDel.call(this, chave);
  };

  // ------------------------------------------------------------------
  // 3. Persiste diferencas no backend (create/update/delete por id).
  //    O usuario "user" nao tem permissao — mostra toast e mantem cache.
  // ------------------------------------------------------------------
  function persistirNoBackend(novoPacote) {
    if (CONFIG.user.role !== "admin") {
      cachePacote = novoPacote; // mantem em memoria mas nao envia
      showToast(
        "warn",
        "Somente admin",
        "Apenas administradores podem salvar produtos no servidor. Suas mudancas nao foram persistidas."
      );
      return;
    }

    var atuais = {};
    (cachePacote.produtos || []).forEach(function (p) { atuais[p.id] = p; });
    var novos = {};
    (novoPacote.produtos || []).forEach(function (p) { novos[p.id] = p; });

    var promises = [];

    // create / update
    Object.keys(novos).forEach(function (id) {
      var body = novos[id];
      if (!atuais[id]) {
        promises.push(apiFetch("POST", "/produtos", body));
      } else if (JSON.stringify(atuais[id]) !== JSON.stringify(body)) {
        promises.push(apiFetch("PUT", "/produtos/" + encodeURIComponent(id), body));
      }
    });

    // delete
    Object.keys(atuais).forEach(function (id) {
      if (!novos[id]) {
        promises.push(apiFetch("DELETE", "/produtos/" + encodeURIComponent(id)));
      }
    });

    Promise.all(promises)
      .then(function () {
        cachePacote = novoPacote;
      })
      .catch(function (err) {
        console.error("[bridge] erro ao persistir", err);
        showToast("err", "Falha ao salvar", "Nao foi possivel salvar no servidor: " + err);
      });
  }

  function apiFetch(method, path, body) {
    var opts = {
      method: method,
      credentials: "same-origin",
      headers: { "Accept": "application/json" },
    };
    if (body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    if (method !== "GET") {
      opts.headers["X-CSRF-Token"] = CONFIG.csrf;
    }
    return fetch(API + path, opts).then(function (r) {
      if (!r.ok) {
        return r.text().then(function (txt) { throw new Error(r.status + " " + txt); });
      }
      if (r.status === 204) return null;
      return r.json();
    });
  }

  // ------------------------------------------------------------------
  // 4. Ajustes de UI apos DOM pronto:
  //    - marca body com a role
  //    - injeta barra do topo com usuario logado e logout
  //    - mescla unidades administradas no UNIDADES_POR_FAMILIA
  // ------------------------------------------------------------------
  function onReady(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  // GRUPOS e UNIDADES_POR_FAMILIA sao declarados com `const` no script
  // classico do rev-04.html. Portanto, ficam no ambiente lexico global,
  // mas nao viram propriedades de window. Estes helpers atendem os dois
  // formatos e mantem o rev-04.html original intocado.
  function obterGruposRuntime() {
    try {
      if (typeof GRUPOS === "object" && GRUPOS) return GRUPOS;
    } catch (_) { /* fallback abaixo */ }
    return window.GRUPOS || null;
  }

  function obterUnidadesRuntime() {
    try {
      if (typeof UNIDADES_POR_FAMILIA === "object" && UNIDADES_POR_FAMILIA) {
        return UNIDADES_POR_FAMILIA;
      }
    } catch (_) { /* fallback abaixo */ }
    return window.UNIDADES_POR_FAMILIA || null;
  }

  function obterGeradoresRuntime() {
    try {
      if (typeof GERADORES === "object" && GERADORES) return GERADORES;
    } catch (_) { /* fallback abaixo */ }
    return window.GERADORES || null;
  }

  onReady(function () {
    document.body.classList.add("role-" + (CONFIG.user.role || "user"));
    document.body.setAttribute("data-user", CONFIG.user.username || "");

    injetarBarraTopo();
    aplicarUnidadesAdministradas();
    // Todos os perfis precisam carregar as personalizacoes persistidas.
    // Apenas os controles de edicao continuam restritos ao administrador.
    instalarEditorPerguntas();
    // A administracao de usuarios/unidades foi movida para o Portal
    // (rota /admin/usuarios). Nao injetamos mais o painel-modal aqui
    // para nao duplicar a interface administrativa.
  });

  function injetarBarraTopo() {
    if (document.getElementById("sapger-topbar")) return;
    var bar = document.createElement("div");
    bar.id = "sapger-topbar";
    var iniciais = String(CONFIG.user.username || "?").slice(0, 2).toUpperCase();
    var avatarUrl = CONFIG.avatarUrl || ("/static/avatars/" + encodeURIComponent(CONFIG.user.username || "usuario") + ".jpg");
    bar.innerHTML =
      '<div class="sapger-topbar-inner">' +
        '<div class="sapger-topbar-actions">' +
          '<a href="/?retorno=aplicacoes#aplicacoes" class="sapger-btn sapger-btn-ghost" id="sapger-back-portal" title="Voltar às aplicações">' +
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><polyline points="12 19 5 12 12 5"/></svg>' +
            '<span>Aplicações</span>' +
          '</a>' +
          '<div class="sapger-userchip" title="' + escapeHtml(CONFIG.user.username || "") + '">' +
            '<button type="button" class="sapger-avatar" data-avatar-view="' + escapeHtml(avatarUrl) + '" aria-label="Ampliar foto de ' + escapeHtml(CONFIG.user.username || "usuario") + '">' +
              '<span class="sapger-avatar-initials">' + escapeHtml(iniciais) + '</span>' +
              '<img src="' + escapeHtml(avatarUrl) + '" alt="Foto de ' + escapeHtml(CONFIG.user.username || "usuario") + '" loading="lazy" onerror="this.remove()">' +
            '</button>' +
            '<span class="sapger-userchip-info">' +
              '<span class="sapger-userchip-name">' + escapeHtml(CONFIG.user.username || "?") + '</span>' +
              '<span class="sapger-userchip-role sapger-role-' + escapeHtml(CONFIG.user.role || "user") + '">' + escapeHtml(CONFIG.user.role || "user") + '</span>' +
            '</span>' +
          '</div>' +
          '<a href="/logout" class="sapger-btn sapger-btn-ghost" title="Sair">' +
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>' +
            '<span>Sair</span>' +
          '</a>' +
        '</div>' +
      '</div>';
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function aplicarUnidadesAdministradas() {
    fetch(API + "/unidades", { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        aplicarMapaUnidades(data);
      })
      .catch(function () { /* silencioso */ });
  }

  function aplicarMapaUnidades(data) {
    if (!data || !data.porFamilia || data.authoritative === false) return;
    var mapa = obterUnidadesRuntime();
    if (!mapa) return;

    // O banco e a fonte administravel. Limpamos as familias conhecidas para
    // que editar/excluir uma unidade tenha efeito imediato, em vez de apenas
    // somar valores aos defaults embutidos no HTML.
    Object.keys(mapa).forEach(function (familia) { mapa[familia] = []; });
    Object.keys(data.porFamilia).forEach(function (familia) {
      mapa[familia] = (data.porFamilia[familia] || []).slice();
    });
  }

  // ==================================================================
  // Painel de Administracao — usuarios e unidades (apenas admin).
  // ==================================================================
  function injetarPainelAdmin() {
    if (document.getElementById("sapger-admin-dialog")) return;
    var dlg = document.createElement("dialog");
    dlg.id = "sapger-admin-dialog";
    dlg.className = "sapger-admin-dialog";
    dlg.innerHTML =
      '<div class="sapger-admin-header">' +
        '<div>' +
          '<div class="sapger-admin-eyebrow">Administracao</div>' +
          '<div class="sapger-admin-title">Cadastros e configuracoes</div>' +
          '<div class="sapger-admin-sub">Gerencie usuarios e as unidades de medida disponiveis no gerador.</div>' +
        '</div>' +
        '<button type="button" class="sapger-admin-close" id="sapger-admin-close" aria-label="Fechar">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="sapger-admin-tabs" role="tablist" aria-label="Areas de administracao">' +
        '<button type="button" class="sapger-admin-tab is-active" role="tab" aria-selected="true" data-admin-tab="usuarios">Usuarios</button>' +
        '<button type="button" class="sapger-admin-tab" role="tab" aria-selected="false" data-admin-tab="unidades">Unidades</button>' +
      '</div>' +
      '<div class="sapger-admin-body">' +
        '<section data-admin-panel="usuarios">' +
          '<div class="sapger-panel">' +
            '<div class="sapger-panel-title">Novo usuario</div>' +
            '<form id="sapger-form-novo-usuario" class="sapger-grid-form">' +
              '<label>Username<input type="text" name="username" maxlength="64" autocomplete="off" required></label>' +
              '<label>Senha<input type="password" name="password" minlength="6" maxlength="255" autocomplete="new-password" required></label>' +
              '<label>Papel<select name="role"><option value="user">user</option><option value="admin">admin</option></select></label>' +
              '<label>Ativo<select name="ativo"><option value="true">Sim</option><option value="false">Nao</option></select></label>' +
              '<button type="submit" class="sapger-btn-primary">Criar usuario</button>' +
            '</form>' +
          '</div>' +
          '<div class="sapger-panel">' +
            '<div class="sapger-panel-title">Usuarios existentes</div>' +
            '<div class="sapger-table-wrap">' +
              '<table class="sapger-table">' +
                '<thead><tr><th>ID</th><th>Username</th><th>Papel</th><th>Status</th><th>Criado em</th><th>Acoes</th></tr></thead>' +
                '<tbody id="sapger-tbody-usuarios"><tr><td colspan="6" class="sapger-empty">Carregando...</td></tr></tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<section data-admin-panel="unidades" hidden>' +
          '<div class="sapger-panel">' +
            '<div class="sapger-panel-title" id="sapger-unit-form-title">Nova unidade</div>' +
            '<form id="sapger-form-unidade" class="sapger-grid-form sapger-unit-form">' +
              '<input type="hidden" name="unit_id">' +
              '<label>Familia<input type="text" name="familia" list="sapger-lista-familias" maxlength="48" placeholder="Ex.: tensao" required></label>' +
              '<datalist id="sapger-lista-familias"></datalist>' +
              '<label>Sigla<input type="text" name="sigla" maxlength="16" placeholder="Ex.: VDC" required></label>' +
              '<label>Descricao<input type="text" name="descricao" maxlength="120" placeholder="Opcional"></label>' +
              '<label>Ordem<input type="number" name="ordem" value="0" step="1"></label>' +
              '<div class="sapger-unit-form-actions">' +
                '<button type="button" class="sapger-btn-mini" id="sapger-unit-cancel" hidden>Cancelar</button>' +
                '<button type="submit" class="sapger-btn-primary" id="sapger-unit-submit">Adicionar unidade</button>' +
              '</div>' +
            '</form>' +
            '<p class="sapger-hint">A familia deve corresponder ao tipo usado nas perguntas, como tensao, corrente, comprimento, massa ou potencia.</p>' +
          '</div>' +
          '<div class="sapger-panel">' +
            '<div class="sapger-panel-title">Unidades cadastradas</div>' +
            '<div class="sapger-table-wrap">' +
              '<table class="sapger-table">' +
                '<thead><tr><th>ID</th><th>Familia</th><th>Sigla</th><th>Descricao</th><th>Ordem</th><th>Acoes</th></tr></thead>' +
                '<tbody id="sapger-tbody-unidades"><tr><td colspan="6" class="sapger-empty">Carregando...</td></tr></tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>' +
      '<div class="sapger-admin-toast-wrap" id="sapger-admin-toast-wrap"></div>';
    document.body.appendChild(dlg);

    document.getElementById("sapger-admin-close").addEventListener("click", function () {
      dlg.close();
    });

    dlg.querySelector(".sapger-admin-tabs").addEventListener("click", function (e) {
      var tab = e.target.closest("[data-admin-tab]");
      if (!tab) return;
      var nome = tab.getAttribute("data-admin-tab");
      dlg.querySelectorAll("[data-admin-tab]").forEach(function (item) {
        var ativo = item === tab;
        item.classList.toggle("is-active", ativo);
        item.setAttribute("aria-selected", ativo ? "true" : "false");
      });
      dlg.querySelectorAll("[data-admin-panel]").forEach(function (painel) {
        painel.hidden = painel.getAttribute("data-admin-panel") !== nome;
      });
      if (nome === "unidades") carregarUnidades();
      else carregarUsuarios();
    });

    // Form de novo usuario
    var novoUserForm = dlg.querySelector("#sapger-form-novo-usuario");
    novoUserForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      var body = {
        username: (f.username.value || "").trim(),
        password: f.password.value,
        role: f.role.value,
        ativo: f.ativo.value === "true",
      };
      if (!body.username || !body.password || body.password.length < 6) {
        adminToast("err", "Preencha username e senha (min. 6 caracteres).");
        return;
      }
      apiFetch("POST", "/usuarios", body)
        .then(function () {
          adminToast("ok", "Usuario \"" + body.username + "\" criado.");
          f.reset();
          carregarUsuarios();
        })
        .catch(function (err) { adminToast("err", "Falha: " + err.message); });
    });

    // Delegacao de eventos da tabela de usuarios
    var tbUsers = dlg.querySelector("#sapger-tbody-usuarios");
    tbUsers.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-act]");
      if (!b) return;
      var id = b.getAttribute("data-id");
      var act = b.getAttribute("data-act");
      if (act === "del") {
        if (!confirm("Excluir o usuario #" + id + "?")) return;
        apiFetch("DELETE", "/usuarios/" + id)
          .then(function () { adminToast("ok", "Usuario excluido."); carregarUsuarios(); })
          .catch(function (err) { adminToast("err", err.message); });
      } else if (act === "role") {
        apiFetch("PUT", "/usuarios/" + id, { role: b.getAttribute("data-role") })
          .then(function () { adminToast("ok", "Papel atualizado."); carregarUsuarios(); })
          .catch(function (err) { adminToast("err", err.message); });
      } else if (act === "ativo") {
        apiFetch("PUT", "/usuarios/" + id, { ativo: b.getAttribute("data-ativo") === "true" })
          .then(function () { adminToast("ok", "Status atualizado."); carregarUsuarios(); })
          .catch(function (err) { adminToast("err", err.message); });
      } else if (act === "pwd") {
        var nova = prompt("Nova senha para este usuario (min. 6 caracteres):");
        if (!nova) return;
        if (nova.length < 6) { adminToast("err", "Senha muito curta."); return; }
        apiFetch("PUT", "/usuarios/" + id, { password: nova })
          .then(function () { adminToast("ok", "Senha alterada."); })
          .catch(function (err) { adminToast("err", err.message); });
      }
    });

    var unitForm = dlg.querySelector("#sapger-form-unidade");
    unitForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      var id = (f.unit_id.value || "").trim();
      var body = {
        familia: (f.familia.value || "").trim().toLocaleLowerCase("pt-BR"),
        sigla: (f.sigla.value || "").trim().toLocaleUpperCase("pt-BR"),
        descricao: (f.descricao.value || "").trim(),
        ordem: Number(f.ordem.value) || 0,
      };
      if (!body.familia || !body.sigla) {
        adminToast("err", "Informe a familia e a sigla da unidade.");
        return;
      }
      apiFetch(id ? "PUT" : "POST", "/unidades" + (id ? "/" + id : ""), body)
        .then(function () {
          adminToast("ok", id ? "Unidade atualizada." : "Unidade adicionada.");
          resetarFormularioUnidade();
          carregarUnidades();
        })
        .catch(function (err) { adminToast("err", "Falha: " + err.message); });
    });

    dlg.querySelector("#sapger-unit-cancel").addEventListener("click", resetarFormularioUnidade);

    dlg.querySelector("#sapger-tbody-unidades").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-unit-act]");
      if (!b) return;
      var id = b.getAttribute("data-id");
      if (b.getAttribute("data-unit-act") === "edit") {
        var item = b._sapgerUnit;
        if (!item) return;
        unitForm.unit_id.value = item.id;
        unitForm.familia.value = item.familia || "";
        unitForm.sigla.value = item.sigla || "";
        unitForm.descricao.value = item.descricao || "";
        unitForm.ordem.value = Number(item.ordem) || 0;
        dlg.querySelector("#sapger-unit-form-title").textContent = "Editar unidade #" + item.id;
        dlg.querySelector("#sapger-unit-submit").textContent = "Salvar alteracoes";
        dlg.querySelector("#sapger-unit-cancel").hidden = false;
        unitForm.familia.focus();
      } else if (b.getAttribute("data-unit-act") === "del") {
        if (!confirm("Excluir a unidade #" + id + "?")) return;
        apiFetch("DELETE", "/unidades/" + id)
          .then(function () {
            adminToast("ok", "Unidade excluida.");
            resetarFormularioUnidade();
            carregarUnidades();
          })
          .catch(function (err) { adminToast("err", err.message); });
      }
    });
  }

  function carregarUsuarios() {
    var tb = document.getElementById("sapger-tbody-usuarios");
    if (!tb) return;
    tb.innerHTML = '<tr><td colspan="6" class="sapger-empty">Carregando...</td></tr>';
    apiFetch("GET", "/usuarios")
      .then(function (rows) {
        if (!rows || !rows.length) {
          tb.innerHTML = '<tr><td colspan="6" class="sapger-empty">Nenhum usuario.</td></tr>';
          return;
        }
        var meId = (CONFIG.user && CONFIG.user.id) || 0;
        tb.innerHTML = rows.map(function (u) {
          var isMe = u.id === meId;
          var criado = (u.created_at || "").replace("T", " ").slice(0, 16);
          return (
            "<tr>" +
              "<td>" + u.id + "</td>" +
              "<td><strong>" + escapeHtml(u.username) + "</strong>" + (isMe ? ' <span class="sapger-me">(voce)</span>' : "") + "</td>" +
              "<td><span class=\"sapger-badge sapger-badge-" + escapeHtml(u.role) + "\">" + escapeHtml(u.role) + "</span></td>" +
              "<td><span class=\"sapger-badge sapger-badge-" + (u.ativo ? "on" : "off") + "\">" + (u.ativo ? "Ativo" : "Inativo") + "</span></td>" +
              "<td>" + escapeHtml(criado) + "</td>" +
              "<td class=\"sapger-actions\">" +
                "<button type=\"button\" class=\"sapger-btn-mini\" data-act=\"pwd\" data-id=\"" + u.id + "\">Senha</button>" +
                (u.role === "admin"
                  ? "<button type=\"button\" class=\"sapger-btn-mini\" data-act=\"role\" data-id=\"" + u.id + "\" data-role=\"user\">Rebaixar</button>"
                  : "<button type=\"button\" class=\"sapger-btn-mini\" data-act=\"role\" data-id=\"" + u.id + "\" data-role=\"admin\">Promover</button>") +
                (u.ativo
                  ? "<button type=\"button\" class=\"sapger-btn-mini\" data-act=\"ativo\" data-id=\"" + u.id + "\" data-ativo=\"false\"" + (isMe ? " disabled" : "") + ">Desativar</button>"
                  : "<button type=\"button\" class=\"sapger-btn-mini\" data-act=\"ativo\" data-id=\"" + u.id + "\" data-ativo=\"true\">Ativar</button>") +
                (isMe ? "" : "<button type=\"button\" class=\"sapger-btn-mini sapger-btn-danger\" data-act=\"del\" data-id=\"" + u.id + "\">Excluir</button>") +
              "</td>" +
            "</tr>"
          );
        }).join("");
      })
      .catch(function (err) {
        tb.innerHTML = '<tr><td colspan="6" class="sapger-empty sapger-empty-err">Erro: ' + escapeHtml(err.message) + '</td></tr>';
      });
  }

  function resetarFormularioUnidade() {
    var form = document.getElementById("sapger-form-unidade");
    if (!form) return;
    form.reset();
    form.unit_id.value = "";
    form.ordem.value = "0";
    var titulo = document.getElementById("sapger-unit-form-title");
    var submit = document.getElementById("sapger-unit-submit");
    var cancel = document.getElementById("sapger-unit-cancel");
    if (titulo) titulo.textContent = "Nova unidade";
    if (submit) submit.textContent = "Adicionar unidade";
    if (cancel) cancel.hidden = true;
  }

  function carregarUnidades() {
    var tb = document.getElementById("sapger-tbody-unidades");
    if (!tb) return;
    tb.innerHTML = '<tr><td colspan="6" class="sapger-empty">Carregando...</td></tr>';
    apiFetch("GET", "/unidades")
      .then(function (data) {
        var rows = data && Array.isArray(data.itens) ? data.itens : [];
        aplicarMapaUnidades(data);

        var familias = [];
        rows.forEach(function (u) {
          if (familias.indexOf(u.familia) === -1) familias.push(u.familia);
        });
        var lista = document.getElementById("sapger-lista-familias");
        if (lista) {
          lista.innerHTML = familias.sort(function (a, b) {
            return String(a).localeCompare(String(b), "pt-BR");
          }).map(function (familia) {
            return '<option value="' + escapeHtml(familia) + '"></option>';
          }).join("");
        }

        if (!rows.length) {
          tb.innerHTML = '<tr><td colspan="6" class="sapger-empty">Nenhuma unidade cadastrada.</td></tr>';
          return;
        }
        tb.innerHTML = rows.map(function (u) {
          return (
            '<tr>' +
              '<td>' + u.id + '</td>' +
              '<td><strong>' + escapeHtml(u.familia) + '</strong></td>' +
              '<td><span class="sapger-badge sapger-badge-unit">' + escapeHtml(u.sigla) + '</span></td>' +
              '<td>' + escapeHtml(u.descricao || "-") + '</td>' +
              '<td>' + (Number(u.ordem) || 0) + '</td>' +
              '<td class="sapger-actions">' +
                '<button type="button" class="sapger-btn-mini" data-unit-act="edit" data-id="' + u.id + '">Editar</button>' +
                '<button type="button" class="sapger-btn-mini sapger-btn-danger" data-unit-act="del" data-id="' + u.id + '">Excluir</button>' +
              '</td>' +
            '</tr>'
          );
        }).join("");
        tb.querySelectorAll('button[data-unit-act="edit"]').forEach(function (btn) {
          var id = Number(btn.getAttribute("data-id"));
          btn._sapgerUnit = rows.find(function (u) { return Number(u.id) === id; }) || null;
        });
      })
      .catch(function (err) {
        tb.innerHTML = '<tr><td colspan="6" class="sapger-empty sapger-empty-err">Erro: ' + escapeHtml(err.message) + '</td></tr>';
      });
  }

  function adminToast(kind, msg) {
    var wrap = document.getElementById("sapger-admin-toast-wrap");
    if (!wrap) {
      // Fora do dialog — usa toast do proprio rev-04.html se disponivel
      showToast(kind === "err" ? "err" : "ok", "Admin", msg);
      return;
    }
    var t = document.createElement("div");
    t.className = "sapger-admin-toast sapger-admin-toast-" + (kind || "ok");
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(function () {
      t.classList.add("is-out");
      setTimeout(function () { t.remove(); }, 300);
    }, 3200);
  }

  // ==================================================================
  // Editor inline de perguntas — icone de lapis ao lado de cada campo.
  // Aplica overrides {label, unidade, ex, req} persistidos em /api/campos-overrides,
  // mutando GRUPOS em memoria antes/depois de cada carregarFormulario().
  // ==================================================================
  var overridesCampos = {}; // { "grupoKey": { "fieldId": { label?, unidade?, ex?, req? } } }
  var perguntasAdicionais = [];
  var perguntasExcluidas = [];
  var camposOcultadosRuntime = {};
  var geradoresBase = {};
  var geradoresComExtras = {};

  function instalarEditorPerguntas() {
    Promise.all([
      fetch(API + "/campos-overrides", { credentials: "same-origin" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; }),
      fetch(API + "/perguntas", { credentials: "same-origin" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; }),
    ]).then(function (resultados) {
      var dadosOverrides = resultados[0];
      var dadosPerguntas = resultados[1];
      if (dadosOverrides && dadosOverrides.overrides) overridesCampos = dadosOverrides.overrides;
      if (dadosPerguntas && Array.isArray(dadosPerguntas.perguntas)) {
        perguntasAdicionais = dadosPerguntas.perguntas;
      }
      if (dadosPerguntas && Array.isArray(dadosPerguntas.excluidas)) {
        perguntasExcluidas = dadosPerguntas.excluidas;
      }
      aplicarPerguntasAdicionais();
      aplicarTodosOsOverrides();
      renderizarFormularioAtual();
      // Reaplica o rascunho DEPOIS do render das perguntas adicionais.
      // A primeira restauracao feita pelo rev-04.html roda antes do
      // fetch das perguntas terminar; quando o app-bridge re-renderiza
      // o formulario, os valores restaurados sao apagados. Chamamos de
      // novo aqui para reidratar os campos apos o segundo render.
      if (typeof window.restaurarRascunho === "function") {
        try { window.restaurarRascunho(); } catch (_) { /* ignora */ }
      }
    });

    if (CONFIG.user.role === "admin") {
      injetarDialogEditorPergunta();
      injetarDialogNovaPergunta();
      injetarDialogPerguntasExcluidas();
      observarFormularioParaLapis();
    }
  }

  function renderizarFormularioAtual() {
    var sel = document.getElementById("grupo");
    if (sel && sel.value && typeof window.carregarFormulario === "function") {
      window.carregarFormulario();
    } else if (CONFIG.user.role === "admin") {
      injetarBotaoNovaPergunta();
      injetarLapisNoFormulario();
    }
  }

  function campoRuntimeDaPergunta(pergunta) {
    return {
      id: pergunta.fieldId,
      label: pergunta.label,
      req: !!pergunta.req,
      ex: pergunta.ex || "",
      tipo: ["text", "select", "textarea"].indexOf(pergunta.tipo) >= 0 ? pergunta.tipo : "text",
      ops: Array.isArray(pergunta.ops) ? pergunta.ops.slice() : [],
      saida: pergunta.saida || pergunta.label,
      unidade: pergunta.unidade || "",
      naDescricao: pergunta.naDescricao !== false,
      _sapgerPerguntaId: pergunta.id,
      _sapgerAdicional: true,
    };
  }

  function aplicarPerguntasAdicionais() {
    var grupos = obterGruposRuntime();
    if (!grupos) return;

    Object.keys(grupos).forEach(function (grupoKey) {
      var grupo = grupos[grupoKey];
      if (!grupo || !Array.isArray(grupo.campos)) return;
      grupo.campos = grupo.campos.filter(function (campo) { return !campo._sapgerAdicional; });
    });

    Object.keys(camposOcultadosRuntime)
      .map(function (chave) { return camposOcultadosRuntime[chave]; })
      .sort(function (a, b) { return b.sequencia - a.sequencia; })
      .forEach(function (oculto) {
        var grupo = grupos[oculto.grupo];
        if (!grupo || !Array.isArray(grupo.campos)) return;
        var existente = grupo.campos.some(function (campo) { return campo.id === oculto.campo.id; });
        if (!existente) {
          grupo.campos.splice(Math.min(oculto.indice, grupo.campos.length), 0, oculto.campo);
        }
      });
    camposOcultadosRuntime = {};

    perguntasExcluidas.forEach(function (pergunta, sequencia) {
      var grupo = grupos[pergunta.grupo];
      if (!grupo || !Array.isArray(grupo.campos)) return;
      var indice = grupo.campos.findIndex(function (campo) { return campo.id === pergunta.fieldId; });
      if (indice < 0) return;
      var campo = grupo.campos.splice(indice, 1)[0];
      camposOcultadosRuntime[pergunta.grupo + "." + pergunta.fieldId] = {
        grupo: pergunta.grupo,
        campo: campo,
        indice: indice,
        sequencia: sequencia,
      };
    });

    perguntasAdicionais
      .slice()
      .sort(function (a, b) {
        return (Number(a.ordem) || 0) - (Number(b.ordem) || 0) || Number(a.id) - Number(b.id);
      })
      .forEach(function (pergunta) {
        var grupo = grupos[pergunta.grupo];
        if (!grupo || !Array.isArray(grupo.campos)) return;
        var duplicada = grupo.campos.some(function (campo) { return campo.id === pergunta.fieldId; });
        if (!duplicada) grupo.campos.push(campoRuntimeDaPergunta(pergunta));
      });

    atualizarGeradoresComPerguntasAdicionais();
  }

  function atualizarGeradoresComPerguntasAdicionais() {
    var geradores = obterGeradoresRuntime();
    if (!geradores) return;

    Object.keys(geradoresComExtras).forEach(function (grupoKey) {
      if (geradores[grupoKey] === geradoresComExtras[grupoKey] && geradoresBase[grupoKey]) {
        geradores[grupoKey] = geradoresBase[grupoKey];
      }
    });
    geradoresComExtras = {};

    var porGrupo = {};
    perguntasAdicionais.forEach(function (pergunta) {
      if (pergunta.naDescricao === false) return;
      (porGrupo[pergunta.grupo] = porGrupo[pergunta.grupo] || []).push(pergunta);
    });

    Object.keys(porGrupo).forEach(function (grupoKey) {
      var base = geradores[grupoKey];
      if (typeof base !== "function") return;
      geradoresBase[grupoKey] = base;
      var wrapper = function () {
        var resultado = base();
        var linhas = porGrupo[grupoKey].map(function (pergunta) {
          var valor = valorCampoRuntime(pergunta.fieldId);
          if (!valor) return "";
          return String(pergunta.saida || pergunta.label || pergunta.fieldId).toUpperCase() +
            ": " + String(valor).toUpperCase();
        }).filter(Boolean);
        if (!linhas.length) return resultado;
        return {
          curta: resultado.curta,
          longa: [resultado.longa, linhas.join("\n")].filter(Boolean).join("\n"),
        };
      };
      geradoresComExtras[grupoKey] = wrapper;
      geradores[grupoKey] = wrapper;
    });
  }

  function valorCampoRuntime(fieldId) {
    try {
      if (typeof valorBrutoCampo === "function") return valorBrutoCampo(fieldId);
    } catch (_) { /* fallback abaixo */ }
    var input = document.getElementById("f_" + fieldId);
    return input ? String(input.value || "").trim() : "";
  }

  function aplicarTodosOsOverrides() {
    var grupos = obterGruposRuntime();
    if (!grupos) return;
    Object.keys(overridesCampos).forEach(function (grupo) {
      var g = grupos[grupo];
      if (!g || !Array.isArray(g.campos)) return;
      Object.keys(overridesCampos[grupo]).forEach(function (fid) {
        var campo = g.campos.find(function (c) { return c.id === fid; });
        if (campo) {
          snapshotCampoOriginal(grupo, fid);
          Object.assign(campo, overridesCampos[grupo][fid]);
        }
      });
    });
  }

  function observarFormularioParaLapis() {
    var alvo = document.getElementById("formBody");
    if (!alvo) {
      setTimeout(observarFormularioParaLapis, 300);
      return;
    }
    var mo = new MutationObserver(function () {
      injetarBotaoNovaPergunta();
      injetarLapisNoFormulario();
    });
    mo.observe(alvo, { childList: true, subtree: true });
    injetarBotaoNovaPergunta();
    injetarLapisNoFormulario();
  }

  function injetarBotaoNovaPergunta() {
    if (CONFIG.user.role !== "admin") return;
    var titulo = document.getElementById("formTitle");
    var sel = document.getElementById("grupo");
    if (!titulo || !sel) return;
    var actions = titulo.querySelector(".sapger-question-actions");
    if (!sel.value) {
      if (actions) actions.remove();
      return;
    }
    if (actions) {
      actions.querySelector(".sapger-add-question").setAttribute("data-grupo", sel.value);
      atualizarBotaoRestaurarPerguntas(actions, sel.value);
      return;
    }
    actions = document.createElement("span");
    actions.className = "sapger-question-actions";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sapger-add-question";
    btn.setAttribute("data-grupo", sel.value);
    btn.setAttribute("aria-label", "Adicionar nova pergunta");
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>' +
      '<span>Nova pergunta</span>';
    actions.appendChild(btn);
    titulo.appendChild(actions);
    atualizarBotaoRestaurarPerguntas(actions, sel.value);
  }

  function atualizarBotaoRestaurarPerguntas(row, grupo) {
    var quantidade = perguntasExcluidas.filter(function (item) {
      return item.grupo === grupo;
    }).length;
    var btn = row.querySelector(".sapger-restore-question");
    if (!quantidade) {
      if (btn) btn.remove();
      return;
    }
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sapger-restore-question";
      row.appendChild(btn);
    }
    btn.setAttribute("data-grupo", grupo);
    btn.textContent = "Restaurar excluidas (" + quantidade + ")";
  }

  function injetarLapisNoFormulario() {
    if (CONFIG.user.role !== "admin") return;
    var sel = document.getElementById("grupo");
    var grupoKey = sel ? sel.value : "";
    if (!grupoKey) return;
    var grupos = obterGruposRuntime();
    var grupoRuntime = grupos && grupos[grupoKey];
    var fields = document.querySelectorAll('#formBody .field[data-field-id]');
    fields.forEach(function (fd) {
      if (fd.querySelector(".sapger-lapis")) return;
      var fid = fd.getAttribute("data-field-id");
      var campo = grupoRuntime && Array.isArray(grupoRuntime.campos)
        ? grupoRuntime.campos.find(function (item) { return item.id === fid; })
        : null;
      if (campo && campo._sapgerAdicional) fd.classList.add("sapger-added-field");
      var lbl = fd.querySelector("label");
      if (!lbl) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sapger-lapis";
      btn.title = "Editar pergunta (admin)";
      btn.setAttribute("data-grupo", grupoKey);
      btn.setAttribute("data-fid", fid);
      if (campo && campo._sapgerPerguntaId) {
        btn.setAttribute("data-pergunta-id", campo._sapgerPerguntaId);
      }
      btn.setAttribute("aria-label", "Editar pergunta");
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
      lbl.appendChild(btn);
    });
  }

  // Delegacao global (capture) para funcionar mesmo quando o formulario
  // e re-renderizado. Cobre tambem o caso do label absorver o clique via for=.
  document.addEventListener("click", function (ev) {
    var adicionar = ev.target && ev.target.closest && ev.target.closest(".sapger-add-question");
    if (adicionar) {
      ev.preventDefault();
      ev.stopPropagation();
      abrirEditorNovaPergunta(adicionar.getAttribute("data-grupo"));
      return;
    }
    var restaurar = ev.target && ev.target.closest && ev.target.closest(".sapger-restore-question");
    if (restaurar) {
      ev.preventDefault();
      ev.stopPropagation();
      abrirPerguntasExcluidas(restaurar.getAttribute("data-grupo"));
      return;
    }
    var alvo = ev.target && ev.target.closest && ev.target.closest(".sapger-lapis");
    if (!alvo) return;
    ev.preventDefault();
    ev.stopPropagation();
    var grupo = alvo.getAttribute("data-grupo");
    var fid = alvo.getAttribute("data-fid");
    var perguntaId = alvo.getAttribute("data-pergunta-id");
    if (perguntaId) abrirEditorNovaPergunta(grupo, Number(perguntaId));
    else if (grupo && fid) abrirEditorPergunta(grupo, fid);
  }, true);
  // Impede que o mousedown no lapis dispare o "focus no input" do label pai.
  document.addEventListener("mousedown", function (ev) {
    var alvo = ev.target && ev.target.closest && ev.target.closest(".sapger-lapis");
    if (alvo) ev.preventDefault();
  }, true);

  function injetarDialogNovaPergunta() {
    if (document.getElementById("sapger-question-dialog")) return;
    var dlg = document.createElement("dialog");
    dlg.id = "sapger-question-dialog";
    dlg.className = "sapger-field-dialog sapger-question-dialog";
    dlg.innerHTML =
      '<form class="sapger-field-form" id="sapger-question-form">' +
        '<div class="sapger-field-header">' +
          '<div>' +
            '<div class="sapger-admin-eyebrow">Configuracao do formulario</div>' +
            '<div class="sapger-admin-title" id="sapger-question-title">Nova pergunta</div>' +
            '<div class="sapger-admin-sub" id="sapger-question-context">-</div>' +
          '</div>' +
          '<button type="button" class="sapger-admin-close" id="sapger-question-close" aria-label="Fechar">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="sapger-question-body">' +
          '<label class="sapger-field-lbl sapger-question-span-2">Texto da pergunta' +
            '<input type="text" name="label" maxlength="160" required>' +
          '</label>' +
          '<label class="sapger-field-lbl">Identificador tecnico' +
            '<input type="text" name="fieldId" maxlength="64" pattern="[A-Za-z][A-Za-z0-9_]*" placeholder="extra_nova_pergunta" required>' +
          '</label>' +
          '<label class="sapger-field-lbl">Tipo de preenchimento' +
            '<select name="tipo"><option value="text">Texto / sugestoes</option><option value="select">Lista aberta</option><option value="textarea">Texto longo</option></select>' +
          '</label>' +
          '<label class="sapger-field-lbl">Exemplo / placeholder' +
            '<input type="text" name="ex" maxlength="200" placeholder="Ex.: valor esperado">' +
          '</label>' +
          '<label class="sapger-field-lbl">Unidade padrao' +
            '<input type="text" name="unidade" list="sapger-lista-unidades-nova" maxlength="48" placeholder="Ex.: VDC, MM, KG">' +
          '</label>' +
          '<datalist id="sapger-lista-unidades-nova"></datalist>' +
          '<label class="sapger-field-lbl">Rotulo na descricao SAP' +
            '<input type="text" name="saida" maxlength="160" placeholder="Usa o texto da pergunta se vazio">' +
          '</label>' +
          '<label class="sapger-field-lbl">Ordem entre perguntas novas' +
            '<input type="number" name="ordem" min="0" max="10000" step="1" value="0">' +
          '</label>' +
          '<label class="sapger-field-lbl sapger-question-span-2">Opcoes de preenchimento (uma por linha)' +
            '<textarea name="ops" rows="4" placeholder="Opcao 1&#10;Opcao 2&#10;Opcao 3"></textarea>' +
          '</label>' +
          '<div class="sapger-question-checks sapger-question-span-2">' +
            '<label class="sapger-field-check"><input type="checkbox" name="req"><span>Pergunta obrigatoria</span></label>' +
            '<label class="sapger-field-check"><input type="checkbox" name="naDescricao" checked><span>Incluir a resposta na descricao SAP</span></label>' +
          '</div>' +
        '</div>' +
        '<div class="sapger-field-actions">' +
          '<button type="button" class="sapger-btn-mini sapger-btn-danger" id="sapger-question-delete" hidden>Excluir pergunta</button>' +
          '<div style="flex:1"></div>' +
          '<button type="button" class="sapger-btn-mini" id="sapger-question-cancel">Cancelar</button>' +
          '<button type="submit" class="sapger-btn-primary">Salvar pergunta</button>' +
        '</div>' +
      '</form>';
    document.body.appendChild(dlg);

    dlg.querySelector("#sapger-question-close").addEventListener("click", function () { dlg.close(); });
    dlg.querySelector("#sapger-question-cancel").addEventListener("click", function () { dlg.close(); });

    var form = dlg.querySelector("#sapger-question-form");
    form.label.addEventListener("input", function () {
      if (dlg.dataset.perguntaId || form.fieldId.dataset.manual === "true") return;
      form.fieldId.value = idNovaPergunta(form.label.value);
    });
    form.fieldId.addEventListener("input", function () {
      if (!dlg.dataset.perguntaId) form.fieldId.dataset.manual = "true";
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var grupo = dlg.dataset.grupo;
      var perguntaId = dlg.dataset.perguntaId;
      var fieldId = (form.fieldId.value || "").trim();
      var body = {
        label: (form.label.value || "").trim(),
        tipo: form.tipo.value,
        ex: (form.ex.value || "").trim(),
        unidade: (form.unidade.value || "").trim(),
        req: !!form.req.checked,
        ops: String(form.ops.value || "").split(/\r?\n/).map(function (item) {
          return item.trim();
        }).filter(Boolean),
        saida: (form.saida.value || "").trim(),
        na_descricao: !!form.naDescricao.checked,
        ordem: Number(form.ordem.value) || 0,
      };
      if (!body.label || !/^[A-Za-z][A-Za-z0-9_]*$/.test(fieldId)) {
        showToast("err", "Validacao", "Informe a pergunta e um identificador valido.");
        return;
      }
      if (!perguntaId && idCampoJaExiste(grupo, fieldId)) {
        showToast("err", "Identificador em uso", "Escolha outro identificador para a nova pergunta.");
        return;
      }
      if (!perguntaId) {
        body.grupo_key = grupo;
        body.field_id = fieldId;
      }
      apiFetch(perguntaId ? "PUT" : "POST", "/perguntas" + (perguntaId ? "/" + perguntaId : ""), body)
        .then(function () {
          showToast("ok", perguntaId ? "Pergunta atualizada" : "Pergunta adicionada", "A configuracao ja esta disponivel para todos os usuarios.");
          dlg.close();
          return recarregarPerguntasAdicionais();
        })
        .catch(function (err) { showToast("err", "Falha ao salvar", err.message); });
    });

    dlg.querySelector("#sapger-question-delete").addEventListener("click", function () {
      var perguntaId = dlg.dataset.perguntaId;
      if (!perguntaId || !confirm("Excluir esta pergunta para todos os usuarios?")) return;
      apiFetch("DELETE", "/perguntas/" + perguntaId)
        .then(function () {
          showToast("ok", "Pergunta excluida", "A pergunta foi removida do formulario.");
          dlg.close();
          return recarregarPerguntasAdicionais();
        })
        .catch(function (err) { showToast("err", "Falha ao excluir", err.message); });
    });
  }

  function injetarDialogPerguntasExcluidas() {
    if (document.getElementById("sapger-restore-dialog")) return;
    var dlg = document.createElement("dialog");
    dlg.id = "sapger-restore-dialog";
    dlg.className = "sapger-field-dialog sapger-restore-dialog";
    dlg.innerHTML =
      '<div class="sapger-field-form">' +
        '<div class="sapger-field-header">' +
          '<div>' +
            '<div class="sapger-admin-eyebrow">Administracao</div>' +
            '<div class="sapger-admin-title">Perguntas excluidas</div>' +
            '<div class="sapger-admin-sub" id="sapger-restore-context">-</div>' +
          '</div>' +
          '<button type="button" class="sapger-admin-close" id="sapger-restore-close" aria-label="Fechar">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="sapger-restore-list" id="sapger-restore-list"></div>' +
        '<div class="sapger-field-actions">' +
          '<div style="flex:1"></div>' +
          '<button type="button" class="sapger-btn-mini" id="sapger-restore-cancel">Fechar</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(dlg);

    dlg.querySelector("#sapger-restore-close").addEventListener("click", function () { dlg.close(); });
    dlg.querySelector("#sapger-restore-cancel").addEventListener("click", function () { dlg.close(); });
    dlg.querySelector("#sapger-restore-list").addEventListener("click", function (event) {
      var btnRestaurar = event.target.closest(".sapger-restore-item-button");
      var btnDescartar = event.target.closest(".sapger-discard-item-button");
      var btn = btnRestaurar || btnDescartar;
      if (!btn) return;
      var grupo = btn.getAttribute("data-grupo");
      var fid = btn.getAttribute("data-fid");

      if (btnDescartar) {
        if (!confirm(
          "Excluir permanentemente esta pergunta?\n\n" +
          "Ela ficara escondida para todos os usuarios e nao aparecera mais " +
          "nesta lista de 'Restaurar excluidas'. Esta acao nao pode ser desfeita por aqui."
        )) return;
        btn.disabled = true;
        apiFetch("POST", "/perguntas/ocultas/" + encodeURIComponent(grupo) + "/" + encodeURIComponent(fid) + "/descartar")
          .then(function () {
            showToast("ok", "Pergunta excluída permanentemente", "A pergunta foi removida definitivamente e nao voltara mais.");
            dlg.close();
            return recarregarPerguntasAdicionais();
          })
          .catch(function (err) {
            btn.disabled = false;
            showToast("err", "Falha ao descartar", err.message);
          });
        return;
      }

      btn.disabled = true;
      apiFetch("DELETE", "/perguntas/ocultas/" + encodeURIComponent(grupo) + "/" + encodeURIComponent(fid))
        .then(function () {
          showToast("ok", "Pergunta restaurada", "A pergunta voltou ao formulario para todos os usuarios.");
          dlg.close();
          return recarregarPerguntasAdicionais();
        })
        .catch(function (err) {
          btn.disabled = false;
          showToast("err", "Falha ao restaurar", err.message);
        });
    });
  }

  function abrirPerguntasExcluidas(grupo) {
    var dlg = document.getElementById("sapger-restore-dialog");
    var grupos = obterGruposRuntime();
    var grupoRuntime = grupos && grupos[grupo];
    if (!dlg || !grupoRuntime) return;
    var itens = perguntasExcluidas.filter(function (item) { return item.grupo === grupo; });
    dlg.querySelector("#sapger-restore-context").textContent = grupoRuntime.nome || grupo;
    dlg.querySelector("#sapger-restore-list").innerHTML = itens.map(function (item) {
      var oculto = camposOcultadosRuntime[item.grupo + "." + item.fieldId];
      var label = oculto && oculto.campo ? oculto.campo.label : item.fieldId;
      return '<div class="sapger-restore-item">' +
        '<div class="sapger-restore-item-info"><strong>' + escapeHtml(label) + '</strong><span>' + escapeHtml(item.fieldId) + '</span></div>' +
        '<div class="sapger-restore-actions">' +
          '<button type="button" class="sapger-btn-mini sapger-restore-item-button" data-grupo="' +
            escapeHtml(item.grupo) + '" data-fid="' + escapeHtml(item.fieldId) + '">Restaurar</button>' +
          '<button type="button" class="sapger-btn-mini sapger-btn-danger sapger-discard-item-button" data-grupo="' +
            escapeHtml(item.grupo) + '" data-fid="' + escapeHtml(item.fieldId) + '" title="Excluir permanentemente do banco. Nao podera ser restaurada.">Excluir permanentemente</button>' +
        '</div>' +
      '</div>';
    }).join("");
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  }

  function idNovaPergunta(label) {
    var slug = String(label || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "")
      .slice(0, 48);
    return slug ? "extra_" + slug : "";
  }

  function idCampoJaExiste(grupo, fieldId) {
    var grupos = obterGruposRuntime();
    var grupoRuntime = grupos && grupos[grupo];
    var oculta = perguntasExcluidas.some(function (item) {
      return item.grupo === grupo && item.fieldId === fieldId;
    });
    return oculta || !!(grupoRuntime && Array.isArray(grupoRuntime.campos) &&
      grupoRuntime.campos.some(function (campo) { return campo.id === fieldId; }));
  }

  function preencherListaUnidades(lista) {
    var mapa = obterUnidadesRuntime();
    if (!lista || !mapa) return;
    var unidades = [];
    Object.keys(mapa).forEach(function (familia) {
      (mapa[familia] || []).forEach(function (unidade) {
        if (unidades.indexOf(unidade) === -1) unidades.push(unidade);
      });
    });
    lista.innerHTML = unidades.map(function (unidade) {
      return '<option value="' + escapeHtml(unidade) + '"></option>';
    }).join("");
  }

  function abrirEditorNovaPergunta(grupo, perguntaId) {
    var dlg = document.getElementById("sapger-question-dialog");
    var grupos = obterGruposRuntime();
    var grupoRuntime = grupos && grupos[grupo];
    if (!dlg || !grupoRuntime) return;
    var form = dlg.querySelector("#sapger-question-form");
    var pergunta = perguntaId
      ? perguntasAdicionais.find(function (item) { return Number(item.id) === Number(perguntaId); })
      : null;
    dlg.dataset.grupo = grupo;
    dlg.dataset.perguntaId = pergunta ? String(pergunta.id) : "";
    dlg.querySelector("#sapger-question-title").textContent = pergunta ? "Editar pergunta adicionada" : "Nova pergunta";
    dlg.querySelector("#sapger-question-context").textContent = grupoRuntime.nome || grupo;
    dlg.querySelector("#sapger-question-delete").hidden = !pergunta;
    form.reset();
    form.label.value = pergunta ? pergunta.label || "" : "";
    form.fieldId.value = pergunta ? pergunta.fieldId || "" : "";
    form.fieldId.readOnly = !!pergunta;
    form.fieldId.dataset.manual = pergunta ? "true" : "false";
    form.tipo.value = pergunta ? pergunta.tipo || "text" : "text";
    form.ex.value = pergunta ? pergunta.ex || "" : "";
    form.unidade.value = pergunta ? pergunta.unidade || "" : "";
    form.req.checked = pergunta ? !!pergunta.req : false;
    form.ops.value = pergunta && Array.isArray(pergunta.ops) ? pergunta.ops.join("\n") : "";
    form.saida.value = pergunta ? pergunta.saida || "" : "";
    form.naDescricao.checked = pergunta ? pergunta.naDescricao !== false : true;
    form.ordem.value = pergunta ? Number(pergunta.ordem) || 0 : perguntasAdicionais.filter(function (item) {
      return item.grupo === grupo;
    }).length + 1;
    preencherListaUnidades(dlg.querySelector("#sapger-lista-unidades-nova"));
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    form.label.focus();
  }

  function recarregarPerguntasAdicionais() {
    return fetch(API + "/perguntas", { credentials: "same-origin" })
      .then(function (r) {
        if (!r.ok) throw new Error("Nao foi possivel recarregar as perguntas.");
        return r.json();
      })
      .then(function (data) {
        perguntasAdicionais = data && Array.isArray(data.perguntas) ? data.perguntas : [];
        perguntasExcluidas = data && Array.isArray(data.excluidas) ? data.excluidas : [];
        aplicarPerguntasAdicionais();
        aplicarTodosOsOverrides();
        renderizarFormularioAtual();
      });
  }

  function injetarDialogEditorPergunta() {
    if (document.getElementById("sapger-edit-field-dialog")) return;
    var dlg = document.createElement("dialog");
    dlg.id = "sapger-edit-field-dialog";
    dlg.className = "sapger-field-dialog";
    dlg.innerHTML =
      '<form method="dialog" class="sapger-field-form" id="sapger-field-form">' +
        '<div class="sapger-field-header">' +
          '<div>' +
            '<div class="sapger-admin-eyebrow">Admin</div>' +
            '<div class="sapger-admin-title">Editar pergunta</div>' +
            '<div class="sapger-admin-sub" id="sapger-field-ctx">-</div>' +
          '</div>' +
          '<button type="button" class="sapger-admin-close" id="sapger-field-close" aria-label="Fechar">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="sapger-field-body">' +
          '<label class="sapger-field-lbl">Texto da pergunta (label)' +
            '<input type="text" name="label" maxlength="140" required>' +
          '</label>' +
          '<label class="sapger-field-lbl">Unidade padrao' +
            '<input type="text" name="unidade" list="sapger-lista-unidades-editor" maxlength="48" placeholder="Ex.: VDC, MM, KG...">' +
          '</label>' +
          '<datalist id="sapger-lista-unidades-editor"></datalist>' +
          '<label class="sapger-field-lbl">Exemplo/placeholder' +
            '<input type="text" name="ex" maxlength="140">' +
          '</label>' +
          '<label class="sapger-field-check">' +
            '<input type="checkbox" name="req">' +
            '<span>Marcar como obrigatorio</span>' +
          '</label>' +
          '<div class="sapger-field-scope" id="sapger-field-scope">' +
            '<label class="sapger-field-lbl" for="sapger-field-scope-mode">Aplicar em' +
              '<select name="scope" id="sapger-field-scope-mode">' +
                '<option value="one">Somente neste produto</option>' +
                '<option value="all">Todos os produtos com esta pergunta</option>' +
                '<option value="pick">Escolher produtos...</option>' +
              '</select>' +
            '</label>' +
            '<div class="sapger-field-scope-hint" id="sapger-field-scope-hint">Esta pergunta esta presente em <b><span id="sapger-field-scope-count">1</span></b> produto(s).</div>' +
            '<div class="sapger-field-scope-list" id="sapger-field-scope-list" hidden></div>' +
          '</div>' +
        '</div>' +
        '<div class="sapger-field-actions">' +
          '<button type="button" class="sapger-btn-mini sapger-btn-danger" id="sapger-field-delete">Excluir pergunta</button>' +
          '<button type="button" class="sapger-btn-mini" id="sapger-field-reset">Restaurar padrao</button>' +
          '<div style="flex:1"></div>' +
          '<button type="button" class="sapger-btn-mini" id="sapger-field-cancel">Cancelar</button>' +
          '<button type="submit" class="sapger-btn-primary">Salvar</button>' +
        '</div>' +
      '</form>';
    document.body.appendChild(dlg);

    document.getElementById("sapger-field-close").addEventListener("click", function () { dlg.close(); });
    document.getElementById("sapger-field-cancel").addEventListener("click", function () { dlg.close(); });

    document.getElementById("sapger-field-delete").addEventListener("click", function () {
      var grupo = dlg.dataset.grupo;
      var fid = dlg.dataset.fid;
      if (!grupo || !fid) return;
      if (!confirm("Excluir esta pergunta para todos os usuarios? Voce podera restaura-la depois.")) return;
      apiFetch("POST", "/perguntas/ocultas/" + encodeURIComponent(grupo) + "/" + encodeURIComponent(fid))
        .then(function () {
          showToast("ok", "Pergunta excluida", "A pergunta foi removida para todos os usuarios.");
          dlg.close();
          return recarregarPerguntasAdicionais();
        })
        .catch(function (err) { showToast("err", "Falha ao excluir", err.message); });
    });

    document.getElementById("sapger-field-reset").addEventListener("click", function () {
      var grupo = dlg.dataset.grupo;
      var fid = dlg.dataset.fid;
      if (!grupo || !fid) return;
      if (!confirm("Restaurar o padrao original desta pergunta?")) return;
      apiFetch("DELETE", "/campos-overrides/" + encodeURIComponent(grupo) + "/" + encodeURIComponent(fid))
        .then(function () {
          if (overridesCampos[grupo]) delete overridesCampos[grupo][fid];
          // Restaura em memoria: buscamos snapshot original
          restaurarCampoOriginal(grupo, fid);
          showToast("ok", "Restaurado", "A pergunta voltou ao padrao original.");
          dlg.close();
          if (typeof window.carregarFormulario === "function") window.carregarFormulario();
        })
        .catch(function (err) { showToast("err", "Falha", err.message); });
    });

    document.getElementById("sapger-field-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      var grupo = dlg.dataset.grupo;
      var fid = dlg.dataset.fid;
      if (!grupo || !fid) return;
      var body = {
        label: (f.label.value || "").trim(),
        unidade: (f.unidade.value || "").trim(),
        ex: (f.ex.value || "").trim(),
        req: !!f.req.checked,
      };
      if (!body.label) { showToast("err", "Validacao", "O label nao pode ficar vazio."); return; }
      var alvos = grupasAlvoEscopo(dlg, grupo);
      var promessas = alvos.map(function (gk) {
        return apiFetch("PUT", "/campos-overrides/" + encodeURIComponent(gk) + "/" + encodeURIComponent(fid), body)
          .then(function () {
            overridesCampos[gk] = overridesCampos[gk] || {};
            overridesCampos[gk][fid] = body;
            aplicarOverrideEmMemoria(gk, fid, body);
            return { gk: gk, ok: true };
          })
          .catch(function (err) { return { gk: gk, ok: false, err: err && err.message }; });
      });
      Promise.all(promessas).then(function (resultados) {
        var okc = resultados.filter(function (r) { return r.ok; }).length;
        var erros = resultados.filter(function (r) { return !r.ok; });
        if (okc && !erros.length) {
          showToast("ok", "Pergunta atualizada", "Aplicado em " + okc + " produto(s).");
        } else if (okc && erros.length) {
          showToast("warn", "Parcialmente aplicado", okc + " ok, " + erros.length + " falharam.");
        } else {
          showToast("err", "Falha ao salvar", (erros[0] && erros[0].err) || "erro desconhecido");
        }
        dlg.close();
        if (typeof window.carregarFormulario === "function") window.carregarFormulario();
      });
    });
  }

  // Snapshot dos campos originais (antes de aplicar overrides) para permitir "restaurar padrao"
  var camposOriginais = {}; // { "grupoKey.fieldId": { ...original } }
  function snapshotCampoOriginal(grupo, fid) {
    var chave = grupo + "." + fid;
    if (camposOriginais[chave]) return camposOriginais[chave];
    var grupos = obterGruposRuntime();
    var g = grupos && grupos[grupo];
    if (!g || !Array.isArray(g.campos)) return null;
    var c = g.campos.find(function (x) { return x.id === fid; });
    if (!c) return null;
    // clona ANTES de qualquer mutacao. So funciona se chamado antes do PUT.
    camposOriginais[chave] = JSON.parse(JSON.stringify(c));
    return camposOriginais[chave];
  }

  function restaurarCampoOriginal(grupo, fid) {
    var chave = grupo + "." + fid;
    var snap = camposOriginais[chave];
    if (!snap) return;
    var grupos = obterGruposRuntime();
    var g = grupos && grupos[grupo];
    if (!g) return;
    var idx = g.campos.findIndex(function (x) { return x.id === fid; });
    if (idx >= 0) g.campos[idx] = JSON.parse(JSON.stringify(snap));
  }

  function aplicarOverrideEmMemoria(grupo, fid, patch) {
    var grupos = obterGruposRuntime();
    var g = grupos && grupos[grupo];
    if (!g || !Array.isArray(g.campos)) return;
    var campo = g.campos.find(function (c) { return c.id === fid; });
    if (!campo) return;
    if (patch.label !== undefined && patch.label !== null) campo.label = patch.label;
    if (patch.unidade !== undefined) campo.unidade = patch.unidade || "";
    if (patch.ex !== undefined) campo.ex = patch.ex || "";
    if (patch.req !== undefined) campo.req = !!patch.req;
  }

  function abrirEditorPergunta(grupo, fid) {
    var dlg = document.getElementById("sapger-edit-field-dialog");
    if (!dlg) return;
    var grupos = obterGruposRuntime();
    var g = grupos && grupos[grupo];
    if (!g) return;
    var campo = g.campos.find(function (c) { return c.id === fid; });
    if (!campo) return;
    snapshotCampoOriginal(grupo, fid);
    dlg.dataset.grupo = grupo;
    dlg.dataset.fid = fid;
    dlg.querySelector("#sapger-field-ctx").textContent = (g.nome || grupo) + "  \u203a  " + fid;
    var f = dlg.querySelector("#sapger-field-form");
    f.label.value = campo.label || "";
    f.unidade.value = campo.unidade || "";
    f.ex.value = campo.ex || "";
    f.req.checked = !!campo.req;
    var lista = dlg.querySelector("#sapger-lista-unidades-editor");
    var mapaUnidades = obterUnidadesRuntime();
    if (lista && mapaUnidades) {
      var unidades = [];
      Object.keys(mapaUnidades).forEach(function (familia) {
        (mapaUnidades[familia] || []).forEach(function (unidade) {
          if (unidades.indexOf(unidade) === -1) unidades.push(unidade);
        });
      });
      lista.innerHTML = unidades.map(function (unidade) {
        return '<option value="' + escapeHtml(unidade) + '"></option>';
      }).join("");
    }
    // Popular escopo (produtos que tem esta pergunta)
    popularEscopoDialog(dlg, grupo, fid);
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  }

  // Lista todos os grupos que possuem um campo com id = fid.
  // Retorna array de {key, nome}. Ordenado por nome.
  function listarGruposComCampo(fid) {
    var grupos = obterGruposRuntime() || {};
    var lista = [];
    Object.keys(grupos).forEach(function (key) {
      var g = grupos[key];
      if (!g || !Array.isArray(g.campos)) return;
      if (g.campos.some(function (c) { return c && c.id === fid; })) {
        lista.push({ key: key, nome: g.nome || key });
      }
    });
    lista.sort(function (a, b) { return String(a.nome).localeCompare(String(b.nome), "pt-BR"); });
    return lista;
  }

  function popularEscopoDialog(dlg, grupoAtual, fid) {
    var container = dlg.querySelector("#sapger-field-scope");
    var modeSel = dlg.querySelector("#sapger-field-scope-mode");
    var listaEl = dlg.querySelector("#sapger-field-scope-list");
    var countEl = dlg.querySelector("#sapger-field-scope-count");
    if (!container || !modeSel || !listaEl) return;
    var grupos = listarGruposComCampo(fid);
    if (countEl) countEl.textContent = String(grupos.length);
    listaEl.innerHTML = grupos.map(function (g) {
      var checked = g.key === grupoAtual ? " checked" : "";
      return (
        '<label class="sapger-scope-item">' +
          '<input type="checkbox" name="scopeGrupo" value="' + escapeHtml(g.key) + '"' + checked + '>' +
          '<span>' + escapeHtml(g.nome) + '</span>' +
        '</label>'
      );
    }).join("");
    // Se aparece em 1 so produto, esconde o seletor de escopo (nao ha o que escolher)
    if (grupos.length <= 1) {
      container.hidden = true;
      modeSel.value = "one";
    } else {
      container.hidden = false;
      modeSel.value = "one";
      listaEl.hidden = true;
    }
    // Handler do select (idempotente: substitui listener via property).
    modeSel.onchange = function () {
      var v = modeSel.value;
      if (v === "pick") {
        listaEl.hidden = false;
      } else {
        listaEl.hidden = true;
      }
      if (v === "all") {
        // marca todos automaticamente (visualmente representa a escolha)
        Array.prototype.forEach.call(listaEl.querySelectorAll('input[name="scopeGrupo"]'), function (cb) { cb.checked = true; });
      } else if (v === "one") {
        Array.prototype.forEach.call(listaEl.querySelectorAll('input[name="scopeGrupo"]'), function (cb) {
          cb.checked = cb.value === grupoAtual;
        });
      }
    };
  }

  // Retorna a lista final de grupos-alvo baseado no seletor de escopo.
  function grupasAlvoEscopo(dlg, grupoAtual) {
    var modeSel = dlg.querySelector("#sapger-field-scope-mode");
    var listaEl = dlg.querySelector("#sapger-field-scope-list");
    var container = dlg.querySelector("#sapger-field-scope");
    if (!modeSel || container.hidden) return [grupoAtual];
    var modo = modeSel.value;
    if (modo === "one") return [grupoAtual];
    var checks = listaEl ? Array.prototype.slice.call(listaEl.querySelectorAll('input[name="scopeGrupo"]:checked')) : [];
    var grupos = checks.map(function (cb) { return cb.value; });
    if (!grupos.length) return [grupoAtual];
    return grupos;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function showToast(tipo, titulo, msg) {
    // Reaproveita o toast() do rev-04.html se existir; caso contrario, console.
    if (typeof window.toast === "function") {
      window.toast(tipo, titulo, msg);
    } else {
      console[tipo === "err" ? "error" : "log"]("[" + titulo + "] " + msg);
    }
  }
})();
