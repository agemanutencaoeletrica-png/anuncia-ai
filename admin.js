// Anuncia Aí — painel do dono: empresas clientes, cobrança, avisos e planos.
(function () {
  "use strict";
  var A = window.AN, esc = A.esc, $ = A.$, $$ = A.$$;
  var app = $("#app"), sb = null, S = { emp: [], pag: [], av: [], planos: [] }, filtro = "todas", busca = "";

  function q(p) { return p.then(function (r) { if (r.error) throw r.error; return r.data; }); }

  function iniciar() {
    if (!A.configurado()) { A.telaSemConfig(app); return; }
    try { sb = A.cliente(); } catch (e) { app.innerHTML = '<div class="entrada aviso erro">' + esc(A.msgErro(e)) + "</div>"; return; }
    sb.auth.onAuthStateChange(function (ev) { if (ev === "SIGNED_OUT") telaLogin(); });
    sb.auth.getSession().then(function (r) { if (r.data && r.data.session) entrar(); else telaLogin(); }).catch(function () { telaLogin(); });
  }
  function telaLogin(msg) {
    app.innerHTML = '<div class="entrada"><div class="logo-g">Anuncia <span>Aí</span></div><p class="mudo" style="text-align:center">Painel do dono</p>' +
      '<form class="cartao" id="f-login"><label for="l-email">E-mail</label><input id="l-email" type="email" autocapitalize="none" autocomplete="username" required>' +
      A.campoSenha("l-senha", "Senha", "current-password") + '<div id="l-msg">' + (msg ? '<div class="aviso erro">' + esc(msg) + "</div>" : "") +
      '</div><div class="acoes"><button class="prim" type="submit">Entrar</button></div></form></div>';
    A.ligarVerSenha(app);
    $("#f-login").onsubmit = function (ev) {
      ev.preventDefault(); var b = $("button[type=submit]", this); A.ocupado(b, true, "Entrando...");
      sb.auth.signInWithPassword({ email: $("#l-email").value.trim().toLowerCase(), password: $("#l-senha").value }).then(function (r) { if (r.error) throw r.error; return entrar(); })
        .catch(function (e) { A.ocupado(b, false); $("#l-msg").innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
    };
  }
  function entrar() {
    return q(sb.rpc("eh_admin")).then(function (ok) {
      if (!ok) return sb.auth.signOut().then(function () { telaLogin("Este e-mail não é do dono do Anuncia Aí (tabela admins)."); });
      return carregar().then(montar);
    }).catch(function (e) { telaLogin(A.msgErro(e)); });
  }
  function carregar() {
    return Promise.all([
      q(sb.from("empresas").select("*").order("valido_ate")),
      q(sb.from("pagamentos").select("*").order("criado_em", { ascending: false }).limit(1000)),
      q(sb.from("avisos").select("*").order("enviado_em", { ascending: false }).limit(500)),
      q(sb.from("planos").select("*").order("ordem")),
      // sem o supabase/sugestoes.sql rodado, a aba avisa em vez de quebrar o painel
      q(sb.from("sugestoes").select("*").order("criado_em", { ascending: false }).limit(500)).catch(function () { return null; }),
      q(sb.from("interesses").select("*").order("criado_em", { ascending: false }).limit(2000)).catch(function () { return null; }),
      q(sb.from("indicacoes").select("*").order("criado_em", { ascending: false }).limit(2000)).catch(function () { return null; }),
      q(sb.from("indicacao_config").select("*").eq("id", 1).maybeSingle()).catch(function () { return null; })
    ]).then(function (r) { S.emp = r[0]; S.pag = r[1]; S.av = r[2]; S.planos = r[3]; S.sug = r[4]; S.int = r[5]; S.ind = r[6]; S.indCfg = r[7]; });
  }
  function montar() {
    app.innerHTML = '<div class="topo"><div class="marca">Anuncia <span>Aí</span></div><div class="peq">Painel do dono</div><div class="dir"><button class="peq" id="b-rec">↻</button><button class="peq" id="b-sair">Sair</button></div></div>' +
      '<nav class="abas" id="abas"></nav><main id="conteudo"></main>';
    $("#b-sair").onclick = function () { sb.auth.signOut(); };
    $("#b-rec").onclick = function () { carregar().then(function () { rota(); A.avisar("Atualizado"); }); };
    window.addEventListener("hashchange", rota); rota();
    var nv = (S.sug || []).filter(function (x) { return !x.lida; }).length;
    if (nv) A.avisar("💡 " + nv + (nv > 1 ? " sugestões novas" : " sugestão nova") + " dos clientes", "ok");
    var ap = aPagarInd();
    if (ap.length) A.avisar("💰 " + ap.length + (ap.length > 1 ? " indicações a pagar" : " indicação a pagar") + " (" + A.dinheiro(somaInd(ap)) + "). Veja em 🎁 Indicações.", "ok");
  }
  function aPagarInd() { return (S.ind || []).filter(function (x) { return x.status === "liberada"; }); }
  function somaInd(l) { return l.reduce(function (t, x) { return t + (Number(x.valor) || 0); }, 0); }
  var ABAS = [["empresas", "Empresas"], ["pagamentos", "Pagamentos"], ["indicacoes", "🎁 Indicações"], ["avisos", "Avisos enviados"], ["sugestoes", "Sugestões"], ["interessados", "✨ Interessados"], ["coletiva", "📣 Propaganda coletiva"], ["comunicados", "✉️ Comunicados"], ["funil", "📈 Funil"], ["divulgacao", "📣 Divulgação"], ["planos", "Planos"]];
  function rota() {
    var aba = location.hash.slice(1) || "empresas"; if (!ABAS.some(function (a) { return a[0] === aba; })) aba = "empresas";
    var novas = (S.sug || []).filter(function (x) { return !x.lida; }).length, ap = aPagarInd().length;
    var bol = function (n, r) { return n ? '<span class="bolinha" aria-label="' + n + " " + r + '">' + n + "</span>" : ""; };
    $("#abas").innerHTML = ABAS.map(function (a) { return '<a href="#' + a[0] + '" class="' + (a[0] === aba ? "ativa" : "") + '">' + a[1] + (a[0] === "sugestoes" ? bol(novas, "novas") : a[0] === "indicacoes" ? bol(ap, "a pagar") : "") + "</a>"; }).join("");
    document.title = (novas ? "(" + novas + ") " : "") + "Anuncia Aí — Painel";
    ({ empresas: verEmpresas, pagamentos: verPagamentos, indicacoes: verIndicacoes, avisos: verAvisos, sugestoes: verSugestoes, interessados: verInteressados, coletiva: function (c2) { window.AN_COLETIVA.ver(c2, sb); }, comunicados: function (c2) { window.AN_COMUNICADOS.ver(c2, sb, S); }, funil: function (c2) { window.AN_FUNIL.ver(c2, sb, S); }, divulgacao: function (c2) { window.AN_DIVULGACAO.ver(c2); }, planos: verPlanos })[aba]($("#conteudo"));
  }
  // cortesia: empresa ativa que nunca teve pagamento aprovado e aplicado (liberada à mão). Não conta como pagante nem na receita.
  var PERMANENTE = "2099-12-31T23:59:59.000Z";
  function permanente(e) { return e.status === "ativa" && new Date(e.valido_ate).getFullYear() >= 2090; }
  function cortesia(e) {
    if (e.status !== "ativa") return false;
    return !S.pag.some(function (p) { return p.empresa_id === e.id && p.status === "approved" && p.aplicado && !p.estornado_em; });
  }
  function nomePlano(id) { var p = S.planos.filter(function (x) { return x.id === id; })[0]; return p ? p.nome : id || "—"; }
  function selo(e) {
    var s = A.situacao(e);
    if (e.status === "cancelada") return '<span class="selo">cancelada</span>';
    if (s.bloqueada) return '<span class="selo critico">bloqueada</span>';
    if (s.teste) return '<span class="selo atencao">teste · ' + s.dias + "d</span>";
    if (s.dias <= 5 && !s.cartao) return '<span class="selo atencao">vence em ' + s.dias + "d</span>";
    if (cortesia(e)) return '<span class="selo">' + (permanente(e) ? "ativa · cortesia permanente" : "ativa · cortesia") + "</span>";
    return '<span class="selo bom">ativa' + (s.cartao ? " · cartão" : "") + "</span>";
  }
  function msgCobranca(e) {
    var s = A.situacao(e), app = location.href.replace(/admin\.html.*$/, "app.html#assinatura");
    return "Olá, " + e.nome + "! Aqui é do Anuncia Aí. " + (s.bloqueada ? "Seu acesso está pausado por falta de pagamento." :
      (s.teste ? "Seu teste grátis termina em " : "Sua assinatura vence em ") + A.data(e.valido_ate) + ".") + " Para pagar (Pix ou cartão): " + app;
  }

  function verEmpresas(c) {
    var agora = Date.now(), ativas = S.emp.filter(function (e) { return A.situacao(e).liberado && e.status === "ativa"; });
    var ativos = ativas.filter(function (e) { return !cortesia(e); }), cortesias = ativas.length - ativos.length;
    var receita = ativos.reduce(function (t, e) { var p = S.planos.filter(function (x) { return x.id === e.plano; })[0]; return t + (p ? p.preco / p.meses : 0); }, 0);
    var mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
    var recebido = S.pag.filter(function (p) { return p.status === "approved" && new Date(p.pago_em || p.criado_em) >= mes; }).reduce(function (t, p) { return t + Number(p.valor || 0); }, 0);
    var vencendo = S.emp.filter(function (e) { var s = A.situacao(e); return s.liberado && s.dias <= 5; });
    // clientes parados: cadastrados há 1 a 14 dias, em teste, que nunca criaram arte (precisa do supabase/atividade.sql)
    var temAtiv = S.emp.some(function (e) { return "primeira_arte_em" in e; });
    var parados = temAtiv ? S.emp.filter(function (e) { var d = (agora - new Date(e.criado_em)) / 86400000; return e.status === "teste" && !e.primeira_arte_em && d >= 1 && d <= 14; }) : [];
    var avisoParados = parados.length ? '<div class="aviso">⚠️ <b>' + parados.length + " cliente(s) parado(s)</b>: se cadastraram e ainda não criaram nenhuma arte. Chame no WhatsApp para ajudar:<br>" +
      parados.map(function (e) {
        var t = "Olá, " + (e.nome || "") + "! Aqui é do Anuncia Aí. Vi que você já fez o cadastro. Posso te ajudar a criar a sua primeira arte? É rápido: me diga o que você quer divulgar que eu te oriento. 😊";
        return (e.whatsapp ? '<a class="botao peq zap" target="_blank" rel="noopener" href="' + esc(A.linkZap(e.whatsapp, t)) + '">📲 ' + esc(e.nome || "") + "</a> " : "<span>" + esc(e.nome || "") + " (sem WhatsApp)</span> ");
      }).join("") + "</div>" : (temAtiv ? "" : '<div class="aviso peq">Para ver os clientes que se cadastraram e não criaram arte, rode o <b>supabase/atividade.sql</b> no SQL Editor.</div>');
    c.innerHTML = avisoParados + '<div class="grade">' +
      lad("Empresas", S.emp.length, "cadastradas") + lad("Pagantes", ativos.length, "ativas") + (cortesias ? lad("Cortesia", cortesias, "sem cobrança") : "") + lad("Em teste", S.emp.filter(function (e) { return A.situacao(e).liberado && e.status === "teste"; }).length, "grátis") +
      lad("Bloqueadas", S.emp.filter(function (e) { return A.situacao(e).bloqueada; }).length, "sem pagar") + lad("Receita/mês", A.dinheiro(receita), "estimada") + lad("Recebido", A.dinheiro(recebido), "neste mês") + "</div>" +
      (vencendo.length ? '<div class="aviso">⏰ <b>' + vencendo.length + "</b> empresa(s) vencem nos próximos 5 dias. Os avisos automáticos saem por e-mail/WhatsApp; use 📲 para mandar um lembrete seu.</div>" : "") +
      '<div class="cartao"><div class="linha" style="margin-bottom:8px"><select id="fe-f" style="width:auto"><option value="todas">Todas</option><option value="vencendo">Vencem em até 5 dias</option>' +
      '<option value="teste">Em teste</option><option value="ativas">Ativas</option><option value="bloqueadas">Bloqueadas</option></select><input id="fe-b" type="search" placeholder="Buscar nome, e-mail, cidade" style="flex:1"></div>' +
      '<div class="tabela"><table><thead><tr><th>Empresa</th><th>Situação</th><th>Vence</th><th>Plano</th><th>Contato</th></tr></thead><tbody id="fe-l"></tbody></table></div></div>';
    $("#fe-f").value = filtro; $("#fe-b").value = busca;
    $("#fe-f").onchange = function () { filtro = this.value; listar(); };
    $("#fe-b").oninput = function () { busca = this.value.toLowerCase(); listar(); };
    function listar() {
      var l = S.emp.filter(function (e) {
        var s = A.situacao(e);
        if (filtro === "vencendo" && !(s.liberado && s.dias <= 5)) return false;
        if (filtro === "teste" && !(s.liberado && e.status === "teste")) return false;
        if (filtro === "ativas" && !(s.liberado && e.status === "ativa")) return false;
        if (filtro === "bloqueadas" && !s.bloqueada) return false;
        return !busca || [e.nome, e.email, e.cidade, e.ramo].join(" ").toLowerCase().indexOf(busca) >= 0;
      });
      $("#fe-l").innerHTML = l.length ? l.map(function (e) {
        return '<tr class="clic" data-emp="' + e.id + '"><td><b>' + esc(e.nome) + '</b><div class="mudo peq">' + esc(e.email) + (e.cidade ? " · " + esc(e.cidade) : "") + "</div></td><td>" + selo(e) +
          "</td><td>" + A.data(e.valido_ate) + "</td><td>" + esc(nomePlano(e.plano)) + "</td><td>" +
          (e.whatsapp ? '<a class="botao peq zap" target="_blank" rel="noopener" data-para="1" href="' + esc(A.linkZap(e.whatsapp, msgCobranca(e))) + '">📲</a> ' : "") +
          '<a class="botao peq" data-para="1" href="mailto:' + esc(e.email) + "?subject=" + encodeURIComponent("Anuncia Aí — sua assinatura") + "&body=" + encodeURIComponent(msgCobranca(e)) + '">✉</a></td></tr>';
      }).join("") : '<tr><td colspan="5" class="vazio">Nenhuma empresa.</td></tr>';
      $$("[data-para]").forEach(function (a) { a.onclick = function (ev) { ev.stopPropagation(); }; });
      $$("[data-emp]").forEach(function (t) { t.onclick = function () { abrirEmpresa(t.dataset.emp); }; });
    }
    listar();
  }
  function lad(r, v, d) { return '<div class="ladrilho"><div class="r">' + r + '</div><div class="v">' + v + '</div><div class="d">' + d + "</div></div>"; }

  function abrirEmpresa(id) {
    var e = S.emp.filter(function (x) { return x.id === id; })[0];
    var pags = S.pag.filter(function (p) { return p.empresa_id === id; }), avs = S.av.filter(function (a) { return a.empresa_id === id; });
    var j = A.janela('<div class="linha">' + selo(e) + '<span class="mudo peq">cliente desde ' + A.data(e.criado_em) + "</span></div>" +
      '<p><b>' + esc(e.email) + "</b>" + (e.whatsapp ? " · " + esc(e.whatsapp) : "") + (e.instagram ? " · " + esc(e.instagram) : "") + "<br>" + esc([e.ramo, e.cidade].filter(Boolean).join(" · ")) + "</p>" +
      '<p>Válido até <b>' + A.dataHora(e.valido_ate) + "</b> · plano " + esc(nomePlano(e.plano)) + " · " + (e.metodo === "cartao" ? "cartão (automático)" : e.metodo === "pix" ? "Pix" : "sem forma de pagamento") + "</p>" +
      '<div class="acoes"><button data-dias="7">+7 dias</button><button data-dias="30">+30 dias</button><button class="bom" id="em-lib">Liberar</button><button id="em-perm" title="Libera sem cobrança, sem data para acabar e sem avisos de vencimento">♾ Cortesia permanente</button><button class="perigo" id="em-blq">Bloquear</button></div>' +
      '<div class="linha" style="margin-top:8px;flex-wrap:wrap;gap:8px;align-items:end"><div><label for="em-data" class="peq">Definir vencimento</label><input type="date" id="em-data" value="' + (new Date(e.valido_ate).getFullYear() < 2090 ? new Date(new Date(e.valido_ate).getTime() - 3 * 3600000).toISOString().slice(0, 10) : "") + '"></div>' +
      '<div><label for="em-st" class="peq">Situação</label><select id="em-st"><option value="teste"' + (e.status === "teste" ? " selected" : "") + '>Teste grátis</option><option value="ativa"' + (e.status !== "teste" ? " selected" : "") + '>Ativa</option></select></div><button id="em-def">Definir</button></div>' +
      '<label for="em-obs">Anotação (só você vê)</label><textarea id="em-obs" rows="2">' + esc(e.observacao || "") + '</textarea><button class="peq" id="em-sobs" style="margin-top:6px">Salvar anotação</button>' +
      "<h3 style='margin-top:16px'>Pagamentos</h3>" + (pags.length ? '<div class="tabela"><table><tbody>' + pags.map(function (p) {
        return "<tr><td>" + A.dataHora(p.pago_em || p.criado_em) + "</td><td>" + esc(p.tipo) + "</td><td>" + A.dinheiro(p.valor) + "</td><td>" + esc(p.status) + (p.aplicado ? " ✔" : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>" : '<p class="mudo peq">Nenhum.</p>') +
      "<h3 style='margin-top:16px'>Avisos enviados</h3>" + (avs.length ? '<div class="tabela"><table><tbody>' + avs.map(function (a) {
        return "<tr><td>" + A.dataHora(a.enviado_em) + "</td><td>" + esc(a.tipo) + "</td><td>" + esc(a.canal) + "</td><td>" + (a.ok ? '<span class="selo bom">enviado</span>' : '<span class="selo critico">' + esc(a.erro || "falhou") + "</span>") + "</td></tr>";
      }).join("") + "</tbody></table></div>" : '<p class="mudo peq">Nenhum.</p>'), { titulo: e.nome, larga: true });
    var el = j.el;
    function salvar(dados, msg) {
      return q(sb.from("empresas").update(dados).eq("id", id).select().single()).then(function (n) {
        S.emp = S.emp.map(function (x) { return x.id === id ? n : x; }); j.fechar(); A.avisar(msg, "ok"); rota(); abrirEmpresa(id);
      }).catch(function (er) { A.avisar(A.msgErro(er), "erro"); });
    }
    $$("[data-dias]", el).forEach(function (b) {
      b.onclick = function () {
        var base = Math.max(Date.now(), new Date(e.valido_ate).getTime()), n = new Date(base + Number(b.dataset.dias) * A.DIA);
        if (!window.confirm("Dar +" + b.dataset.dias + " dias para " + e.nome + "?")) return;
        salvar({ valido_ate: n.toISOString(), status: e.status === "teste" ? "teste" : "ativa" }, "+" + b.dataset.dias + " dias");
      };
    });
    $("#em-lib", el).onclick = function () { salvar({ status: "ativa", valido_ate: new Date(Math.max(Date.now() + A.DIA, new Date(e.valido_ate).getTime())).toISOString() }, "Liberada"); };
    $("#em-def", el).onclick = function () {
      var d = $("#em-data", el).value, st = $("#em-st", el).value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { A.avisar("Escolha a data de vencimento.", "erro"); return; }
      var fim = new Date(d + "T23:59:59-03:00");
      if (isNaN(fim.getTime())) { A.avisar("Data inválida.", "erro"); return; }
      if (fim.getTime() < Date.now() && !window.confirm("Essa data já passou: " + e.nome + " ficará BLOQUEADA agora. Continuar?")) return;
      if (!window.confirm("Definir o vencimento de " + e.nome + " para " + d.split("-").reverse().join("/") + " (" + (st === "teste" ? "teste grátis" : "ativa") + ")?")) return;
      var dados = { status: st, valido_ate: fim.toISOString() };
      if (fim.getFullYear() < 2090 && e.observacao && e.observacao.indexOf("Cortesia permanente") >= 0) dados.observacao = e.observacao.replace(/\s*\|?\s*Cortesia permanente \(dono, [0-9\/]+\)/, "").trim() || null;
      salvar(dados, "Vencimento definido");
    };
    $("#em-perm", el).onclick = function () {
      if (!window.confirm("Deixar " + e.nome + " como CORTESIA PERMANENTE (sem cobrança e sem data para acabar)? Para desfazer depois use Bloquear ou dê uma nova data.")) return;
      var nota = "Cortesia permanente (dono, " + new Date().toLocaleDateString("pt-BR") + ")";
      salvar({ status: "ativa", valido_ate: PERMANENTE, observacao: e.observacao && e.observacao.indexOf("Cortesia permanente") < 0 ? e.observacao + " | " + nota : (e.observacao || nota) }, "Cortesia permanente ligada");
    };
    $("#em-blq", el).onclick = function () { if (window.confirm("Bloquear " + e.nome + " agora?")) salvar({ status: "bloqueada" }, "Bloqueada"); };
    $("#em-sobs", el).onclick = function () { salvar({ observacao: $("#em-obs", el).value.trim() || null }, "Anotação salva"); };
  }

  function verPagamentos(c) {
    var nome = function (id) { var e = S.emp.filter(function (x) { return x.id === id; })[0]; return e ? e.nome : "—"; };
    c.innerHTML = '<div class="cartao"><h2>Pagamentos</h2><div class="tabela" style="margin-top:10px"><table><thead><tr><th>Data</th><th>Empresa</th><th>Forma</th><th>Valor</th><th>Situação</th></tr></thead><tbody>' +
      (S.pag.length ? S.pag.map(function (p) {
        return "<tr><td>" + A.dataHora(p.pago_em || p.criado_em) + "</td><td>" + esc(nome(p.empresa_id)) + "</td><td>" + esc(p.tipo) + "</td><td>" + A.dinheiro(p.valor) + "</td><td>" +
          (p.status === "approved" ? '<span class="selo bom">pago</span>' : '<span class="selo">' + esc(p.status) + "</span>") + "</td></tr>";
      }).join("") : '<tr><td colspan="5" class="vazio">Nenhum pagamento ainda.</td></tr>') + "</tbody></table></div></div>";
  }
  function verAvisos(c) {
    var nome = function (id) { var e = S.emp.filter(function (x) { return x.id === id; })[0]; return e ? e.nome : "—"; };
    var rot = { d5: "5 dias antes", d3: "3 dias antes", d1: "véspera", bloqueio: "bloqueio", cartao_falhou: "cartão não passou", novo: "cliente novo (aviso ao dono)", parado: "cliente parado (aviso ao dono)", lembrete: "lembrete de postar" };
    c.innerHTML = '<div class="cartao"><h2>Avisos enviados</h2><p class="mudo peq">A cobrança diária avisa 5, 3 e 1 dia antes do vencimento e no bloqueio, por e-mail e WhatsApp (se configurado).</p>' +
      '<div class="tabela"><table><thead><tr><th>Quando</th><th>Empresa</th><th>Aviso</th><th>Canal</th><th>Resultado</th></tr></thead><tbody>' +
      (S.av.length ? S.av.map(function (a) {
        return "<tr><td>" + A.dataHora(a.enviado_em) + "</td><td>" + esc(nome(a.empresa_id)) + "</td><td>" + esc(rot[a.tipo] || a.tipo) + "</td><td>" + esc(a.canal) + "</td><td>" +
          (a.ok ? '<span class="selo bom">enviado</span>' : '<span class="selo critico">' + esc(a.erro || "falhou") + "</span>") + "</td></tr>";
      }).join("") : '<tr><td colspan="5" class="vazio">Nenhum aviso ainda.</td></tr>') + "</tbody></table></div></div>";
  }
  // 🎁 indicações: quem indicou, quem foi indicado e o que falta pagar
  function verIndicacoes(c) {
    if (!S.ind) { c.innerHTML = '<div class="cartao"><h2>🎁 Indicações</h2><div class="aviso">Rode uma vez o <b>supabase/indicacoes.sql</b> no SQL Editor do Supabase.</div></div>'; return; }
    var emp = function (id) { return S.emp.filter(function (x) { return x.id === id; })[0] || {}; };
    var ST = { aguardando: ["⏳ aguardando 1º pagamento", ""], liberada: ["💰 a pagar", "atencao"], paga: ["✅ PG", "bom"], cancelada: ["cancelada", "critico"] };
    // mensagem para quem indicou (o app dele também avisa sozinho, com bolinha na aba 🎁)
    var zap = function (x, a, b) {
      if (!a.whatsapp) return "";
      var t = x.status === "paga" ? "Olá! Aqui é do Anuncia Aí. 🎁 A sua indicação da " + (b.nome || "empresa indicada") + " foi paga: " + A.dinheiro(x.valor) + " no Pix " + (a.pix_indicacao || "") + " em " + A.data(x.paga_em) + ". Obrigado por indicar!"
        : "Olá! Aqui é do Anuncia Aí. 🎁 A " + (b.nome || "empresa") + ", que você indicou, fez o primeiro pagamento. Você tem " + A.dinheiro(x.valor) + " a receber" + (a.pix_indicacao ? " no Pix " + a.pix_indicacao : ": cadastre a sua chave Pix na aba 🎁 Indique e ganhe") + ".";
      return ' <a class="botao peq zap" target="_blank" rel="noopener" href="' + esc(A.linkZap(a.whatsapp, t)) + '">💬 Avisar</a>';
    };
    var aPagar = aPagarInd(), soma = somaInd;
    var cfg = S.indCfg || { valor: 10, ativo: true, regras: "" };
    c.innerHTML = '<div class="grade"><div class="ladrilho"><div class="r">A pagar</div><div class="v">' + A.dinheiro(soma(aPagar)) + '</div><div class="d">' + aPagar.length + ' indicação(ões)</div></div>' +
      '<div class="ladrilho"><div class="r">Já pagas</div><div class="v">' + A.dinheiro(soma(S.ind.filter(function (x) { return x.status === "paga"; }))) + '</div></div>' +
      '<div class="ladrilho"><div class="r">Aguardando pagamento do indicado</div><div class="v">' + S.ind.filter(function (x) { return x.status === "aguardando"; }).length + "</div></div></div>" +
      '<div class="cartao"><h2>🎁 Indicações</h2><p class="mudo peq">A indicação fica <b>a pagar</b> sozinha quando a empresa indicada faz o primeiro pagamento aprovado. Pague no Pix de quem indicou e toque em “✅ Paguei”.</p>' +
      (S.ind.length ? '<div class="tabela"><table><thead><tr><th>Quando</th><th>Quem indicou</th><th>Pix para pagar</th><th>Indicado</th><th>Situação</th><th class="num">Valor</th><th></th></tr></thead><tbody>' + S.ind.map(function (x) {
        var a = emp(x.indicador_id), b = emp(x.indicado_id), st = ST[x.status] || [x.status, ""];
        return "<tr><td>" + A.data(x.criado_em) + "</td><td><b>" + esc(a.nome || "—") + '</b><div class="peq mudo">' + esc(a.whatsapp || a.email || "") + " · código " + esc(x.codigo || a.codigo_indicacao || "") + "</div></td><td>" +
          (a.pix_indicacao ? esc(a.pix_indicacao) + ' <button class="peq" data-ind-copiar="' + esc(a.pix_indicacao) + '">📋</button>' : '<span class="selo critico">sem chave Pix</span>') + "</td><td>" + esc(b.nome || "—") +
          '<div class="peq mudo">' + esc(b.status || "") + (b.valido_ate ? " até " + A.data(b.valido_ate) : "") + '</div></td><td><span class="selo ' + st[1] + '">' + st[0] + (x.status === "paga" && x.paga_em ? " em " + A.data(x.paga_em) : "") + "</span>" +
          (x.liberada_em && x.status !== "cancelada" ? '<div class="peq mudo">indicado pagou em ' + A.data(x.liberada_em) + "</div>" : "") +
          (x.obs ? '<div class="peq mudo">' + esc(x.obs) + "</div>" : "") + '</td><td class="num">' + (x.valor ? A.dinheiro(x.valor) : "—") + "</td><td>" +
          (x.status === "liberada" ? '<button class="peq prim" data-ind="' + x.id + '" data-st="paga">✅ Paguei</button> ' : "") +
          (x.status === "aguardando" ? '<button class="peq" data-ind="' + x.id + '" data-st="liberada">Liberar agora</button> ' : "") +
          (x.status !== "cancelada" && x.status !== "paga" ? '<button class="peq" data-ind="' + x.id + '" data-st="cancelada">Cancelar</button>' : "") +
          (x.status === "paga" || x.status === "cancelada" ? '<button class="peq" data-ind="' + x.id + '" data-st="liberada">Reabrir</button>' : "") +
          (x.status === "liberada" || x.status === "paga" ? zap(x, a, b) : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>" : '<div class="vazio">Nenhuma indicação ainda.</div>') + "</div>" +
      '<div class="cartao"><h3>Regras</h3><div class="duas"><div><label for="ic-valor">Valor por indicação que pagou (R$)</label><input id="ic-valor" inputmode="decimal" value="' + esc(Number(cfg.valor).toFixed(2).replace(".", ",")) + '"></div>' +
      '<div><label class="marca-linha" style="margin-top:30px"><input type="checkbox" id="ic-ativo"' + (cfg.ativo ? " checked" : "") + "> Programa ativo</label></div></div>" +
      '<label for="ic-regras">Texto das regras (aparece para os clientes)</label><textarea id="ic-regras" rows="2" maxlength="500">' + esc(cfg.regras || "") + "</textarea>" +
      '<div class="acoes"><button class="prim" id="ic-salvar">Salvar regras</button></div></div>';
    $$("[data-ind-copiar]", c).forEach(function (b) { b.onclick = function () { A.copiar(b.dataset.indCopiar, "Chave Pix copiada"); }; });
    $$("[data-ind]", c).forEach(function (b) {
      b.onclick = function () {
        var st = b.dataset.st;
        if (st === "cancelada" && !confirm("Cancelar esta indicação? Ela não será paga.")) return;
        if (b.textContent === "Reabrir" && !confirm("Reabrir? Ela volta para “a pagar”.")) return;
        A.ocupado(b, true, "...");
        q(sb.rpc("admin_indicacao", { p_id: b.dataset.ind, p_status: st })).then(function (n) {
          S.ind = S.ind.map(function (x) { return x.id === n.id ? n : x; }); A.avisar(st === "paga" ? "✅ Marcada como PG e salva. Quem indicou vê no app; toque em 💬 Avisar para mandar no WhatsApp." : "Atualizado.", "ok"); rota();
        }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
      };
    });
    $("#ic-salvar").onclick = function () {
      var b = this, v = Number(String($("#ic-valor").value).replace(/\./g, "").replace(",", "."));
      if (!(v >= 0)) { A.avisar("Valor inválido.", "erro"); return; }
      A.ocupado(b, true, "Salvando...");
      q(sb.from("indicacao_config").update({ valor: v, ativo: $("#ic-ativo").checked, regras: $("#ic-regras").value.trim() || null }).eq("id", 1).select().single())
        .then(function (n) { S.indCfg = n; A.ocupado(b, false); A.avisar("Regras salvas.", "ok"); }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
    };
  }
  // ✨ quem pediu para ser avisado de um app novo (lista de espera)
  function verInteressados(c) {
    if (!S.int) { c.innerHTML = '<div class="cartao"><h2>✨ Interessados</h2><div class="aviso">Rode uma vez o <b>supabase/comunidade.sql</b> no SQL Editor do Supabase.</div></div>'; return; }
    var nomes = {}; (A.CFG.OUTROS_PROJETOS || []).forEach(function (p) { nomes[p.id] = p.nome; });
    var emp = function (id) { return S.emp.filter(function (x) { return x.id === id; })[0] || {}; }, por = {};
    S.int.forEach(function (i) { (por[i.projeto] = por[i.projeto] || []).push(i); });
    c.innerHTML = '<div class="cartao"><h2>✨ Interessados nos outros projetos</h2><p class="mudo peq">Empresas que tocaram em “Quero ser avisado” na aba Mais apps. Boas candidatas para testar primeiro.</p>' +
      (Object.keys(por).length ? Object.keys(por).map(function (k) {
        return '<h3 style="margin-top:12px">' + esc(nomes[k] || k) + " (" + por[k].length + ')</h3><div class="tabela"><table><thead><tr><th>Quando</th><th>Empresa</th><th>Ramo / cidade</th><th>Contato</th></tr></thead><tbody>' +
          por[k].map(function (i) {
            var e = emp(i.empresa_id);
            return "<tr><td>" + A.data(i.criado_em) + "</td><td>" + esc(e.nome || "—") + "</td><td>" + esc([e.ramo, e.cidade].filter(Boolean).join(" · ")) + "</td><td>" +
              (e.whatsapp ? '<a target="_blank" rel="noopener" href="' + esc(A.linkZap(e.whatsapp, "Olá, " + (e.nome || "") + "! Aqui é do Anuncia Aí. Você pediu para ser avisado sobre " + (nomes[k] || k) + ".")) + '">💬 ' + esc(e.whatsapp) + "</a>" : esc(e.email || "")) + "</td></tr>";
          }).join("") + "</tbody></table></div>";
      }).join("") : '<div class="vazio">Ninguém ainda.</div>') + "</div>";
  }
  function verSugestoes(c) {
    if (!S.sug) { c.innerHTML = '<div class="cartao"><h2>Sugestões</h2><div class="aviso">Para receber sugestões dos clientes, rode uma vez o <b>supabase/sugestoes.sql</b> no SQL Editor do Supabase.</div></div>'; return; }
    var emp = function (id) { return S.emp.filter(function (x) { return x.id === id; })[0] || { nome: "—" }; };
    var rot = { sugestao: "💡 sugestão", problema: "⚠️ problema", elogio: "👏 elogio" };
    var avs = S.sug.map(function (x) { var m = /^\[Avaliação [★☆]+ (\d)\/5\]/.exec(x.texto || ""); return m ? Number(m[1]) : 0; }).filter(Boolean), resumo = "";
    if (avs.length) { var soma = avs.reduce(function (a, b) { return a + b; }, 0); resumo = '<div class="aviso ok" style="margin:8px 0">⭐ Avaliação média do app: <b>' + (soma / avs.length).toFixed(1).replace(".", ",") + ' de 5</b> (' + avs.length + " avaliaç" + (avs.length > 1 ? "ões" : "ão") + ")</div>"; }
    c.innerHTML = '<div class="cartao"><h2>Sugestões dos clientes</h2><p class="mudo peq">Chegam pela aba “💡 Sugestões” do app. A resposta aparece para o cliente lá mesmo.</p>' + resumo +
      (S.sug.length ? S.sug.map(function (x) {
        var e = emp(x.empresa_id);
        return '<div style="padding:12px 0;border-top:1px solid var(--borda)" data-sug="' + esc(x.id) + '"' + (x.lida ? "" : ' class="sug-nova" data-nova') + '><b>' + esc(e.nome) + '</b> <span class="selo">' + esc(rot[x.tipo] || x.tipo) + "</span> " +
          (x.lida ? '<span class="selo bom">lida</span>' : '<span class="selo critico">🔴 nova</span>') + (x.resposta ? ' <span class="selo bom">✅ respondida</span>' : "") + ' <span class="peq mudo">' + A.dataHora(x.criado_em) + "</span>" +
          '<div style="margin:6px 0;white-space:pre-wrap">' + esc(x.texto) + "</div>" +
          '<textarea rows="2" maxlength="1000" placeholder="Resposta (o cliente vê no app)">' + esc(x.resposta || "") + "</textarea>" +
          '<div class="acoes" style="margin-top:6px"><button class="peq prim" data-resp>Salvar resposta</button>' + (x.lida ? "" : '<button class="peq" data-lida>✓ Marcar lida</button>') +
          (e.whatsapp ? '<a class="botao peq zap" target="_blank" rel="noopener" href="' + esc(A.linkZap(e.whatsapp, "Olá, " + e.nome + "! Aqui é do Anuncia Aí. Sobre a sua mensagem: “" + x.texto.slice(0, 200) + "”")) + '">📲 WhatsApp</a>' : "") + "</div></div>";
      }).join("") : '<div class="vazio">Nenhuma sugestão ainda.</div>') + "</div>";
    function salvar(id, dados, ok) {
      q(sb.from("sugestoes").update(dados).eq("id", id).select()).then(function (r) {
        var x = S.sug.filter(function (s) { return s.id === id; })[0]; if (x && r[0]) Object.assign(x, r[0]); A.avisar(ok, "ok"); rota();
      }).catch(function (e) { A.avisar(A.msgErro(e), "erro"); });
    }
    $$("[data-sug]", c).forEach(function (el) {
      var id = el.dataset.sug;
      $("[data-resp]", el).onclick = function () { salvar(id, { resposta: $("textarea", el).value.trim() || null, lida: true }, "Resposta salva"); };
      if ($("[data-lida]", el)) $("[data-lida]", el).onclick = function () { salvar(id, { lida: true }, "Marcada como lida"); };
    });
    // vista na tela = lida: grava sozinho (continua vermelha até sair da aba, para você saber quais eram novas)
    var vistas = {}, tGrava = null;
    function gravarVistas() {
      var ids = Object.keys(vistas); vistas = {};
      if (!ids.length) return;
      q(sb.from("sugestoes").update({ lida: true }).in("id", ids).select()).then(function (r) {
        r.forEach(function (n) { var x = S.sug.filter(function (s) { return s.id === n.id; })[0]; if (x) x.lida = true; });
        var novas = S.sug.filter(function (x) { return !x.lida; }).length, ab = $('#abas a[href="#sugestoes"]');
        if (ab) ab.innerHTML = "Sugestões" + (novas ? '<span class="bolinha">' + novas + "</span>" : "");
        document.title = (novas ? "(" + novas + ") " : "") + "Anuncia Aí — Painel";
      }).catch(function () { /* tenta de novo na próxima vez que abrir */ });
    }
    var novasEl = $$("[data-nova]", c);
    if (novasEl.length && "IntersectionObserver" in window) {
      var ob = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting && en.intersectionRatio >= 0.6) { vistas[en.target.dataset.sug] = 1; ob.unobserve(en.target); } });
        clearTimeout(tGrava); tGrava = setTimeout(gravarVistas, 1500);
      }, { threshold: [0.6] });
      novasEl.forEach(function (el) { ob.observe(el); });
    } else if (novasEl.length) { novasEl.forEach(function (el) { vistas[el.dataset.sug] = 1; }); tGrava = setTimeout(gravarVistas, 1500); }
  }
  function verPlanos(c) {
    c.innerHTML = '<div class="cartao"><h2>Planos e preços</h2><p class="mudo peq">Novos pagamentos usam o preço daqui. Quem já assina no cartão continua no valor da assinatura dele.</p>' +
      S.planos.map(function (p) {
        return '<div class="linha" style="margin-top:10px"><b style="width:160px">' + esc(p.nome) + '</b><label style="margin:0">R$</label><input data-preco="' + esc(p.id) + '" value="' + String(p.preco).replace(".", ",") +
          '" inputmode="decimal" style="width:120px"><span class="mudo peq">' + (p.meses === 1 ? "por mês" : "a cada " + p.meses + " meses") + '</span><label class="marca-linha" style="margin:0"><input type="checkbox" data-ativo="' +
          esc(p.id) + '"' + (p.ativo ? " checked" : "") + "> ativo</label></div>";
      }).join("") + '<div class="acoes"><button class="prim" id="pl-salvar">Salvar preços</button></div></div>';
    $("#pl-salvar").onclick = function () {
      var b = this; A.ocupado(b, true, "Salvando...");
      Promise.all(S.planos.map(function (p) {
        var t = String($('[data-preco="' + p.id + '"]').value).trim(), v = Number(t.indexOf(",") >= 0 ? t.replace(/\./g, "").replace(",", ".") : t);
        if (!(v > 0)) throw new Error("Preço inválido em " + p.nome);
        return q(sb.from("planos").update({ preco: v, ativo: $('[data-ativo="' + p.id + '"]').checked }).eq("id", p.id).select().single());
      })).then(function (ns) { S.planos = ns; A.ocupado(b, false); A.avisar("Preços salvos", "ok"); }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
    };
  }

  iniciar();
})();
