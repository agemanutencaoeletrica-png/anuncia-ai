// Painel do dono — ✉️ COMUNICADOS: guarda o comunicado, mostra todos os contatos e redes dos clientes e envia por
// WhatsApp (link por cliente), e-mail (função "comunicado-email") e faixa dentro do app. Só chega a quem não desligou
// "receber novidades e comunicados" (empresas.aceita_comunicados). SQL: supabase/comunicados.sql
(function () {
  "use strict";
  var A = window.AN, esc = A.esc, $ = A.$, $$ = A.$$;
  var LISTA = null, semSql = false, SEL = "", ALVO = "todos", marcados = {}, sb = null, S = null, CONT = null;
  var ALVOS = { todos: "Todos (menos cancelados)", teste: "Em teste grátis", ativa: "Assinatura ativa", bloqueada: "Bloqueados (vencidos)" };
  var ALVO_APP = { todos: "todos os clientes", teste: "quem está em teste", ativa: "quem tem assinatura ativa", bloqueada: "quem está bloqueado" };
  // endereço base de cada rede quando o cliente digitou só o @
  var BASE = { facebook: "https://facebook.com/", tiktok: "https://tiktok.com/@", youtube: "https://youtube.com/@", x: "https://x.com/", threads: "https://threads.net/@", pinterest: "https://pinterest.com/", telegram: "https://t.me/" };
  var NOMES = { facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube", telegram: "Telegram", kwai: "Kwai", threads: "Threads", linkedin: "LinkedIn", x: "X", pinterest: "Pinterest" };

  function q(p) { return Promise.resolve(p).then(function (r) { if (r && r.error) throw r.error; return r ? r.data : null; }); }
  function sa(t) { return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function arroba(t) { return String(t || "").trim().replace(/^@+/, "").replace(/^https?:\/\/[^/]+\//i, "").replace(/[/?#].*$/, ""); }
  function linkRede(rede, v) {
    v = String(v || "").trim(); if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    return BASE[rede] ? BASE[rede] + arroba(v) : "";
  }
  function linkInsta(v) { v = String(v || "").trim(); if (!v) return ""; return /^https?:\/\//i.test(v) ? v : "https://instagram.com/" + arroba(v); }
  function aceita(e) { return e.aceita_comunicados !== false; }
  function amanha(n) { var d = new Date(); d.setDate(d.getDate() + n); var p = function (v) { return (v < 10 ? "0" : "") + v; }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function dBR(v) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || "")); return m ? m[3] + "/" + m[2] + "/" + m[1] : (v ? A.data(v) : ""); }

  function carregar(depois) {
    q(sb.from("comunicados").select("*").order("criado_em", { ascending: false }).limit(100)).then(function (l) { LISTA = l || []; semSql = false; }, function () { LISTA = []; semSql = true; })
      .then(depois);
  }
  function atual() { return (LISTA || []).filter(function (x) { return x.id === SEL; })[0] || null; }
  // clientes do público escolhido (cancelados nunca entram)
  function publico() {
    return (S.emp || []).filter(function (e) { return e.status !== "cancelada" && (ALVO === "todos" || e.status === ALVO); });
  }
  function msgZap(e, c) {
    return "Olá, " + (e.nome || "") + "! Aqui é do Anuncia Aí.\n\n*" + c.titulo + "*\n" + c.texto +
      "\n\nSe não quiser receber novidades, é só desligar em Minha marca, no app.";
  }

  function ver(c, supa, estado) {
    sb = supa; S = estado; CONT = c;
    c.innerHTML = '<div class="cartao"><div class="mudo">Carregando...</div></div>';
    if (LISTA === null) carregar(function () { desenhar(); }); else desenhar();
  }

  function desenhar() {
    var c = CONT;
    var alvoOps = Object.keys(ALVOS).map(function (k) { return '<option value="' + k + '">' + esc(ALVOS[k]) + "</option>"; }).join("");
    c.innerHTML =
      '<div class="cartao"><h2>✉️ Comunicados</h2>' +
      '<p class="mudo peq">Escreva uma vez e use nos três canais: <b>faixa dentro do app</b>, <b>e-mail</b> e <b>WhatsApp</b> (um link por cliente: o senhor toca em enviar). ' +
      'Instagram e outras redes não aceitam envio automático: abra o perfil pelo link e mande a mensagem à mão. Só recebe quem <b>não desligou</b> “novidades e comunicados”.</p>' +
      (semSql ? '<div class="aviso erro">Falta rodar o <b>supabase/comunicados.sql</b> no SQL Editor do Supabase. Sem ele não dá para guardar comunicados nem mostrar a faixa no app; a lista de contatos e o WhatsApp abaixo funcionam.</div>' : "") +
      '<label for="co-tit">Título</label><input id="co-tit" maxlength="120" placeholder="Ex.: Novos modelos de arte para o Natal">' +
      '<label for="co-txt">Mensagem</label><textarea id="co-txt" rows="5" maxlength="1500" placeholder="Escreva curto e direto. Ex.: Chegaram 12 modelos novos na aba Criar arte. Toque em Criar arte e escolha o seu."></textarea>' +
      '<div class="duas"><div><label for="co-alvo">Faixa no app para</label><select id="co-alvo">' + alvoOps + '</select></div>' +
      '<div><label for="co-ate">Some do app em</label><input type="date" id="co-ate" value="' + amanha(14) + '"></div></div>' +
      '<label class="marca-linha" style="font-weight:400"><input type="checkbox" id="co-app" checked> Mostrar como faixa dentro do app</label>' +
      '<div id="co-msg"></div><div class="acoes"><button class="prim" id="co-salvar"' + (semSql ? " disabled" : "") + '>💾 Guardar comunicado</button></div></div>' +
      '<div class="cartao"><h3>Comunicados guardados</h3><div id="co-lista"></div></div>' +
      '<div class="cartao"><h3>Quem vai receber</h3><div id="co-dest"></div></div>';
    $("#co-salvar", c).onclick = salvar;
    listaGuardados(); destinatarios();
  }

  function salvar() {
    var c = CONT, b = this, tit = $("#co-tit", c).value.trim(), txt = $("#co-txt", c).value.trim();
    if (!tit || !txt) { $("#co-msg", c).innerHTML = '<div class="aviso erro">Escreva o título e a mensagem.</div>'; return; }
    A.ocupado(b, true, "Guardando...");
    q(sb.from("comunicados").insert({ titulo: tit, texto: txt, alvo: $("#co-alvo", c).value, no_app: $("#co-app", c).checked, ate: $("#co-ate", c).value || null }).select().single()).then(function (n) {
      LISTA.unshift(n); SEL = n.id; ALVO = n.alvo === "todos" ? "todos" : n.alvo; marcados = {};
      A.avisar("Comunicado guardado" + (n.no_app ? " e no ar dentro do app" : ""), "ok"); desenhar();
    }).catch(function (e) { A.ocupado(b, false); $("#co-msg", c).innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
  }

  function listaGuardados() {
    var box = $("#co-lista", CONT);
    if (!LISTA || !LISTA.length) { box.innerHTML = '<p class="mudo peq">Nenhum comunicado ainda.</p>'; return; }
    box.innerHTML = LISTA.map(function (x) {
      var no = x.no_app && (!x.ate || x.ate >= amanha(0));
      return '<div class="cartao" style="margin:8px 0;' + (x.id === SEL ? "border:2px solid #7c3aed" : "") + '"><b>' + esc(x.titulo) + '</b> <span class="mudo peq">· ' + A.data(x.criado_em) + "</span>" +
        '<div class="peq" style="white-space:pre-wrap;margin:4px 0">' + esc(x.texto) + "</div>" +
        '<div class="peq mudo">' + (no ? "🟢 no app para " + esc(ALVO_APP[x.alvo] || x.alvo) + (x.ate ? " até " + esc(dBR(x.ate)) : "") : "⚪ fora do app") + "</div>" +
        '<div class="acoes" style="margin-top:6px"><button class="peq' + (x.id === SEL ? " prim" : "") + '" data-usar="' + x.id + '">' + (x.id === SEL ? "✔ Em uso abaixo" : "Usar nos envios abaixo") + "</button>" +
        '<button class="peq" data-app="' + x.id + '">' + (x.no_app ? "⏸ Tirar do app" : "▶ Pôr no app") + '</button><button class="peq" data-del="' + x.id + '">🗑</button></div></div>';
    }).join("");
    $$("[data-usar]", box).forEach(function (b) { b.onclick = function () { SEL = b.dataset.usar; var x = atual(); ALVO = x && x.alvo !== "todos" ? x.alvo : ALVO; marcados = {}; listaGuardados(); destinatarios(); }; });
    $$("[data-app]", box).forEach(function (b) {
      b.onclick = function () {
        var x = LISTA.filter(function (y) { return y.id === b.dataset.app; })[0], novo = !x.no_app;
        q(sb.from("comunicados").update({ no_app: novo, ate: novo && (!x.ate || x.ate < amanha(0)) ? amanha(14) : x.ate }).eq("id", x.id).select().single()).then(function (n) {
          LISTA = LISTA.map(function (y) { return y.id === n.id ? n : y; }); A.avisar(novo ? "No ar dentro do app" : "Tirado do app", "ok"); listaGuardados();
        }).catch(function (e) { A.avisar(A.msgErro(e), "erro"); });
      };
    });
    $$("[data-del]", box).forEach(function (b) {
      b.onclick = function () {
        if (!window.confirm("Apagar este comunicado? A faixa some do app. Os e-mails já enviados continuam registrados em Avisos enviados.")) return;
        q(sb.from("comunicados").delete().eq("id", b.dataset.del)).then(function () {
          LISTA = LISTA.filter(function (y) { return y.id !== b.dataset.del; }); if (SEL === b.dataset.del) SEL = ""; listaGuardados(); destinatarios();
        }).catch(function (e) { A.avisar(A.msgErro(e), "erro"); });
      };
    });
  }

  function csv(lista) {
    var q2 = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
    var cab = ["Nome", "E-mail", "WhatsApp", "Instagram", "Site"].concat(Object.keys(NOMES).map(function (k) { return NOMES[k]; }), ["Ramo", "Cidade", "Situação", "Válido até", "Aceita comunicados"]);
    var linhas = [cab.map(q2).join(";")].concat(lista.map(function (e) {
      var r = e.redes || {};
      return [e.nome, e.email, e.whatsapp, e.instagram, e.site].concat(Object.keys(NOMES).map(function (k) { return r[k] || ""; }), [e.ramo, e.cidade, e.status, e.valido_ate ? dBR(e.valido_ate) : "", aceita(e) ? "sim" : "não"]).map(q2).join(";");
    }));
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + linhas.join("\r\n")], { type: "text/csv;charset=utf-8" })); a.download = "contatos-clientes-anuncia-ai.csv";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function destinatarios() {
    var box = $("#co-dest", CONT), lista = publico(), com = atual();
    var ok = lista.filter(aceita);
    var alvoOps = Object.keys(ALVOS).map(function (k) { return '<option value="' + k + '"' + (k === ALVO ? " selected" : "") + ">" + esc(ALVOS[k]) + "</option>"; }).join("");
    box.innerHTML = '<div class="filtros"><select id="co-f-alvo" aria-label="Público">' + alvoOps + '</select></div>' +
      '<p class="mudo peq">' + lista.length + " cliente(s) neste público · <b>" + ok.length + "</b> aceitam comunicados · " + (lista.length - ok.length) + " desligaram (não recebem)." +
      (com ? " Mensagem em uso: <b>" + esc(com.titulo) + "</b>." : " <b>Guarde ou escolha um comunicado acima</b> para liberar os envios.") + "</p>" +
      '<div class="acoes"><button class="peq" id="co-todos">Marcar todos</button><button class="peq" id="co-nenhum">Desmarcar</button><button class="peq" id="co-csv">⬇️ Baixar contatos (planilha)</button>' +
      '<button class="prim peq" id="co-email"' + (com ? "" : " disabled") + '>✉️ Enviar por e-mail aos marcados</button></div>' +
      '<div class="tabela"><table><thead><tr><th></th><th>Cliente</th><th>Situação</th><th>Contatos e redes</th></tr></thead><tbody>' +
      (lista.length ? lista.map(function (e) {
        var r = e.redes || {}, links = [];
        if (e.email) links.push(aceita(e) ? '<a href="mailto:' + esc(e.email) + '">✉️ ' + esc(e.email) + "</a>" : "✉️ " + esc(e.email));
        if (e.whatsapp) links.push(aceita(e) && com ? '<a target="_blank" rel="noopener" href="' + esc(A.linkZap(e.whatsapp, msgZap(e, com))) + '">📲 ' + esc(e.whatsapp) + "</a>" : "📞 " + esc(e.whatsapp));
        if (e.instagram) links.push('<a target="_blank" rel="noopener" href="' + esc(linkInsta(e.instagram)) + '">📷 ' + esc(e.instagram) + "</a>");
        if (e.site) links.push(/^https?:\/\//i.test(e.site) ? '<a target="_blank" rel="noopener" href="' + esc(e.site) + '">🌐 site</a>' : "🌐 " + esc(e.site));
        Object.keys(NOMES).forEach(function (k) { if (!r[k]) return; var l = linkRede(k, r[k]); links.push(l ? '<a target="_blank" rel="noopener" href="' + esc(l) + '">' + esc(NOMES[k]) + "</a>" : esc(NOMES[k] + ": " + r[k])); });
        return '<tr' + (aceita(e) ? "" : ' style="opacity:.55"') + '><td><input type="checkbox" data-co-sel="' + e.id + '"' + (marcados[e.id] ? " checked" : "") + (aceita(e) ? "" : " disabled") + ' aria-label="Marcar ' + esc(e.nome) + '"></td>' +
          "<td><b>" + esc(e.nome) + '</b><div class="peq mudo">' + esc([e.ramo, e.cidade].filter(Boolean).join(" · ")) + "</div>" + (aceita(e) ? "" : '<div class="peq">🚫 desligou comunicados</div>') + "</td>" +
          "<td>" + esc(e.status) + "</td><td class=\"peq\">" + (links.join("<br>") || "—") + "</td></tr>";
      }).join("") : '<tr><td colspan="4" class="mudo">Nenhum cliente neste público.</td></tr>') + "</tbody></table></div>";
    $("#co-f-alvo", box).onchange = function () { ALVO = this.value; marcados = {}; destinatarios(); };
    $$("[data-co-sel]", box).forEach(function (i) { i.onchange = function () { marcados[i.dataset.coSel] = i.checked; }; });
    $("#co-todos", box).onclick = function () { ok.forEach(function (e) { marcados[e.id] = true; }); destinatarios(); };
    $("#co-nenhum", box).onclick = function () { marcados = {}; destinatarios(); };
    $("#co-csv", box).onclick = function () { csv(lista); };
    $("#co-email", box).onclick = function () {
      var ids = ok.filter(function (e) { return marcados[e.id] && e.email; }).map(function (e) { return e.id; });
      if (!ids.length) { A.avisar("Marque ao menos um cliente (que aceite comunicados e tenha e-mail).", "erro"); return; }
      if (!window.confirm("Enviar “" + com.titulo + "” por e-mail para " + ids.length + " cliente(s)?")) return;
      var b = this; A.ocupado(b, true, "Enviando...");
      Promise.resolve(sb.functions.invoke("comunicado-email", { body: { comunicado_id: com.id, ids: ids } })).then(function (r) {
        A.ocupado(b, false);
        if (r.error) throw r.error;
        var d = r.data || {};
        A.avisar("✉️ " + (d.enviados || 0) + " enviado(s)" + (d.ja_enviados ? ", " + d.ja_enviados + " já recebido(s) antes" : "") + (d.pulados ? ", " + d.pulados + " pulado(s)" : "") + (d.erros && d.erros.length ? ", " + d.erros.length + " com erro" : ""), d.erros && d.erros.length ? "erro" : "ok");
        if (d.erros && d.erros.length) A.avisar(String(d.erros[0]).slice(0, 160), "erro");
      }).catch(function (e) { A.ocupado(b, false); A.avisar("Não consegui enviar: " + A.msgErro(e) + " (a função comunicado-email está no ar?)", "erro"); });
    };
  }

  window.AN_COMUNICADOS = { ver: ver, linkRede: linkRede, linkInsta: linkInsta };
})();
