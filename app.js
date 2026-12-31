// Anuncia Aí — app da empresa: criar artes, minha marca e assinatura.
(function () {
  "use strict";
  var A = window.AN, R = window.AN_ARTES, esc = A.esc, $ = A.$, $$ = A.$$;
  var app = $("#app"), sb = null, E = null, PLANOS = [], logoImg = null, logoDe = null;
  var ABAS = [["marca", "🏷️ Minha marca"], ["criar", "🎨 Criar arte"], ["semana", "🗓️ Gerar a semana"], ["pronta", "📎 Arte pronta"], ["carrossel", "🎠 Carrossel"], ["biblioteca", "📚 Biblioteca"], ["comunidade", "🤝 Comunidade"], ["indique", "🎁 Indique e ganhe"], ["assinatura", "💳 Assinatura"], ["videos", "🎬 Como usar"], ["redes", "📲 Como publicar"], ["sugestoes", "💡 Sugestões"], ["mais", "✨ Mais apps"]];
  // código de indicação que veio no link (?ind=XXXXXX): fica guardado até a empresa ser criada
  var IND_CHAVE = "anuncia_indicacao";
  (function () { var c = (new URLSearchParams(location.search).get("ind") || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12); if (c) try { localStorage.setItem(IND_CHAVE, c); } catch (e) { /* sem armazenamento */ } })();
  function indGuardado() { try { return localStorage.getItem(IND_CHAVE) || ""; } catch (e) { return ""; } }
  var arte = { modelo: "promocao", formato: "post", estilo: {}, campos: {}, fotos: [], fotosURL: [], legenda: "", legendaEditada: false, por: {}, emp: null };
  var vigiaPix = null;


  // ---------- 🧪 modo de teste (sem e-mail nem senha): dados só neste aparelho, nada vai ao servidor ----------
  var DEMO = false;
  try { DEMO = /[?&]demo=1/.test(location.search) || sessionStorage.getItem("an_demo") === "1"; } catch (e) { DEMO = /[?&]demo=1/.test(location.search); }
  var ABAS_DEMO = ["comecar", "marca", "criar", "semana", "carrossel", "pronta", "videos", "redes"];
  function clienteDemo() {
    var CH = "an_demo_empresa", urls = {};
    function ler() { try { return JSON.parse(localStorage.getItem(CH) || "null"); } catch (e) { return null; } }
    function gravar(e) { try { localStorage.setItem(CH, JSON.stringify(e)); } catch (x) { /* sem armazenamento */ } }
    var user = { id: "demo", email: "teste@exemplo.com" };
    function qb(t) {
      var one = false;
      var b = {};
      ["select", "eq", "order", "limit", "insert", "update", "delete", "in", "gte", "is", "neq", "lt"].forEach(function (m) { b[m] = function () { return b; }; });
      b.single = b.maybeSingle = function () { one = true; return b; };
      b.then = function (ok, er) {
        var d = t === "empresas" ? (ler() ? [ler()] : []) : [];
        return Promise.resolve({ data: one ? (d[0] || null) : d, error: null }).then(ok, er);
      };
      return b;
    }
    return {
      auth: {
        onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; },
        getSession: function () { return Promise.resolve({ data: { session: { user: user, access_token: "demo" } } }); },
        getUser: function () { return Promise.resolve({ data: { user: user } }); },
        signOut: function () { try { sessionStorage.removeItem("an_demo"); } catch (e) { /* ok */ } location.href = location.pathname; return Promise.resolve({}); }
      },
      from: qb,
      rpc: function (n, p) {
        var e = ler();
        if (n === "criar_empresa") {
          e = { id: "demo", dono: "demo", nome: p.p_nome, ramo: p.p_ramo || "", cidade: p.p_cidade || "", whatsapp: p.p_whatsapp || "", instagram: p.p_instagram || "", site: "", endereco: "", horario: "", cor1: "#7c3aed", cor2: "#f59e0b",
            logo: null, status: "teste", valido_ate: new Date(Date.now() + 30 * 864e5).toISOString(), criado_em: new Date().toISOString(), aceita_whatsapp: true, aceita_comunicados: true, mostrar_faixa: false };
          gravar(e); return Promise.resolve({ data: [e], error: null });
        }
        if (n === "salvar_perfil" && e) { e = Object.assign(e, p.p); gravar(e); return Promise.resolve({ data: [e], error: null }); }
        if (n === "definir_lembretes" && e) { e.aceita_lembretes = p.p !== false; gravar(e); return Promise.resolve({ data: e.aceita_lembretes, error: null }); }
        if (n === "definir_faixa" && e) { e.mostrar_faixa = p.p === true; gravar(e); return Promise.resolve({ data: e.mostrar_faixa, error: null }); }
        if (n === "minhas_indicacoes") return Promise.resolve({ data: { lista: [] }, error: null });
        if (n === "meu_codigo_indicacao") return Promise.resolve({ data: "", error: null });
        return Promise.resolve({ data: null, error: null });
      },
      storage: { from: function () { return {
        upload: function (caminho, blob) { urls[caminho] = URL.createObjectURL(blob); return Promise.resolve({ data: {}, error: null }); },
        getPublicUrl: function (caminho) { return { data: { publicUrl: urls[caminho] || "" } }; },
        createSignedUrls: function () { return Promise.resolve({ data: [], error: null }); }, remove: function () { return Promise.resolve({ data: [], error: null }); }
      }; } }
    };
  }
  function sairDemo() { try { sessionStorage.removeItem("an_demo"); localStorage.removeItem("an_demo_empresa"); Object.keys(localStorage).filter(function (k) { return /_demo$/.test(k) || k === "anuncia_rascunho_demo"; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* ok */ } location.href = location.pathname; }

  function q(p) { return p.then(function (r) { if (r.error) throw r.error; return r.data; }); }

  function iniciar() {
    if (!DEMO && !A.configurado()) { A.telaSemConfig(app); return; }
    if (DEMO) A.evento("demo_aberto");
    try { sb = DEMO ? clienteDemo() : A.cliente(); } catch (e) { app.innerHTML = '<div class="entrada"><div class="aviso erro">' + esc(A.msgErro(e)) + "</div></div>"; return; }
    var recuperando = /type=recovery/.test(location.hash);
    sb.auth.onAuthStateChange(function (ev) {
      if (ev === "SIGNED_OUT") telaLogin();
      if (ev === "PASSWORD_RECOVERY") { recuperando = true; telaNovaSenha(); }
    });
    sb.auth.getSession().then(function (r) {
      if (recuperando && r.data && r.data.session) { telaNovaSenha(); return; }
      if (r.data && r.data.session) carregar(); else telaLogin();
    }).catch(function () { telaLogin(); });
  }

  // ---------- entrar / criar conta ----------
  function telaLogin(msg, criar) {
    if (!DEMO) A.evento("app_visita");
    window.removeEventListener("hashchange", rota);
    app.innerHTML = '<div class="entrada"><div class="logo-g">Anuncia <span>Aí</span></div><p class="mudo" style="text-align:center;margin:4px 0 16px">Artes prontas para divulgar o seu negócio</p>' +
      '<form class="cartao" id="f-login"><div class="linha" style="margin-bottom:6px"><button type="button" class="peq ' + (criar ? "" : "prim") + '" id="l-entrar">Entrar</button>' +
      '<button type="button" class="peq ' + (criar ? "prim" : "") + '" id="l-criar">Criar conta (30 dias grátis)</button></div>' +
      '<label for="l-email">E-mail</label><input id="l-email" type="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>' +
      A.campoSenha("l-senha", criar ? "Crie uma senha (mínimo 8)" : "Senha", criar ? "new-password" : "current-password") +
      '<div id="l-msg">' + (msg ? '<div class="aviso">' + esc(msg) + "</div>" : "") + '</div>' + (criar ? '<p class="mudo peq" style="margin:8px 0 0">Ao criar a conta, você aceita os <a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a> e a <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</p>' : "") + '<div class="acoes"><button class="prim" type="submit">' + (criar ? "Criar conta grátis" : "Entrar") + "</button></div>" +
      (criar ? "" : '<button type="button" class="texto peq" id="l-esqueci" style="margin-top:8px">Esqueci a senha</button>') + "</form>" +
      '<div class="cartao" style="text-align:center"><b>Quer só conhecer?</b><p class="mudo peq" style="margin:4px 0 10px">Teste o app agora, sem e-mail e sem senha. Nada fica guardado em servidor.</p><button type="button" class="prim" id="l-demo">🧪 Testar sem cadastro</button></div></div>';
    A.ligarVerSenha(app);
    $("#l-demo").onclick = function () { try { sessionStorage.setItem("an_demo", "1"); } catch (e) { /* ok */ } location.href = location.pathname + "?demo=1"; };
    $("#l-entrar").onclick = function () { telaLogin(null, false); };
    $("#l-criar").onclick = function () { telaLogin(null, true); };
    var erro = function (m, tipo) { $("#l-msg").innerHTML = '<div class="aviso ' + (tipo || "erro") + '">' + m + "</div>"; };
    if ($("#l-esqueci")) $("#l-esqueci").onclick = function () {
      var email = $("#l-email").value.trim().toLowerCase(), b = this;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { erro("Escreva o seu e-mail acima e toque de novo em “Esqueci a senha”."); return; }
      A.ocupado(b, true, "Enviando...");
      sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split("#")[0] }).then(function (r) {
        A.ocupado(b, false); if (r.error) throw r.error;
        erro("Enviamos um e-mail para trocar a senha. Abra o link <b>neste aparelho</b> (olhe também o Spam).", "ok");
      }).catch(function (e) { A.ocupado(b, false); erro(esc(/rate limit|seconds/i.test(A.msgErro(e)) ? "Aguarde alguns minutos e tente de novo." : A.msgErro(e))); });
    };
    $("#f-login").onsubmit = function (ev) {
      ev.preventDefault();
      var b = $("button[type=submit]", this), email = $("#l-email").value.trim().toLowerCase(), senha = $("#l-senha").value;
      if (criar && senha.length < 8) { erro("A senha precisa ter pelo menos 8 letras ou números."); return; }
      A.ocupado(b, true, criar ? "Criando..." : "Entrando...");
      var p = criar ? sb.auth.signUp({ email: email, password: senha, options: { emailRedirectTo: location.href.split("#")[0] } }) : sb.auth.signInWithPassword({ email: email, password: senha });
      p.then(function (r) {
        if (r.error) throw r.error;
        if (criar && !(r.data && r.data.session)) { A.ocupado(b, false); erro("Quase lá! Enviamos um e-mail para <b>" + esc(email) + "</b>. Abra o link para confirmar e depois entre.", "ok"); return; }
        return carregar();
      }).catch(function (e) { A.ocupado(b, false); erro(esc(A.msgErro(e))); });
    };
  }
  function telaNovaSenha() {
    app.innerHTML = '<div class="entrada"><div class="logo-g">Anuncia <span>Aí</span></div><form class="cartao" id="f-nova"><h2>Criar senha nova</h2>' +
      A.campoSenha("n-senha", "Senha nova (mínimo 8)", "new-password") + '<div id="n-msg"></div><div class="acoes"><button class="prim" type="submit">Salvar</button></div></form></div>';
    A.ligarVerSenha(app);
    $("#f-nova").onsubmit = function (ev) {
      ev.preventDefault();
      var s = $("#n-senha").value, b = $("button[type=submit]", this);
      if (s.length < 8) { $("#n-msg").innerHTML = '<div class="aviso erro">Mínimo 8 letras ou números.</div>'; return; }
      A.ocupado(b, true, "Salvando...");
      sb.auth.updateUser({ password: s }).then(function (r) { if (r.error) throw r.error; history.replaceState(null, "", location.href.split("#")[0]); A.avisar("Senha trocada.", "ok"); carregar(); })
        .catch(function (e) { A.ocupado(b, false); $("#n-msg").innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
    };
  }

  // ---------- dados ----------
  function carregar() {
    app.innerHTML = '<div class="vazio"><span class="carregando"></span> Carregando...</div>';
    TG = null;
    // filtra pelo dono: o login do administrador enxerga todas as empresas
    return sb.auth.getUser().then(function (u) {
      var uid = u.data && u.data.user && u.data.user.id;
      if (!uid) throw new Error("Entre com seu e-mail e senha.");
      return Promise.all([q(sb.from("empresas").select("*").eq("dono", uid).limit(1)), q(sb.from("planos").select("*").eq("ativo", true).order("ordem"))]);
    }).then(function (r) {
      PLANOS = r[1] || [];
      if (!r[0] || !r[0].length) { telaPrimeiroAcesso(); return; }
      E = r[0][0]; carregarLogo(); montar(); conferirRespostas(); conferirIndicacoes(); registrarUso(false);
    }).catch(function (e) { telaLogin(A.msgErro(e)); });
  }
  function urlLogo() { return E.logo ? sb.storage.from("logos").getPublicUrl(E.logo).data.publicUrl : null; }
  function carregarLogo() {
    var u = urlLogo();
    if (!u) { logoImg = null; logoDe = null; return Promise.resolve(); }
    if (logoDe === u && logoImg) return Promise.resolve();
    return new Promise(function (ok) {
      var im = new Image(); im.crossOrigin = "anonymous";
      im.onload = function () { logoImg = im; logoDe = u; ok(); if ($("#cv-arte")) redesenhar(); };
      im.onerror = function () { logoImg = null; ok(); };
      im.src = u;
    });
  }
  // campo do ramo: escolhe da lista ou digita um que não está nela
  function campoRamo(id, atual) {
    return '<input id="' + id + '" list="' + id + '-lista" maxlength="60" autocomplete="off" placeholder="Escolha da lista ou escreva o seu" value="' + esc(atual || "") + '">' +
      '<datalist id="' + id + '-lista">' + Object.keys(R.RAMOS).map(function (k) { return '<option value="' + esc(k) + '"></option>'; }).join("") + "</datalist>";
  }
  // ramos digitados por outros clientes (aparecem aqui quando 2+ empresas usaram o mesmo; precisa do supabase/empresa-contatos.sql)
  function completarRamos(id) {
    try { Promise.resolve(sb.rpc("listar_ramos")).then(function (r) { var l = r && r.data, dl = document.getElementById(id + "-lista"); if (!dl || !Array.isArray(l)) return;
      var tem = {}; Array.prototype.forEach.call(dl.options, function (o) { tem[o.value.toLowerCase()] = 1; });
      l.forEach(function (n) { if (!tem[String(n).toLowerCase()]) { var o = document.createElement("option"); o.value = n; dl.appendChild(o); } }); }).catch(function () {}); } catch (e) { /* sem a função: segue só com a lista padrão */ }
  }
  function guardarRamo(ramo) {
    ramo = semAspas(ramo); if (!ramo || R.RAMOS[ramo] || DEMO) return;
    try { Promise.resolve(sb.rpc("registrar_ramo", { p_nome: ramo })).catch(function () {}); } catch (e) { /* sem a função: ignora */ }
  }
  function semAspas(v) { return String(v || "").trim().replace(/^["“”'‘’]+|["“”'‘’]+$/g, "").trim(); }
  function telaPrimeiroAcesso() {
    app.innerHTML = '<div class="entrada" style="max-width:520px"><div class="logo-g">Anuncia <span>Aí</span></div><form class="cartao" id="f-emp"><h2>Sua empresa</h2>' +
      '<p class="mudo peq">Esses dados aparecem nas artes. Você ganha <b>30 dias grátis</b> para testar.</p>' +
      '<label for="pe-nome">Nome da empresa *</label><input id="pe-nome" maxlength="120" required>' +
      '<label for="pe-ramo">Ramo</label>' + campoRamo("pe-ramo", "") +
      '<div class="duas"><div><label for="pe-cid">Cidade</label><input id="pe-cid" maxlength="80"></div><div><label for="pe-zap">WhatsApp</label><input id="pe-zap" type="tel" maxlength="30" placeholder="(31) 99999-9999"></div></div>' +
      '<label for="pe-ig">Instagram</label><input id="pe-ig" maxlength="60" placeholder="@suaempresa">' +
      '<div class="duas"><div><label for="pe-site">Site (opcional)</label><input id="pe-site" maxlength="120" inputmode="url" placeholder="www.suaempresa.com.br"></div><div><label for="pe-hor">Horário (opcional)</label><input id="pe-hor" maxlength="80" placeholder="Seg a sex, 8h às 18h"></div></div>' +
      '<label for="pe-end">Endereço (opcional)</label><input id="pe-end" maxlength="200" placeholder="Rua, número, bairro">' +
      '<label for="pe-ind">Código de indicação (se alguém indicou)</label><input id="pe-ind" maxlength="12" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase;letter-spacing:2px" value="' + esc(indGuardado()) + '" placeholder="Opcional">' +
      '<div id="pe-msg"></div><div class="acoes"><button class="prim" type="submit">Começar</button></div></form>' +
      '<p style="text-align:center"><button class="texto peq" id="pe-sair">Sair</button></p></div>';
    completarRamos("pe-ramo");
    $("#pe-sair").onclick = function () { sb.auth.signOut(); };
    $("#f-emp").onsubmit = function (ev) {
      ev.preventDefault();
      var b = $("button[type=submit]", this);
      A.ocupado(b, true, "Criando...");
      q(sb.rpc("criar_empresa", { p_nome: $("#pe-nome").value.trim(), p_ramo: semAspas($("#pe-ramo").value) || null, p_cidade: $("#pe-cid").value.trim() || null,
        p_whatsapp: $("#pe-zap").value.trim() || null, p_instagram: $("#pe-ig").value.trim() || null })).then(function (n) {
          // site, endereço e horário (opcionais) vão pelo salvar_perfil; se o SQL do horário/endereço não foi rodado, só estes dois não ficam guardados
          guardarRamo($("#pe-ramo").value); if (!DEMO) A.evento("cadastro_ok");
          var emp = Array.isArray(n) ? n[0] : n, site = $("#pe-site").value.trim(), hor = $("#pe-hor").value.trim(), end = $("#pe-end").value.trim();
          if (!emp || !(site || hor || end)) return;
          return q(sb.rpc("salvar_perfil", { p: { nome: emp.nome, ramo: emp.ramo || "", cidade: emp.cidade || "", whatsapp: emp.whatsapp || "", instagram: emp.instagram || "", site: site,
            endereco: end, horario: hor, cor1: emp.cor1, cor2: emp.cor2, aceita_whatsapp: emp.aceita_whatsapp !== false } })).catch(function () { A.avisar("Empresa criada, mas site, endereço ou horário não foram guardados. Preencha de novo em Minha marca.", "erro"); });
        }).then(function () {
          // indicação: liga a empresa nova a quem indicou (se o código não valer, avisa e segue)
          var cod = $("#pe-ind").value.trim().toUpperCase();
          if (!cod) return;
          return q(sb.rpc("usar_indicacao", { p_codigo: cod })).then(function (quem) { A.avisar("🎁 Indicação registrada: " + quem + " indicou você.", "ok"); try { localStorage.removeItem(IND_CHAVE); } catch (e) { /* sem armazenamento */ } })
            .catch(function (e) { A.avisar("Empresa criada, mas o código de indicação não valeu: " + A.msgErro(e), "erro"); });
        }).then(function () { location.hash = "#comecar"; return carregar(); })
        .catch(function (e) { A.ocupado(b, false); $("#pe-msg").innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
    };
  }

  // ---------- estrutura ----------
  function montar() {
    app.innerHTML = '<div class="topo"><div class="marca">Anuncia <span>Aí</span></div><div class="peq" style="opacity:.9">' + esc(E.nome) + "</div>" +
      '<div class="dir"><button class="peq" id="b-sair">Sair</button></div></div><nav class="abas" id="abas"></nav><div id="faixa"></div><main id="conteudo"></main>';
    $("#b-sair").onclick = function () { sb.auth.signOut(); };
    window.removeEventListener("hashchange", rota); window.addEventListener("hashchange", rota);
    rota();
  }
  // app aberto há tempo (celular): ao voltar para ele, confere de novo se tem indicação paga ou resposta nova
  var conferidoEm = Date.now();
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible" || !E || !$("#abas") || Date.now() - conferidoEm < 60000) return;
    conferidoEm = Date.now(); conferirRespostas(); conferirIndicacoes();
  });
  // zoom da prévia da arte: 🔍− reduz o quadro (dá para ver a arte inteira, de longe), 🔍+ aumenta; lembra neste aparelho
  function zoomPrev() { var v = 70; try { v = Number(localStorage.getItem("anuncia_prev_h")) || 70; } catch (e) { /* ok */ } return Math.min(90, Math.max(30, v)); }
  function zoomAplicar(v) { document.documentElement.style.setProperty("--prev-h", v + "vh"); try { localStorage.setItem("anuncia_prev_h", String(v)); } catch (e) { /* ok */ } }
  function zoomHtml() { return '<div class="zoom-prev" data-zoom><button type="button" class="peq" data-zm="-" aria-label="Diminuir a prévia">🔍 −</button><span class="mudo peq">tamanho</span><button type="button" class="peq" data-zm="+" aria-label="Aumentar a prévia">🔍 +</button></div>'; }
  document.addEventListener("click", function (ev) { var b = ev.target.closest && ev.target.closest("[data-zm]"); if (!b) return; zoomAplicar(Math.min(90, Math.max(30, zoomPrev() + (b.dataset.zm === "+" ? 10 : -10)))); });
  zoomAplicar(zoomPrev());
  // lembrete para postar (dentro do app; sem servidor): data comemorativa chegando, "faz N dias que você não posta" ou a ideia do dia.
  function hojeStr() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function htmlLembrete() {
    var rota = location.hash.slice(1);
    if (!E || rota === "comecar" || rota === "criar" || rota === "pronta") return "";
    var ult = "", ok = ""; try { ult = localStorage.getItem("anuncia_ult_arte_" + E.id) || ""; ok = localStorage.getItem("anuncia_lembrete_ok_" + E.id) || ""; } catch (e) { return ""; }
    if (!ult || ult === hojeStr() || ok === hojeStr()) return "";   // nunca criou (os Primeiros passos cuidam disso), já postou hoje ou dispensou hoje
    var dias = Math.round((new Date(hojeStr()) - new Date(ult)) / 864e5), d = R.datasProximas(new Date(), 3)[0], id = R.ideiaDoDia(), msg;
    if (d) msg = d.ic + " <b>" + esc(d.nome) + "</b> " + (d.em === 0 ? "é hoje" : d.em === 1 ? "é amanhã" : "é em " + d.em + " dias") + ". Que tal postar uma arte?";
    else if (dias >= 3) msg = "📣 Faz <b>" + dias + " dias</b> que você não posta. Quem aparece sempre é lembrado. Ideia de " + esc(id.dia.toLowerCase()) + ": " + esc(id.texto);
    else msg = "💡 Que tal postar hoje? Ideia de " + esc(id.dia.toLowerCase()) + ": " + esc(id.texto);
    return '<div class="aviso" style="margin:12px 16px 0" id="lb-postar">' + msg + ' <a class="botao peq prim" href="#criar">Criar arte</a> <button class="peq" id="lb-agora-nao">Agora não</button></div>';
  }
  function faixa() {
    var s = A.situacao(E), h = "";
    if (s.bloqueada) h = '<div class="aviso erro" style="margin:12px 16px 0"><b>Acesso pausado.</b> ' + (E.status === "teste" || s.teste ? "O teste grátis terminou." : "Não identificamos o pagamento.") +
      ' <a href="#assinatura">Pague aqui</a> e o acesso volta na hora.</div>';
    else if (s.teste && !DEMO) h = '<div class="aviso" style="margin:12px 16px 0">🎁 Teste grátis: <b>' + (s.dias <= 1 ? "termina hoje" : s.dias + " dias restantes") + '</b>. <a href="#assinatura">Assinar</a></div>';
    else if (s.dias <= 5 && !s.cartao) h = '<div class="aviso" style="margin:12px 16px 0">Sua assinatura vence em <b>' + A.data(E.valido_ate) + '</b>. <a href="#assinatura">Pagar agora</a></div>';
    if (IND_NOVAS && location.hash.slice(1) !== "indique") h += '<div class="aviso ok" style="margin:12px 16px 0">' + esc(IND_MSG) + ' <a href="#indique">Ver</a></div>';
    if (DEMO) h = '<div class="aviso" style="margin:12px 16px 0;border:1px solid #f59e0b">🧪 <b>Modo de teste.</b> Nada é enviado nem guardado em servidor; Telegram, Biblioteca e assinatura ficam desligados. ' +
      '<button class="peq prim" id="dm-criar">Criar minha conta</button> <button class="peq" id="dm-recomecar">🔄 Recomeçar o teste</button></div>' + h;
    if (!s.bloqueada) h += htmlLembrete();
    $("#faixa").innerHTML = h;
    if ($("#lb-agora-nao")) $("#lb-agora-nao").onclick = function () { try { localStorage.setItem("anuncia_lembrete_ok_" + E.id, hojeStr()); } catch (e) { /* ok */ } $("#lb-postar").remove(); };
    if (DEMO) { $("#dm-criar").onclick = function () { try { sessionStorage.removeItem("an_demo"); } catch (e) { /* ok */ } location.href = location.pathname; }; $("#dm-recomecar").onclick = sairDemo; }
    comunicadosNoApp();
  }
  // comunicados do dono (tabela "comunicados"); some sozinho se o SQL ainda não foi rodado
  var COMUNICADOS = null;
  function comunicadosNoApp() {
    function lerDispensados() { try { return JSON.parse(localStorage.getItem("an_com_ok") || "[]"); } catch (e) { return []; } }
    function mostrar() {
      var f = $("#faixa"); if (!f || !COMUNICADOS) return;
      var ok = lerDispensados(), h = COMUNICADOS.filter(function (x) { return ok.indexOf(x.id) < 0; }).slice(0, 2).map(function (x) {
        return '<div class="aviso" style="margin:12px 16px 0" data-com="' + esc(x.id) + '"><b>' + esc(x.titulo) + '</b><div style="white-space:pre-wrap;margin-top:4px">' + esc(x.texto) + '</div>' +
          '<button class="peq" data-fechar="' + esc(x.id) + '" style="margin-top:6px">Entendi</button></div>';
      }).join("");
      var div = f.querySelector(".com-lista"); if (div) div.remove();
      if (h) { div = document.createElement("div"); div.className = "com-lista"; div.innerHTML = h; f.appendChild(div);
        Array.prototype.forEach.call(div.querySelectorAll("[data-fechar]"), function (b) { b.onclick = function () {
          var l = lerDispensados(); l.push(b.getAttribute("data-fechar")); try { localStorage.setItem("an_com_ok", JSON.stringify(l.slice(-50))); } catch (e) {} mostrar(); }; }); }
    }
    if (COMUNICADOS) { mostrar(); return; }
    COMUNICADOS = [];
    sb.from("comunicados").select("id,titulo,texto").order("criado_em", { ascending: false }).limit(5).then(function (r) {
      if (r && !r.error && r.data) { COMUNICADOS = r.data; mostrar(); }
    }, function () {});
  }
  function rota() {
    var aba = location.hash.slice(1) || (precisaComecar() ? "comecar" : E.logo ? "criar" : "marca");   // conta nova: primeiros passos; sem logo: Minha marca
    if (aba !== "comecar" && !ABAS.some(function (a) { return a[0] === aba; })) aba = "criar";
    if (A.situacao(E).bloqueada && aba !== "assinatura" && aba !== "sugestoes" && aba !== "mais" && aba !== "videos") aba = "assinatura";
    if (vigiaPix && aba !== "assinatura") { clearInterval(vigiaPix); vigiaPix = null; }
    var ABAS_V = DEMO ? ABAS.filter(function (a) { return ABAS_DEMO.indexOf(a[0]) >= 0; }) : ABAS;
    if (DEMO && ABAS_DEMO.indexOf(aba) < 0) aba = "criar";
    $("#abas").innerHTML = ABAS_V.map(function (a) { return '<a href="#' + a[0] + '" class="' + (a[0] === aba ? "ativa" : "") + '">' + a[1] + bolinha(a[0] === "sugestoes" ? RESP_NOVAS : a[0] === "indique" ? IND_NOVAS : 0) + "</a>"; }).join("");
    faixa();
    var c = $("#conteudo");
    ({ comecar: verComecar, criar: verCriar, semana: verSemana, pronta: verPronta, carrossel: verCarrossel, biblioteca: verBiblioteca, marca: verMarca, comunidade: verComunidade, indique: verIndique, assinatura: verAssinatura, videos: verVideos, redes: verRedes, sugestoes: verSugestoes, mais: verMais })[aba](c);
  }

  function bolinha(n) { return n ? '<span class="bolinha">' + n + "</span>" : ""; }



  // ---------- uso do app e opinião do cliente ----------
  // registra (só datas) que o cliente abriu o app / criou uma arte; sem o supabase/atividade.sql a chamada falha em silêncio
  function registrarUso(ehArte) { if (DEMO && ehArte) A.evento("demo_arte"); if (ehArte && E) { lembrarUltimo(); contarArte(); try { localStorage.setItem("anuncia_ult_arte_" + E.id, hojeStr()); } catch (e) { /* ok */ } } if (DEMO || !sb) return; try { Promise.resolve(sb.rpc("registrar_uso", { p_arte: !!ehArte })).then(function () {}, function () {}); } catch (e) { /* sem o SQL */ } }
  // ⭐ avaliação do app (estrelas + comentário): pede uma vez depois da 3ª arte e fica disponível em 💡 Sugestões. Vai por enviar_sugestao (sem SQL novo)
  function chaveAval() { return "anuncia_aval_" + E.id; }
  function contarArte() { try { var k = "anuncia_n_artes_" + E.id; localStorage.setItem(k, String((Number(localStorage.getItem(k)) || 0) + 1)); } catch (e) { /* sem armazenamento */ } }
  function talvezAvaliar() {
    if (DEMO || !E) return;
    try { if (localStorage.getItem(chaveAval()) || (Number(localStorage.getItem("anuncia_n_artes_" + E.id)) || 0) < 3) return; localStorage.setItem(chaveAval(), "pediu"); } catch (e) { return; }
    avaliarApp();
  }
  function avaliarApp(aoEnviar) {
    if (DEMO || !E || !sb) return;
    var nota = 0, rot = ["", "Muito ruim", "Ruim", "Mais ou menos", "Bom", "Excelente"];
    var j = A.janela('<p class="mudo">Quantas estrelas você dá para o Anuncia Aí?</p><div id="av-est" class="linha" style="gap:6px;justify-content:center;margin:8px 0">' +
      [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="peq" data-n="' + n + '" aria-label="' + n + ' estrela' + (n > 1 ? "s" : "") + '" style="font-size:30px;line-height:1;padding:4px 8px;background:none;border:0;cursor:pointer;color:#cbd5e1">★</button>'; }).join("") + '</div>' +
      '<p id="av-rot" class="peq mudo" style="text-align:center;min-height:1.2em"></p>' +
      '<label for="av-txt">Comentário (opcional)</label><textarea id="av-txt" rows="3" maxlength="600" placeholder="O que você gostou? O que podemos melhorar? A gente lê tudo."></textarea>' +
      '<div id="av-msg"></div><div class="acoes"><button class="prim" id="av-env" disabled>Enviar avaliação</button><button id="av-x">Agora não</button></div>', { titulo: "⭐ Avalie o Anuncia Aí" });
    function pinta() { $$("#av-est button", j.el).forEach(function (b) { b.style.color = Number(b.dataset.n) <= nota ? "#f59e0b" : "#cbd5e1"; }); $("#av-rot", j.el).textContent = nota ? nota + " de 5 · " + rot[nota] : ""; $("#av-env", j.el).disabled = !nota; }
    $$("#av-est button", j.el).forEach(function (b) { b.onclick = function () { nota = Number(b.dataset.n); pinta(); }; });
    $("#av-x", j.el).onclick = j.fechar;
    $("#av-env", j.el).onclick = function () {
      var b = this, t = ($("#av-txt", j.el).value || "").trim(), est = new Array(nota + 1).join("★") + new Array(6 - nota).join("☆");
      A.ocupado(b, true, "Enviando...");
      q(sb.rpc("enviar_sugestao", { p_tipo: nota >= 4 ? "elogio" : nota === 3 ? "sugestao" : "problema", p_texto: "[Avaliação " + est + " " + nota + "/5] " + (t || "(sem comentário)") })).then(function () {
        try { localStorage.setItem(chaveAval(), "nota:" + nota); } catch (e) { /* ok */ }
        $("#av-msg", j.el).innerHTML = '<div class="aviso ok">Obrigado pela avaliação! ' + (nota >= 4 ? "Que bom que você está gostando. 🎉" : "Vamos usar isso para melhorar.") + "</div>"; b.classList.add("oculto");
        if (aoEnviar) aoEnviar(); setTimeout(j.fechar, 1800);
      }).catch(function (e) { A.ocupado(b, false); $("#av-msg", j.el).innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
    };
  }
  function chaveOpiniao() { return "anuncia_opiniao_" + E.id; }
  // pergunta uma vez, depois da 1ª arte: 😀 / 😐 / 😕 (+ o que melhorar). Vai para 💡 Sugestões do painel do dono (enviar_sugestao)
  function pedirOpiniao() {
    if (DEMO || !E) return;
    try { if (localStorage.getItem(chaveOpiniao())) { talvezAvaliar(); return; } localStorage.setItem(chaveOpiniao(), "1"); } catch (e) { return; }
    var j = A.janela('<p class="mudo">Como foi criar a sua primeira arte?</p><div class="linha" style="gap:8px;justify-content:center;margin:8px 0">' +
      '<button class="peq" data-nota="bom" style="font-size:18px">😀 Gostei</button><button class="peq" data-nota="medio" style="font-size:18px">😐 Mais ou menos</button><button class="peq" data-nota="ruim" style="font-size:18px">😕 Não gostei</button></div>' +
      '<div id="op-box" class="oculto"><label for="op-txt">O que podemos melhorar? (opcional)</label><textarea id="op-txt" rows="3" maxlength="600" placeholder="Escreva aqui. A gente lê tudo."></textarea>' +
      '<div class="acoes"><button class="prim" id="op-env">Enviar</button></div></div><div id="op-msg"></div>', { titulo: "Sua opinião vale muito" });
    var nota = "";
    function enviar() {
      var rot = { bom: "😀 Gostei", medio: "😐 Mais ou menos", ruim: "😕 Não gostei" }[nota], t = ($("#op-txt", j.el).value || "").trim();
      q(sb.rpc("enviar_sugestao", { p_tipo: nota === "bom" ? "elogio" : "problema", p_texto: "[Opinião sobre a 1ª arte] " + rot + (t ? ": " + t : "") })).then(function () {
        $("#op-msg", j.el).innerHTML = '<div class="aviso ok">Obrigado! ' + (nota === "bom" ? "Que bom que você gostou. 🎉" : "Vamos usar isso para melhorar.") + "</div>"; $("#op-box", j.el).classList.add("oculto");
        setTimeout(j.fechar, 1800);
      }).catch(function () { $("#op-msg", j.el).innerHTML = '<div class="aviso">Não consegui enviar agora. Você também pode escrever em 💡 Sugestões.</div>'; });
    }
    $$("[data-nota]", j.el).forEach(function (b) { b.onclick = function () { nota = b.dataset.nota; if (nota === "bom") { enviar(); } else { $("#op-box", j.el).classList.remove("oculto"); $("#op-txt", j.el).focus(); } }; });
    $("#op-env", j.el).onclick = enviar;
  }

  // ---------- 🚀 primeiros passos: marca → primeira arte pronta → compartilhar ----------
  var PASSO = 1;
  function chaveComecar() { return "anuncia_comecar_ok_" + E.id; }
  // 🔔 Aviso no celular (Web Push) com o app fechado: o cliente liga em cada aparelho; o servidor (função lembrete-push) manda "faz N dias que você não posta"
  function pushChave() { return (window.ANUNCIA_CONFIG && window.ANUNCIA_CONFIG.VAPID_PUBLIC_KEY) || ""; }
  function pushDisponivel() { return !DEMO && !!pushChave(); }
  function pushSuportado() { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
  function chaveBin(b64) { var p = "=".repeat((4 - b64.length % 4) % 4), r = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/")), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  function b64Padrao(buf) { var t = ""; new Uint8Array(buf).forEach(function (x) { t += String.fromCharCode(x); }); return btoa(t); }
  function desenharPush(el) {
    if (!el) return;
    if (!pushSuportado()) { el.innerHTML = '<b>🔔 Aviso no celular</b><p class="mudo peq" style="margin:4px 0 0">Este navegador não aceita aviso com o app fechado. No iPhone: abra o Anuncia Aí pelo ícone instalado na tela de início (iOS 16.4 ou mais novo).</p>'; return; }
    var perm = Notification.permission;
    navigator.serviceWorker.getRegistration().then(function (r) { return r && r.pushManager.getSubscription(); }).catch(function () { return null; }).then(function (sub) {
      var ligado = !!sub && perm === "granted";
      el.innerHTML = '<b>🔔 Aviso no celular</b><p class="mudo peq" style="margin:4px 0 8px">' + (ligado ? "✔ Ligado neste aparelho: você recebe o lembrete de postar mesmo com o app fechado (no máximo 1 por semana)." : perm === "denied" ? "As notificações estão bloqueadas para este site. Libere nas configurações do navegador e toque em Ligar." : "Receba um lembrete de postar no celular, mesmo com o app fechado (no máximo 1 por semana). Vale para este aparelho.") + '</p>' +
        (ligado ? '<button class="peq" id="mm-push-off">Desligar neste aparelho</button>' : '<button class="peq prim" id="mm-push-on">🔔 Ligar neste aparelho</button>') + '<div id="mm-push-msg" class="mudo peq"></div>';
      var on = $("#mm-push-on", el), off = $("#mm-push-off", el);
      if (on) on.onclick = function () { ligarPush(el, on); };
      if (off) off.onclick = function () { desligarPush(el, off); };
    });
  }
  function ligarPush(el, btn) {
    btn.disabled = true;
    Notification.requestPermission().then(function (perm) {
      if (perm !== "granted") throw new Error("Permissão negada. Libere as notificações deste site nas configurações do navegador.");
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBin(pushChave()) }); });
    }).then(function (s) {
      var j = s.toJSON ? s.toJSON() : {}, k = j.keys || { p256dh: b64Padrao(s.getKey("p256dh")), auth: b64Padrao(s.getKey("auth")) };
      return q(sb.rpc("registrar_push", { p_endpoint: s.endpoint, p_p256dh: k.p256dh, p_auth: k.auth, p_aparelho: (navigator.userAgent || "").slice(0, 120) }));
    }).then(function () {
      try { navigator.serviceWorker.ready.then(function (reg) { return reg.showNotification("✔ Aviso ligado", { body: "Você vai receber o lembrete de postar neste aparelho, mesmo com o app fechado.", icon: "icone-192.png" }); }).catch(function () { /* só enfeite */ }); } catch (e) { /* só enfeite */ }
      A.avisar("Aviso no celular ligado neste aparelho.", "ok"); desenharPush(el);
    }).catch(function (e) {
      btn.disabled = false; var m = $("#mm-push-msg", el);
      var t = /registrar_push|function|does not exist|schema cache/i.test(String(e && e.message)) ? "O aviso ainda não foi ligado no servidor (falta rodar o lembrete-push.sql)." : (e && e.message ? A.msgErro(e) : "Não consegui ligar o aviso.");
      if (m) m.textContent = "⚠ " + t; A.avisar(t, "erro");
    });
  }
  function desligarPush(el, btn) {
    btn.disabled = true;
    navigator.serviceWorker.getRegistration().then(function (r) { return r && r.pushManager.getSubscription(); }).then(function (s) {
      if (!s) return null;
      var ep = s.endpoint;
      return q(sb.rpc("remover_push", { p_endpoint: ep })).catch(function () { /* se o servidor falhar, o aparelho sai mesmo assim: o servidor limpa quando o envio falhar */ }).then(function () { return s.unsubscribe(); });
    }).then(function () { A.avisar("Aviso desligado neste aparelho.", "ok"); desenharPush(el); })
      .catch(function (e) { btn.disabled = false; A.avisar(A.msgErro(e), "erro"); });
  }
  function comecarFeito() { try { return !!localStorage.getItem(chaveComecar()); } catch (e) { return true; } }
  function marcarComecar() { try { localStorage.setItem(chaveComecar(), "1"); } catch (e) { /* sem armazenamento */ } }
  // conta nova (até 3 dias) que ainda não terminou os primeiros passos
  function precisaComecar() { return E && !comecarFeito() && Date.now() - new Date(E.criado_em).getTime() < 3 * 864e5; }
  function perfilAtual(extra) {
    return Object.assign({ nome: E.nome, ramo: E.ramo || "", cidade: E.cidade || "", whatsapp: E.whatsapp || "", instagram: E.instagram || "", site: E.site || "", endereco: E.endereco || "", horario: E.horario || "",
      cor1: E.cor1, cor2: E.cor2, aceita_whatsapp: E.aceita_whatsapp !== false }, extra || {});
  }
  // monta no estado da arte a 1ª arte: "Divulgar" com o texto do ramo e a imagem de exemplo (a pessoa troca por foto depois)
  function prepararPrimeira() {
    carregarRasc(); guardarAtual();
    var campos = {}; R.MODELOS.divulgar.campos.forEach(function (f) { var ex = R.exemploRamo("divulgar", f[0], E.ramo); campos[f[0]] = ex !== undefined ? ex : f[2]; });
    arte.modelo = "divulgar"; arte.formato = "post"; arte.estilo = {}; arte.campos = campos; arte.legendaEditada = false; arte.legenda = "";
    arte.fotos = []; arte.fotosURL = []; guardarAtual(); salvarRasc();   // sem desenho de exemplo: layout limpo só com texto (a foto real entra depois)
    return Promise.resolve();
  }
  function verComecar(c) {
    var cab = '<div class="cartao"><h2>🚀 Passo ' + PASSO + ' de 3</h2><div class="linha" style="gap:6px;margin-bottom:6px">' + ["Sua marca", "Sua 1ª arte", "Compartilhar"].map(function (t, i) {
      return '<span class="selo ' + (i + 1 === PASSO ? "bom" : "") + '">' + (i + 1) + ". " + t + "</span>"; }).join("") + "</div>";
    var pular = '<p style="text-align:center;margin-top:8px"><button class="texto peq" id="cm-pular">Pular os primeiros passos</button></p>';
    function sair() { marcarComecar(); location.hash = "#criar"; rota(); }
    if (PASSO === 1) {
      c.innerHTML = cab + '<p class="mudo">Envie o seu <b>logo</b> (se tiver). O app sugere as cores a partir dele. Dá para mudar depois em 🏷️ Minha marca.</p>' +
        '<div class="linha"><img id="cm-logo-v" alt="" style="width:80px;height:80px;object-fit:contain;background:#fff;border-radius:12px;border:1px solid var(--borda)' + (E.logo ? "" : ";display:none") + '">' +
        '<label class="botao prim" style="margin:0;cursor:pointer">📁 Enviar logo<input type="file" accept="image/png,image/jpeg,image/webp" id="cm-logo" class="oculto"></label></div>' +
        '<div class="duas"><div><label for="cm-cor1">Cor principal</label><input type="color" id="cm-cor1"></div><div><label for="cm-cor2">Cor de destaque</label><input type="color" id="cm-cor2"></div></div>' +
        '<div id="cm-msg"></div><div class="acoes"><button class="prim" id="cm-seg">Continuar →</button></div></div>' + pular;
      $("#cm-cor1").value = E.cor1 || "#7c3aed"; $("#cm-cor2").value = E.cor2 || "#f59e0b";
      if (E.logo) $("#cm-logo-v").src = urlLogo();
      $("#cm-logo").onchange = function () {
        var f = this.files && this.files[0]; if (!f) return;
        if (f.size > 8 * 1024 * 1024) { A.avisar("Imagem muito grande (máximo 8 MB).", "erro"); return; }
        var im = new Image();
        im.onload = function () {
          var k = Math.min(1, 600 / Math.max(im.width, im.height)), cv = document.createElement("canvas");
          cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          var cores = R.coresDoLogo(cv);
          if (cores) { $("#cm-cor1").value = cores[0]; if (cores[1]) $("#cm-cor2").value = cores[1]; }
          cv.toBlob(function (b) {
            var caminho = E.id + "/logo-" + Date.now() + ".png";
            q(sb.storage.from("logos").upload(caminho, b, { contentType: "image/png", upsert: false })).then(function () {
              return q(sb.rpc("salvar_perfil", { p: perfilAtual({ logo: caminho, cor1: $("#cm-cor1").value, cor2: $("#cm-cor2").value }) }));
            }).then(function (n) { E = Array.isArray(n) ? n[0] : n; return carregarLogo(); })
              .then(function () { $("#cm-logo-v").src = urlLogo(); $("#cm-logo-v").style.display = ""; A.avisar(cores ? "Logo salvo. Sugeri as cores do seu logo: confira." : "Logo salvo.", "ok"); })
              .catch(function (e) { A.avisar(A.msgErro(e), "erro"); });
          }, "image/png");
        };
        im.src = URL.createObjectURL(f);
      };
      $("#cm-seg").onclick = function () {
        var b = this, c1 = $("#cm-cor1").value, c2 = $("#cm-cor2").value; A.ocupado(b, true, "Salvando...");
        var p = c1 !== E.cor1 || c2 !== E.cor2 ? q(sb.rpc("salvar_perfil", { p: perfilAtual({ cor1: c1, cor2: c2 }) })).then(function (n) { E = Array.isArray(n) ? n[0] : n; }) : Promise.resolve();
        p.then(function () { PASSO = 2; verComecar(c); }).catch(function (e) { A.ocupado(b, false); $("#cm-msg").innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
      };
    } else if (PASSO === 2) {
      c.innerHTML = cab + '<p class="mudo">Pronto: esta é a sua <b>primeira arte</b>, já com o nome e as cores da sua empresa. Os textos são sugestões do seu ramo: você pode mudar tudo e acrescentar a foto do seu trabalho.</p>' +
        '<div class="previa" style="text-align:center">' + zoomHtml() + '<canvas id="cv-primeira" style="max-width:100%;border-radius:12px"></canvas></div>' +
        '<div class="acoes"><button id="cm-voltar">← Voltar</button><button id="cm-editar">✏️ Mudar texto e foto</button><button class="prim" id="cm-gostei">👍 Gostei, compartilhar →</button></div></div>' + pular;
      prepararPrimeira().then(function () { return R.garantirQr().catch(function () {}); }).then(function () { var cv = $("#cv-primeira"); if (cv) desenharAgora(cv); });
      $("#cm-voltar").onclick = function () { PASSO = 1; verComecar(c); };
      $("#cm-editar").onclick = function () { marcarComecar(); location.hash = "#criar"; rota(); };
      $("#cm-gostei").onclick = function () { PASSO = 3; verComecar(c); };
    } else {
      var leg = R.legenda(arte.modelo, arte.campos, E, linksDaArte());
      c.innerHTML = cab + '<p class="mudo">Última etapa: poste a sua primeira arte. A legenda já vai copiada.</p>' +
        '<div class="acoes">' + (podeCompartilhar() ? '<button class="prim" id="cm-postar">📤 Postar (Instagram, Facebook, WhatsApp...)</button>' : "") +
        '<button' + (podeCompartilhar() ? "" : ' class="prim"') + ' id="cm-baixar">⬇ Baixar imagem</button><button id="cm-copiar">📋 Copiar legenda</button></div>' +
        '<div class="aviso" style="margin-top:12px">🎬 Dica: em <b>Criar arte</b> toque em <b>Vídeo</b> para fazer um Reels/Status com a mesma arte.</div>' +
        '<div class="acoes"><button id="cm-voltar">← Voltar</button><button class="prim" id="cm-fim">🎨 Criar mais artes</button></div></div>';
      var blobArte = function () { return new Promise(function (ok) { var cv = document.createElement("canvas"); desenharAgora(cv); cv.toBlob(ok, "image/jpeg", 0.92); }); };
      var nomeArq = "anuncia-ai-primeira-arte.jpg";
      R.garantirQr().catch(function () {});
      if ($("#cm-postar")) $("#cm-postar").onclick = function () {
        A.copiar(leg, "Legenda copiada").then(blobArte).then(function (b) { registrarUso(true); return navigator.share({ files: [new File([b], nomeArq, { type: "image/jpeg" })], text: leg }); })
          .catch(function (e) { if (!e || e.name !== "AbortError") A.avisar("Não abriu o compartilhar. Use ⬇ Baixar imagem.", "erro"); });
      };
      $("#cm-baixar").onclick = function () { blobArte().then(function (b) { A.baixar(b, nomeArq); registrarUso(true); A.copiar(leg, "Imagem baixada e legenda copiada."); }); };
      $("#cm-copiar").onclick = function () { A.copiar(leg, "Legenda copiada."); };
      $("#cm-voltar").onclick = function () { PASSO = 2; verComecar(c); };
      $("#cm-fim").onclick = function () { sair(); setTimeout(pedirOpiniao, 1200); };
    }
    var pl = $("#cm-pular"); if (pl) pl.onclick = sair;
  }

  // ---------- 🎁 indique e ganhe ----------
  var ST_IND = { aguardando: ["⏳ aguardando o 1º pagamento", ""], liberada: ["💰 a receber", "atencao"], paga: ["✅ PG", "bom"], cancelada: ["cancelada", "critico"] };
  // aviso de indicação: o indicado pagou (você tem a receber) ou a recompensa foi paga (PG).
  // Bolinha na aba e faixa no topo até a pessoa abrir a aba e ver (o que já viu fica guardado neste aparelho; a situação fica salva no banco)
  var IND_NOVAS = 0, IND_MSG = "";
  function chaveIndV() { return "anuncia_ind_vistas_" + E.id; }
  function indVistas() { try { return JSON.parse(localStorage.getItem(chaveIndV()) || "{}"); } catch (e) { return {}; } }
  function marcaInd(x) { return (x.id || x.nome + "|" + x.criado_em) + ":" + x.status; }
  function indNova(x, v) { return (x.status === "liberada" || x.status === "paga") && !v[marcaInd(x)]; }
  function msgInd(x) {
    return x.status === "paga" ? "✅ Recompensa paga: a indicação da " + x.nome + " (" + A.dinheiro(x.valor) + ") foi paga em " + A.data(x.paga_em) + "."
      : "🎁 A " + x.nome + ", que você indicou, fez o primeiro pagamento! Você tem " + A.dinheiro(x.valor) + " a receber.";
  }
  function conferirIndicacoes() {
    q(sb.rpc("minhas_indicacoes")).then(function (d) {
      var v = indVistas(), nv = (d.lista || []).filter(function (x) { return indNova(x, v); });
      IND_NOVAS = nv.length;
      if (!IND_NOVAS || location.hash.slice(1) === "indique") return;
      IND_MSG = nv.length === 1 ? msgInd(nv[0]) : "🎁 " + nv.length + " novidades nas suas indicações: " + nv.map(function (x) { return x.nome + (x.status === "paga" ? " (✅ PG)" : " (💰 a receber)"); }).join(", ") + ".";
      rota(); A.avisar(IND_MSG, "ok");
    }).catch(function () { /* indicações ainda não ativas */ });
  }
  function verIndique(c) {
    c.innerHTML = '<div class="cartao"><div class="vazio">Carregando...</div></div>';
    Promise.all([q(sb.rpc("meu_codigo_indicacao")), q(sb.rpc("minhas_indicacoes"))]).then(function (r) {
      var cod = r[0], d = r[1], lista = d.lista || [], valor = Number(d.valor) || 0, vistas = indVistas();
      var link = location.href.split("#")[0].split("?")[0].replace(/[^/]*$/, "") + "index.html?ind=" + cod;
      var aReceber = lista.filter(function (x) { return x.status === "liberada"; }), pagas = lista.filter(function (x) { return x.status === "paga"; });
      var soma = function (l) { return l.reduce(function (t, x) { return t + (Number(x.valor) || 0); }, 0); };
      var msg = "Uso o Anuncia Aí para criar as artes da minha empresa e recomendo! 🎨\nCadastre-se pelo meu link e ganhe 30 dias grátis para testar:\n" + link + "\n(ou use o código " + cod + ")";
      c.innerHTML = '<div class="cartao"><h2>🎁 Indique e ganhe</h2>' +
        (d.ativo === false ? '<div class="aviso">O programa de indicação está pausado no momento.</div>' :
          '<p>Indique o Anuncia Aí para outras empresas. Quando a empresa indicada fizer o <b>primeiro pagamento</b>, você ganha <b>' + A.dinheiro(valor) + "</b> por indicação, no Pix que você cadastrar abaixo.</p>") +
        (d.regras ? '<p class="peq mudo">' + esc(d.regras) + "</p>" : "") +
        '<div class="linha" style="margin:10px 0"><div><div class="peq mudo">Seu código</div><div style="font:800 30px/1.1 ui-monospace,monospace;letter-spacing:4px">' + esc(cod) + "</div></div></div>" +
        '<div class="peq mudo" style="word-break:break-all">' + esc(link) + "</div>" +
        '<div class="acoes"><a class="botao zap" target="_blank" rel="noopener" href="' + esc(A.linkZap("", msg)) + '">💬 Enviar no WhatsApp</a><button id="ind-copiar">📋 Copiar o link</button></div></div>' +
        '<div class="cartao"><h3>Chave Pix para receber</h3><div class="linha" style="flex-wrap:nowrap"><input id="ind-pix" maxlength="120" placeholder="CPF, CNPJ, celular, e-mail ou chave aleatória" value="' + esc(d.pix || "") + '"><button class="prim" id="ind-pix-s">Salvar</button></div></div>' +
        '<div class="cartao"><div class="linha"><h3>Suas indicações (' + lista.length + ')</h3><span class="dir peq">A receber: <b>' + A.dinheiro(soma(aReceber)) + "</b> · Recebido: <b>" + A.dinheiro(soma(pagas)) + "</b></span></div>" +
        (lista.length ? '<div class="tabela"><table><thead><tr><th>Empresa indicada</th><th>Desde</th><th>Situação</th><th class="num">Valor</th></tr></thead><tbody>' + lista.map(function (x) {
          var st = ST_IND[x.status] || [x.status, ""], nova = indNova(x, vistas);
          return "<tr" + (nova ? ' class="ind-nova"' : "") + "><td>" + esc(x.nome) + (nova ? ' <span class="selo critico">🔴 novo</span>' : "") + "</td><td>" + A.data(x.criado_em) + '</td><td><span class="selo ' + st[1] + '">' + st[0] +
            (x.status === "paga" && x.paga_em ? " em " + A.data(x.paga_em) : "") + "</span>" + (x.liberada_em && x.status !== "cancelada" ? '<div class="peq mudo">indicado pagou em ' + A.data(x.liberada_em) + "</div>" : "") +
            '</td><td class="num">' + (x.valor ? A.dinheiro(x.valor) : "—") + "</td></tr>";
        }).join("") + "</tbody></table></div>" : '<div class="vazio">Ninguém ainda. Mande o seu link para os seus contatos!</div>') + "</div>" +
        (d.fui_indicado ? "" : '<details class="cartao"><summary><b>Alguém indicou você?</b></summary><p class="peq mudo">Vale até 30 dias depois do cadastro e antes do primeiro pagamento.</p>' +
          '<div class="linha" style="flex-wrap:nowrap"><input id="ind-usar" maxlength="12" autocapitalize="characters" style="text-transform:uppercase;letter-spacing:2px" placeholder="Código" value="' + esc(indGuardado()) + '"><button id="ind-usar-b">Usar código</button></div></details>');
      // abriu e viu: deixa de ser novidade (o destaque fica até sair da aba)
      lista.forEach(function (x) { if (x.status === "liberada" || x.status === "paga") vistas[marcaInd(x)] = 1; });
      try { localStorage.setItem(chaveIndV(), JSON.stringify(vistas)); } catch (e) { /* sem armazenamento */ }
      if (IND_NOVAS) { IND_NOVAS = 0; var ab = $('#abas a[href="#indique"] .bolinha'); if (ab) ab.remove(); }
      $("#ind-copiar").onclick = function () { A.copiar(link, "Link copiado"); };
      $("#ind-pix-s").onclick = function () {
        var b = this; A.ocupado(b, true, "...");
        q(sb.rpc("salvar_pix_indicacao", { p_pix: $("#ind-pix").value })).then(function () { A.ocupado(b, false); A.avisar("Chave Pix salva.", "ok"); }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
      };
      var bu = $("#ind-usar-b");
      if (bu) bu.onclick = function () {
        var b = this; A.ocupado(b, true, "...");
        q(sb.rpc("usar_indicacao", { p_codigo: $("#ind-usar").value })).then(function (quem) { A.avisar("🎁 Indicação registrada: " + quem + " indicou você.", "ok"); try { localStorage.removeItem(IND_CHAVE); } catch (e) { /* sem armazenamento */ } verIndique(c); })
          .catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
      };
    }).catch(function (e) {
      c.innerHTML = '<div class="cartao"><h2>🎁 Indique e ganhe</h2><div class="aviso">' + (/function|schema cache|does not exist/i.test(A.msgErro(e)) ? "Em breve. (Dono: rode o <b>supabase/indicacoes.sql</b> no Supabase.)" : esc(A.msgErro(e))) + "</div></div>";
    });
  }

  // ---------- criar arte ----------
  // ---------- rascunho: cada modelo guarda o que foi escrito (e as fotos), neste aparelho ----------
  function chaveRasc() { return "anuncia_rascunho_" + E.id; }
  function guardarAtual() {
    arte.por[arte.modelo] = { campos: arte.campos, fotos: arte.fotos, fotosURL: arte.fotosURL, legenda: arte.legenda, legendaEditada: arte.legendaEditada };
  }
  function abrirModelo(m) {
    var r = arte.por[m] || {};
    arte.modelo = m; arte.campos = r.campos || {}; arte.fotos = r.fotos || []; arte.fotosURL = r.fotosURL || [];
    arte.legenda = r.legenda || ""; arte.legendaEditada = !!r.legendaEditada;
  }
  // ---------- último post: o que foi usado na última arte (baixar/postar/vídeo) vira ponto de partida das próximas, neste aparelho ----------
  function chaveUltimo() { return "anuncia_ultimo_" + E.id; }
  function lembrarUltimo() {
    try {
      if (!E || !arte || arte.emp !== E.id || !arte.campos || arte.modelo === "frase") return;
      var campos = {}; Object.keys(arte.campos).forEach(function (k) { if (["tema", "auto", "dia", "salto", "termina"].indexOf(k) < 0 && arte.campos[k] !== undefined) campos[k] = arte.campos[k]; });
      var u = { em: Date.now(), modelo: arte.modelo, campos: campos, fotoURL: (arte.fotosURL && arte.fotosURL[0]) || "" };
      arte.ultimo = u;
      try { localStorage.setItem(chaveUltimo(), JSON.stringify(u)); } catch (e) { u.fotoURL = ""; try { localStorage.setItem(chaveUltimo(), JSON.stringify(u)); } catch (e2) { /* armazenamento bloqueado */ } }
    } catch (e) { /* não atrapalha o post */ }
  }
  // preenche o modelo aberto com o último post: só campos ainda vazios ou iguais ao exemplo (o que a pessoa já escreveu nunca é trocado); devolve true se mudou algo
  function semear() {
    var u = arte.ultimo, M = R.MODELOS[arte.modelo]; if (!u || !M || arte.modelo === "frase") return false;
    if (arte.semLembrar && arte.semLembrar[arte.modelo]) return false;
    var mudou = false;
    M.campos.forEach(function (f) {
      var k = f[0], v = u.campos[k]; if (v === undefined || v === "") return;
      var ex = R.exemploRamo(arte.modelo, k, E.ramo); if (ex === undefined) ex = f[2];
      var cur = arte.campos[k]; if ((cur === undefined || cur === "" || cur === ex) && v !== cur) { arte.campos[k] = v; mudou = true; }
    });
    if (M.fotos === 1 && u.fotoURL && !arte.fotos[0]) {
      var im = new Image(); im.onload = function () { redesenhar(); }; im.src = u.fotoURL; arte.fotos[0] = im; arte.fotosURL[0] = u.fotoURL; mudou = true;
    }
    if (mudou) arte.legendaEditada = false;
    return mudou;
  }
  function salvarRasc() {
    guardarAtual();
    var por = {};
    Object.keys(arte.por).forEach(function (m) { var r = arte.por[m]; por[m] = { campos: r.campos, fotosURL: r.fotosURL, legenda: r.legenda, legendaEditada: r.legendaEditada }; });
    var d = { modelo: arte.modelo, formato: arte.formato, estilo: arte.estilo, por: por };
    try { localStorage.setItem(chaveRasc(), JSON.stringify(d)); } catch (e) {
      // sem espaço para as fotos: guarda só os textos (as fotos continuam enquanto o app estiver aberto)
      Object.keys(por).forEach(function (m) { por[m].fotosURL = []; });
      try { localStorage.setItem(chaveRasc(), JSON.stringify(d)); } catch (e2) { /* armazenamento bloqueado */ }
    }
  }
  function carregarRasc() {
    if (arte.emp === E.id) return;
    arte.emp = E.id; arte.por = {}; arte.modelo = "promocao"; arte.formato = "post"; arte.estilo = {};
    var d = null;
    try { d = JSON.parse(localStorage.getItem(chaveRasc()) || "null"); } catch (e) { d = null; }
    if (d && d.por) {
      Object.keys(d.por).forEach(function (m) {
        if (!R.MODELOS[m]) return;
        var r = d.por[m] || {}, fotos = [];
        (r.fotosURL || []).forEach(function (u, i) { if (!u) return; var im = new Image(); im.onload = function () { if (arte.modelo === m) redesenhar(); }; im.src = u; fotos[i] = im; });
        arte.por[m] = { campos: r.campos || {}, fotos: fotos, fotosURL: r.fotosURL || [], legenda: r.legenda || "", legendaEditada: !!r.legendaEditada };
      });
      if (R.MODELOS[d.modelo]) arte.modelo = d.modelo;
      if (R.FORMATOS[d.formato]) arte.formato = d.formato;
      if (d.estilo && typeof d.estilo === "object") arte.estilo = d.estilo;
    }
    try { arte.ultimo = JSON.parse(localStorage.getItem(chaveUltimo()) || "null"); } catch (e) { arte.ultimo = null; }
    abrirModelo(arte.modelo);
  }
  // frase do dia: escolhe pelo tema (ou pelo ramo da empresa) e troca sozinha quando o dia muda
  function fraseAutomatica(forcar) {
    var c = arte.campos, hoje = new Date().toISOString().slice(0, 10);
    if (!c.tema) {
      // primeira vez: liga o automático só se a frase ainda é o exemplo (não apaga frase já escrita)
      var exemplo = !c.texto || c.texto === R.MODELOS.frase.campos[0][2];
      c.tema = "ramo"; c.auto = exemplo ? "1" : ""; if (!exemplo) return; forcar = true;
    }
    if (!forcar && !(c.auto && c.dia !== hoje)) return;
    if (c.dia !== hoje && !forcar) c.salto = 0;
    c.texto = R.fraseDoDia(c.tema, E.ramo, Number(c.salto) || 0); c.dia = hoje;
    arte.legendaEditada = false;
  }
  // foto reduzida (até 1280 px) em JPEG, para caber no rascunho do aparelho
  function fotoReduzida(im) {
    var k = Math.min(1, 1280 / Math.max(im.width, im.height)), cv = document.createElement("canvas");
    cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
    return cv.toDataURL("image/jpeg", 0.82);
  }

  // links que vão na legenda (clicáveis no WhatsApp, Facebook, Telegram...): o do cliente e o do Anuncia Aí (com o código de indicação)
  var codigoInd = null;
  function linksDaArte() {
    var cliente = E.vitrine && E.slug ? window.AN_PUB.urlVitrine(E.slug) : (E.site ? (/^https?:\/\//i.test(E.site) ? E.site : "https://" + E.site) : "");
    return { cliente: cliente, anuncia: R.semFaixa(E) ? "" : R.marcaLink(codigoInd).url };
  }
  function desenharAgora(cv) { R.desenhar(cv, { modelo: arte.modelo, formato: arte.formato, campos: arte.campos, fotos: arte.fotos, empresa: E, logo: logoImg, codigo: codigoInd, estilo: arte.estilo }); }
  // antes de baixar, compartilhar ou publicar: garante o QR da faixa "Feito com Anuncia Aí" na imagem
  function arteProntaParaSalvar() { return R.garantirQr().catch(function () {}).then(function () { var cv = $("#cv-arte"); if (cv) desenharAgora(cv); return cv; }); }
  var temporizador = null;
  function redesenhar() {
    clearTimeout(temporizador);
    temporizador = setTimeout(function () {
      var cv = $("#cv-arte");
      if (!cv) return;
      desenharAgora(cv);
      if (!arte.legendaEditada && $("#ar-leg")) $("#ar-leg").value = arte.legenda = R.legenda(arte.modelo, arte.campos, E, linksDaArte());
      salvarRasc();
    }, 120);
  }

  // botões "copiar legenda para cada rede": ajusta o texto (links, hashtags, tamanho) e copia
  function htmlRedesLeg(id) {
    return '<div class="peq mudo" style="margin-top:8px">Copiar a legenda ajustada para:</div><div class="acoes" id="' + id + '" style="margin-top:4px">' +
      R.REDES_LEG.map(function (r) { return '<button class="peq" data-lr="' + r[0] + '">' + A.esc(r[1]) + '</button>'; }).join("") + '<button class="peq" data-abrirx title="Abre o X com o texto já escrito; a imagem você anexa (use Baixar imagem antes)">✖️ Abrir o X com o texto</button></div>' +
      '<p class="mudo peq" style="margin:4px 0 0">Instagram, TikTok e Kwai: o link não clica na legenda, por isso entra "link na bio". X: no máximo 280 caracteres.</p>';
  }
  function ligaRedesLeg(c, id, pegaTexto) {
    var bx = $("#" + id + " [data-abrirx]", c);
    if (bx) bx.onclick = function () {
      if (!String(pegaTexto() || "").trim()) { A.avisar("Escreva ou gere a legenda primeiro.", "erro"); return; }
      var t = R.legendaRede("x", pegaTexto());
      A.copiar(t, "Texto do X copiado (" + R.contaX(t) + "/280). Abrindo o X: anexe a imagem baixada.").catch(function () {});
      window.open("https://x.com/intent/post?text=" + encodeURIComponent(t), "_blank", "noopener");
    };
    $$("#" + id + " [data-lr]", c).forEach(function (b) {
      b.onclick = function () {
        if (!String(pegaTexto() || "").trim()) { A.avisar("Escreva ou gere a legenda primeiro.", "erro"); return; }
        var r = b.dataset.lr, t = R.legendaRede(r, pegaTexto()), nome = (R.REDES_LEG.filter(function (x) { return x[0] === r; })[0] || [0, r])[1];
        A.copiar(t, "Legenda para " + nome + " copiada" + (r === "x" ? " (" + R.contaX(t) + "/280 caracteres)" : "") + ".");
      };
    });
  }

  // 📅 datas comemorativas próximas + ideia de post do dia
  function cartaoDatas(c) {
    var box = $("#ar-datas", c); if (!box) return;
    var ds = R.datasProximas(new Date(), 21).slice(0, 3), id = R.ideiaDoDia(), M = R.MODELOS[id.modelo];
    box.innerHTML = '<div class="cartao"><h3 style="margin-bottom:8px">📅 Para postar agora</h3>' + ds.map(function (d, i) {
      return '<div class="linha" style="justify-content:space-between;margin-bottom:6px"><span>' + d.ic + " <b>" + esc(d.nome) + "</b> · " + (d.em === 0 ? "é hoje" : d.em === 1 ? "amanhã" : "em " + d.em + " dias") + '</span><button class="peq prim" data-data="' + i + '">Criar arte</button></div>';
    }).join("") + '<div class="linha" style="justify-content:space-between"><span>💡 <b>Ideia de ' + esc(id.dia.toLowerCase()) + ":</b> " + esc(id.texto) + '</span><button class="peq" id="ar-ideia">Usar ' + esc(M.nome) + "</button></div>" + (A.CFG.SUPORTE_WHATSAPP ? '<p class="peq mudo" style="margin:10px 0 0">💬 Dúvida ou problema? <a target="_blank" rel="noopener" href="' + esc(A.linkZap(A.CFG.SUPORTE_WHATSAPP, "Olá! Sou da " + E.nome + " (Anuncia Aí) e preciso de ajuda.")) + '">Fale com a gente no WhatsApp</a></p>' : "") + "</div>";
    $$("[data-data]", box).forEach(function (b) {
      b.onclick = function () {
        var d = ds[Number(b.dataset.data)];
        guardarAtual(); var atual = arte.por.divulgar && arte.por.divulgar.campos || {};
        var ex = R.exemploRamo("divulgar", "titulo", E.ramo); if (ex === undefined) ex = R.MODELOS.divulgar.campos[1][2];
        if (atual.titulo && atual.titulo !== ex && atual.titulo !== d.titulo && !window.confirm("Trocar o texto atual do modelo Divulgar pelo de " + d.nome + "?")) return;
        abrirModelo("divulgar"); Object.assign(arte.campos, { selo: d.selo, titulo: d.titulo, texto: d.texto, detalhe: d.detalhe }); arte.legendaEditada = false;
        salvarRasc(); verCriar(c); window.scrollTo(0, 0);
      };
    });
    $("#ar-ideia", box).onclick = function () { guardarAtual(); abrirModelo(id.modelo); salvarRasc(); verCriar(c); window.scrollTo(0, 0); };
  }

  function verCriar(c) {
    carregarRasc();
    var M = R.MODELOS[arte.modelo];
    // ao trocar de modelo, os campos novos começam com o exemplo; os já preenchidos continuam
    M.campos.forEach(function (f) { if (!(f[0] in arte.campos)) { var ex = R.exemploRamo(arte.modelo, f[0], E.ramo); arte.campos[f[0]] = ex !== undefined ? ex : f[2]; } });
    if (arte.modelo === "frase") fraseAutomatica();
    if (semear()) arte.avisoSemear = true;
    // boas-vindas: mostra uma vez que existem outros projetos (aba ✨ Mais apps)
    var chaveMais = "anuncia_mais_visto_" + E.id, verAviso = false;
    try { verAviso = (A.CFG.OUTROS_PROJETOS || []).length > 0 && !localStorage.getItem(chaveMais); } catch (e) { verAviso = false; }
    c.innerHTML = (verAviso ? '<div class="aviso linha" id="ar-mais" style="justify-content:space-between"><span>✨ Conheça também os outros projetos da AGE.</span>' +
      '<span><a class="botao peq prim" href="#mais" id="ar-mais-ver">Ver</a> <button class="peq" id="ar-mais-x" aria-label="Fechar">✕</button></span></div>' : "") +
      '<div id="ar-datas"></div><div class="cartao"><h3 style="margin-bottom:10px">1. Escolha o modelo</h3><div class="modelos">' +
      Object.keys(R.MODELOS).map(function (k) { var m = R.MODELOS[k]; return '<button data-modelo="' + k + '" class="' + (k === arte.modelo ? "ativo" : "") + '"><span class="ic">' + m.ic + "</span>" + esc(m.nome) + "</button>"; }).join("") +
      '</div></div><div class="editor"><div class="cartao"><h3>2. Preencha</h3><label for="ar-fmt">Formato</label><select id="ar-fmt">' +
      Object.keys(R.FORMATOS).map(function (k) { return '<option value="' + k + '"' + (k === arte.formato ? " selected" : "") + ">" + R.FORMATOS[k][2] + "</option>"; }).join("") + "</select>" +
      (arte.modelo === "frase" ? '<label for="ar-tema">Tema da frase</label><div class="linha"><select id="ar-tema" style="flex:1">' +
        Object.keys(R.TEMAS_FRASE).map(function (k) { return '<option value="' + k + '"' + (k === arte.campos.tema ? " selected" : "") + ">" + esc(R.TEMAS_FRASE[k]) + "</option>"; }).join("") +
        '</select><button class="peq" id="ar-outra">🎲 Outra frase</button></div>' +
        '<label class="marca-linha" style="font-weight:400"><input type="checkbox" id="ar-auto"' + (arte.campos.auto ? " checked" : "") + '> Trocar a frase sozinha todo dia (no tema escolhido)</label>' : "") +
      M.campos.map(function (f) {
        var longo = f[0] === "itens" || f[0] === "texto";
        return '<label for="ar-' + f[0] + '">' + esc(f[1]) + "</label>" + (longo ? '<textarea id="ar-' + f[0] + '" data-campo="' + f[0] + '" rows="3" maxlength="300"></textarea>' :
          '<input id="ar-' + f[0] + '" data-campo="' + f[0] + '" maxlength="80"' + (f[0] === "de" || f[0] === "por" ? ' inputmode="decimal"' : "") + ">");
      }).join("") +
      (M.fotos ? '<label>' + (M.fotos === 2 ? "Fotos (antes e depois)" : "Foto") + '</label><div id="ar-dica-foto" class="aviso" style="display:none;margin:0 0 8px">💡 Com a foto do seu trabalho a arte fica bem melhor. Toque em <b>📷 Escolher foto</b>.</div><div class="linha">' + [0, 1].slice(0, M.fotos).map(function (i) {
        return '<label class="botao peq" style="margin:0;cursor:pointer">📷 ' + (M.fotos === 2 ? (i ? "Depois" : "Antes") : "Escolher foto") + '<input type="file" accept="image/*" data-foto="' + i + '" class="oculto"></label>';
      }).join("") + "</div>" +
      (M.fotos === 1 ? '<div class="mudo peq" style="margin-top:4px">Sem foto agora? A arte fica só com texto, limpa e profissional. Quando tiver, coloque a foto do seu trabalho.</div>' : "") : "") +
      (!E.logo ? '<div class="aviso peq">Dica: coloque o seu logo em <a href="#marca">Minha marca</a> para ele aparecer nas artes.</div>' : "") +
      '<details id="ar-est" style="margin-top:10px"' + (Object.keys(arte.estilo || {}).length ? " open" : "") + '><summary class="forte">🎨 Estilo: letra, tamanho, cores e foto</summary>' +
      '<div class="duas"><div><label for="ar-fonte">Tipo de letra</label><select id="ar-fonte">' + R.FONTES.map(function (f) { return '<option value="' + f[0] + '">' + esc(f[1]) + "</option>"; }).join("") + '</select></div>' +
      '<div><label for="ar-esc">Tamanho do texto</label><select id="ar-esc"><option value="0.85">Pequeno</option><option value="1">Normal</option><option value="1.15">Grande</option></select></div></div>' +
      '<div class="duas"><div><label for="ar-c1">Cor do fundo</label><input type="color" id="ar-c1"></div><div><label for="ar-c2">Cor de destaque</label><input type="color" id="ar-c2"></div></div>' +
      '<label class="marca-linha" style="font-weight:400"><input type="checkbox" id="ar-ct-auto"> Texto automático (claro ou escuro conforme o fundo)</label><label for="ar-ct">Cor do texto</label><input type="color" id="ar-ct">' +
      '<div class="duas"><div><label for="ar-aj">Foto</label><select id="ar-aj"><option value="preencher">Automático (recomendado)</option><option value="cortar">Sempre preencher (corta as bordas)</option><option value="inteira">Mostrar inteira (sem cortar)</option></select></div>' +
      '<div><label for="ar-ft">Tamanho da foto</label><select id="ar-ft"><option value="">Automático (recomendado)</option><option value="normal">Normal</option><option value="grande">Grande (texto menor)</option></select></div></div>' +
      '<p class="mudo peq" style="margin:4px 0">A letra usa as fontes do aparelho: no celular e no computador o desenho pode mudar um pouco. No formato Quadrado sobra pouco espaço para a foto; o <b>Post (feed)</b> deixa a foto maior.</p>' +
      '<button class="texto peq" id="ar-est-limpa">↺ Voltar ao estilo da minha marca</button></details>' +
      '<label for="ar-leg">Legenda do post</label><textarea id="ar-leg" rows="7"></textarea><button class="texto peq" id="ar-regera">↻ Gerar a legenda de novo</button>' + htmlRedesLeg("ar-redes") +
      '<p class="mudo peq" style="margin-top:8px">💾 O que você escreve fica salvo neste aparelho, em cada modelo. <button class="texto peq" id="ar-limpar">🧹 Limpar este modelo</button></p></div>' +
      '<div><div class="previa cartao" style="padding:10px">' + zoomHtml() + '<canvas id="cv-arte" aria-label="Prévia da arte"></canvas></div>' +
      '<div class="acoes" style="margin-top:0">' + (podeCompartilhar() ? '<button class="prim" id="ar-postar">📤 Postar (Instagram, Facebook, WhatsApp, Telegram...)</button>' : "") +
      '<button id="ar-baixar"' + (podeCompartilhar() ? "" : ' class="prim"') + '>⬇ Baixar imagem</button><button id="ar-copiar">📋 Copiar legenda</button><button id="ar-video" title="Vídeo vertical para Reels, Story e Status">🎬 Vídeo (Reels/Status)</button><button id="ar-slides" title="Várias fotos em sequência, com zoom lento e a arte no final">🎞 Vídeo com várias fotos</button><button id="ar-cortina" class="oculto" title="Mostra o antes e uma cortina revela o depois">↔️ Vídeo antes e depois (cortina)</button><label class="peq mudo" for="ar-dur" style="align-self:center">Duração: <select id="ar-dur"><option value="8">8 segundos</option><option value="15">15 segundos (recomendado)</option><option value="20">20 segundos</option><option value="30">30 segundos</option></select></label><label class="peq mudo" for="ar-efeito" style="align-self:center">Efeito de entrada: <select id="ar-efeito"><optgroup label="Entrada suave"><option value="pulo">Surgir com pulinho</option><option value="fade">Aparecer suave (fade)</option><option value="fade_lento">Aparecer bem devagar</option><option value="deslizar_suave">Deslizar leve da lateral</option><option value="zoom">Aproximar (zoom)</option><option value="zoom_fora">Encolher até o lugar</option></optgroup><optgroup label="Rolagem"><option value="rolar">Rolar da direita</option><option value="rolar_esq">Rolar da esquerda</option><option value="rolar_cima">Descer de cima</option><option value="rolar_baixo">Subir de baixo</option></optgroup><optgroup label="Giros"><option value="girar">Chegar girando</option><option value="girar_inv">Chegar girando (outro sentido)</option><option value="girar_lado">Girar vindo de lado</option><option value="espiral">Espiral</option><option value="virar">Virar como carta</option></optgroup><optgroup label="Piscar e luz"><option value="piscar">Piscar e fixar</option><option value="piscar_rapido">Piscar rápido</option><option value="neon">Luz de neon acendendo</option></optgroup><optgroup label="Cinema"><option value="filme">Rolo de filme (espiral 3D)</option></optgroup><optgroup label="Estilo"><option value="glitch">Glitch (RGB tremendo)</option><option value="luz">Luz de cinema (light leak)</option><option value="grao">Filme com grão e vinheta</option></optgroup><optgroup label="Impacto"><option value="pop">Pop (estoura)</option><option value="elastico">Elástico</option><option value="queda">Cair e quicar</option><option value="subir_quica">Subir e quicar</option><option value="tremer">Chegar tremendo</option><option value="balancar">Balançar e parar</option><option value="batida">Batida de coração</option><option value="gangorra">Gangorra</option></optgroup></select></label><button id="ar-vit" title="Mostra esta arte na sua vitrine do Guia">📌 Pôr na minha vitrine</button><a id="ar-tg-ver" class="botao oculto" target="_blank" rel="noopener">👁 Ver publicação no Telegram</a><button id="ar-tg" class="oculto">📢 Publicar no Telegram</button><button id="ar-agd" class="oculto">🗓 Agendar no Telegram</button><button id="ar-bib" class="oculto">📚 Guardar na biblioteca</button></div><div id="ar-agd-box" class="oculto"></div><div id="ar-bib-box" class="oculto"></div>' +
      '<p class="mudo peq">No Instagram a legenda não vai junto automaticamente: ela já fica copiada, é só colar no post.</p></div></div>';
    $$("[data-modelo]", c).forEach(function (b) {
      b.onclick = function () { guardarAtual(); abrirModelo(b.dataset.modelo); salvarRasc(); verCriar(c); };
    });
    if ($("#ar-mais", c)) {
      var visto = function () { try { localStorage.setItem(chaveMais, "1"); } catch (e) { /* sem armazenamento */ } };
      $("#ar-mais-ver", c).onclick = visto;
      $("#ar-mais-x", c).onclick = function () { visto(); $("#ar-mais", c).remove(); };
    }
    $$("[data-campo]", c).forEach(function (i) {
      i.value = arte.campos[i.dataset.campo] || "";
      i.oninput = function () { arte.campos[i.dataset.campo] = i.value; redesenhar(); };
    });
    $("#ar-fmt", c).onchange = function () { arte.formato = this.value; redesenhar(); };
    (function () {   // 🎨 estilo da arte
      var es = arte.estilo = arte.estilo || {};
      $("#ar-fonte", c).value = es.fonte || "padrao"; $("#ar-esc", c).value = String(es.escala || 1); $("#ar-aj", c).value = es.ajuste || "preencher"; $("#ar-ft", c).value = es.fotoTam || "";
      $("#ar-c1", c).value = es.cor1 || E.cor1 || "#7c3aed"; $("#ar-c2", c).value = es.cor2 || E.cor2 || "#f59e0b";
      $("#ar-ct-auto", c).checked = !es.txt; $("#ar-ct", c).value = es.txt || "#ffffff"; $("#ar-ct", c).disabled = !es.txt;
      var mud = function () { redesenhar(); };
      $("#ar-fonte", c).onchange = function () { es.fonte = this.value === "padrao" ? "" : this.value; mud(); };
      $("#ar-esc", c).onchange = function () { es.escala = Number(this.value) === 1 ? 0 : Number(this.value); mud(); };
      $("#ar-aj", c).onchange = function () { es.ajuste = this.value === "preencher" ? "" : this.value; mud(); };
      $("#ar-ft", c).onchange = function () { es.fotoTam = this.value; mud(); };
      $("#ar-c1", c).oninput = function () { es.cor1 = this.value; mud(); };
      $("#ar-c2", c).oninput = function () { es.cor2 = this.value; mud(); };
      $("#ar-ct-auto", c).onchange = function () { var ct = $("#ar-ct", c); ct.disabled = this.checked; es.txt = this.checked ? "" : ct.value; mud(); };
      $("#ar-ct", c).oninput = function () { es.txt = this.value; mud(); };
      $("#ar-est-limpa", c).onclick = function () { arte.estilo = {}; salvarRasc(); verCriar(c); };
    })();
    if (arte.modelo === "frase") {
      var porFrase = function () { $("#ar-texto", c).value = arte.campos.texto; arte.legendaEditada = false; redesenhar(); };
      $("#ar-tema", c).onchange = function () { arte.campos.tema = this.value; arte.campos.salto = 0; fraseAutomatica(true); porFrase(); };
      $("#ar-outra", c).onclick = function () { arte.campos.salto = (Number(arte.campos.salto) || 0) + 1; fraseAutomatica(true); porFrase(); };
      $("#ar-auto", c).onchange = function () { arte.campos.auto = this.checked ? "1" : ""; if (this.checked) { fraseAutomatica(true); porFrase(); } else redesenhar(); };
      // escreveu a própria frase: para de trocar sozinha, para não perder o texto
      $("#ar-texto", c).addEventListener("input", function () { arte.campos.auto = ""; $("#ar-auto", c).checked = false; });
    }
    // falta foto? (só nos modelos que usam foto): mostra a dica e, ao postar/baixar/gerar vídeo, pergunta antes
    function fotosFaltando() { var M2 = R.MODELOS[arte.modelo], n = M2 && M2.fotos || 0, f = 0; for (var i = 0; i < n; i++) if (!arte.fotos[i]) f++; return f; }
    function dicaFoto() { var d = $("#ar-dica-foto", c); if (d) d.style.display = fotosFaltando() ? "" : "none"; }
    function antesDeSair(seguir) {
      if (!fotosFaltando()) return seguir();
      if (window.confirm("Esta arte está SEM FOTO. Com a foto do seu trabalho ela fica bem melhor.\n\nOK = escolher a foto agora\nCancelar = seguir sem foto")) {
        var inp = $$("[data-foto]", c).filter(function (x) { return !arte.fotos[Number(x.dataset.foto)]; })[0]; if (inp) inp.click(); return;
      }
      seguir();
    }
    dicaFoto(); cartaoDatas(c);
    if (arte.avisoSemear) { arte.avisoSemear = false; salvarRasc(); A.avisar("Já preenchi com o seu último post. Mude o que quiser.", "ok"); }
    $("#ar-limpar", c).onclick = function () {
      if (!window.confirm("Apagar o que foi escrito neste modelo e voltar ao exemplo?")) return;
      delete arte.por[arte.modelo]; (arte.semLembrar = arte.semLembrar || {})[arte.modelo] = true; abrirModelo(arte.modelo); salvarRasc(); verCriar(c);
    };
    if (arte.legendaEditada) $("#ar-leg", c).value = arte.legenda;
    $$("[data-foto]", c).forEach(function (inp) {
      inp.onchange = function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var n = Number(inp.dataset.foto), im = new Image();
        im.onload = function () {
          var u = fotoReduzida(im), red = new Image();
          red.onload = function () { arte.fotos[n] = red; arte.fotosURL[n] = u; redesenhar(); dicaFoto(); }; red.src = u;
          URL.revokeObjectURL(im.src);
        };
        im.src = URL.createObjectURL(f);
      };
    });
    $("#ar-leg", c).oninput = function () { arte.legendaEditada = true; arte.legenda = this.value; salvarRasc(); };
    $("#ar-regera", c).onclick = function () { arte.legendaEditada = false; redesenhar(); };
    function blob() { return arteProntaParaSalvar().then(function (cv) { return new Promise(function (ok) { cv.toBlob(ok, "image/jpeg", 0.92); }); }); }
    function nome() { return "anuncia-ai-" + arte.modelo + "-" + Date.now() + ".jpg"; }
    $("#ar-baixar", c).onclick = function () { antesDeSair(function () { blob().then(function (b) { A.baixar(b, nome()); registrarUso(true); A.copiar($("#ar-leg").value, "Imagem baixada e legenda copiada."); setTimeout(pedirOpiniao, 1500); }); }); };
    // contagem regressiva (modelo Promoção, campo "Termina em"): devolve { dias } para o vídeo ou null; avisa se a data não vale
    function contagemDaArte() {
      var tx = arte.modelo === "promocao" ? String(arte.campos.termina || "").trim() : ""; if (!tx) return null;
      var tm = R.lerTermina(tx);
      if (!tm) { A.avisar("Data de “Termina em” inválida (use dd/mm/aaaa): o vídeo sai sem a contagem.", "erro"); return null; }
      if (tm.passou) { A.avisar("A data de “Termina em” (" + tm.texto + ") já passou: o vídeo sai sem a contagem.", "erro"); return null; }
      return { dias: tm.dias };
    }
    function fazerVideo() {
      var b = $("#ar-video", c), leg = $("#ar-leg").value;
      A.ocupado(b, true, "Gravando " + duracaoVideo() + " s — não saia desta tela...");
      R.garantirQr().catch(function () {}).then(function () {
        var st = document.createElement("canvas");   // o vídeo é sempre vertical 9:16, mesmo que a arte esteja em outro formato
        R.desenhar(st, { modelo: arte.modelo, formato: "story", campos: arte.campos, fotos: arte.fotos, empresa: E, logo: logoImg, codigo: codigoInd, estilo: arte.estilo });
        return gerarVideo(st, duracaoVideo(), R.temaDaArte(arte.campos), contagemDaArte());
      }).then(function (v) {
        var f = new File([v.blob], "anuncia-ai-" + arte.modelo + "-" + Date.now() + "." + v.ext, { type: v.blob.type });
        A.ocupado(b, false); previaVideo(v, f, leg, fazerVideo);
      }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
    }
    (function () { var sd = $("#ar-dur", c); if (sd) { sd.value = String(duracaoVideo()); sd.onchange = function () { try { localStorage.setItem("anuncia_video_seg", sd.value); } catch (e) {} }; } })();
    (function () { var se = $("#ar-efeito", c); if (!se) return; try { se.value = localStorage.getItem("anuncia_efeito") || "pulo"; } catch (e) {} se.onchange = function () { try { localStorage.setItem("anuncia_efeito", se.value); } catch (e) {} }; })();
    $("#ar-video", c).onclick = function () { antesDeSair(fazerVideo); };
    // 🎞 vídeo com várias fotos: escolhe de 2 a 6 fotos, grava (fotos com zoom lento + arte no fim) e abre a prévia
    var slFotos = [];   // { im: Image, url }
    function abrirSlides() {
      var j = A.janela('<p class="mudo peq" style="margin:0 0 8px">Escolha de <b>2 a 6 fotos</b>, na ordem em que devem aparecer. Cada uma fica uns 3 segundos, com zoom lento, e no fim entra a sua arte. Fique nesta tela durante a gravação.</p>' +
        '<label class="botao peq" style="cursor:pointer;display:inline-block">📷 Escolher fotos<input id="sl-arq" type="file" accept="image/*" multiple style="display:none"></label>' +
        '<div id="sl-lista" class="linha" style="flex-wrap:wrap;gap:8px;margin:10px 0"></div><p id="sl-info" class="peq mudo"></p><div id="sl-msg"></div>' +
        '<div class="acoes"><button class="prim" id="sl-gravar">🎞 Gravar o vídeo</button><button id="sl-x">Fechar</button></div>', { titulo: "🎞 Vídeo com várias fotos", fixa: true });
      var el = j.el;
      function lista() {
        $("#sl-lista", el).innerHTML = slFotos.map(function (f, i) {
          return '<div style="position:relative"><img src="' + f.url + '" alt="Foto ' + (i + 1) + '" style="width:72px;height:96px;object-fit:cover;border-radius:8px;border:1px solid var(--borda)"><button type="button" class="texto" data-sl-x="' + i + '" aria-label="Tirar a foto ' + (i + 1) + '" style="position:absolute;top:-6px;right:-6px;background:#fff;border-radius:50%;width:24px;height:24px;line-height:20px;padding:0">✖</button><span class="peq" style="position:absolute;left:4px;bottom:2px;color:#fff;text-shadow:0 0 3px #000">' + (i + 1) + "</span></div>";
        }).join("");
        $$("[data-sl-x]", el).forEach(function (b) { b.onclick = function () { var f = slFotos.splice(Number(b.dataset.slX), 1)[0]; if (f) URL.revokeObjectURL(f.url); lista(); }; });
        var n = slFotos.length; $("#sl-info", el).textContent = n ? n + " foto" + (n > 1 ? "s" : "") + (n >= 2 ? " · o vídeo terá cerca de " + Math.round(segundosSlides(n)) + " segundos" : " · escolha pelo menos 2") : "Nenhuma foto escolhida ainda.";
      }
      lista();
      $("#sl-arq", el).onchange = function () {
        var fs = Array.prototype.slice.call(this.files || []).filter(function (f) { return /^image\//.test(f.type); }), livre = 6 - slFotos.length; this.value = "";
        if (fs.length > livre) $("#sl-msg", el).innerHTML = '<div class="aviso peq">O vídeo aceita no máximo 6 fotos: usei só as primeiras.</div>';
        // carrega todas e só então coloca na lista, NA ORDEM ESCOLHIDA (cada foto termina de carregar em momentos diferentes)
        Promise.all(fs.slice(0, Math.max(0, livre)).map(function (f) {
          return new Promise(function (res) {
            var u = URL.createObjectURL(f), im = new Image();
            im.onload = function () { res({ im: im, url: u }); };
            im.onerror = function () { URL.revokeObjectURL(u); res(null); };
            im.src = u;
          });
        })).then(function (r) {
          var boas = r.filter(Boolean); boas.forEach(function (x) { slFotos.push(x); }); lista();
          if (boas.length < r.length) $("#sl-msg", el).innerHTML = '<div class="aviso erro peq">Não consegui abrir ' + (r.length - boas.length) + ' foto(s).</div>';
        });
      };
      $("#sl-x", el).onclick = j.fechar;
      $("#sl-gravar", el).onclick = function () {
        if (slFotos.length < 2) { $("#sl-msg", el).innerHTML = '<div class="aviso erro peq">Escolha pelo menos 2 fotos.</div>'; return; }
        var b = this, leg = $("#ar-leg").value, imgs = slFotos.map(function (f) { return f.im; });
        A.ocupado(b, true, "Gravando " + Math.round(segundosSlides(imgs.length)) + " s — não saia desta tela...");
        R.garantirQr().catch(function () {}).then(function () {
          var st = document.createElement("canvas");
          R.desenhar(st, { modelo: arte.modelo, formato: "story", campos: arte.campos, fotos: arte.fotos, empresa: E, logo: logoImg, codigo: codigoInd, estilo: arte.estilo });
          return gerarSlides(imgs, st);
        }).then(function (v) {
          var f = new File([v.blob], "anuncia-ai-fotos-" + Date.now() + "." + v.ext, { type: v.blob.type });
          A.ocupado(b, false); j.fechar(); previaVideo(v, f, leg, abrirSlides);
        }).catch(function (e) { A.ocupado(b, false); $("#sl-msg", el).innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
      };
    }
    $("#ar-slides", c).onclick = abrirSlides;
    // ↔️ vídeo de antes e depois com cortina: só no modelo "Antes e depois", com as duas fotos colocadas
    function fazerCortina() {
      var b = $("#ar-cortina", c), leg = $("#ar-leg").value;
      if (!arte.fotos[0] || !arte.fotos[1]) { A.avisar("Coloque as duas fotos (Antes e Depois) para gravar a cortina.", "erro"); return; }
      A.ocupado(b, true, "Gravando " + Math.round(segundosAntesDepois()) + " s — não saia desta tela...");
      R.garantirQr().catch(function () {}).then(function () {
        var st = document.createElement("canvas");
        R.desenhar(st, { modelo: arte.modelo, formato: "story", campos: arte.campos, fotos: arte.fotos, empresa: E, logo: logoImg, codigo: codigoInd, estilo: arte.estilo });
        return gerarAntesDepois(arte.fotos[0], arte.fotos[1], st);
      }).then(function (v) {
        var f = new File([v.blob], "anuncia-ai-antes-depois-" + Date.now() + "." + v.ext, { type: v.blob.type });
        A.ocupado(b, false); previaVideo(v, f, leg, fazerCortina);
      }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
    }
    if ($("#ar-cortina", c)) { $("#ar-cortina", c).classList.toggle("oculto", arte.modelo !== "antes_depois"); $("#ar-cortina", c).onclick = fazerCortina; }
    $("#ar-copiar", c).onclick = function () { A.copiar($("#ar-leg").value, "Legenda copiada."); };
    ligaRedesLeg(c, "ar-redes", function () { return $("#ar-leg").value; });
    $("#ar-vit", c).onclick = function () {
      if (!E.vitrine) { if (window.confirm("A sua vitrine está desligada. Abrir 🤝 Comunidade para ligar?")) location.hash = "#comunidade"; return; }
      var b = this; A.ocupado(b, true, "Enviando...");
      blob().then(function (bl) {
        var cam = E.id + "/arte-" + Date.now() + ".jpg";
        return q(sb.storage.from("vitrine").upload(cam, bl, { contentType: "image/jpeg", upsert: false })).then(function () {
          return q(sb.rpc("por_na_vitrine", { p_caminho: cam, p_legenda: $("#ar-leg").value }));
        });
      }).then(function (sairam) {
        // a vitrine guarda as 12 mais novas: apaga os arquivos das que saíram
        if (sairam && sairam.length) sb.storage.from("vitrine").remove(sairam).catch(function () {});
        A.ocupado(b, false); A.avisar("📌 Arte na sua vitrine", "ok");
      }).catch(function (e) { A.ocupado(b, false); A.avisar(erroComunidade(e), "erro"); });
    };
    statusTelegram().then(function (st) {
      var b = $("#ar-tg", c); if (!b) return;
      if (st.configurado) { b.classList.remove("oculto"); b.textContent = "📢 Publicar no Telegram (" + st.canal + ")"; }
      b.onclick = function () {
        if (!window.confirm("Publicar esta arte e a legenda no Telegram " + st.canal + "?")) return;
        A.ocupado(b, true, "Publicando...");
        arteProntaParaSalvar().then(function (cv) { return A.funcao(sb, "telegram", { acao: "publicar", foto: cv.toDataURL("image/jpeg", 0.9), legenda: $("#ar-leg").value }); }).then(function (r) {
          if (!r || r.ok !== true) throw new Error(ERRO_FUNCAO_TG);
          A.ocupado(b, false); A.avisar("Publicado no Telegram ✅", "ok");
          // botão fica na tela para conferir o post (canal privado não tem link: abre o canal)
          var ver = $("#ar-tg-ver", c), canal = String(st.canal || "");
          ver.href = r.link || (canal.charAt(0) === "@" ? "https://t.me/" + canal.slice(1) : "https://t.me/");
          ver.classList.remove("oculto");
        }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
      };
    });
    statusTelegram().then(function (st) {
      var bb = $("#ar-bib", c);
      if (bb && st.configurado) { bb.classList.remove("oculto"); bb.onclick = function () { caixaSalvarBib($("#ar-bib-box", c), blob, $("#ar-leg").value, ""); }; }
    });
    statusTelegram().then(function (st) {
      var bt = $("#ar-agd", c), box = $("#ar-agd-box", c); if (!bt || !st.configurado) return;
      bt.classList.remove("oculto");
      bt.onclick = function () {
        var d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0);
        box.classList.remove("oculto");
        box.innerHTML = '<div class="aviso peq"><label for="agd-quando">Publicar em ' + esc(st.canal) + ' no dia e hora:</label><input id="agd-quando" type="datetime-local" value="' + dataLocal(d) + '">' +
          '<p class="mudo peq" style="margin:6px 0">A arte e a legenda ficam guardadas e o servidor publica sozinho, mesmo com o app e o computador fechados (confere a cada 10 minutos, então pode sair até 10 minutos depois).</p>' +
          '<div class="acoes"><button class="prim" id="agd-ok">✅ Agendar</button><button id="agd-x">Cancelar</button></div></div>';
        $("#agd-x", box).onclick = function () { box.classList.add("oculto"); };
        $("#agd-ok", box).onclick = function () {
          var quando = new Date($("#agd-quando", box).value), ok = this;
          if (isNaN(quando) || quando.getTime() < Date.now() + 5 * 60000) { A.avisar("Escolha um horário daqui a pelo menos 5 minutos.", "erro"); return; }
          A.ocupado(ok, true, "Agendando...");
          var cam = E.id + "/" + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2)) + ".jpg", enviou = false;
          blob().then(function (bl) { return q(sb.storage.from("agendadas").upload(cam, bl, { contentType: "image/jpeg", upsert: false })); })
            .then(function () { enviou = true; return q(sb.from("telegram_agenda").insert({ empresa_id: E.id, publicar_em: quando.toISOString(), legenda: $("#ar-leg").value, imagem: cam })); })
            .then(function () {
              A.ocupado(ok, false); box.classList.add("oculto");
              A.avisar("🗓 Agendado para " + quando.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }), "ok");
            }).catch(function (e) {
              if (enviou) sb.storage.from("agendadas").remove([cam]).catch(function () {});
              A.ocupado(ok, false); A.avisar(erroAgenda(e), "erro");
            });
        };
      };
    });
    if ($("#ar-postar", c)) $("#ar-postar", c).onclick = function () { antesDeSair(postarAgora); };
    function postarAgora() {
      var t = $("#ar-leg").value;
      A.copiar(t, "Legenda copiada").then(blob).then(function (b) {
        registrarUso(true);
        return navigator.share({ files: [new File([b], nome(), { type: "image/jpeg" })], text: t }).then(function () { setTimeout(pedirOpiniao, 1500); });
      }).catch(function (e) { if (!e || e.name !== "AbortError") A.avisar("Não abriu o compartilhar. Use ⬇ Baixar imagem.", "erro"); });
    };
    // carrega o QR da faixa e o código de indicação; ao chegar, redesenha (a arte sempre sai com a faixa)
    R.garantirQr().then(redesenhar).catch(function () {});
    if (codigoInd === null) q(sb.rpc("meu_codigo_indicacao")).then(function (cod) { codigoInd = cod || ""; redesenhar(); }).catch(function () { codigoInd = ""; });
    redesenhar();
  }
  // ---------- 🎬 vídeo vertical (Reels / Story / Status) a partir da arte: 8 s com zoom suave, gravado no próprio aparelho ----------
  function tipoVideo() {
    if (!window.MediaRecorder) return null;
    var ts = [["video/mp4;codecs=avc1.42E01E", "mp4"], ["video/mp4", "mp4"], ["video/webm;codecs=vp9", "webm"], ["video/webm;codecs=vp8", "webm"], ["video/webm", "webm"]];
    for (var i = 0; i < ts.length; i++) { try { if (MediaRecorder.isTypeSupported(ts[i][0])) return { mime: ts[i][0], ext: ts[i][1] }; } catch (e) { /* tenta o próximo */ } }
    return null;
  }
  // cor média de um canto da imagem (para o fundo da cena vertical)
  function corCanto(fonte, fw, fh, direita) {
    try {
      var t = document.createElement("canvas"); t.width = 1; t.height = 1; var x = t.getContext("2d");
      var sw = Math.max(1, Math.round(fw * 0.06)), sh = Math.max(1, Math.round(fh * 0.06));
      x.drawImage(fonte, direita ? fw - sw : 0, direita ? fh - sh : 0, sw, sh, 0, 0, 1, 1);
      var d = x.getImageData(0, 0, 1, 1).data; if (d[3] < 200) throw new Error("transparente"); return "rgb(" + d[0] + "," + d[1] + "," + d[2] + ")";
    } catch (e) { return direita ? "#4c1d95" : "#7c3aed"; }
  }
  // cena 1080x1920: fundo com as cores da arte e a arte inteira dentro da área segura (sem ficar atrás dos botões do Reels/Story)
  function cenaVertical(fonte, topo, base, parte) {   // parte: "fundo" (sem a arte) ou "arte" (só a arte, fundo transparente); sem parte = tudo junto
    var W = 1080, H = 1920, fw = fonte.naturalWidth || fonte.width, fh = fonte.naturalHeight || fonte.height;
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H; var cx = cv.getContext("2d");
    var area = H - topo - base, k = Math.min(W / fw, area / fh), w = fw * k, h = fh * k;
    if (parte === "arte") {
      cx.save(); cx.shadowColor = "rgba(0,0,0,.35)"; cx.shadowBlur = 30; cx.shadowOffsetY = 8; cx.imageSmoothingQuality = "high";
      cx.drawImage(fonte, (W - w) / 2, topo + (area - h) / 2, w, h); cx.restore(); return cv;
    }
    var g = cx.createLinearGradient(0, 0, W, H); g.addColorStop(0, corCanto(fonte, fw, fh, false)); g.addColorStop(1, corCanto(fonte, fw, fh, true));
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    // fundo: a própria arte ampliada e desfocada (miniatura 9x16 esticada, funciona em qualquer navegador), para as bordas da arte não ficarem cortadas contra um fundo chapado
    try {
      var mn = document.createElement("canvas"); mn.width = 9; mn.height = 16; var mx = mn.getContext("2d"), kc = Math.max(9 / fw, 16 / fh);
      mx.imageSmoothingQuality = "high"; mx.drawImage(fonte, (9 - fw * kc) / 2, (16 - fh * kc) / 2, fw * kc, fh * kc);
      cx.imageSmoothingQuality = "high"; cx.drawImage(mn, 0, 0, W, H); cx.fillStyle = "rgba(0,0,0,.22)"; cx.fillRect(0, 0, W, H);
    } catch (e) { /* fica o degradê */ }
    if (parte === "fundo") return cv;
    cx.save(); cx.shadowColor = "rgba(0,0,0,.35)"; cx.shadowBlur = 30; cx.shadowOffsetY = 8; cx.imageSmoothingQuality = "high";
    cx.drawImage(fonte, (W - w) / 2, topo + (area - h) / 2, w, h); cx.restore();
    return cv;
  }
  // fonte: canvas ou imagem qualquer; vai para a área segura (topo 140, base 320) e devolve { blob, ext }
  // duração do vídeo: escolhida em Criar arte (8, 15, 20 ou 30 s) e lembrada neste aparelho; padrão 15 s (8 s ficou curto)
  function duracaoVideo() { try { var n = Number(localStorage.getItem("anuncia_video_seg")); return [8, 15, 20, 30].indexOf(n) >= 0 ? n : 15; } catch (e) { return 15; } }
  function gerarVideo(fonte, segundos, tema, contagem) {
    return new Promise(function (ok, falha) {
      var t = tipoVideo(), W = 1080, H = 1920;
      if (!t) return falha(new Error("Este navegador não grava vídeo. Use o Chrome no celular ou o botão ⬇ Baixar imagem."));
      // modo leve (720x1280): usado quando o aparelho não deu conta de gravar 1080x1920 e perdeu quadros (a imagem "trava"); desenha-se sempre em 1080x1920 e só a gravação é reduzida
      var ES = (function () { try { return localStorage.getItem("anuncia_video_leve") === "1" ? 2 / 3 : 1; } catch (e) { return 1; } })(), leve = ES < 1, nq = 0;
      var cv = document.createElement("canvas"); cv.width = Math.round(W * ES); cv.height = Math.round(H * ES);
      var cx = cv.getContext("2d"), cap = cv.captureStream ? cv.captureStream(30) : null;
      if (!cap) return falha(new Error("Este navegador não grava vídeo. Use o Chrome no celular ou o botão ⬇ Baixar imagem."));
      var parts = [], rec;
      try { rec = new MediaRecorder(cap, { mimeType: t.mime, videoBitsPerSecond: Math.round(6000000 * ES * ES) }); } catch (e) { return falha(e); }
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) parts.push(ev.data); };
      rec.onerror = function (ev) { limpa(); falha((ev && ev.error) || new Error("Falha ao gravar o vídeo.")); };
      rec.onstop = function () {
        limpa();
        if (saiu) return falha(new Error("A gravação foi interrompida porque você saiu da tela. Toque em 🎬 Vídeo de novo e fique nesta tela até terminar (" + segundos + " segundos)."));
        var b = new Blob(parts, { type: t.mime.split(";")[0] }); var fps = nq / (segundos + 0.45);
        // menos de 15 quadros por segundo = vídeo travando; no modo normal liga o modo leve para a próxima gravação
        if (!leve && fps < 15) { try { localStorage.setItem("anuncia_video_leve", "1"); } catch (e) { /* sem armazenamento */ } }
        b.size > 1000 ? ok({ blob: b, ext: t.ext, seg: segundos, fps: fps, leve: leve, travou: !leve && fps < 15 }) : falha(new Error("O vídeo saiu vazio. Tente de novo."));
      };
      var fundo = cenaVertical(fonte, 140, 320, "fundo"), arteC = cenaVertical(fonte, 140, 320, "arte");
      // retângulo da arte dentro da cena (para o brilho passar só por cima dela)
      var fw0 = fonte.naturalWidth || fonte.width, fh0 = fonte.naturalHeight || fonte.height, area0 = H - 140 - 320, k0 = Math.min(W / fw0, area0 / fh0), aw = fw0 * k0, ah = fh0 * k0, ax = (W - aw) / 2, ay = 140 + (area0 - ah) / 2;
      // bolhas de luz suaves que sobem atrás da arte (posições fixas, sem sorteio: o vídeo sai igual a cada gravação)
      var bolhas = []; for (var bi = 0; bi < 14; bi++) bolhas.push({ x: ((bi * 197) % 1080), y0: 400 + ((bi * 331) % 1500), r: 26 + ((bi * 53) % 70), v: 70 + ((bi * 41) % 110), a: 0.12 + ((bi * 13) % 8) / 100, f: bi * 1.3 });
      // leveza: fundo em meia resolução (já é desfocado) e bolha pré-desenhada (sem criar degradê a cada quadro) — aparelhos lentos perdiam quadros e o vídeo saía curto
      var fundoS = document.createElement("canvas"); fundoS.width = W / 2; fundoS.height = H / 2; fundoS.getContext("2d").drawImage(fundo, 0, 0, W / 2, H / 2);
      var sprB = document.createElement("canvas"); sprB.width = sprB.height = 128; var sbx = sprB.getContext("2d"), sg = sbx.createRadialGradient(64, 64, 0, 64, 64, 64); sg.addColorStop(0, "rgba(255,255,255,1)"); sg.addColorStop(1, "rgba(255,255,255,0)"); sbx.fillStyle = sg; sbx.fillRect(0, 0, 128, 128);
      var cs = { x: Math.max(0, ax - 60), y: Math.max(0, ay - 60) }; cs.w = Math.min(W - cs.x, aw + 120); cs.h = Math.min(H - cs.y, ah + 120);
      var efeito = (function () { try { return localStorage.getItem("anuncia_efeito") || "pulo"; } catch (e) { return "pulo"; } })();
      // ✨ efeitos de estilo (glitch, luz de cinema, filme com grão): desenhados por cima da cena; posições e formas determinísticas (sem sorteio por gravação)
      var glitchOn = efeito === "glitch", luzOn = efeito === "luz", graoOn = efeito === "grao", canR = null, canB = null, ruido = null, vinheta = null;
      function canalCor(src, cor) {   // cópia da arte só com um canal de cor (para o tremido RGB do glitch)
        var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d");
        g.drawImage(src, 0, 0); g.globalCompositeOperation = "multiply"; g.fillStyle = cor; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = "destination-in"; g.drawImage(src, 0, 0); return c;
      }
      if (glitchOn) { canR = canalCor(arteC, "#ff0000"); canB = canalCor(arteC, "#0000ff"); }
      if (graoOn) {
        ruido = document.createElement("canvas"); ruido.width = ruido.height = 256; var rg = ruido.getContext("2d"), rd = rg.createImageData(256, 256), sd = 12345;
        for (var ri = 0; ri < rd.data.length; ri += 4) { sd = (sd * 1664525 + 1013904223) >>> 0; var rv = sd >>> 24; rd.data[ri] = rd.data[ri + 1] = rd.data[ri + 2] = rv; rd.data[ri + 3] = 255; }
        rg.putImageData(rd, 0, 0);
        vinheta = document.createElement("canvas"); vinheta.width = 270; vinheta.height = 480; var vg = vinheta.getContext("2d"), vr = vg.createRadialGradient(135, 240, 120, 135, 240, 330);
        vr.addColorStop(0, "rgba(0,0,0,0)"); vr.addColorStop(1, "rgba(0,0,0,.55)"); vg.fillStyle = vr; vg.fillRect(0, 0, 270, 480);
      }
      function alea(x) { return Math.abs(Math.sin(x * 12.9898) * 43758.5453) % 1; }
      function forcaGlitch(t) {   // forte na entrada (até 1,5 s) e em rajadas curtas a cada ~3,6 s
        var g = Math.max(0, 1 - t / 1.5);
        for (var k = 3.2; k < segundos; k += 3.6) if (t >= k && t < k + 0.28) g = Math.max(g, 0.75 * (1 - (t - k) / 0.28));
        return g;
      }
      // 🎞 Rolo de filme: fita 3D VERTICAL (desce de cima para baixo) sobre fundo branco, ondulando e torcendo; endireita e aproxima até o quadro central (a arte) preencher a tela.
      // Dura até 7,5 s (60% do vídeo, nos vídeos curtos). Quadros cinza em textura leve; o quadro central usa a arte em tamanho cheio (nítido no zoom final)
      var FILME_T = Math.min(7.5, segundos * 0.6), filmeOn = efeito === "filme", FK = 0.6, FFW = 810, FFH = 1440, FGAP = 40, FBAND = 150, FTW = FFW + 2 * FBAND, FNF = 17, FPITCH = FFH + FGAP, FTL = FNF * FPITCH + FGAP, tex = null, hi = null, fc = null, fcx = null;
      var FC0 = FGAP + (FNF >> 1) * FPITCH, FC1 = FC0 + FFH;   // faixa (em px de textura, ao longo da fita) ocupada pelo quadro central
      if (filmeOn) {
        var qa = document.createElement("canvas"); qa.width = W; qa.height = H;
        var qx = qa.getContext("2d"); qx.drawImage(fundo, 0, 0, W, H); qx.drawImage(arteC, 0, 0, W, H); hi = qa;
        var gw = Math.round(FFW * FK), gh = Math.round(FFH * FK), qg = document.createElement("canvas"); qg.width = gw; qg.height = gh; var gx2 = qg.getContext("2d");
        gx2.drawImage(qa, 0, 0, gw, gh); gx2.globalCompositeOperation = "saturation"; gx2.fillStyle = "#808080"; gx2.fillRect(0, 0, gw, gh);
        gx2.globalCompositeOperation = "source-over"; gx2.fillStyle = "rgba(40,40,40,.45)"; gx2.fillRect(0, 0, gw, gh);
        tex = document.createElement("canvas"); tex.width = Math.round(FTW * FK); tex.height = Math.round(FTL * FK);
        var tx = tex.getContext("2d"); tx.fillStyle = "#0e0e0e"; tx.fillRect(0, 0, tex.width, tex.height);
        for (var fi = 0; fi < FNF; fi++) tx.drawImage(fi === (FNF >> 1) ? qa : qg, FBAND * FK, (FGAP + fi * FPITCH) * FK, gw, gh);
        tx.fillStyle = "#ebebeb"; var fpas = Math.floor(FPITCH / 4);
        [FBAND / 2 - 30, FTW - FBAND / 2 - 30].forEach(function (fx) { for (var fy = fpas / 2; fy < FTL - 46; fy += fpas) tx.fillRect(fx * FK, fy * FK, 60 * FK, 46 * FK); });
        fc = document.createElement("canvas"); fc.width = W; fc.height = H; fcx = fc.getContext("2d");
      }
      function suave(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
      // desenha um pedaço da fatia (fa..fb ao longo da fita, va..vb na largura) com a imagem src (sx,sy,sw,sh); sobra pequena nas pontas evita frestas
      function peca(q0, q1, fa, fb, va, vb, src, sx, sy, sw, sh) {
        function P(f, v) { var xl = q0.xl + (q1.xl - q0.xl) * f, yl = q0.yl + (q1.yl - q0.yl) * f, xr = q0.xr + (q1.xr - q0.xr) * f, yr = q0.yr + (q1.yr - q0.yr) * f; return [xl + (xr - xl) * v, yl + (yr - yl) * v]; }
        var e = 0.0125 * (fb - fa), A = P(fa - e, va), B = P(fa - e, vb), C = P(fb + e, vb), D = P(fb + e, va);
        fcx.save(); fcx.beginPath(); fcx.moveTo(A[0], A[1]); fcx.lineTo(B[0], B[1]); fcx.lineTo(C[0], C[1]); fcx.lineTo(D[0], D[1]); fcx.closePath(); fcx.clip();
        var w = sw, h = sh * 1.025, ux = (B[0] - A[0] + C[0] - D[0]) / 2 / w, uy = (B[1] - A[1] + C[1] - D[1]) / 2 / w, vx = (D[0] - A[0] + C[0] - B[0]) / 2 / h, vy = (D[1] - A[1] + C[1] - B[1]) / 2 / h;
        var mx = (A[0] + B[0] + C[0] + D[0]) / 4, my = (A[1] + B[1] + C[1] + D[1]) / 4;
        fcx.setTransform(ux, uy, vx, vy, mx - ux * w / 2 - vx * h / 2, my - uy * w / 2 - vy * h / 2);
        fcx.drawImage(src, sx, sy - sh * 0.0125, w, h, 0, 0, w, h); fcx.restore(); fcx.setTransform(1, 0, 0, 1, 0, 0);
      }
      function desenhaFilme(t) {
        var T = FILME_T, p = suave((t - 0.58 * T) / (0.42 * T)), A = 300 * (1 - p), B = 380 * (1 - p), tw = 1 - p;
        var desce = -(1 - suave(t / T)) * 1400, ph = t * 1.5 * (1 - p) + 0.6, g = 1 + 3.1 * suave((t - 0.6 * T) / (0.4 * T)), f = 1500 * g, zc = 1800;   // desce: a fita entra por cima e desce até o quadro central parar
        var S = 0.39, h = FTW * S, n = 300, smin = -1900, smax = 1900, pts = [], it = [], i, s;
        for (i = 0; i <= n; i++) {
          s = smin + (smax - smin) * i / n; var ang = 0.0045 * s + ph, cx0 = A * Math.sin(ang), cz = B * Math.cos(ang), th = tw * (0.0034 * s + ph * 0.5), wx = Math.cos(th), wz = Math.sin(th);
          var Zl = zc + cz - 0.5 * h * wz, Zr = zc + cz + 0.5 * h * wz;
          pts.push({ s: s, xl: W / 2 + f * (cx0 - 0.5 * h * wx) / Zl, yl: H / 2 + f * s / Zl, xr: W / 2 + f * (cx0 + 0.5 * h * wx) / Zr, yr: H / 2 + f * s / Zr, z: (Zl + Zr) / 2 });
        }
        for (i = 0; i < n; i++) it.push(i);
        it.sort(function (a, b) { return (pts[b].z + pts[b + 1].z) - (pts[a].z + pts[a + 1].z); });
        fcx.setTransform(1, 0, 0, 1, 0, 0); fcx.fillStyle = "#fff"; fcx.fillRect(0, 0, W, H);
        for (var k = 0; k < it.length; k++) {
          var q0 = pts[it[k]], q1 = pts[it[k] + 1], t0 = (q0.s - desce) / S + FTL / 2, t1 = (q1.s - desce) / S + FTL / 2;
          if (t1 < 0 || t0 > FTL || t1 - t0 < 0.01) continue;
          var d = t1 - t0, fa = Math.max(0, -t0 / d), fb = Math.min(1, (FTL - t0) / d);   // parte da fatia que cai dentro da textura
          if (fb - fa < 0.02) continue;
          var a0 = t0 + d * fa, a1 = t0 + d * fb;
          peca(q0, q1, fa, fb, 0, 1, tex, 0, a0 * FK, FTW * FK, (a1 - a0) * FK);   // fita inteira (textura leve)
          var c0 = Math.max(a0, FC0), c1 = Math.min(a1, FC1);                       // quadro central em tamanho cheio por cima
          if (c1 - c0 > 0.01) peca(q0, q1, (c0 - t0) / d, (c1 - t0) / d, FBAND / FTW, (FBAND + FFW) / FTW, hi, 0, (c0 - FC0) / FFH * H, W, (c1 - c0) / FFH * H);
        }
        fcx.setTransform(1, 0, 0, 1, 0, 0);
      }
      var ini = performance.now(), dur = segundos * 1000, saiu = false;
      function vis() { if (document.hidden) saiu = true; }
      document.addEventListener("visibilitychange", vis);
      function limpa() { document.removeEventListener("visibilitychange", vis); }
      // data comemorativa: cada tema tem as suas formas e cores (R.TEMAS em artes.js); posições fixas
      var TM = tema && R.TEMAS[tema], pecas = []; if (TM) for (var pi = 0; pi < 26; pi++) pecas.push({ x: (pi * 211 + 60) % 1000 + 40, y0: (pi * 373) % 2000, v: 90 + (pi * 37) % 130, r: 14 + (pi * 11) % 26, f: pi * 0.9, frente: pi % 3 === 0, forma: TM.formas[pi % TM.formas.length], cor: TM.cores[(pi * 3) % TM.cores.length] });
      function desenhaPecas(t, frente) {
        for (var k = 0; k < pecas.length; k++) {
          var pc = pecas[k]; if (pc.frente !== frente) continue;
          var px = pc.x + Math.sin(t * 0.9 + pc.f) * 40, py = TM.dir === "sobe" ? 1900 - (((pc.y0 + pc.v * t) % 2000 + 2000) % 2000) : ((pc.y0 + pc.v * t) % 2000) - 40;
          R.forma(cx, pc.forma, px, py, pc.r, pc.forma === "balao" ? Math.sin(t + pc.f) * 0.2 : t * 0.8 + pc.f, pc.cor, pc.forma === "estrela" ? 0.55 + 0.4 * Math.sin(t * 3 + pc.f) : 0.85);
        }
      }
      function emEfeito(nome, t) {
        var e1 = emTodo(0, 1.1, t), c1 = 1.70158, c3 = c1 + 1, eb = 1 + c3 * Math.pow(e1 - 1, 3) + c1 * Math.pow(e1 - 1, 2);
        var e2 = emTodo(0, 1.3, t), eo = 1 - Math.pow(1 - e2, 3), ef = emTodo(0, 1.6, t);
        var el = ef === 0 ? 0 : ef === 1 ? 1 : Math.pow(2, -10 * ef) * Math.sin((ef * 10 - 0.75) * (2 * Math.PI) / 3) + 1;
        var qd = emTodo(0, 1.3, t);
        function quica(x) { var n1 = 7.5625, d1 = 2.75; if (x < 1 / d1) return n1 * x * x; if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75; if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375; return n1 * (x -= 2.625 / d1) * x + 0.984375; }
        var R0 = { al: 1, sc: 1, dx: 0, dy: 0, rot: 0, sx: 1 };
        function com(o) { for (var k in o) R0[k] = o[k]; return R0; }
        var d = H * 1.05;
        switch (nome) {
          case "fade": return com({ al: e2, sc: 0.96 + 0.04 * eo });
          case "glitch": return com({ al: Math.min(1, t * 10) });
          case "luz": return com({ al: e2, sc: 0.96 + 0.04 * eo });
          case "grao": return com({ al: emTodo(0, 2, t) });
          case "fade_lento": var e3 = emTodo(0, 2.2, t); return com({ al: e3, sc: 0.97 + 0.03 * e3 });
          case "rolar": return com({ dx: (1 - eo) * W * 1.05 });
          case "rolar_esq": return com({ dx: -(1 - eo) * W * 1.05 });
          case "rolar_cima": return com({ dy: -(1 - eo) * d });
          case "rolar_baixo": return com({ dy: (1 - eo) * d });
          case "girar": return com({ al: Math.min(1, e2 * 4), sc: 0.15 + 0.85 * eo, rot: (1 - eo) * -Math.PI * 4 });
          case "girar_inv": return com({ al: Math.min(1, e2 * 4), sc: 0.15 + 0.85 * eo, rot: (1 - eo) * Math.PI * 4 });
          case "girar_lado": return com({ al: Math.min(1, e2 * 3), dx: (1 - eo) * W * 0.9, rot: (1 - eo) * Math.PI * 2.5 });
          case "espiral": return com({ al: Math.min(1, e2 * 3), sc: 0.05 + 0.95 * eo, rot: (1 - eo) * Math.PI * 6, dx: Math.sin((1 - eo) * 9) * 220 * (1 - eo) });
          case "virar": return com({ al: Math.min(1, e2 * 4), sx: Math.cos((1 - eo) * Math.PI * 1.5) });   // vira como uma carta (3D simples)
          case "piscar": return com({ al: t >= 1.2 ? 1 : (Math.floor(t / 0.2) % 2 ? 1 : 0.1) });
          case "piscar_rapido": return com({ al: t >= 1.2 ? 1 : (Math.floor(t / 0.1) % 2 ? 1 : 0.05) });
          case "neon": return com({ al: t >= 1.5 ? 1 : (t < 0.15 ? 0.05 : (Math.floor(t * 9) % 3 === 0 ? 0.3 : 1)) });
          case "zoom": return com({ al: Math.min(1, e2 * 3), sc: 0.3 + 0.7 * eo });
          case "zoom_fora": return com({ al: Math.min(1, e2 * 3), sc: 1.9 - 0.9 * eo });
          case "pop": return com({ al: Math.min(1, e1 * 4), sc: 0.2 + 0.8 * eb });
          case "elastico": return com({ al: Math.min(1, ef * 5), sc: 0.15 + 0.85 * el });
          case "queda": return com({ al: 1, dy: -(1 - quica(qd)) * d });
          case "subir_quica": return com({ al: 1, dy: (1 - quica(qd)) * d * 0.6 });
          case "tremer": var ta = t < 1.4 ? 1 - t / 1.4 : 0; return com({ al: Math.min(1, e1 * 3), dx: Math.sin(t * 55) * 40 * ta, dy: Math.cos(t * 47) * 14 * ta, rot: Math.sin(t * 38) * 0.04 * ta });
          case "balancar": var ba = t < 1.8 ? 1 - t / 1.8 : 0; return com({ al: Math.min(1, e1 * 3), rot: Math.sin(t * 7) * 0.22 * ba });
          case "batida": var bt = t < 1.8 ? 1 - t / 1.8 : 0; return com({ al: Math.min(1, e1 * 3), sc: 1 + Math.abs(Math.sin(t * 5.2)) * 0.09 * bt - 0.09 * bt * 0 });
          case "gangorra": var ga = t < 1.6 ? 1 - t / 1.6 : 0; return com({ al: Math.min(1, e1 * 4), sc: 0.7 + 0.3 * eo, rot: Math.sin(t * 6) * 0.3 * ga });
          case "filme": return com({});
          case "deslizar_suave": return com({ al: Math.min(1, e2 * 1.5), dx: (1 - eo) * 260 });
          default: return com({ al: Math.min(1, e1 * 2.2), sc: 0.9 + 0.1 * eb, dy: (1 - eb) * 160 });   // pulo
        }
      }
      function emTodo(p0, p1, x) { return Math.max(0, Math.min(1, (x - p0) / (p1 - p0))); }
      var brilhos = []; for (var bb = 1.6; bb + 1.4 < segundos - 0.3; bb += 3.6) brilhos.push(bb);
      function quadro(agora) {
        var p = Math.min(1, (agora - ini) / dur), t = p * segundos;
        nq++; cx.setTransform(ES, 0, 0, ES, 0, 0);
        // fundo: arte desfocada que se aproxima devagar e balança de lado (fica atrás, mexe diferente da arte = profundidade)
        var zb = 1.14 + 0.06 * p, wb = W * zb, hb = H * zb;
        cx.fillStyle = "#000"; cx.fillRect(0, 0, W, H);
        cx.drawImage(fundoS, (W - wb) / 2 + Math.sin(t * 0.9) * 28, (H - hb) / 2 - 30 * p, wb, hb);
        // bolhas de luz subindo
        for (var q = 0; q < bolhas.length; q++) {
          var bo = bolhas[q], by = ((bo.y0 - bo.v * t) % 1900 + 1900) % 1900 - 60, bx = bo.x + Math.sin(t * 0.8 + bo.f) * 36, al = bo.a * (0.6 + 0.4 * Math.sin(t * 1.4 + bo.f));
          cx.globalAlpha = al; cx.drawImage(sprB, bx - bo.r, by - bo.r, bo.r * 2, bo.r * 2);
        }
        cx.globalAlpha = 1;
        if (TM) desenhaPecas(t, false);
        // arte: efeito de entrada escolhido (0 a ~1,4 s), depois aproxima devagar e flutua
        var ef = emEfeito(efeito, t), zoom = ef.sc * (1 + 0.07 * p), flut = Math.sin(t * 1.6) * 9 * emTodo(1, 1.6, t);
        var dy = ef.dy - 22 * p + flut, dx = ef.dx, wa = W * zoom, ha = H * zoom;
        cx.globalAlpha = ef.al;
        if (ef.al > 0.01) {
          cx.save(); cx.translate(W / 2 + dx, H / 2 + dy); if (ef.rot) cx.rotate(ef.rot); cx.scale(zoom * (ef.sx || 1), zoom);
          cx.drawImage(arteC, cs.x, cs.y, cs.w, cs.h, cs.x - W / 2, cs.y - H / 2, cs.w, cs.h); cx.restore();
        }
        cx.globalAlpha = 1;
        if (TM) desenhaPecas(t, true);
        // brilho diagonal sobre a arte, a cada 3,6 s a partir de 1,6 s
        brilhos.forEach(function (b0) {
          var s = (t - b0) / 1.4; if (s <= 0 || s >= 1) return;
          var cxA = (W - wa) / 2 + ax * zoom, cyA = (H - ha) / 2 + dy + ay * zoom, wA = aw * zoom, hA = ah * zoom;
          cx.save(); cx.beginPath(); cx.rect(cxA, cyA, wA, hA); cx.clip();
          var gx = cxA - 300 + s * (wA + 600), br = cx.createLinearGradient(gx - 160, cyA, gx + 160, cyA + hA * 0.35);
          br.addColorStop(0, "rgba(255,255,255,0)"); br.addColorStop(0.5, "rgba(255,255,255,.24)"); br.addColorStop(1, "rgba(255,255,255,0)");
          cx.fillStyle = br; cx.fillRect(cxA, cyA, wA, hA); cx.restore();
        });
        if (contagem) {   // ⏳ selo da contagem regressiva (dias até o fim da promoção, contados no dia da gravação): entra da direita em 0,9 s e pulsa de leve
          var cp = emTodo(0.9, 1.5, t), ctxt = contagem.dias === 0 ? "ÚLTIMO DIA!" : contagem.dias === 1 ? "TERMINA AMANHÃ" : "FALTAM " + contagem.dias + " DIAS";
          if (cp > 0) {
            cx.save(); cx.font = "900 50px system-ui, Arial, sans-serif"; var cw = cx.measureText("⏳ " + ctxt).width + 64, ch = 92, pul = 1 + 0.045 * Math.sin(t * 5), cxr = W - 48 + (1 - suaveX(cp)) * (cw + 80), cyc = 214;
            cx.translate(cxr - cw / 2, cyc); cx.scale(pul, pul); cx.globalAlpha = 1;
            cx.shadowColor = "rgba(0,0,0,.45)"; cx.shadowBlur = 18; cx.fillStyle = contagem.dias <= 1 ? "#dc2626" : "#f59e0b";
            cx.beginPath(); if (cx.roundRect) cx.roundRect(-cw / 2, -ch / 2, cw, ch, ch / 2); else cx.rect(-cw / 2, -ch / 2, cw, ch); cx.fill(); cx.shadowBlur = 0;
            cx.fillStyle = contagem.dias <= 1 ? "#fff" : "#1f1300"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText("⏳ " + ctxt, 0, 4); cx.restore();
          }
        }
        if (glitchOn) {
          var gi = forcaGlitch(t);
          if (gi > 0.02) {   // fantasmas vermelho/azul deslocados e faixas horizontais da arte que "escorregam"
            var off = (8 + 24 * (0.5 + 0.5 * Math.sin(t * 47))) * gi;
            cx.save(); cx.translate(W / 2 + dx, H / 2 + dy); cx.scale(zoom, zoom);
            cx.globalCompositeOperation = "lighter"; cx.globalAlpha = 0.5 * gi;
            cx.drawImage(canR, cs.x, cs.y, cs.w, cs.h, cs.x - W / 2 - off, cs.y - H / 2, cs.w, cs.h);
            cx.drawImage(canB, cs.x, cs.y, cs.w, cs.h, cs.x - W / 2 + off, cs.y - H / 2, cs.w, cs.h);
            cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1;
            for (var gs = 0; gs < 5; gs++) {
              var ph = Math.floor(t * 14) + gs * 7.3, sy = cs.y + alea(ph) * Math.max(1, cs.h - 90), sh = 24 + alea(ph + 1.7) * 66, sf = (alea(ph + 3.1) - 0.5) * 2 * 90 * gi;
              cx.drawImage(arteC, cs.x, sy, cs.w, sh, cs.x - W / 2 + sf, sy - H / 2, cs.w, sh);
            }
            cx.restore();
          }
        }
        if (luzOn) {   // faixas de luz quente que varrem a tela (a 1ª em 0,2 s, depois a cada ~4,8 s) + brilho suave no canto
          cx.save(); cx.globalCompositeOperation = "screen";
          for (var lk = 0.2; lk < segundos; lk += 4.8) {
            var lp = (t - lk) / 2.4; if (lp <= 0 || lp >= 1) continue;
            var lx = -500 + lp * (W + 1000), lg = cx.createLinearGradient(lx - 380, 0, lx + 380, 0), la = Math.sin(lp * Math.PI);
            lg.addColorStop(0, "rgba(255,120,40,0)"); lg.addColorStop(0.45, "rgba(255,170,70," + (0.5 * la).toFixed(3) + ")"); lg.addColorStop(0.7, "rgba(255,70,120," + (0.32 * la).toFixed(3) + ")"); lg.addColorStop(1, "rgba(255,60,120,0)");
            cx.fillStyle = lg; cx.fillRect(lx - 380, 0, 760, H);
          }
          var lc = cx.createRadialGradient(W, 0, 0, W, 0, 760); lc.addColorStop(0, "rgba(255,190,110," + (0.28 + 0.1 * Math.sin(t * 1.3)).toFixed(3) + ")"); lc.addColorStop(1, "rgba(255,190,110,0)");
          cx.fillStyle = lc; cx.fillRect(0, 0, W, H); cx.restore();
        }
        if (graoOn) {   // grão de filme (ruído que muda de posição), vinheta e riscos de poeira esporádicos
          cx.save(); cx.globalAlpha = 0.09; cx.fillStyle = cx.createPattern(ruido, "repeat");
          var gq = Math.floor(t * 24), gx0 = Math.floor(alea(gq) * 256), gy0 = Math.floor(alea(gq + 5.5) * 256);
          cx.translate(-gx0, -gy0); cx.fillRect(0, 0, W + 256, H + 256); cx.restore();
          cx.globalAlpha = 1; cx.drawImage(vinheta, 0, 0, W, H);
          if (alea(gq + 9.1) > 0.82) { cx.fillStyle = "rgba(255,255,255,.22)"; cx.fillRect(Math.floor(alea(gq + 2.2) * W), 0, 2, H); }
        }
        if (filmeOn && t < FILME_T) {
          desenhaFilme(t); var fa = t < FILME_T * 0.88 ? 1 : 1 - (t - FILME_T * 0.88) / (FILME_T * 0.12);
          cx.save(); cx.setTransform(ES, 0, 0, ES, 0, 0); cx.globalAlpha = fa; cx.drawImage(fc, 0, 0, W, H); cx.restore();
        }
        if (p < 1) requestAnimationFrame(quadro); else setTimeout(function () { try { rec.stop(); } catch (e2) { limpa(); falha(e2); } }, 450);
      }
      rec.start(500); requestAnimationFrame(quadro);
    });
  }

  // grava um vídeo vertical 1080x1920: a cada quadro chama desenhar(cx, tt) (tt = segundos desde o início; o contexto já vem escalado para 1080x1920).
  // Usado pelos vídeos de várias fotos e de antes e depois. Mesmo modo leve (720x1280) e mesma regra de ficar na tela do 🎬 Vídeo comum.
  function gravarQuadros(segundos, desenhar) {
    return new Promise(function (ok, falha) {
      var t = tipoVideo(), W = 1080, H = 1920, ERRO_GRAVA = "Este navegador não grava vídeo. Use o Chrome no celular.";
      if (!t) return falha(new Error(ERRO_GRAVA));
      var ES = (function () { try { return localStorage.getItem("anuncia_video_leve") === "1" ? 2 / 3 : 1; } catch (e) { return 1; } })(), leve = ES < 1, nq = 0, saiu = false;
      var cv = document.createElement("canvas"); cv.width = Math.round(W * ES); cv.height = Math.round(H * ES);
      var cx = cv.getContext("2d"), cap = cv.captureStream ? cv.captureStream(30) : null;
      if (!cap) return falha(new Error(ERRO_GRAVA));
      var parts = [], rec;
      try { rec = new MediaRecorder(cap, { mimeType: t.mime, videoBitsPerSecond: Math.round(6000000 * ES * ES) }); } catch (e) { return falha(e); }
      function vis() { if (document.hidden) saiu = true; }
      document.addEventListener("visibilitychange", vis);
      function limpa() { document.removeEventListener("visibilitychange", vis); }
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) parts.push(ev.data); };
      rec.onerror = function (ev) { limpa(); falha((ev && ev.error) || new Error("Falha ao gravar o vídeo.")); };
      rec.onstop = function () {
        limpa();
        if (saiu) return falha(new Error("A gravação foi interrompida porque você saiu da tela. Grave de novo e fique nesta tela até terminar (" + Math.round(segundos) + " segundos)."));
        var b = new Blob(parts, { type: t.mime.split(";")[0] }), fps = nq / (segundos + 0.45);
        if (!leve && fps < 15) { try { localStorage.setItem("anuncia_video_leve", "1"); } catch (e) { /* sem armazenamento */ } }
        b.size > 1000 ? ok({ blob: b, ext: t.ext, seg: Math.round(segundos), fps: fps, leve: leve, travou: !leve && fps < 15 }) : falha(new Error("O vídeo saiu vazio. Tente de novo."));
      };
      var ini = performance.now(), dur = segundos * 1000;
      function quadro(agora) {
        var tt = Math.min(segundos, (agora - ini) / 1000); nq++;
        cx.setTransform(ES, 0, 0, ES, 0, 0); cx.globalAlpha = 1; cx.fillStyle = "#000"; cx.fillRect(0, 0, W, H);
        desenhar(cx, tt);
        cx.globalAlpha = 1;
        if (agora - ini < dur) requestAnimationFrame(quadro); else setTimeout(function () { try { rec.stop(); } catch (e2) { limpa(); falha(e2); } }, 450);
      }
      rec.start(500); requestAnimationFrame(quadro);
    });
  }
  function suaveX(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  // reduz a foto (no máximo 2400 px no maior lado) para poupar memória; os vídeos cortam o retângulo certo, então a nitidez se mantém
  function fotoLeve(im) {
    var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.min(1, 2400 / Math.max(iw, ih));
    var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k));
    var g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height); return c;
  }
  // 🎞 Vídeo com várias fotos em sequência: cada foto (2 a 6) aparece em tela cheia com zoom lento (Ken Burns) e some com transição suave (fade);
  // no fim entra a arte pronta (modelo atual, formato Story). Sem texto sobre as fotos além do nome e WhatsApp da empresa.
  var SL_D = 3.2, SL_X = 0.7, SL_F = 3.5;   // segundos por foto, duração do fade e da arte final
  function segundosSlides(n) { return Math.round((n * SL_D + SL_F) * 10) / 10; }
  function gerarSlides(imgs, fonteArte) {
    var W = 1080, H = 1920, N = imgs.length;
    if (!N) return Promise.reject(new Error("Escolha as fotos."));
    var ph = imgs.map(fotoLeve), cena = cenaVertical(fonteArte, 140, 320), nome = String(E.nome || ""), zap = String(E.whatsapp || "");
    function rotulo(cx) {   // faixa escura embaixo (acima da zona do Reels/Story) com o nome da empresa e o WhatsApp
      var g = cx.createLinearGradient(0, H - 640, 0, H - 280); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.55)");
      cx.fillStyle = g; cx.fillRect(0, H - 640, W, 360);
      cx.textAlign = "center"; cx.fillStyle = "#fff"; cx.shadowColor = "rgba(0,0,0,.6)"; cx.shadowBlur = 12;
      var f1 = 58; cx.font = "800 " + f1 + "px system-ui, Arial, sans-serif"; while (f1 > 30 && cx.measureText(nome).width > 920) { f1 -= 2; cx.font = "800 " + f1 + "px system-ui, Arial, sans-serif"; }
      if (nome) cx.fillText(nome, W / 2, H - 395);
      if (zap) { cx.font = "600 42px system-ui, Arial, sans-serif"; cx.fillText("WhatsApp " + zap, W / 2, H - 335); }
      cx.shadowBlur = 0; cx.textAlign = "start";
    }
    function fotoNoQuadro(cx, i, tt) {
      var im = ph[i], iw = im.width, ih = im.height, kc = Math.max(W / iw, H / ih), pr = Math.max(0, Math.min(1, (tt - i * SL_D) / (SL_D + SL_X)));
      var z = i % 2 === 0 ? 1 + 0.12 * pr : 1.12 - 0.12 * pr, sw = W / (kc * z), sh = H / (kc * z), mx = (iw - sw) / 2, fx = (i % 2 ? -1 : 1) * (pr - 0.5) * 1.2;
      cx.drawImage(im, mx + fx * mx, (ih - sh) / 2, sw, sh, 0, 0, W, H);
      rotulo(cx);
    }
    return gravarQuadros(segundosSlides(N), function (cx, tt) {
      for (var i = 0; i <= N; i++) {
        var ti = i * SL_D; if (tt < ti) break;
        var al = i === 0 ? 1 : suaveX((tt - ti) / SL_X);
        if (i < N && tt >= (i + 1) * SL_D + SL_X) continue;   // já coberta pela seguinte
        cx.globalAlpha = al;
        if (i < N) fotoNoQuadro(cx, i, tt);
        else { var pa = Math.max(0, Math.min(1, (tt - ti) / SL_F)), za = 1 + 0.04 * pa; cx.save(); cx.translate(W / 2, H / 2); cx.scale(za, za); cx.drawImage(cena, -W / 2, -H / 2, W, H); cx.restore(); }
        cx.globalAlpha = 1;
      }
    });
  }
  // ↔️ Vídeo de antes e depois com CORTINA: mostra o "antes", uma linha branca varre da esquerda para a direita revelando o "depois", segura, e no fim entra a arte pronta.
  var AD_PARADO = 1.4, AD_CORTINA = 3.2, AD_DEPOIS = 2.0, AD_X = 0.7, AD_ARTE = 3.5;   // segundos
  function segundosAntesDepois() { return Math.round((AD_PARADO + AD_CORTINA + AD_DEPOIS + AD_ARTE) * 10) / 10; }
  function gerarAntesDepois(imgAntes, imgDepois, fonteArte) {
    var W = 1080, H = 1920, FX = 40, FY = 190, FW = 1000, FH = 1400;   // quadro das fotos (dentro da área segura: topo 140, base 320)
    var A = fotoLeve(imgAntes), D = fotoLeve(imgDepois), cena = cenaVertical(fonteArte, 140, 320), seg = segundosAntesDepois();
    var fundo = cenaVertical(imgDepois, 0, 0, "fundo");   // fundo desfocado com as cores da foto do depois
    var T1 = AD_PARADO, T2 = AD_PARADO + AD_CORTINA, T3 = T2 + AD_DEPOIS;
    function foto(cx, im, tt) {   // preenche o quadro (corta as bordas) com zoom lento de 6%
      var kc = Math.max(FW / im.width, FH / im.height), z = 1 + 0.06 * (tt / seg), sw = FW / (kc * z), sh = FH / (kc * z);
      cx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, FX, FY, FW, FH);
    }
    function etiqueta(cx, texto, x, alinha, alfa) {
      cx.save(); cx.globalAlpha = alfa; cx.font = "800 52px system-ui, Arial, sans-serif"; var w = cx.measureText(texto).width + 56, x0 = alinha === "e" ? x : x - w;
      cx.fillStyle = "rgba(0,0,0,.62)"; cx.beginPath(); cx.roundRect ? cx.roundRect(x0, FY + 30, w, 84, 42) : cx.rect(x0, FY + 30, w, 84); cx.fill();
      cx.fillStyle = "#fff"; cx.textBaseline = "middle"; cx.fillText(texto, x0 + 28, FY + 73); cx.restore();
    }
    return gravarQuadros(seg, function (cx, tt) {
      cx.drawImage(fundo, 0, 0, W, H); cx.fillStyle = "rgba(0,0,0,.35)"; cx.fillRect(0, 0, W, H);
      var p = suaveX((tt - T1) / (T2 - T1)), lx = FX + FW * p;
      cx.save(); cx.beginPath(); cx.rect(FX, FY, FW, FH); cx.clip();
      foto(cx, A, tt);
      if (p > 0) { cx.save(); cx.beginPath(); cx.rect(FX, FY, FW * p, FH); cx.clip(); foto(cx, D, tt); cx.restore(); }
      cx.restore();
      if (tt >= T1 && tt <= T2) {   // linha da cortina com a "alça" circular
        cx.save(); cx.shadowColor = "rgba(0,0,0,.45)"; cx.shadowBlur = 16; cx.fillStyle = "#fff"; cx.fillRect(lx - 4, FY, 8, FH);
        cx.beginPath(); cx.arc(lx, FY + FH / 2, 44, 0, Math.PI * 2); cx.fill(); cx.shadowBlur = 0; cx.fillStyle = "#222"; cx.font = "800 40px system-ui, Arial, sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText("↔", lx, FY + FH / 2 + 2); cx.restore();
      }
      etiqueta(cx, "ANTES", FX + 24, "e", p < 0.98 ? 1 : 0); etiqueta(cx, "DEPOIS", FX + FW - 24, "d", p > 0.02 ? 1 : 0);
      if (tt > T3) { cx.globalAlpha = suaveX((tt - T3) / AD_X); var za = 1 + 0.04 * Math.min(1, (tt - T3) / AD_ARTE); cx.save(); cx.translate(W / 2, H / 2); cx.scale(za, za); cx.drawImage(cena, -W / 2, -H / 2, W, H); cx.restore(); cx.globalAlpha = 1; }
    });
  }

  // prévia do vídeo gravado: o cliente assiste e confere a duração ANTES de compartilhar/baixar
  function previaVideo(v, f, leg, refazer) {
    var url = URL.createObjectURL(v.blob), aviso = v.ext === "webm" ? '<div class="aviso">Formato WEBM: se o Instagram ou o WhatsApp recusar, tente em outro aparelho com Chrome atualizado.</div>' : "";
    if (v.travou) aviso += '<div class="aviso">⚠️ Este aparelho gravou com poucos quadros (' + Math.round(v.fps) + ' por segundo) e a imagem pode travar. Toque em <b>Refazer</b>: agora a gravação sai em tamanho mais leve (720×1280), mais fluida.</div>';
    else if (v.leve) aviso += '<div class="peq mudo">Gravação em tamanho leve (720×1280, ' + Math.round(v.fps) + ' quadros por segundo). <a href="#" id="vp-hd">Voltar ao tamanho máximo</a></div>';
    var j = A.janela('<video id="vp-v" src="' + url + '" controls playsinline autoplay muted loop style="width:100%;max-height:62vh;background:#000;border-radius:12px"></video>' +
      '<p id="vp-dur" class="mudo peq" style="margin:8px 0">Conferindo o vídeo...</p>' + aviso +
      '<div class="acoes"><button class="prim" id="vp-ok">📤 Compartilhar / baixar</button><button id="vp-de-novo">🔁 Refazer</button><button id="vp-x">Fechar</button></div>', { titulo: "🎬 Veja o vídeo antes de postar", aoFechar: function () { URL.revokeObjectURL(url); } });
    var vd = $("#vp-v", j.el), info = $("#vp-dur", j.el);
    vd.onloadedmetadata = function () {
      var d = vd.duration;
      if (!isFinite(d)) { vd.currentTime = 1e6; vd.ontimeupdate = function () { vd.ontimeupdate = null; mostra(vd.duration); vd.currentTime = 0; }; } else mostra(d);
    };
    function mostra(d) {
      if (!isFinite(d)) { info.textContent = "Assista e confira: o vídeo deve ter cerca de " + (v.seg || 8) + " segundos."; return; }
      var esp = v.seg || 8; info.innerHTML = d < esp * 0.8 ? '⚠️ <b>O vídeo saiu com ' + d.toFixed(1).replace(".", ",") + ' segundos</b> (o esperado é ' + esp + '). Toque em <b>Refazer</b> e fique nesta tela até terminar.' : "✅ Duração: " + d.toFixed(1).replace(".", ",") + " segundos.";
    }
    $("#vp-ok", j.el).onclick = function () { j.fechar(); registrarUso(true); entregarArquivo(f, leg, "Vídeo baixado e legenda copiada." + (v.ext === "webm" ? " Atenção: formato WEBM." : "")); };
    $("#vp-de-novo", j.el).onclick = function () { j.fechar(); if (refazer) refazer(); };
    $("#vp-x", j.el).onclick = j.fechar;
    var hd = $("#vp-hd", j.el); if (hd) hd.onclick = function (ev) { ev.preventDefault(); try { localStorage.removeItem("anuncia_video_leve"); } catch (e) { /* sem armazenamento */ } A.avisar("Voltou ao tamanho máximo. Toque em Refazer.", "ok"); };
  }
  // entrega um arquivo: copia a legenda e abre o compartilhar do aparelho (ou baixa)
  function entregarArquivo(f, leg, msgBaixou) {
    return A.copiar(leg || "", "Legenda copiada.").catch(function () {}).then(function () {
      if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], text: leg || "" }).catch(function (e) { if (e && e.name === "AbortError") return; A.baixar(f, f.name); });
      A.baixar(f, f.name); A.avisar(msgBaixou || "Arquivo baixado e legenda copiada.", "ok");
    });
  }
  // abre a imagem da biblioteca (URL assinada) como Image
  function imagemDe(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error("Imagem não encontrada."); return r.blob(); }).then(function (bl) {
      return new Promise(function (ok, no) { var u = URL.createObjectURL(bl), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); ok(im); }; im.onerror = function () { URL.revokeObjectURL(u); no(new Error("Não consegui abrir a imagem.")); }; im.src = u; });
    });
  }
  function podeCompartilhar() { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(["x"], "x.jpg", { type: "image/jpeg" })] })); } catch (e) { return false; } }

  // ---------- minha marca ----------
  function verMarca(c) {
    c.innerHTML = '<div class="cartao"><h2>🏷️ Minha marca</h2><p class="mudo peq">O que aparece nas artes.</p>' +
      '<label for="mm-nome">Nome da empresa</label><input id="mm-nome" maxlength="120">' +
      '<label for="mm-ramo">Ramo</label>' + campoRamo("mm-ramo", E.ramo) +
      '<div class="duas"><div><label for="mm-cid">Cidade</label><input id="mm-cid" maxlength="80"></div><div><label for="mm-zap">WhatsApp</label><input id="mm-zap" type="tel" maxlength="30"></div></div>' +
      '<div class="duas"><div><label for="mm-ig">Instagram</label><input id="mm-ig" maxlength="60" placeholder="@suaempresa"></div><div><label for="mm-site">Site (opcional)</label><input id="mm-site" maxlength="120"></div></div>' +
      '<div class="duas"><div><label for="mm-hor">Horário de atendimento (opcional)</label><input id="mm-hor" maxlength="80" placeholder="Seg a sex, 8h às 18h"></div><div><label for="mm-end">Endereço (opcional)</label><input id="mm-end" maxlength="200" placeholder="Rua, número, bairro"></div></div>' +
      '<div class="duas"><div><label for="mm-cor1">Cor principal</label><input type="color" id="mm-cor1"></div><div><label for="mm-cor2">Cor de destaque</label><input type="color" id="mm-cor2"></div></div>' +
      '<label>Logo</label><div class="linha"><img id="mm-logo-v" alt="" style="width:72px;height:72px;object-fit:contain;background:#fff;border-radius:12px;border:1px solid var(--borda)' + (E.logo ? "" : ";display:none") + '">' +
      '<label class="botao peq" style="margin:0;cursor:pointer">📁 Enviar logo (PNG ou JPG)<input type="file" accept="image/png,image/jpeg,image/webp" id="mm-logo" class="oculto"></label>' +
      (E.logo ? '<button class="peq" id="mm-tira">Tirar logo</button>' : "") + "</div>" +
      '<label class="marca-linha" style="font-weight:400"><input type="checkbox" id="mm-zapok"> Receber avisos de cobrança no WhatsApp</label>' +
      '<label class="marca-linha" style="font-weight:400"><input type="checkbox" id="mm-faixa"> Ajudar a divulgar: mostrar a faixa “Feito com Anuncia Aí” (QR code) nas minhas artes</label><p class="mudo peq" id="mm-faixa-d" style="margin:-4px 0 8px"></p>' +
      '<label class="marca-linha" style="font-weight:400"><input type="checkbox" id="mm-lembretes"> Receber lembretes de postar (e-mail e aviso no celular, no máximo 1 por semana)</label>' +
      '<label class="marca-linha" style="font-weight:400"><input type="checkbox" id="mm-novidades"> Receber novidades e comunicados do Anuncia Aí (e-mail, WhatsApp e avisos no app)</label>' +
      (pushDisponivel() ? '<div class="marca-linha" id="mm-push" style="font-weight:400;display:block"></div>' : "") +
      '<div id="mm-msg"></div><div class="acoes"><button class="prim" id="mm-salvar">Salvar</button></div></div>' +
      '<div class="cartao" id="mm-tg"><h2>📢 Telegram</h2><div class="mudo peq">Carregando...</div></div>';
    verTelegram($("#mm-tg", c));
    $("#mm-nome").value = E.nome || ""; $("#mm-cid").value = E.cidade || ""; $("#mm-zap").value = E.whatsapp || ""; $("#mm-ig").value = E.instagram || "";
    $("#mm-site").value = E.site || ""; $("#mm-hor").value = E.horario || ""; $("#mm-end").value = E.endereco || ""; $("#mm-cor1").value = E.cor1 || "#7c3aed"; $("#mm-cor2").value = E.cor2 || "#f59e0b"; $("#mm-zapok").checked = E.aceita_whatsapp !== false;
    completarRamos("mm-ramo");
    $("#mm-novidades").checked = E.aceita_comunicados !== false;
    $("#mm-lembretes").checked = E.aceita_lembretes !== false;
    if (pushDisponivel()) desenharPush($("#mm-push"));
    $("#mm-lembretes").onchange = function () {
      var cx = this, v = cx.checked;
      q(sb.rpc("definir_lembretes", { p: v })).then(function () { E.aceita_lembretes = v; A.avisar(v ? "Você vai receber lembretes de postar" : "Pronto, sem lembretes de postar", "ok"); })
        .catch(function (e) { cx.checked = !v; A.avisar(A.msgErro(e), "erro"); });
    };
    // faixa "Feito com Anuncia Aí": por padrão NÃO aparece nas artes de ninguém; o cliente que gostar pode ligar para ajudar a divulgar
    $("#mm-faixa").checked = !R.semFaixa(E);
    $("#mm-faixa-d").textContent = "Desligado: as artes saem limpas, só com as suas informações. Ligue se quiser divulgar o Anuncia Aí (QR code embaixo).";
    $("#mm-faixa").onchange = function () {
      var cx = this, v = cx.checked;
      q(sb.rpc("definir_faixa", { p: v })).then(function () { E.mostrar_faixa = v; A.avisar(v ? "A faixa vai aparecer nas artes. Obrigado por divulgar!" : "Pronto, as artes saem sem a faixa", "ok"); })
        .catch(function (e) { cx.checked = !v; A.avisar(A.msgErro(e), "erro"); });
    };
    $("#mm-novidades").onchange = function () {
      var cx = this, v = cx.checked;
      q(sb.rpc("definir_comunicados", { p: v })).then(function () { E.aceita_comunicados = v; A.avisar(v ? "Você vai receber as novidades" : "Pronto, você não receberá novidades", "ok"); })
        .catch(function (e) { cx.checked = !v; A.avisar(A.msgErro(e), "erro"); });
    };
    if (E.logo) $("#mm-logo-v").src = urlLogo();
    function salvar(extra) {
      var p = Object.assign({ nome: $("#mm-nome").value.trim(), ramo: semAspas($("#mm-ramo").value), cidade: $("#mm-cid").value.trim(), whatsapp: $("#mm-zap").value.trim(),
        instagram: $("#mm-ig").value.trim(), site: $("#mm-site").value.trim(), endereco: $("#mm-end").value.trim(), horario: $("#mm-hor").value.trim(), cor1: $("#mm-cor1").value, cor2: $("#mm-cor2").value, aceita_whatsapp: $("#mm-zapok").checked }, extra || {});
      return q(sb.rpc("salvar_perfil", { p: p })).then(function (n) { E = Array.isArray(n) ? n[0] : n; return carregarLogo(); });
    }
    $("#mm-salvar").onclick = function () {
      var b = this; A.ocupado(b, true, "Salvando...");
      salvar().then(function () { A.ocupado(b, false); guardarRamo($("#mm-ramo").value);
        var perdeu = ($("#mm-hor").value.trim() && !E.horario) || ($("#mm-end").value.trim() && !E.endereco);
        if (perdeu) A.avisar("Salvo, mas horário/endereço não foram guardados: rode o supabase/empresa-contatos.sql no Supabase.", "erro"); else A.avisar("Salvo", "ok"); $(".topo .peq").textContent = E.nome; })
        .catch(function (e) { A.ocupado(b, false); $("#mm-msg").innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
    };
    if ($("#mm-tira")) $("#mm-tira").onclick = function () { salvar({ logo: "" }).then(function () { verMarca(c); }).catch(function (e) { A.avisar(A.msgErro(e), "erro"); }); };
    $("#mm-logo").onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      if (f.size > 8 * 1024 * 1024) { A.avisar("Imagem muito grande (máximo 8 MB).", "erro"); return; }
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, 600 / Math.max(im.width, im.height)), cv = document.createElement("canvas");
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
        cv.toBlob(function (b) {
          // nome novo a cada envio: sem "upsert", que exigiria regras de leitura e troca no Storage
          var caminho = E.id + "/logo-" + Date.now() + ".png";
          q(sb.storage.from("logos").upload(caminho, b, { contentType: "image/png", upsert: false })).then(function () { return salvar({ logo: caminho }); })
            .then(function () { A.avisar("Logo salvo", "ok"); verMarca(c); }).catch(function (e) { A.avisar(A.msgErro(e), "erro"); });
        }, "image/png");
      };
      im.src = URL.createObjectURL(f);
    };
  }

  // ---------- 🤝 comunidade: vitrine pública (opcional), guia e rede de parceiros ----------
  var P = window.AN_PUB;
  function slugDe(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, ""); }
  // se colarem um link (ex.: do Google Maps) no endereço da página, usa o nome da empresa em vez de montar um endereço quebrado
  function slugSeguro(t) {
    if (/[\/:.]|^https?-|^www-/.test(String(t || ""))) { A.avisar("Isso parece um link. Use só uma palavra curta, como o nome da empresa. Usei: " + (slugDe(E.nome) || "minha-empresa"), "erro"); return slugDe(E.nome); }
    return slugDe(t) || slugDe(E.nome);
  }
  function erroComunidade(e) {
    var m = A.msgErro(e);
    return /salvar_vitrine|minha_rede|por_na_vitrine|recomendar|vitrine_artes|quero_ser_avisado|interesses|Bucket not found|schema cache|does not exist/i.test(m) ? "A Comunidade ainda não foi ativada no servidor (falta rodar o supabase/comunidade.sql)." : m;
  }
  function verComunidade(c) {
    var link = E.slug ? P.urlVitrine(E.slug) : "";
    var cartaoTg = '<div class="cartao" style="border:2px solid #7c3aed;background:linear-gradient(180deg,#f5edff,#fff)"><div style="display:inline-block;background:#7c3aed;color:#fff;font-weight:800;font-size:13px;border-radius:999px;padding:4px 12px;margin-bottom:10px">🎁 PROMOÇÃO: 1 MÊS GRÁTIS · ATÉ 15/01/2027</div><div style="display:flex;gap:12px;align-items:center"><img src="grupo-bh.png" alt="Grupo Anuncia Aí BH" width="56" height="56" style="border-radius:14px;flex:none"><div><h2 style="margin:0">Grupo Anuncia Aí BH</h2><p class="mudo peq" style="margin:2px 0 0">Rede de divulgação grátis em BH. Entre, mande seu @ e cresça junto. 🚀</p></div></div>' +
      '<p style="margin:10px 0 0;font-weight:700">O grupo do Telegram é sempre gratuito: entre agora, mesmo sem ser cliente.</p>' +
      '<div style="margin:10px 0 0;padding:10px 12px;border-radius:10px;background:#fff4f4;border:1px solid #f1c0c0"><b>📌 Regras do grupo</b><br><span class="peq">1) Siga todos os perfis do grupo.<br>2) É proibido divulgar pornografia, apostas (bets e jogos de azar) e qualquer coisa ilícita.<br>Quem descumprir será removido do grupo.</span></div>' +
      '<div class="acoes" style="margin-top:12px"><a class="botao prim" href="https://t.me/anunciaai_bh" target="_blank" rel="noopener">Entrar no grupo</a></div>' +
      '<p class="mudo peq" style="margin:12px 0 4px"><b>Ainda não tem o Telegram?</b> Instale primeiro, abra e volte neste botão para entrar no grupo:</p>' +
      '<div class="acoes"><a class="botao" href="https://play.google.com/store/apps/details?id=org.telegram.messenger" target="_blank" rel="noopener">▶ Play Store (Android)</a>' +
      '<a class="botao" href="https://apps.apple.com/app/telegram-messenger/id686449807" target="_blank" rel="noopener">🍎 App Store (iPhone)</a>' +
      '<a class="botao" href="https://desktop.telegram.org/" target="_blank" rel="noopener">💻 Computador</a></div></div>';
    c.innerHTML = cartaoTg + '<div class="cartao"><h2>🗺️ Minha vitrine</h2><p class="mudo peq">Uma página da sua empresa no <a href="guia.html" target="_blank" rel="noopener">Guia ' + esc(P.REDE) + '</a>, com logo, contatos, descrição e as artes que você escolher. ' +
      "Só aparece se você ligar. Nome, ramo, cidade, WhatsApp e Instagram vêm de 🏷️ Minha marca.</p>" +
      '<label class="marca-linha"><input type="checkbox" id="cm-vit"> Mostrar a minha empresa no Guia (página pública)</label><p class="mudo peq" style="margin:2px 0 0">Ao ligar, seu nome e logo também podem aparecer nas divulgações do Guia feitas por nós.</p>' +
      '<label for="cm-slug">Endereço da página</label><div class="linha"><span class="peq mudo">…/vitrine.html?e=</span><input id="cm-slug" maxlength="60" autocapitalize="none" spellcheck="false" style="flex:1;min-width:160px"></div>' +
      '<div class="duas"><div><label for="cm-bairro">Bairro onde atende</label><input id="cm-bairro" maxlength="80"></div><div><label>Cidade</label><input disabled value="' + esc(E.cidade || "— preencha em Minha marca") + '"></div></div>' +
      '<label for="cm-desc">Sobre a empresa</label><textarea id="cm-desc" rows="4" maxlength="500" placeholder="O que você faz, onde atende, horário, diferenciais"></textarea>' +
      '<h3 style="margin-top:16px">🔗 Site e redes sociais</h3><p class="mudo peq" style="margin:2px 0 0">Aparecem juntos na vitrine e na mensagem de divulgar. Pode colar o link completo ou só o @usuário.</p>' +
      '<div class="duas"><div><label for="cm-site">🌐 Site</label><input id="cm-site" maxlength="120" inputmode="url" placeholder="www.suaempresa.com.br"></div><div><label for="cm-ig">📷 Instagram</label><input id="cm-ig" maxlength="60" placeholder="@suaempresa"></div></div>' +
      '<div class="duas">' + P.REDES.map(function (r) { return '<div><label for="cm-r-' + r[0] + '">' + r[2] + " " + r[1] + '</label><input id="cm-r-' + r[0] + '" data-rede="' + r[0] + '" maxlength="200" autocapitalize="none" spellcheck="false" placeholder="link ou @usuário"></div>'; }).join("") + "</div>" +
      '<h3 style="margin-top:16px">📍 No mapa (opcional)</h3><p class="mudo peq" style="margin:2px 0 0">Para aparecer no mapa do Guia e no “📍 Perto de mim” de quem procura.</p>' +
      '<label for="cm-end">Endereço</label><input id="cm-end" maxlength="200" placeholder="Rua e número (não aparece se você escolher “só a região”)">' +
      '<div class="linha" style="margin-top:6px"><button class="peq" id="cm-gps">📍 Usar minha localização</button><button class="peq" id="cm-achar">🔎 Achar pelo endereço</button><button class="peq oculto" id="cm-sem">Tirar do mapa</button></div>' +
      '<div id="cm-mapa" class="mapa oculto" style="margin-top:8px"></div><p class="peq mudo" id="cm-pos" style="margin:4px 0 0"></p>' +
      '<label class="marca-linha" style="font-weight:400"><input type="radio" name="cm-exato" value="0"> Mostrar só a região, uns 1 km (atendo em casa ou no local do cliente)</label>' +
      '<label class="marca-linha" style="font-weight:400"><input type="radio" name="cm-exato" value="1"> Mostrar o endereço exato (tenho loja ou escritório)</label>' +
      '<label for="cm-raio">Atende até</label><select id="cm-raio"><option value="">— não informar —</option>' + [5, 10, 20, 30, 50, 100].map(function (k) { return '<option value="' + k + '">' + k + " km</option>"; }).join("") + "</select>" +
      '<label for="cm-maps">Link do seu perfil no Google Maps (avaliações)</label><input id="cm-maps" maxlength="300" inputmode="url" placeholder="https://maps.app.goo.gl/...">' +
      '<details class="peq" style="margin-top:6px"><summary style="cursor:pointer;font-weight:700">Ainda não aparece no Google Maps? Veja como colocar (grátis)</summary><ol>' +
      '<li>Abra <a href="https://business.google.com/create" target="_blank" rel="noopener">business.google.com/create</a> e entre com a conta Google da empresa.</li>' +
      "<li>Escreva o nome da empresa e a categoria (ex.: Eletricista, Pintor).</li>" +
      "<li>Se atende na casa do cliente, diga que <b>não</b> tem local para receber clientes e escolha as cidades e bairros que atende: o seu endereço não aparece.</li>" +
      "<li>Coloque o WhatsApp e, no site, o link da sua vitrine do Anuncia Aí.</li>" +
      "<li>Faça a verificação que o Google pedir (vídeo, ligação ou código).</li>" +
      "<li>Pronto no Google: abra o seu perfil no Google Maps, toque em <b>Compartilhar</b>, copie o link e cole aqui em cima. Na sua vitrine aparece o botão ⭐ Avaliações no Google.</li></ol></details>" +
      '<div id="cm-msg"></div><div class="acoes"><button class="prim" id="cm-salvar">Salvar</button>' +
      (E.vitrine && link ? '<a class="botao" target="_blank" rel="noopener" href="' + esc(link) + '">👁 Ver minha vitrine</a><button id="cm-copiar">📋 Copiar link</button>' : "") + "</div>" +
      (E.vitrine && link ? '<h3 style="margin-top:16px">📤 Divulgar minha vitrine</h3><p class="mudo peq" style="margin:2px 0 6px">Mensagem pronta com todos os seus links, para enviar no WhatsApp (contatos, grupos e status), Facebook, Telegram, Instagram e onde preferir. Pode editar antes de mandar.</p>' +
        '<textarea id="cm-msg-div" rows="9"></textarea>' + P.htmlDivulgar("cd") : "") +
      (E.vitrine ? '<h3 style="margin-top:16px">Artes na vitrine</h3><p class="mudo peq">Em 🎨 Criar arte, toque em <b>📌 Pôr na minha vitrine</b>. Ficam as 12 mais novas.</p><div id="cm-artes" class="artes-grade"><span class="mudo peq">Carregando...</span></div>' : "") + "</div>" +
      '<div class="cartao" id="cm-rede"><h2>🤝 Minha rede</h2>' + (E.vitrine ? '<div class="mudo peq">Carregando...</div>' :
        '<p class="mudo peq">Ligue a sua vitrine para entrar na rede: você recomenda até 6 parceiros que completam o seu serviço (ex.: o eletricista indica o pintor), eles aparecem na sua vitrine e você divulga as artes deles. Eles podem fazer o mesmo por você.</p>') + "</div>";
    $("#cm-vit").checked = !!E.vitrine; $("#cm-slug").value = E.slug || slugDe(E.nome); $("#cm-bairro").value = E.bairro || ""; $("#cm-desc").value = E.descricao || "";
    $("#cm-site").value = E.site || ""; $("#cm-ig").value = E.instagram || "";
    $$("[data-rede]", c).forEach(function (i) { i.value = (E.redes || {})[i.dataset.rede] || ""; });
    if ($("#cm-msg-div")) { $("#cm-msg-div").value = P.textoDivulgar(E); P.ligarDivulgar(c, "cd", E, function () { return $("#cm-msg-div").value; }); }
    $("#cm-end").value = E.endereco || ""; $("#cm-raio").value = E.raio_km ? String(E.raio_km) : ""; $("#cm-maps").value = E.maps_url || "";
    $$('input[name="cm-exato"]', c).forEach(function (r) { r.checked = r.value === (E.local_exato ? "1" : "0"); });
    // 📍 ponto no mapa: GPS do aparelho ou endereço; dá para arrastar o marcador para acertar
    var loc = E.lat !== null && E.lat !== undefined ? { lat: E.lat, lng: E.lng } : null, mapa = null, marca = null;
    function mostrarLoc() {
      $("#cm-sem").classList.toggle("oculto", !loc);
      $("#cm-pos").textContent = loc ? "📍 Ponto marcado. Se não estiver certo, arraste o marcador no mapa." : "Sem ponto no mapa.";
      if (!loc) { $("#cm-mapa").classList.add("oculto"); return; }
      $("#cm-mapa").classList.remove("oculto");
      (mapa ? Promise.resolve(mapa) : P.novoMapa($("#cm-mapa"), loc.lat, loc.lng, 16).then(function (x) { mapa = x; return x; })).then(function (x) {
        if (!marca) { marca = x.L.marker([loc.lat, loc.lng], { draggable: true }).addTo(x.m); marca.on("dragend", function () { var p = marca.getLatLng(); loc = { lat: p.lat, lng: p.lng }; }); }
        else marca.setLatLng([loc.lat, loc.lng]);
        x.m.setView([loc.lat, loc.lng], 16); setTimeout(function () { x.m.invalidateSize(); }, 50);
      }).catch(function () { $("#cm-pos").textContent = "📍 Ponto marcado (o mapa não carregou agora)."; });
    }
    mostrarLoc();
    $("#cm-gps").onclick = function () {
      var b = this; if (!navigator.geolocation) { A.avisar("Este aparelho não informa a localização.", "erro"); return; }
      A.ocupado(b, true, "Localizando...");
      navigator.geolocation.getCurrentPosition(function (p) { A.ocupado(b, false); loc = { lat: p.coords.latitude, lng: p.coords.longitude }; mostrarLoc(); },
        function () { A.ocupado(b, false); A.avisar("Não consegui a localização. Libere a localização para este site, ou use 🔎 Achar pelo endereço.", "erro"); }, { enableHighAccuracy: true, timeout: 20000 });
    };
    $("#cm-achar").onclick = function () {
      var b = this, qy = [$("#cm-end").value.trim(), $("#cm-bairro").value.trim(), E.cidade].filter(Boolean).join(", ");
      if (!qy) { A.avisar("Escreva o endereço ou o bairro.", "erro"); return; }
      A.ocupado(b, true, "Procurando...");
      fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=br&accept-language=pt-BR&q=" + encodeURIComponent(qy)).then(function (r) { return r.json(); }).then(function (ls) {
        A.ocupado(b, false);
        if (!ls || !ls.length) { A.avisar("Não achei esse endereço. Tente só a rua e o bairro, ou use 📍 Usar minha localização.", "erro"); return; }
        loc = { lat: Number(ls[0].lat), lng: Number(ls[0].lon) }; mostrarLoc();
      }).catch(function () { A.ocupado(b, false); A.avisar("Sem internet para procurar o endereço.", "erro"); });
    };
    $("#cm-sem").onclick = function () { loc = null; mostrarLoc(); };
    // colou o link do Google Maps: tira o ponto do link (marcador do lugar) e deixa o link curto do perfil (cid)
    function lerLinkMaps() {
      var u = $("#cm-maps").value.trim(); if (!u) return;
      var mp = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(u) || /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(u), cid = /!1s0x[0-9a-f]+:0x([0-9a-f]+)/i.exec(u);
      if (cid && window.BigInt) { $("#cm-maps").value = "https://www.google.com/maps?cid=" + BigInt("0x" + cid[1]).toString(); }
      if (mp && !loc) { loc = { lat: Number(mp[1]), lng: Number(mp[2]) }; mostrarLoc(); A.avisar("📍 Localização tirada do link do Google Maps. Confira no mapa e toque em Salvar.", "ok"); }
    }
    $("#cm-maps").addEventListener("change", lerLinkMaps);
    $("#cm-maps").addEventListener("paste", function () { setTimeout(lerLinkMaps, 0); });
    $("#cm-slug").onblur = function () { this.value = slugSeguro(this.value); };
    $("#cm-salvar").onclick = function () {
      var b = this, liga = $("#cm-vit").checked;
      if (liga && !E.cidade) { $("#cm-msg").innerHTML = '<div class="aviso erro">Preencha a cidade em <a href="#marca">🏷️ Minha marca</a> para aparecer no Guia.</div>'; return; }
      A.ocupado(b, true, "Salvando...");
      var exato = ($('input[name="cm-exato"]:checked', c) || {}).value === "1", mp = $("#cm-maps").value.trim(), redes = {};
      $$("[data-rede]", c).forEach(function (i) { var v = i.value.trim(); if (v) redes[i.dataset.rede] = v; });
      var ruim = Object.keys(redes).filter(function (k) { return !/^https:\/\/\S+$/i.test(redes[k]) && !/^@?[A-Za-z0-9._-]{2,60}$/.test(redes[k]); });
      if (ruim.length) { A.ocupado(b, false); $("#cm-msg").innerHTML = '<div class="aviso erro">Confira ' + esc(ruim.map(function (k) { return P.REDES.filter(function (r) { return r[0] === k; })[0][1]; }).join(", ")) + ": cole o link que começa com https:// ou só o @usuário.</div>"; return; }
      var site = $("#cm-site").value.trim(), ig = $("#cm-ig").value.trim();
      // site e Instagram são da 🏷️ Minha marca: grava lá também (com os outros dados da marca como estão)
      var pMarca = site !== (E.site || "") || ig !== (E.instagram || "") ? q(sb.rpc("salvar_perfil", { p: { nome: E.nome, ramo: E.ramo || "", cidade: E.cidade || "", whatsapp: E.whatsapp || "",
        instagram: ig, site: site, cor1: E.cor1, cor2: E.cor2, aceita_whatsapp: E.aceita_whatsapp !== false } })).then(function (n) { E = Array.isArray(n) ? n[0] : n; }) : Promise.resolve();
      if (mp && !/^https:\/\//i.test(mp)) { A.ocupado(b, false); $("#cm-msg").innerHTML = '<div class="aviso erro">O link do Google Maps começa com https:// (copie pelo botão Compartilhar do seu perfil).</div>'; return; }
      pMarca.then(function () { return q(sb.rpc("salvar_vitrine", { p: { vitrine: liga, slug: slugSeguro($("#cm-slug").value), bairro: $("#cm-bairro").value, descricao: $("#cm-desc").value, redes: redes,
        lat: loc ? Math.round(loc.lat * 1e6) / 1e6 : null, lng: loc ? Math.round(loc.lng * 1e6) / 1e6 : null, endereco: $("#cm-end").value, local_exato: exato,
        raio_km: $("#cm-raio").value || null, maps_url: mp || null } })); }).then(function (n) {
        E = Array.isArray(n) ? n[0] : n;
        if (Object.keys(redes).length && !E.redes) A.avisar("As redes sociais não foram salvas: rode de novo o supabase/comunidade.sql no Supabase.", "erro");
        else A.avisar(liga ? "Vitrine ligada ✅" : "Salvo (vitrine desligada)", "ok");
        verComunidade(c);
      }).catch(function (e) { A.ocupado(b, false); $("#cm-msg").innerHTML = '<div class="aviso erro">' + esc(erroComunidade(e)) + "</div>"; });
    };
    if ($("#cm-copiar")) $("#cm-copiar").onclick = function () { A.copiar(link, "Link da vitrine copiado"); };
    if (!E.vitrine) return;
    // artes que estão na vitrine
    q(sb.from("vitrine_artes").select("*").eq("empresa_id", E.id).order("criado_em", { ascending: false })).then(function (ls) {
      $("#cm-artes").innerHTML = ls.length ? ls.map(function (a) {
        return '<div class="arte-mini"><img alt="" src="' + esc(P.urlPub("vitrine", a.caminho)) + '"><button class="tirar" data-tirar="' + a.id + '" aria-label="Tirar da vitrine">🗑</button></div>';
      }).join("") : '<span class="mudo peq">Nenhuma arte ainda.</span>';
      $$("[data-tirar]", c).forEach(function (bt) {
        bt.onclick = function () {
          if (!window.confirm("Tirar esta arte da vitrine?")) return;
          q(sb.rpc("tirar_da_vitrine", { p_id: bt.dataset.tirar })).then(function (cam) { if (cam) sb.storage.from("vitrine").remove([cam]).catch(function () {}); verComunidade(c); })
            .catch(function (e) { A.avisar(erroComunidade(e), "erro"); });
        };
      });
    }).catch(function (e) { $("#cm-artes").innerHTML = '<div class="aviso peq">' + esc(erroComunidade(e)) + "</div>"; });
    verRede($("#cm-rede"), c);
  }
  function verRede(el, c) {
    q(sb.rpc("minha_rede")).then(function (r) {
      var ps = r.parceiros || [], me = r.me_recomendam || [], sug = r.sugestoes || [];
      function mini(x, botoes) {
        var img = x.logo ? P.urlPub("logos", x.logo) : "";
        return '<div class="linha" style="padding:8px 0;border-top:1px solid var(--borda)">' + (img ? '<img alt="" src="' + esc(img) + '" style="width:44px;height:44px;object-fit:contain;background:#fff;border-radius:10px;border:1px solid var(--borda)">' : "") +
          '<div style="flex:1;min-width:150px"><a class="forte" target="_blank" rel="noopener" href="' + esc(P.urlVitrine(x.slug)) + '">' + esc(x.nome) + '</a><div class="peq mudo">' + esc([x.ramo, x.cidade].filter(Boolean).join(" · ")) + "</div></div>" + botoes + "</div>";
      }
      el.innerHTML = '<h2>🤝 Minha rede</h2><p class="mudo peq">Recomende até 6 parceiros que completam o seu serviço. Eles aparecem como <b>“Recomendamos”</b> na sua vitrine, e você pode divulgar as artes deles nos seus Stories e status. ' +
        "Indique quem você conhece e confia: é a sua reputação junto.</p>" +
        "<h3>Recomendo (" + ps.length + " de 6)</h3>" + (ps.length ? ps.map(function (x, n) {
          return mini(x, '<button class="peq zap" data-div="' + n + '">📤 Divulgar</button><button class="peq" data-tira="' + esc(x.slug) + '">Tirar</button>');
        }).join("") : '<p class="mudo peq">Ninguém ainda. Veja as sugestões abaixo ou procure pelo nome.</p>') +
        (me.length ? '<h3 style="margin-top:14px">Recomendam você (' + me.length + ")</h3>" + me.map(function (x) {
          return mini(x, x.ja_recomendo ? '<span class="selo bom">vocês se recomendam</span>' : '<button class="peq prim" data-rec="' + esc(x.slug) + '">🤝 Recomendar de volta</button>');
        }).join("") : "") +
        '<h3 style="margin-top:14px">✉️ Convide uma empresa parceira</h3><p class="mudo peq" style="margin:2px 0 6px">Conhece alguém de confiança que completa o seu serviço? Mande o convite: quando ela entrar, vocês se recomendam.</p>' +
        '<textarea id="rd-convite" rows="9"></textarea><div class="acoes"><a class="botao zap" id="rd-conv-zap" target="_blank" rel="noopener">💬 Convidar pelo WhatsApp</a><button id="rd-conv-copiar">📋 Copiar convite</button></div>' +
        '<h3 style="margin-top:14px">Procurar no Guia</h3><div class="linha"><input id="rd-busca" type="search" placeholder="Nome, ramo ou bairro (ex.: pintor, gesso, Palmeiras)" style="flex:1"><button class="peq" id="rd-ir">🔎 Procurar</button></div><div id="rd-res"></div>' +
        (sug.length ? '<h3 style="margin-top:14px">Sugestões em ' + esc(E.cidade || "sua cidade") + "</h3>" + sug.map(function (x) { return mini(x, '<button class="peq" data-rec="' + esc(x.slug) + '">➕ Recomendar</button>'); }).join("") : "") +
        '<p class="peq" style="margin-top:12px"><a target="_blank" rel="noopener" href="guia.html' + (E.cidade ? "?cidade=" + encodeURIComponent(E.cidade) : "") + '">🗺️ Abrir o Guia' + (E.cidade ? " de " + esc(E.cidade) : "") + "</a></p>";
      function ligar(raiz) {
        $$("[data-rec]", raiz).forEach(function (b) {
          b.onclick = function () { A.ocupado(b, true, "..."); q(sb.rpc("recomendar", { p_slug: b.dataset.rec, p_sim: true })).then(function () { A.avisar("🤝 Parceiro adicionado à sua vitrine", "ok"); verRede(el, c); }).catch(function (e) { A.ocupado(b, false); A.avisar(erroComunidade(e), "erro"); }); };
        });
      }
      ligar(el);
      $("#rd-convite", el).value = P.textoConvite(E);
      $("#rd-conv-zap", el).onclick = function () { this.href = "https://wa.me/?text=" + encodeURIComponent($("#rd-convite", el).value); };
      $("#rd-conv-copiar", el).onclick = function () { A.copiar($("#rd-convite", el).value, "Convite copiado"); };
      $$("[data-tira]", el).forEach(function (b) {
        b.onclick = function () { if (!window.confirm("Tirar este parceiro da sua vitrine?")) return; q(sb.rpc("recomendar", { p_slug: b.dataset.tira, p_sim: false })).then(function () { verRede(el, c); }).catch(function (e) { A.avisar(erroComunidade(e), "erro"); }); };
      });
      $$("[data-div]", el).forEach(function (b) { b.onclick = function () { divulgarParceiro(ps[Number(b.dataset.div)], b); }; });
      function procurar() {
        var t = $("#rd-busca", el).value.trim(); if (t.length < 2) return;
        P.rpc("guia", { p_cidade: null, p_ramo: null, p_busca: t }).then(function (ls) {
          ls = ls.filter(function (x) { return x.slug !== E.slug; }).slice(0, 20);
          $("#rd-res", el).innerHTML = ls.length ? ls.map(function (x) {
            var ja = ps.some(function (p) { return p.slug === x.slug; });
            return mini(x, ja ? '<span class="selo bom">já recomenda</span>' : '<button class="peq" data-rec="' + esc(x.slug) + '">➕ Recomendar</button>');
          }).join("") : '<p class="mudo peq">Ninguém encontrado com esse nome no Guia.</p>';
          ligar($("#rd-res", el));
        }).catch(function (e) { A.avisar(erroComunidade(e), "erro"); });
      }
      $("#rd-ir", el).onclick = procurar;
      $("#rd-busca", el).onkeydown = function (ev) { if (ev.key === "Enter") procurar(); };
    }).catch(function (e) { el.innerHTML = '<h2>🤝 Minha rede</h2><div class="aviso">' + esc(erroComunidade(e)) + "</div>"; });
  }
  // 📤 divulga o parceiro: a arte mais nova dele (se tiver) + texto com o link da vitrine
  function divulgarParceiro(x, b) {
    var link = P.urlVitrine(x.slug), ig = x.instagram ? " " + (String(x.instagram).charAt(0) === "@" ? x.instagram : "@" + x.instagram) : "";
    var txt = "🤝 Recomendo: " + x.nome + ig + (x.ramo ? " — " + x.ramo : "") + (x.cidade ? " em " + x.cidade : "") + "\n👉 " + link;
    var arte = x.artes && x.artes[0] ? P.urlPub("vitrine", x.artes[0].caminho) : "";
    A.copiar(txt, "Texto da recomendação copiado");
    if (!navigator.share) return;
    A.ocupado(b, true, "Abrindo...");
    var pr = arte && podeCompartilhar() ? fetch(arte).then(function (r) { return r.blob(); }).then(function (bl) {
      return navigator.share({ files: [new File([bl], "parceiro-" + x.slug + ".jpg", { type: bl.type || "image/jpeg" })], text: txt });
    }) : navigator.share({ title: x.nome, text: txt });
    pr.catch(function () { /* fechou o compartilhar: o texto já foi copiado */ }).then(function () { A.ocupado(b, false); });
  }


  // ---------- 📎 Arte pronta: escolhe imagens que já existem e vai direto para publicar ----------
  var PRONTA = { itens: [], txt: null, leg: "", editada: false };
  // texto de exemplo já preenchido (o cliente edita); o que ele escrever fica salvo neste aparelho
  function textoExemploPronta() {
    if (/porteir|port[aã]o|motor/i.test((E.nome || "") + " " + (E.ramo || "")))
      return "🔒 Porteiro eletrônico com câmera e portão com sensor anti-esmagamento.\n👀 Veja quem chama pelo monitor e abra o portão sem sair de onde está.\n🛡️ Segurança para pessoas, veículos e animais.\nInstalação completa, com garantia de serviço. Orçamento sem compromisso!";
    return "✨ Confira o nosso trabalho!\n✅ Qualidade, capricho e preço justo.\nPeça o seu orçamento sem compromisso!";
  }
  function chaveTxtPronta() { return "anuncia_pronta_txt_" + E.id; }
  // ---------- 🎠 carrossel: várias telas para postar de uma vez ----------
  var CARR = { tipo: "dicas", n: 5, telas: null, estilo: {} };
  // ---------- 🗓️ Gerar a semana: plano de posts dos próximos dias, pronto para baixar/postar ----------
  var SEM = { uteis: false };
  function verSemana(c) {
    var S = window.AN_SEMANA;
    if (!S) { c.innerHTML = '<div class="cartao"><p class="aviso">Não consegui carregar. Atualize a página.</p></div>'; return; }
    var itens = S.plano(E, new Date(), 7, SEM.uteis);
    c.innerHTML = '<div class="cartao"><h3>🗓️ Gerar a semana</h3><p class="mudo peq">Os próximos 7 dias já planejados: datas comemorativas e uma ideia para cada dia, com o texto do seu ramo e legenda pronta. <b>Os textos são sugestões do seu ramo: confira se valem para o seu negócio</b> (preços, serviços e novidades) e ajuste em ✏️ Editar. Sem foto, a arte sai só com texto; para pôr a foto do seu trabalho, use o ✏️ Editar.</p>' +
      '<label class="marca-linha" style="font-weight:400"><input type="checkbox" id="sm-uteis"' + (SEM.uteis ? " checked" : "") + '> Só dias úteis (segunda a sexta)</label>' +
      '<div class="acoes"><button class="prim" id="sm-todas">📤 Baixar a semana toda</button><button id="sm-copiar">📋 Copiar legendas da semana</button></div></div>' +
      '<div id="sm-lista" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px"></div>';
    var box = $("#sm-lista", c), cvs = [], legs = [];
    function desenhar(it, cv) { R.desenhar(cv, { modelo: it.modelo, formato: "post", campos: it.campos, fotos: [], empresa: E, logo: logoImg, codigo: codigoInd, estilo: arte.estilo }); }
    function legendaDe(it) { return R.legenda(it.modelo, it.campos, E, linksDaArte()); }
    function nomeArq(it) { return "anuncia-ai-" + it.data.toISOString().slice(0, 10) + "-" + it.modelo + ".jpg"; }
    function arquivo(i) { return new Promise(function (ok) { desenhar(itens[i], cvs[i]); cvs[i].toBlob(function (b) { ok(new File([b], nomeArq(itens[i]), { type: "image/jpeg" })); }, "image/jpeg", 0.92); }); }
    R.garantirQr().catch(function () {}).then(function () {
      itens.forEach(function (it, i) {
        var card = document.createElement("div"); card.className = "cartao";
        card.innerHTML = '<div class="linha" style="justify-content:space-between"><b>' + esc(it.dia) + " " + it.data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + '</b><span class="peq mudo">' + esc(R.MODELOS[it.modelo].nome) + '</span></div><div class="peq mudo" style="margin:2px 0 6px">' + esc(it.motivo) + '</div><canvas style="width:100%;height:auto;border-radius:10px;box-shadow:var(--sombra);background:#ddd"></canvas>' +
          '<details style="margin-top:6px"><summary class="peq">Legenda pronta</summary><textarea rows="7" data-sm-leg></textarea></details>' +
          '<div class="acoes"><button class="peq prim" data-sm-baixar>📤 Postar / baixar</button><button class="peq" data-sm-edit>✏️ Editar</button></div>';
        box.appendChild(card); var cv = $("canvas", card); cvs.push(cv); desenhar(it, cv); legs.push($("[data-sm-leg]", card)); legs[i].value = legendaDe(it);
        $("[data-sm-baixar]", card).onclick = function () { var b = this; A.ocupado(b, true, "Preparando..."); arquivo(i).then(function (f) { A.ocupado(b, false); registrarUso(true); return entregarArquivo(f, legs[i].value, "Imagem baixada e legenda copiada."); }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); }); };
        $("[data-sm-edit]", card).onclick = function () {
          carregarRasc(); var r = arte.por[it.modelo];
          if (r && r.campos && Object.keys(r.campos).length && !window.confirm("Isto troca o texto atual do modelo " + R.MODELOS[it.modelo].nome + " em Criar arte por o desta sugestão. Continuar?")) return;
          guardarAtual(); arte.por[it.modelo] = { campos: Object.assign({}, it.campos), fotos: [], fotosURL: [], legenda: "", legendaEditada: false }; abrirModelo(it.modelo); arte.formato = "post"; salvarRasc(); location.hash = "#criar";
        };
      });
    });
    $("#sm-uteis", c).onchange = function () { SEM.uteis = this.checked; verSemana(c); };
    $("#sm-copiar", c).onclick = function () { A.copiar(itens.map(function (it, i) { return "=== " + it.dia + " " + it.data.toLocaleDateString("pt-BR") + " · " + R.MODELOS[it.modelo].nome + " ===\n" + (legs[i] ? legs[i].value : legendaDe(it)); }).join("\n\n"), "Legendas da semana copiadas."); };
    $("#sm-todas", c).onclick = function () {
      var b = this; A.ocupado(b, true, "Preparando as imagens...");
      Promise.all(itens.map(function (it, i) { return arquivo(i); })).then(function (fs) {
        A.ocupado(b, false); registrarUso(true); var leg = itens.map(function (it, i) { return it.dia + ": " + (legs[i] ? legs[i].value : "").split("\n")[0]; }).join("\n");
        if (navigator.canShare && navigator.canShare({ files: fs })) return navigator.share({ files: fs, text: leg }).catch(function (e) { if (e && e.name === "AbortError") return; fs.forEach(function (f, k) { setTimeout(function () { A.baixar(f, f.name); }, k * 400); }); });
        fs.forEach(function (f, k) { setTimeout(function () { A.baixar(f, f.name); }, k * 400); }); A.avisar("Imagens baixadas, uma por dia. Use 📋 Copiar legendas da semana para as legendas.", "ok");
      }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
    };
  }

  function verCarrossel(c) {
    var C = window.AN_CARR;
    if (!C) { c.innerHTML = '<div class="cartao"><p class="aviso">Não consegui carregar o carrossel. Atualize a página.</p></div>'; return; }
    function novo() { CARR.telas = C.roteiro(CARR.tipo, E, CARR.n); }
    if (!CARR.telas) novo();
    var tipos = Object.keys(C.ROTEIROS).map(function (k) { return '<option value="' + k + '"' + (k === CARR.tipo ? " selected" : "") + ">" + C.ROTEIROS[k].nome + "</option>"; }).join("");
    var ns = [3, 4, 5, 6, 7].map(function (n) { return '<option value="' + n + '"' + (n === CARR.n ? " selected" : "") + ">" + n + " telas</option>"; }).join("");
    c.innerHTML = '<div class="cartao"><h3>🎠 Carrossel</h3><p class="mudo peq">Várias telas para o cliente <b>arrastar e salvar</b>: capa, conteúdo e chamada final com o seu WhatsApp. Escolha o assunto, ajuste os textos e baixe todas de uma vez.</p>' +
      '<div class="linha" style="gap:10px;flex-wrap:wrap"><div><label for="cr-tipo">Assunto</label><select id="cr-tipo">' + tipos + '</select></div><div><label for="cr-n">Quantas telas</label><select id="cr-n">' + ns + '</select></div></div>' +
      '<div class="acoes"><button class="peq" id="cr-novo">↻ Refazer os textos deste assunto</button></div>' +
      '<div id="cr-campos"></div></div>' +
      '<div class="cartao"><h3>Prévia</h3><div id="cr-prev" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px"></div>' +
      '<div class="acoes"><button class="prim" id="cr-todas">📤 Compartilhar / baixar todas</button><button id="cr-zip">⬇ Baixar uma por uma</button></div>' +
      '<label for="cr-leg">Legenda (com palavras de busca; edite à vontade)</label><textarea id="cr-leg" rows="9"></textarea><div class="acoes"><button id="cr-copiar">📋 Copiar legenda</button></div>' +
      '<p class="mudo peq">Dica: a 1ª tela decide se a pessoa continua. Capriche no título da capa.</p></div>';
    function campos() {
      $("#cr-campos", c).innerHTML = CARR.telas.map(function (t, i) {
        var rot = t.tipo === "capa" ? "Capa" : t.tipo === "cta" ? "Chamada final" : "Tela " + i;
        return '<div style="margin-top:10px"><b class="peq">' + rot + '</b><input type="text" data-cr-t="' + i + '" maxlength="90" value="' + A.esc(t.t) + '" placeholder="Título"><textarea data-cr-x="' + i + '" rows="2" maxlength="240" placeholder="Texto">' + A.esc(t.x) + "</textarea></div>";
      }).join("");
      $$("[data-cr-t]", c).forEach(function (el) { el.oninput = function () { CARR.telas[+el.dataset.crT].t = el.value; prever(); }; });
      $$("[data-cr-x]", c).forEach(function (el) { el.oninput = function () { CARR.telas[+el.dataset.crX].x = el.value; prever(); }; });
    }
    var tmr = null;
    function prever() {
      clearTimeout(tmr); tmr = setTimeout(function () {
        var box = $("#cr-prev", c); if (!box) return; box.innerHTML = "";
        CARR.telas.forEach(function (t, i) { var cv = document.createElement("canvas"); cv.style.cssText = "width:100%;height:auto;border-radius:10px;box-shadow:var(--sombra);background:#ddd"; C.desenhar(cv, t, i, CARR.telas.length, E, logoImg, arte.estilo); box.appendChild(cv); });
        if (!CARR.legEdit) $("#cr-leg", c).value = C.legenda(CARR.tipo, CARR.telas[0], E);
      }, 120);
    }
    function blobs() {
      return Promise.all(CARR.telas.map(function (t, i) {
        return new Promise(function (ok) { var cv = document.createElement("canvas"); C.desenhar(cv, t, i, CARR.telas.length, E, logoImg, arte.estilo); cv.toBlob(function (b) { ok(new File([b], "carrossel-" + (i + 1) + "-de-" + CARR.telas.length + ".jpg", { type: "image/jpeg" })); }, "image/jpeg", 0.92); });
      }));
    }
    $("#cr-tipo", c).onchange = function () { CARR.tipo = this.value; CARR.legEdit = false; novo(); campos(); prever(); };
    $("#cr-n", c).onchange = function () { CARR.n = +this.value; novo(); campos(); prever(); };
    $("#cr-novo", c).onclick = function () { CARR.legEdit = false; novo(); campos(); prever(); };
    $("#cr-leg", c).oninput = function () { CARR.legEdit = true; };
    $("#cr-copiar", c).onclick = function () { A.copiar($("#cr-leg", c).value, "Legenda copiada."); };
    $("#cr-todas", c).onclick = function () {
      var b = this; A.ocupado(b, true, "Preparando as telas...");
      blobs().then(function (fs) {
        A.ocupado(b, false); var leg = $("#cr-leg", c).value; registrarUso(true);
        if (navigator.canShare && navigator.canShare({ files: fs })) return A.copiar(leg, "Legenda copiada.").catch(function () {}).then(function () { return navigator.share({ files: fs, text: leg }).catch(function (e) { if (e && e.name === "AbortError") return; throw e; }); });
        fs.forEach(function (f, i) { setTimeout(function () { A.baixar(f, f.name); }, i * 400); }); A.copiar(leg, "Telas baixadas e legenda copiada. No Instagram, escolha todas na ordem 1, 2, 3…");
      }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
    };
    $("#cr-zip", c).onclick = function () { blobs().then(function (fs) { registrarUso(true); fs.forEach(function (f, i) { setTimeout(function () { A.baixar(f, f.name); }, i * 400); }); A.copiar($("#cr-leg", c).value, "Telas baixadas e legenda copiada."); }); };
    campos(); prever();
  }

  function verPronta(c) {
    if (codigoInd === null) q(sb.rpc("meu_codigo_indicacao")).then(function (cod) { codigoInd = cod || ""; redesenharProntas(); }).catch(function () { codigoInd = ""; });
    c.innerHTML = '<div class="cartao"><h3>📎 Arte pronta</h3><p class="mudo peq">Escolha as imagens que você já fez (do celular ou do computador). Elas vão direto para a publicação, <b>sem mudar o desenho</b>: só entra uma faixa fina “Feito com Anuncia Aí”, com QR code, embaixo.</p>' +
      '<label class="botao prim" style="cursor:pointer">📎 Escolher imagens<input type="file" id="pr-arq" accept="image/*" multiple class="oculto"></label>' +
      '<label for="pr-txt" style="margin-top:12px">Texto do post (opcional)</label><textarea id="pr-txt" rows="3" maxlength="600" placeholder="Ex.: Porteiro eletrônico com câmera e portão com sensor anti-esmagamento. Orçamento sem compromisso!"></textarea>' +
      '<label for="pr-leg">Legenda final (contatos, links e hashtags entram sozinhos)</label><textarea id="pr-leg" rows="8"></textarea>' +
      '<div class="acoes"><button id="pr-copiar">📋 Copiar legenda</button><button class="texto peq" id="pr-regera">↻ Gerar a legenda de novo</button></div>' + htmlRedesLeg("pr-redes") + '</div>' +
      '<div id="pr-lista" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;margin-top:12px"></div>';
    if (PRONTA.txt === null) { try { PRONTA.txt = localStorage.getItem(chaveTxtPronta()); } catch (e) { PRONTA.txt = null; } if (PRONTA.txt === null) PRONTA.txt = textoExemploPronta(); }
    $("#pr-txt", c).value = PRONTA.txt;
    var atualizaLeg = function (forca) {
      if (PRONTA.editada && !forca) return;
      if (forca) PRONTA.editada = false;
      $("#pr-leg", c).value = PRONTA.leg = R.legendaPronta($("#pr-txt", c).value, E, linksDaArte());
    };
    if (PRONTA.editada) $("#pr-leg", c).value = PRONTA.leg; else atualizaLeg(true);
    $("#pr-txt", c).oninput = function () { PRONTA.txt = this.value; try { localStorage.setItem(chaveTxtPronta(), this.value); } catch (e) { /* sem armazenamento */ } atualizaLeg(false); };
    $("#pr-leg", c).oninput = function () { PRONTA.editada = true; PRONTA.leg = this.value; };
    $("#pr-regera", c).onclick = function () { atualizaLeg(true); };
    $("#pr-copiar", c).onclick = function () { A.copiar($("#pr-leg", c).value, "Legenda copiada."); };
    ligaRedesLeg(c, "pr-redes", function () { return $("#pr-leg", c).value; });
    $("#pr-arq", c).onchange = function () {
      var fs = Array.prototype.slice.call(this.files || [], 0, 10); this.value = "";
      var feitos = 0;
      fs.forEach(function (f) {
        var im = new Image(), u = URL.createObjectURL(f);
        im.onload = function () { URL.revokeObjectURL(u); PRONTA.itens.push({ id: Date.now() + Math.random(), nome: f.name, img: im, jaTem: /^(anuncia-ai-|arte-pronta-)/i.test(f.name) }); if (++feitos === fs.length) montarProntas(c); };
        im.onerror = function () { URL.revokeObjectURL(u); A.avisar("Não consegui abrir “" + f.name + "”. Use imagens JPG, PNG ou WEBP.", "erro"); if (++feitos === fs.length) montarProntas(c); };
        im.src = u;
      });
    };
    montarProntas(c);
  }
  function redesenharProntas() {
    var cvs = $$("canvas.pr-cv"); if (!cvs.length) return;
    cvs.forEach(function (cv) { var it = PRONTA.itens.filter(function (x) { return String(x.id) === cv.dataset.id; })[0]; if (it) R.desenharPronta(cv, it.img, codigoInd, it.jaTem, R.semFaixa(E)); });
  }
  function montarProntas(c) {
    var lista = $("#pr-lista", c); if (!lista) return;
    if (!PRONTA.itens.length) { lista.innerHTML = '<div class="aviso peq" style="grid-column:1/-1">Nenhuma imagem escolhida ainda.</div>'; return; }
    lista.innerHTML = PRONTA.itens.map(function (it) {
      return '<div class="cartao" style="padding:10px" data-card="' + it.id + '"><canvas class="pr-cv" data-id="' + it.id + '" style="width:100%;height:auto;border-radius:10px;display:block" aria-label="Prévia"></canvas>' +
        '<div class="acoes" style="margin-top:8px">' + (podeCompartilhar() ? '<button class="prim" data-pr="postar">📤 Postar</button>' : "") +
        '<button data-pr="baixar"' + (podeCompartilhar() ? "" : ' class="prim"') + '>⬇ Baixar</button>' +
        '<button data-pr="tg" class="oculto">📢 Publicar no Telegram</button><button data-pr="agd" class="oculto">🗓 Agendar no Telegram</button><button data-pr="bib" class="oculto">📚 Guardar na biblioteca</button>' +
        '<button class="perigo peq" data-pr="rm" aria-label="Tirar esta imagem">✕ Tirar</button></div>' + (it.jaTem ? '<p class="mudo peq" style="margin:6px 0 0">✔ Esta imagem já tem a faixa “Feito com Anuncia Aí”: não repeti.</p>' : "") + '<div data-pr-box class="oculto"></div></div>';
    }).join("");
    R.garantirQr().catch(function () {}).then(redesenharProntas);
    redesenharProntas();
    var blobPronta = function (it) {
      return R.garantirQr().catch(function () {}).then(function () {
        var cv = lista.querySelector('canvas[data-id="' + it.id + '"]'); R.desenharPronta(cv, it.img, codigoInd, it.jaTem, R.semFaixa(E));
        return new Promise(function (ok) { cv.toBlob(ok, "image/jpeg", 0.92); });
      });
    };
    var itemDe = function (el) { var card = el.closest("[data-card]"); return PRONTA.itens.filter(function (x) { return String(x.id) === card.dataset.card; })[0]; };
    var legenda = function () { return $("#pr-leg", c).value; };
    $$("[data-pr]", lista).forEach(function (b) {
      var it = itemDe(b), acao = b.dataset.pr;
      if (acao === "rm") b.onclick = function () { PRONTA.itens = PRONTA.itens.filter(function (x) { return x !== it; }); montarProntas(c); };
      if (acao === "baixar") b.onclick = function () { blobPronta(it).then(function (bl) { A.baixar(bl, "arte-pronta-" + Date.now() + ".jpg"); A.copiar(legenda(), "Imagem baixada e legenda copiada."); }); };
      if (acao === "postar") b.onclick = function () {
        var t = legenda();
        A.copiar(t, "Legenda copiada").then(function () { return blobPronta(it); }).then(function (bl) {
          return navigator.share({ files: [new File([bl], "arte-pronta-" + Date.now() + ".jpg", { type: "image/jpeg" })], text: t });
        }).catch(function (e) { if (e && e.name !== "AbortError") A.avisar("Não foi possível abrir o compartilhamento. Use ⬇ Baixar.", "erro"); });
      };
    });
    statusTelegram().then(function (st) {
      if (!st.configurado) return;
      $$("[data-pr=tg],[data-pr=agd],[data-pr=bib]", lista).forEach(function (b) {
        b.classList.remove("oculto");
        var it = itemDe(b), card = b.closest("[data-card]"), box = card.querySelector("[data-pr-box]");
        if (b.dataset.pr === "tg") {
          b.textContent = "📢 Publicar no Telegram";
          b.onclick = function () {
            if (!window.confirm("Publicar esta imagem e a legenda no Telegram " + st.canal + "?")) return;
            A.ocupado(b, true, "Publicando...");
            blobPronta(it).then(function (bl) { return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.readAsDataURL(bl); }); })
              .then(function (url) { return A.funcao(sb, "telegram", { acao: "publicar", foto: url, legenda: legenda() }); })
              .then(function (r) { if (!r || r.ok !== true) throw new Error(ERRO_FUNCAO_TG); A.ocupado(b, false); A.avisar("Publicado no Telegram ✅", "ok"); })
              .catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
          };
        } else if (b.dataset.pr === "bib") {
          b.onclick = function () {
            var tit = /^(anuncia-ai-|arte-pronta-)/i.test(it.nome) ? "" : String(it.nome || "").replace(/\.[a-z0-9]+$/i, "").slice(0, 80);
            caixaSalvarBib(box, function () { return blobPronta(it); }, legenda(), tit);
          };
        } else {
          b.onclick = function () {
            var d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0);
            box.classList.remove("oculto");
            box.innerHTML = '<div class="aviso peq"><label>Publicar em ' + esc(st.canal) + ' no dia e hora:</label><input type="datetime-local" data-quando value="' + dataLocal(d) + '">' +
              '<div class="acoes"><button class="prim" data-ok>✅ Agendar</button><button data-x>Cancelar</button></div></div>';
            box.querySelector("[data-x]").onclick = function () { box.classList.add("oculto"); };
            box.querySelector("[data-ok]").onclick = function () {
              var ok = this, quando = new Date(box.querySelector("[data-quando]").value);
              if (isNaN(quando) || quando.getTime() < Date.now() + 5 * 60000) { A.avisar("Escolha um horário daqui a pelo menos 5 minutos.", "erro"); return; }
              A.ocupado(ok, true, "Agendando...");
              var cam = E.id + "/" + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2)) + ".jpg", enviou = false;
              blobPronta(it).then(function (bl) { return q(sb.storage.from("agendadas").upload(cam, bl, { contentType: "image/jpeg", upsert: false })); })
                .then(function () { enviou = true; return q(sb.from("telegram_agenda").insert({ empresa_id: E.id, publicar_em: quando.toISOString(), legenda: legenda(), imagem: cam })); })
                .then(function () { A.ocupado(ok, false); box.classList.add("oculto"); A.avisar("🗓 Agendado para " + quando.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }), "ok"); })
                .catch(function (e) { if (enviou) sb.storage.from("agendadas").remove([cam]).catch(function () {}); A.ocupado(ok, false); A.avisar(erroAgenda(e), "erro"); });
            };
          };
        }
      });
    });
  }

  // ---------- 📚 Biblioteca de artes + rotina diária no Telegram ----------
  var CATS_PADRAO = ["Pintura", "Porteiro eletrônico", "Câmeras", "Elétrica"];
  var BIB = { artes: [], rotina: null };
  function normCat(c) { return String(c || "").trim().toLowerCase(); }
  function erroBib(e) {
    var m = A.msgErro(e);
    if (/does not exist|schema cache|bucket not found|Could not find/i.test(m)) return "A biblioteca ainda não foi ativada no servidor (falta rodar o supabase/biblioteca-telegram.sql). Detalhe: " + m;
    if (/row-level security/i.test(m)) return "O servidor recusou (permissão). Confira se o supabase/biblioteca-telegram.sql foi rodado por inteiro. Detalhe: " + m;
    return "Não foi possível concluir. Detalhe: " + m;
  }
  function carregarBib() {
    return Promise.all([
      q(sb.from("telegram_biblioteca").select("id,categoria,titulo,legenda,imagem,ativa,ultima_publicacao,vezes,criado_em").eq("empresa_id", E.id).order("criado_em", { ascending: true })),
      q(sb.from("telegram_rotina").select("*").eq("empresa_id", E.id))
    ]).then(function (r) { BIB.artes = r[0] || []; BIB.rotina = (r[1] && r[1][0]) || null; return BIB; });
  }
  // mesma regra do servidor (supabase/functions/telegram-agenda): categoria da vez; dentro dela, a arte há mais tempo sem sair
  function escolherArteBib(artes, cats, proxima) {
    var ativas = artes.filter(function (a) { return a.ativa !== false; });
    var antiga = function (l) {
      return l.slice().sort(function (a, b) {
        var pa = a.ultima_publicacao ? new Date(a.ultima_publicacao).getTime() : -Infinity, pb = b.ultima_publicacao ? new Date(b.ultima_publicacao).getTime() : -Infinity;
        if (pa !== pb) return pa < pb ? -1 : 1;
        var ca = new Date(a.criado_em || 0).getTime(), cb = new Date(b.criado_em || 0).getTime();
        return ca !== cb ? ca - cb : String(a.id).localeCompare(String(b.id));
      })[0];
    };
    var n = cats.length;
    if (!n) { var x = antiga(ativas); return x ? { arte: x, proxima: 0 } : null; }
    var ini = ((proxima || 0) % n + n) % n;
    for (var i = 0; i < n; i++) {
      var k = (ini + i) % n, cat = normCat(cats[k]), a = antiga(ativas.filter(function (z) { return normCat(z.categoria) === cat; }));
      if (a) return { arte: a, proxima: (k + 1) % n };
    }
    return null;
  }
  // hora e dia no horário de Brasília (o mesmo que o servidor usa)
  function diaHoraBR(ms) {
    var p = {}; new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    return { dia: p.year + "-" + p.month + "-" + p.day, hora: parseInt(p.hour, 10) % 24 };
  }
  var JANELA_ROTINA_H = 6;   // igual à função telegram-agenda
  // aviso quando a rotina diária não está publicando; devolve html (ou "")
  function avisoRotina(rot, agora) {
    if (!rot || !rot.ativa) return "";
    var n = diaHoraBR(agora), msgs = [], s = rot.ultimo_status || "";
    var hh = (rot.hora < 10 ? "0" : "") + rot.hora + ":00";
    if (s && s !== "ok") msgs.push((/^(A foto saiu|Saiu no canal)/.test(s) ? "A última publicação saiu incompleta: " : "A última tentativa não deu certo: ") + esc(s));
    if (rot.ultimo_dia !== n.dia && n.hora >= rot.hora + 1) {
      msgs.push(n.hora >= rot.hora + JANELA_ROTINA_H
        ? "<b>Hoje não saiu publicação</b> (horário: " + hh + ", Brasília). Se você ligou a rotina depois desse horário, ela começa amanhã. Se não, o agendamento do servidor pode estar parado: confira o cron e avise o suporte."
        : "Hoje ainda não saiu publicação (horário: " + hh + ", Brasília). O servidor tenta a cada 10 minutos; se continuar assim, confira o cron.");
    }
    if (rot.ultimo_dia) {
      var dias = Math.round((Date.parse(n.dia + "T00:00:00Z") - Date.parse(rot.ultimo_dia + "T00:00:00Z")) / 864e5);
      if (dias >= 2) msgs.push("A rotina não roda há <b>" + dias + " dias</b> (última vez em " + esc(rot.ultimo_dia.split("-").reverse().join("/")) + ").");
    }
    return msgs.length ? '<div class="aviso erro" role="alert"><b>⚠ Atenção com a publicação diária</b><ul style="margin:6px 0 0 18px;padding:0">' + msgs.map(function (m) { return "<li>" + m + "</li>"; }).join("") + "</ul></div>" : "";
  }
  // simula os próximos dias (sem gravar nada)
  function proximasBib(artes, rotina, dias) {
    var cats = rotina.categorias || [], sim = artes.map(function (a) { return Object.assign({}, a); }), prox = rotina.proxima || 0, out = [];
    var d = new Date(); d.setHours(rotina.hora, 0, 0, 0);
    var hoje = dataLocal(new Date()).slice(0, 10);
    if (d.getTime() <= Date.now() || rotina.ultimo_dia === hoje) d.setDate(d.getDate() + 1);
    for (var i = 0; i < dias; i++) {
      var r = escolherArteBib(sim, cats, prox); if (!r) break;
      out.push({ quando: new Date(d.getTime()), arte: r.arte }); prox = r.proxima;
      r.arte.ultima_publicacao = d.toISOString(); d.setDate(d.getDate() + 1);
    }
    return out;
  }
  function quandoCurto(t) { return new Date(t).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }); }

  // formulário "guardar na biblioteca" usado em Arte pronta e Criar arte
  function caixaSalvarBib(box, obterBlob, legenda, titulo) {
    var ult = ""; try { ult = localStorage.getItem("anuncia_bib_cat_" + E.id) || ""; } catch (e) { ult = ""; }
    var cats = CATS_PADRAO.slice();
    BIB.artes.forEach(function (a) { if (!cats.some(function (c) { return normCat(c) === normCat(a.categoria); })) cats.push(a.categoria); });
    box.classList.remove("oculto");
    box.innerHTML = '<div class="aviso peq"><label>Categoria</label><input data-b-cat maxlength="40" list="bib-cats" autocomplete="off" placeholder="Ex.: Pintura" value="' + esc(ult) + '">' +
      '<datalist id="bib-cats">' + cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join("") + "</datalist>" +
      '<label>Título (só para você se achar)</label><input data-b-tit maxlength="80" value="' + esc(titulo || "") + '">' +
      '<label>Legenda que sai junto com a arte</label><textarea data-b-leg rows="6" maxlength="4096"></textarea>' +
      '<p class="mudo peq" style="margin:6px 0">A arte e a legenda ficam guardadas no servidor e entram na publicação automática diária (aba 📚 Biblioteca).</p>' +
      '<div class="acoes"><button class="prim" data-b-ok>📚 Guardar</button><button data-b-x>Cancelar</button></div></div>';
    box.querySelector("[data-b-leg]").value = legenda || "";
    box.querySelector("[data-b-x]").onclick = function () { box.classList.add("oculto"); };
    box.querySelector("[data-b-ok]").onclick = function () {
      var ok = this, cat = box.querySelector("[data-b-cat]").value.trim();
      if (!cat) { A.avisar("Escolha ou escreva a categoria (ex.: Pintura).", "erro"); return; }
      A.ocupado(ok, true, "Guardando...");
      var cam = E.id + "/" + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2)) + ".jpg", enviou = false;
      obterBlob().then(function (bl) { return q(sb.storage.from("biblioteca").upload(cam, bl, { contentType: "image/jpeg", upsert: false })); })
        .then(function () { enviou = true; return q(sb.from("telegram_biblioteca").insert({ empresa_id: E.id, categoria: cat, titulo: box.querySelector("[data-b-tit]").value.trim(), legenda: box.querySelector("[data-b-leg]").value, imagem: cam })); })
        .then(function () {
          try { localStorage.setItem("anuncia_bib_cat_" + E.id, cat); } catch (e) { /* sem armazenamento */ }
          BIB.artes.push({ categoria: cat });
          A.ocupado(ok, false); box.classList.add("oculto"); A.avisar("📚 Guardada na biblioteca (" + cat + ").", "ok");
        }).catch(function (e) { if (enviou) sb.storage.from("biblioteca").remove([cam]).catch(function () {}); A.ocupado(ok, false); A.avisar(erroBib(e), "erro"); });
    };
  }

  function verBiblioteca(c) {
    c.innerHTML = '<div class="cartao"><h2>📚 Biblioteca de artes</h2><p class="mudo peq">Carregando...</p></div>';
    BIB.rascunho = null;
    Promise.all([carregarBib(), statusTelegram()]).then(function (r) { montarBiblioteca(c, r[1]); if (window.AN_DIVULGACAO) { var dv = document.createElement("div"); dv.id = "bb-divulgacao"; c.appendChild(dv); window.AN_DIVULGACAO.ver(dv); } })
      .catch(function (e) { c.innerHTML = '<div class="cartao"><h2>📚 Biblioteca de artes</h2><div class="aviso erro peq">' + esc(erroBib(e)) + "</div></div>"; });
  }
  function montarBiblioteca(c, st) {
    var rot = BIB.rotina || { ativa: false, hora: 9, categorias: [], proxima: 0 }, rascunho = BIB.rascunho; // rascunho: o que a pessoa já mexeu e ainda não salvou
    if (rascunho) rot = Object.assign({}, rot, { ativa: rascunho.ativa, hora: rascunho.hora, frase_ativa: rascunho.frase_ativa, frase_tema: rascunho.frase_tema, canais_extra: rascunho.canais_extra, divulga_ativa: rascunho.divulga_ativa, divulga_hora: rascunho.divulga_hora, artes_6x: rascunho.artes_6x });
    // categorias: as da rotina (na ordem escolhida) e depois as demais que existem na biblioteca
    var ordem = rascunho ? rascunho.ordem.slice() : (rot.categorias || []).slice(), marcadas = {};
    if (rascunho) ordem.forEach(function (x) { marcadas[normCat(x)] = !!rascunho.marc[normCat(x)]; }); else ordem.forEach(function (x) { marcadas[normCat(x)] = true; });
    BIB.artes.forEach(function (a) { if (!ordem.some(function (x) { return normCat(x) === normCat(a.categoria); })) { ordem.push(a.categoria); if (!BIB.rotina && !rascunho) marcadas[normCat(a.categoria)] = true; } });
    ordem = ordem.filter(function (x) { return BIB.artes.some(function (a) { return normCat(a.categoria) === normCat(x); }) || (rot.categorias || []).some(function (y) { return normCat(y) === normCat(x); }); });
    var horas = ""; for (var h = 0; h < 24; h++) horas += '<option value="' + h + '"' + (h === rot.hora ? " selected" : "") + ">" + (h < 10 ? "0" : "") + h + ":00</option>";
    var hd = rot.divulga_hora == null ? 12 : rot.divulga_hora, horasDiv = ""; for (var h2 = 0; h2 < 24; h2++) horasDiv += '<option value="' + h2 + '"' + (h2 === hd ? " selected" : "") + ">" + (h2 < 10 ? "0" : "") + h2 + ":00</option>";
    var cont = function (cat) { return BIB.artes.filter(function (a) { return normCat(a.categoria) === normCat(cat) && a.ativa; }).length; };
    var html = '<div class="cartao"><h2>📚 Biblioteca de artes</h2>' + avisoRotina(BIB.rotina, Date.now()) +
      '<p class="mudo peq">Guarde aqui as suas artes (pintura, porteiro eletrônico, câmeras, elétrica...). Todo dia, no horário escolhido, o servidor publica <b>uma</b> no seu Telegram, alternando as categorias e usando, em cada uma, a arte que está há mais tempo sem sair. Funciona com o app e o computador fechados.</p>' +
      (st.configurado ? "" : '<div class="aviso erro peq">O Telegram ainda não está ligado. Ligue em <a href="#marca">Minha marca</a> para a publicação automática funcionar.</div>') +
      '<div class="aviso peq' + (rot.ativa ? " ok" : "") + '"><label style="display:flex;gap:8px;align-items:center;font-weight:800"><input type="checkbox" id="bb-ativa" style="width:auto"' + (rot.ativa ? " checked" : "") + '> Publicar uma arte por dia automaticamente</label>' +
      '<label for="bb-hora">Horário (Brasília)</label><select id="bb-hora">' + horas + "</select>" +
      '<label style="display:flex;gap:8px;align-items:center;font-weight:800;margin-top:12px"><input type="checkbox" id="bb-frase" style="width:auto"' + (rot.frase_ativa ? " checked" : "") + '> 💬 Mandar também a frase do dia (texto)</label>' +
      '<p class="mudo peq" style="margin:2px 0 6px">Sai todos os dias no mesmo horário, uns 30 segundos antes da arte. A frase muda sozinha a cada dia.</p>' +
      '<label for="bb-frase-tema">Tema da frase</label><select id="bb-frase-tema">' + Object.keys(R.TEMAS_FRASE).map(function (k) { return '<option value="' + k + '"' + (k === (rot.frase_tema || "ramo") ? " selected" : "") + ">" + esc(R.TEMAS_FRASE[k]) + "</option>"; }).join("") + "</select>" +
      '<label style="display:flex;gap:8px;align-items:center;font-weight:800;margin-top:12px"><input type="checkbox" id="bb-6x" style="width:auto"' + (rot.artes_6x ? " checked" : "") + '> 🔁 Postar 6 artes por dia (intercalado com a divulgação)</label>' +
      '<p class="mudo peq" style="margin:2px 0 6px">Em vez de 1 arte por dia, saem <b>2 de manhã (9h e 11h), 2 à tarde (14h e 17h) e 2 à noite (20h e 22h)</b>, sempre 1 hora depois de cada divulgação do Anuncia Aí no grupo. Vão ao canal e ao grupo. Com poucas artes guardadas elas se repetem; o ideal é ter 12 ou mais. Precisa do SQL <b>artes-seis-por-dia.sql</b>.</p>' +
      '<label for="bb-extra" style="margin-top:12px">📣 Enviar também para o grupo (opcional)</label><input id="bb-extra" maxlength="100" placeholder="@anunciaai_bh" value="' + esc((rot.canais_extra || []).join(", ")) + '">' +
      '<p class="mudo peq" style="margin:2px 0 6px">A frase e a arte do dia vão também para este grupo (até 3, separados por vírgula). <b>O robô do Telegram precisa estar dentro do grupo.</b></p>' +
      '<label style="display:flex;gap:8px;align-items:center;font-weight:800;margin-top:12px"><input type="checkbox" id="bb-div" style="width:auto"' + (rot.divulga_ativa ? " checked" : "") + '> 📢 Divulgar o Anuncia Aí no grupo todo dia</label>' +
      '<p class="mudo peq" style="margin:2px 0 6px">Manda ao <b>grupo</b> (nunca ao canal) o carrossel ou uma imagem do app, com um texto que muda e os links para testar. Usa o grupo do campo acima.</p>' +
      '<p class="mudo peq" style="margin:2px 0 6px">🕒 Sai <b>6 vezes por dia</b> (Brasília): manhã 8h e 10h · tarde 13h e 16h · noite 19h e 21h. Nas 8h, 13h e 19h vai o carrossel; nas outras, uma imagem.</p><select id="bb-div-hora" style="display:none">' + horasDiv + "</select>" +
      '<label>Categorias da rotina (a ordem é a da rotação)</label><div id="bb-cats">' +
      (ordem.length ? ordem.map(function (cat, i) {
        return '<div class="linha" style="gap:6px;margin:4px 0"><label style="display:flex;gap:8px;align-items:center;flex:1;margin:0"><input type="checkbox" data-bc="' + i + '" style="width:auto"' + (marcadas[normCat(cat)] ? " checked" : "") + "> " + esc(cat) + ' <span class="mudo peq">(' + cont(cat) + " ativa(s))</span></label>" +
          '<button class="texto" data-sobe="' + i + '" aria-label="Subir">▲</button><button class="texto" data-desce="' + i + '" aria-label="Descer">▼</button></div>';
      }).join("") : '<p class="mudo peq" style="margin:4px 0">Guarde a primeira arte para escolher as categorias.</p>') + "</div>" +
      '<div class="acoes"><button class="prim" id="bb-salvar">💾 Salvar rotina</button></div><div id="bb-prox"></div>' +
      (rot.frase_ativa && rot.frase_status ? '<p class="peq" style="margin:8px 0 0">' + (rot.frase_status === "ok" ? "💬 Última frase: “" + esc(rot.frase_ultima || "") + "” em " + esc(quandoCurto(rot.frase_ultimo_em)) : "⚠ Frase: " + esc(rot.frase_status)) + "</p>" : "") +
      (rot.divulga_ativa && rot.divulga_status ? '<p class="peq" style="margin:8px 0 0">' + (rot.divulga_status === "ok" ? "📢 Última divulgação no grupo: " + esc(quandoCurto(rot.divulga_ultimo_em)) : "⚠ Divulgação: " + esc(rot.divulga_status)) + "</p>" : "") +
      (rot.ultimo_status ? '<p class="peq" style="margin:8px 0 0">' + (rot.ultimo_status === "ok" ? "✅ Última publicação: <b>" + esc(rot.ultima_arte || "") + "</b> em " + esc(quandoCurto(rot.ultimo_em)) : "⚠ " + esc(rot.ultimo_status) + " (" + esc(quandoCurto(rot.ultimo_em)) + ")") + "</p>" : "") + "</div></div>";
    html += '<div class="cartao"><h3>Artes guardadas (' + BIB.artes.length + "/60)</h3>" +
      (BIB.artes.length ? '<div id="bb-lista" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px"></div>' : '<p class="mudo peq">Nenhuma ainda. Para guardar: em <a href="#pronta">📎 Arte pronta</a> escolha as imagens e use <b>📚 Guardar na biblioteca</b>; em <a href="#criar">🎨 Criar arte</a> o botão também aparece.</p>') + "</div>";
    c.innerHTML = html;
    var lerExtras = function () {
      var el = $("#bb-extra", c), v = el ? el.value : "";
      return v.split(/[,;\s]+/).map(function (x) { x = x.trim(); return x && !/^-?\d/.test(x) && x.charAt(0) !== "@" ? "@" + x : x; }).filter(Boolean);
    };
    var lerRotina = function () {
      var marc = {}; $$("[data-bc]", c).forEach(function (x) { marc[parseInt(x.dataset.bc, 10)] = x.checked; });
      return { ativa: $("#bb-ativa", c).checked, hora: parseInt($("#bb-hora", c).value, 10), categorias: ordem.filter(function (x, i) { return marc[i]; }), frase_ativa: $("#bb-frase", c).checked, frase_tema: $("#bb-frase-tema", c).value, canais_extra: lerExtras(), divulga_ativa: $("#bb-div", c).checked, divulga_hora: parseInt($("#bb-div-hora", c).value, 10), artes_6x: !!($("#bb-6x", c) && $("#bb-6x", c).checked) };
    };
    var prever = function () {
      var r = lerRotina(), box = $("#bb-prox", c), base = Object.assign({}, BIB.rotina || {}, r);
      var l = BIB.artes.length ? proximasBib(BIB.artes, base, 7) : [];
      box.innerHTML = l.length ? '<p class="peq" style="margin:10px 0 4px"><b>Próximas publicações:</b></p><ol class="peq" style="margin:0;padding-left:20px">' + l.map(function (p) { return "<li>" + esc(p.quando.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })) + " " + (p.quando.getHours() < 10 ? "0" : "") + p.quando.getHours() + "h · " + esc(p.arte.categoria) + " · " + esc(p.arte.titulo || "sem título") + "</li>"; }).join("") + "</ol>"
        : (BIB.artes.length ? '<p class="peq mudo" style="margin:10px 0 0">Nenhuma arte ativa nas categorias marcadas.</p>' : "");
    };
    prever();
    $$("[data-bc],#bb-6x,#bb-hora,#bb-ativa,#bb-frase,#bb-frase-tema,#bb-extra,#bb-div,#bb-div-hora", c).forEach(function (x) { x.onchange = prever; });
    var troca = function (i, j) {
      if (j < 0 || j >= ordem.length) return;
      var r = lerRotina(), marc = {}; ordem.forEach(function (x) { marc[normCat(x)] = r.categorias.indexOf(x) >= 0; });
      var t = ordem[i]; ordem[i] = ordem[j]; ordem[j] = t;
      BIB.rascunho = { ativa: r.ativa, hora: r.hora, frase_ativa: r.frase_ativa, frase_tema: r.frase_tema, canais_extra: r.canais_extra, divulga_ativa: r.divulga_ativa, divulga_hora: r.divulga_hora, artes_6x: r.artes_6x, ordem: ordem.slice(), marc: marc }; montarBiblioteca(c, st);
    };
    $$("[data-sobe]", c).forEach(function (b) { b.onclick = function () { troca(parseInt(b.dataset.sobe, 10), parseInt(b.dataset.sobe, 10) - 1); }; });
    $$("[data-desce]", c).forEach(function (b) { b.onclick = function () { troca(parseInt(b.dataset.desce, 10), parseInt(b.dataset.desce, 10) + 1); }; });
    $("#bb-salvar", c).onclick = function () {
      var b = this, r = lerRotina();
      // sem o SQL da frase (colunas ainda não existem) e com a frase desligada, salva só a rotina, como antes
      if (!r.frase_ativa && !(BIB.rotina && "frase_ativa" in BIB.rotina)) { delete r.frase_ativa; delete r.frase_tema; }
      if (!r.divulga_ativa && !(BIB.rotina && "divulga_ativa" in BIB.rotina)) { delete r.divulga_ativa; delete r.divulga_hora; }
      if (r.divulga_ativa && !r.canais_extra.length) { A.avisar("Para divulgar no grupo, escreva o @ do grupo no campo “Enviar também para o grupo”.", "erro"); return; }
      if (!r.artes_6x && !(BIB.rotina && "artes_6x" in BIB.rotina)) delete r.artes_6x;
      else if (r.artes_6x && !(BIB.rotina && "artes_6x" in BIB.rotina)) { A.avisar("Para postar 6 artes por dia, rode antes o arquivo artes-seis-por-dia.sql no Supabase.", "erro"); return; }
      if (!r.canais_extra.length && !(BIB.rotina && "canais_extra" in BIB.rotina)) delete r.canais_extra;
      else if (r.canais_extra.some(function (x) { return !/^(@[A-Za-z][A-Za-z0-9_]{4,31}|-?\d{5,20})$/.test(x); }) || r.canais_extra.length > 3) { A.avisar("Grupo inválido. Use o @ do grupo (ex.: @anunciaai_bh), até 3.", "erro"); return; }
      if (r.ativa && !r.categorias.length && BIB.artes.length) { A.avisar("Marque ao menos uma categoria.", "erro"); return; }
      if (r.ativa && !BIB.artes.length) { A.avisar("Guarde ao menos uma arte antes de ligar a rotina.", "erro"); return; }
      A.ocupado(b, true, "Salvando...");
      q(sb.from("telegram_rotina").select("empresa_id").eq("empresa_id", E.id)).then(function (ex) {
        return ex && ex.length ? q(sb.from("telegram_rotina").update(r).eq("empresa_id", E.id)) : q(sb.from("telegram_rotina").insert(Object.assign({ empresa_id: E.id }, r)));
      }).then(function () {
        A.avisar((r.ativa ? (r.artes_6x ? "Rotina ligada: 6 artes por dia (9h, 11h, 14h, 17h, 20h, 22h)." : "Rotina ligada: 1 arte por dia às " + (r.hora < 10 ? "0" : "") + r.hora + "h.") : "Rotina salva (desligada).") + (r.frase_ativa ? " Frase do dia ligada (uns 30 s antes)." : "") + (r.canais_extra && r.canais_extra.length ? " Também vai para " + r.canais_extra.join(", ") + "." : "") + (r.divulga_ativa ? " Divulgação do app no grupo às " + (r.divulga_hora < 10 ? "0" : "") + r.divulga_hora + "h." : ""), "ok"); verBiblioteca(c);
      }).catch(function (e) { A.ocupado(b, false); A.avisar(/divulga_/.test(String(e && (e.message || e))) ? "Falta rodar o SQL supabase/divulgacao-grupo.sql no Supabase para ligar a divulgação no grupo." : /canais_extra/.test(String(e && (e.message || e))) ? "Falta rodar o SQL supabase/grupo-extra-telegram.sql no Supabase para enviar também ao grupo." : /frase_(ativa|tema)/.test(String(e && (e.message || e))) ? "Falta rodar o SQL supabase/frase-telegram.sql no Supabase para ligar a frase do dia." : erroBib(e), "erro"); });
    };
    var lista = $("#bb-lista", c); if (!lista) return;
    lista.innerHTML = BIB.artes.map(function (a) {
      return '<div class="cartao" style="padding:10px;margin:0' + (a.ativa ? "" : ";opacity:.7") + '" data-art="' + esc(a.id) + '"><img data-bimg alt="" loading="lazy" style="width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:10px;background:var(--sup2);display:block">' +
        '<div style="margin-top:6px"><span class="selo">' + esc(a.categoria) + "</span>" + (a.ativa ? "" : ' <span class="selo atencao">pausada</span>') + "</div>" +
        '<b class="peq">' + esc(a.titulo || "sem título") + '</b><div class="mudo peq">' + (a.vezes ? "Publicada " + a.vezes + "x · última " + esc(quandoCurto(a.ultima_publicacao)) : "Nunca publicada") + "</div>" +
        '<div class="acoes" style="margin-top:6px"><button data-b="tg" class="peq">📢 Publicar agora</button><button data-b="baixar" class="peq" title="Baixa a arte original, no tamanho em que foi guardada">⬇ Baixar</button><button data-b="story" class="peq" title="Versão vertical 1080×1920 para Story e Status">📱 Story/Status</button><button data-b="video" class="peq" title="Vídeo vertical para Reels e Status (duração escolhida em Criar arte; padrão 15 s)">🎬 Vídeo</button><button data-b="ativa" class="peq">' + (a.ativa ? "⏸ Pausar" : "▶ Ativar") + '</button><button data-b="edita" class="peq">✏️ Editar</button><button data-b="rm" class="perigo peq">🗑 Remover</button></div><div data-b-box class="oculto"></div></div>';
    }).join("");
    Promise.resolve().then(function () {
      return sb.storage.from("biblioteca").createSignedUrls(BIB.artes.map(function (a) { return a.imagem; }), 3600);
    }).then(function (r) {
      var mapa = {}; ((r && r.data) || []).forEach(function (x) { if (x && x.signedUrl) mapa[x.path] = x.signedUrl; });
      BIB.artes.forEach(function (a) { var card = lista.querySelector('[data-art="' + a.id + '"]'); if (!card) return; a.url = mapa[a.imagem] || ""; if (a.url) card.querySelector("[data-bimg]").src = a.url; });
    }).catch(function () { /* sem miniaturas */ });
    var artDe = function (el) { var id = el.closest("[data-art]").dataset.art; return BIB.artes.filter(function (x) { return String(x.id) === id; })[0]; };
    $$("[data-b]", lista).forEach(function (b) {
      var a = artDe(b), acao = b.dataset.b, card = b.closest("[data-art]"), box = card.querySelector("[data-b-box]");
      if (acao === "ativa") b.onclick = function () { A.ocupado(b, true, "..."); q(sb.from("telegram_biblioteca").update({ ativa: !a.ativa }).eq("id", a.id)).then(function () { verBiblioteca(c); }).catch(function (e) { A.ocupado(b, false); A.avisar(erroBib(e), "erro"); }); };
      if (acao === "rm") b.onclick = function () {
        if (!window.confirm("Remover esta arte da biblioteca?")) return;
        A.ocupado(b, true, "...");
        q(sb.from("telegram_biblioteca").delete().eq("id", a.id)).then(function () { sb.storage.from("biblioteca").remove([a.imagem]).catch(function () {}); verBiblioteca(c); })
          .catch(function (e) { A.ocupado(b, false); A.avisar(erroBib(e), "erro"); });
      };
      if (acao === "edita") b.onclick = function () {
        box.classList.remove("oculto");
        box.innerHTML = '<div class="aviso peq"><label>Categoria</label><input data-e-cat maxlength="40" list="bib-cats2" value="' + esc(a.categoria) + '"><datalist id="bib-cats2">' + CATS_PADRAO.map(function (x) { return '<option value="' + esc(x) + '">'; }).join("") + "</datalist>" +
          '<label>Título</label><input data-e-tit maxlength="80" value="' + esc(a.titulo || "") + '"><label>Legenda</label><textarea data-e-leg rows="7" maxlength="4096"></textarea>' +
          '<div class="acoes"><button class="prim" data-e-ok>💾 Salvar</button><button data-e-x>Cancelar</button></div></div>';
        box.querySelector("[data-e-leg]").value = a.legenda || "";
        box.querySelector("[data-e-x]").onclick = function () { box.classList.add("oculto"); };
        box.querySelector("[data-e-ok]").onclick = function () {
          var ok = this, cat = box.querySelector("[data-e-cat]").value.trim();
          if (!cat) { A.avisar("A categoria não pode ficar vazia.", "erro"); return; }
          A.ocupado(ok, true, "Salvando...");
          q(sb.from("telegram_biblioteca").update({ categoria: cat, titulo: box.querySelector("[data-e-tit]").value.trim(), legenda: box.querySelector("[data-e-leg]").value }).eq("id", a.id))
            .then(function () { verBiblioteca(c); }).catch(function (e) { A.ocupado(ok, false); A.avisar(erroBib(e), "erro"); });
        };
      };
      if (acao === "baixar") b.onclick = function () {
        if (!a.url) { A.avisar("A imagem ainda não carregou. Aguarde um instante e tente de novo.", "erro"); return; }
        A.ocupado(b, true, "Baixando...");
        fetch(a.url).then(function (r) { if (!r.ok) throw new Error("Imagem não encontrada."); return r.blob(); }).then(function (bl) {
          var ext = /png/.test(bl.type) ? "png" : /webp/.test(bl.type) ? "webp" : "jpg";
          var f = new File([bl], "anuncia-ai-" + (a.id || Date.now()) + "." + ext, { type: bl.type || "image/" + (ext === "jpg" ? "jpeg" : ext) });
          A.ocupado(b, false); A.baixar(f, f.name);
          return A.copiar(a.legenda || "", "Legenda copiada.").catch(function () {}).then(function () { A.avisar("Arte baixada e legenda copiada.", "ok"); });
        }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
      };
      if (acao === "story" || acao === "video") b.onclick = function () {
        if (!a.url) { A.avisar("A imagem ainda não carregou. Aguarde um instante e tente de novo.", "erro"); return; }
        var ehVideo = acao === "video", rot0 = b.textContent;
        A.ocupado(b, true, ehVideo ? "Gravando " + duracaoVideo() + " s — não saia desta tela..." : "Gerando...");
        imagemDe(a.url).then(function (im) {
          if (!ehVideo) return new Promise(function (ok) { cenaVertical(im, 220, 220).toBlob(function (bl) { ok({ blob: bl, ext: "jpg" }); }, "image/jpeg", 0.92); });
          return gerarVideo(im, duracaoVideo());
        }).then(function (r) {
          if (!r.blob) throw new Error("Não consegui gerar o arquivo.");
          A.ocupado(b, false);
          var f = new File([r.blob], "anuncia-ai-" + (ehVideo ? "video" : "story") + "-" + Date.now() + "." + r.ext, { type: r.blob.type || (r.ext === "jpg" ? "image/jpeg" : "video/" + r.ext) });
          if (ehVideo) return previaVideo(r, f, a.legenda || "", function () { b.click(); });
          return entregarArquivo(f, a.legenda || "", (ehVideo ? "Vídeo" : "Imagem") + " baixado(a) e legenda copiada." + (r.ext === "webm" ? " Atenção: formato WEBM; se a rede recusar, tente em outro aparelho com Chrome atualizado." : ""));
        }).catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
      };
      if (acao === "tg") {
        if (!st.configurado) { b.classList.add("oculto"); return; }
        b.onclick = function () {
          if (!window.confirm("Publicar esta arte agora no Telegram " + st.canal + "? (Não conta na rotina diária.)")) return;
          if (!a.url) { A.avisar("A imagem ainda não carregou. Aguarde um instante e tente de novo.", "erro"); return; }
          A.ocupado(b, true, "Publicando...");
          fetch(a.url).then(function (r) { if (!r.ok) throw new Error("Imagem não encontrada."); return r.blob(); })
            .then(function (bl) { return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.readAsDataURL(bl); }); })
            .then(function (url) { return A.funcao(sb, "telegram", { acao: "publicar", foto: url, legenda: a.legenda || "" }); })
            .then(function (r) { if (!r || r.ok !== true) throw new Error(ERRO_FUNCAO_TG); A.ocupado(b, false); A.avisar("Publicado no Telegram ✅", "ok"); })
            .catch(function (e) { A.ocupado(b, false); A.avisar(A.msgErro(e), "erro"); });
        };
      }
    });
  }

  // ---------- Telegram: agendamento ----------
  function dataLocal(d) { function p(n) { return (n < 10 ? "0" : "") + n; } return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()); }
  function erroAgenda(e) {
    var m = A.msgErro(e);
    if (/row-level security/i.test(m)) return "O servidor recusou o agendamento (permissão). Confira se há menos de 30 agendadas, se a assinatura está em dia e se o supabase/agenda-telegram.sql foi rodado por inteiro. Detalhe: " + m;
    if (/does not exist|schema cache|bucket not found|Could not find/i.test(m)) return "O agendamento ainda não foi ativado no servidor (falta rodar o supabase/agenda-telegram.sql). Detalhe: " + m;
    return "Não foi possível agendar. Detalhe: " + m;
  }
  var STATUS_AGD = { pendente: "⏳ Aguardando", enviando: "📤 Enviando", enviada: "✅ Publicada", erro: "⚠ Não saiu" };
  function verAgenda(el) {
    if (!el) return;
    q(sb.from("telegram_agenda").select("id,publicar_em,legenda,imagem,status,erro").eq("empresa_id", E.id).order("publicar_em", { ascending: false }).limit(20)).then(function (l) {
      if (!l || !l.length) { el.innerHTML = '<h3 style="margin-top:16px">🗓 Publicações agendadas</h3><p class="mudo peq">Nenhuma. Em Criar arte, use o botão “Agendar no Telegram”.</p>'; return; }
      el.innerHTML = '<h3 style="margin-top:16px">🗓 Publicações agendadas</h3>' + l.map(function (x) {
        return '<div class="aviso peq' + (x.status === "erro" ? " erro" : x.status === "enviada" ? " ok" : "") + '" style="margin:6px 0"><b>' + (STATUS_AGD[x.status] || esc(x.status)) + "</b> · " +
          new Date(x.publicar_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) +
          "<br>" + esc(String(x.legenda || "").split("\n")[0].slice(0, 80)) + (x.erro ? "<br>" + esc(x.erro) : "") +
          (x.status !== "enviando" ? ' <button class="texto" data-agd-del="' + esc(x.id) + '" data-img="' + esc(x.imagem) + '">' + (x.status === "pendente" ? "Cancelar" : "Remover") + "</button>" : "") + "</div>";
      }).join("");
      Array.prototype.forEach.call(el.querySelectorAll("[data-agd-del]"), function (b) {
        b.onclick = function () {
          q(sb.from("telegram_agenda").delete().eq("id", b.dataset.agdDel)).then(function () {
            sb.storage.from("agendadas").remove([b.dataset.img]).catch(function () {});
            verAgenda(el);
          }).catch(function (e) { A.avisar(erroAgenda(e), "erro"); });
        };
      });
    }).catch(function () { el.innerHTML = ""; });
  }

  // ---------- Telegram: o robô da empresa publica a arte no canal dela ----------
  var TG = null; // { configurado, canal }
  // resposta sem "ok": a função "telegram" do servidor não é a do Anuncia Aí (ex.: ficou o código de exemplo do Supabase)
  var ERRO_FUNCAO_TG = "A função \"telegram\" do servidor não respondeu como esperado. No Supabase, abra Edge Functions → telegram → Code e cole de novo o arquivo supabase/functions/telegram/index.ts (depois Deploy).";
  function statusTelegram() {
    if (TG) return Promise.resolve(TG);
    return q(sb.rpc("telegram_status")).then(function (r) { TG = r || { configurado: false }; return TG; })
      .catch(function () { TG = { configurado: false, indisponivel: true }; return TG; });
  }
  function verTelegram(el) {
    statusTelegram().then(function (st) {
      if (st.indisponivel) { el.innerHTML = '<h2>📢 Telegram</h2><div class="aviso peq">A publicação no Telegram ainda não foi ativada no servidor.</div>'; return; }
      el.innerHTML = '<h2>📢 Telegram</h2><p class="mudo peq">Publique a arte direto no seu canal ou grupo do Telegram, com um clique em Criar arte.</p>' +
        (st.configurado ? '<div class="aviso ok peq">✅ Ligado ao canal <b>' + esc(st.canal) + "</b></div>" : "") +
        (st.configurado ? '<p class="peq mudo" style="margin:6px 0">Canal e código salvos. Para confirmar que o robô consegue publicar, toque em <b>🔎 Testar</b>.</p>' : '<div class="aviso peq">⬜ Ainda não ligado. Siga o passo a passo abaixo (são 5 etapas, uma vez só).</div>') +
        '<details' + (st.configurado ? "" : " open") + '><summary class="peq" style="cursor:pointer;font-weight:700">Como ligar, passo a passo (uma vez, uns 5 a 10 minutos)</summary><ol class="peq">' +
        '<li><b>Crie o canal</b> (ou use um grupo que você já tem). No Telegram: toque no lápis ✏️ → <b>Novo canal</b> → escreva o nome → em <b>Tipo do canal</b> escolha <b>Público</b> e crie um endereço (ex.: <b>minhaempresa</b>, vira @minhaempresa). Canal <b>privado</b> também funciona, mas aí é preciso o número do canal; para começar, use público.</li>' +
        '<li><b>Crie o robô.</b> Abra <a href="https://t.me/BotFather" target="_blank" rel="noopener"><b>@BotFather</b></a>, envie <b>/newbot</b>, escolha um nome (ex.: “Minha Empresa Posts”) e um usuário que termine em <b>bot</b>.</li>' +
        '<li>O @BotFather responde com o <b>código do robô</b>: números, dois-pontos e letras (ex.: 123456789:ABC…). Toque na mensagem, copie e guarde para o passo 5. <b>Não mande esse código para ninguém.</b></li>' +
        '<li><b>Coloque o robô como administrador.</b> No canal: nome do canal → <b>Administradores</b> → <b>Adicionar administrador</b> → procure o robô pelo nome do usuário (termina em bot) → deixe ligada a permissão <b>Publicar mensagens</b> → Salvar. <i>Em grupo:</i> <b>Adicionar membro</b> e depois torne-o administrador.</li>' +
        '<li>Aqui embaixo, escreva o <b>@ do canal</b> e cole o <b>código do robô</b>. Toque em <b>Salvar</b> e depois em <b>🔎 Testar</b>.</li></ol>' +
        '<p class="peq"><b>Se der erro:</b></p><ul class="peq">' +
        '<li><b>“O robô não pode publicar no canal”</b>: ele não é administrador do canal, ou falta a permissão <b>Publicar mensagens</b>. Refaça o passo 4.</li>' +
        '<li><b>“Canal não encontrado”</b>: confira o @ (sem espaço, sem erro de letra). Em canal público, o @ é o endereço que você criou no passo 1.</li>' +
        '<li><b>“O código do robô não vale mais”</b> ou <b>“Código do robô inválido”</b>: copie de novo a linha inteira que o @BotFather mandou, com os dois-pontos, sem espaço no começo ou no fim.</li>' +
        '<li>Preencheu e ainda assim falhou? Fale com a gente pelo WhatsApp do suporte (Sugestões).</li></ul>' +
        '<p class="peq mudo">🔒 O código do robô fica guardado só no servidor: depois de salvo, nem o app consegue ver.</p></details>' +
        '<div class="duas"><div><label for="tg-canal">Canal ou grupo</label><input id="tg-canal" name="tg-canal" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="@seucanal ou t.me/seucanal" value="' + esc(st.canal || "") + '"></div>' +
        '<div><label for="tg-token">Código do robô</label><div style="position:relative"><input id="tg-token" name="tg-codigo-robo" type="password" autocomplete="new-password" data-lpignore="true" maxlength="80" style="padding-right:52px" placeholder="' + (st.configurado ? "já salvo (cole só para trocar)" : "123456789:ABC...") + '"><button type="button" class="texto" data-ver-senha="tg-token" aria-label="Mostrar o código" style="position:absolute;right:2px;top:50%;transform:translateY(-50%);font-size:20px">👁</button></div></div></div>' +
        '<div id="tg-msg"></div><div class="acoes"><button class="prim" id="tg-salvar">Salvar</button>' + (st.configurado ? '<button id="tg-testar">🔎 Testar</button><button class="perigo" id="tg-remover">Desligar</button>' : "") + "</div>";
      A.ligarVerSenha(el);
      // o código salvo nunca volta do servidor: se o campo aparecer preenchido, foi o navegador (senha do login)
      setTimeout(function () { var t = $("#tg-token", el); if (t && t.value && st.configurado) $("#tg-msg", el).innerHTML = '<div class="aviso peq">⚠ O navegador preencheu o campo do código sozinho (pode ser a senha do seu login). O código certo já está salvo: apague esse campo antes de salvar de novo.</div>'; }, 800);
      var msg = function (t, tipo) { $("#tg-msg", el).innerHTML = '<div class="aviso ' + (tipo || "") + '">' + t + "</div>"; };
      $("#tg-salvar", el).onclick = function () {
        if (/@.*\./.test($("#tg-canal", el).value)) { msg("Isso é um e-mail. No canal, escreva o @ do canal do Telegram (ex.: @ageeletricaepintura). O navegador pode ter preenchido sozinho: confira também o código do robô.", "erro"); return; }
        var b = this; A.ocupado(b, true, "Salvando...");
        q(sb.rpc("salvar_telegram", { p_canal: $("#tg-canal", el).value, p_token: $("#tg-token", el).value })).then(function (r) {
          TG = r; A.avisar("Telegram salvo", "ok"); verTelegram(el);
        }).catch(function (e) { A.ocupado(b, false); msg(esc(A.msgErro(e)), "erro"); });
      };
      if ($("#tg-testar", el)) $("#tg-testar", el).onclick = function () {
        var b = this; A.ocupado(b, true, "Testando...");
        A.funcao(sb, "telegram", { acao: "testar" }).then(function (r) {
          if (!r || r.ok !== true || !r.robo) throw new Error(ERRO_FUNCAO_TG);
          A.ocupado(b, false); msg("✅ Tudo certo: o robô <b>" + esc(r.robo) + "</b> pode publicar em <b>" + esc(r.canal) + "</b>.", "ok");
        }).catch(function (e) { A.ocupado(b, false); msg(esc(A.msgErro(e)), "erro"); });
      };
      if (st.configurado) { var ag = document.createElement("div"); el.appendChild(ag); verAgenda(ag); }
      if ($("#tg-remover", el)) $("#tg-remover", el).onclick = function () {
        if (!window.confirm("Desligar o Telegram? O código do robô será apagado do servidor.")) return;
        q(sb.rpc("remover_telegram")).then(function () { TG = { configurado: false }; verTelegram(el); }).catch(function (e) { msg(esc(A.msgErro(e)), "erro"); });
      };
    });
  }

  // ---------- ✨ outros projetos ----------
  // ---------- 🎬 Como usar: vídeos curtos com a legenda escrita ao lado (sincronizada com o tempo do vídeo) ----------

  // 📲 Como publicar em cada rede (passo a passo curto; os nomes dos botões podem mudar nas redes)
  function verRedes(c) {
    var R_ = [
      ["✈️ Telegram", "Automático", ["Em Criar arte, toque em <b>Publicar no Telegram</b> para postar na hora, ou em <b>Agendar</b> para escolher dia e hora.", "Na <b>📚 Biblioteca</b> você liga a rotina: uma arte por dia, na hora escolhida, sem abrir o app."]],
      ["📷 Instagram", "Você toca em publicar", ["No celular: toque em <b>Postar</b> (imagem) ou <b>🎬 Vídeo (Reels/Status)</b> e escolha o Instagram no menu. Depois escolha Feed, Reels ou Story.", "Se o Instagram não aparecer no menu: toque em <b>Baixar</b>, abra o Instagram, toque no <b>+</b> e escolha o arquivo na galeria.", "A legenda já fica copiada: cole no campo de legenda. Para o Instagram, use o botão <b>Instagram</b> em \"Copiar a legenda ajustada\" (troca o link por \"link na bio\").", "Link não clica na legenda: coloque o link da sua vitrine ou do seu site no perfil (link na bio)."]],
      ["📘 Facebook", "Você toca em publicar", ["No celular: <b>Postar</b> ou <b>🎬 Vídeo</b> e escolha o Facebook; depois Publicação, Story ou Reels.", "No computador: toque em <b>Baixar</b>, abra a sua página, escolha <b>Criar publicação</b> ou <b>Criar reel</b> e envie o arquivo. Cole a legenda.", "Para publicar na página da empresa, você precisa ser administrador dela.", "No Facebook o link da legenda clica: pode usar a legenda normal."]],
      ["💬 WhatsApp (Status e conversas)", "Você toca em publicar", ["No celular: <b>Postar</b> ou <b>🎬 Vídeo</b>, escolha o WhatsApp e depois <b>Status</b> (ou o contato/grupo).", "Cole a legenda no campo de texto do Status. O link da legenda clica no WhatsApp.", "O vídeo vertical funciona bem no Status (até 30 segundos)."]],
      ["🎵 TikTok", "Você toca em publicar", ["Melhor com vídeo: toque em <b>🎬 Vídeo (Reels/Status)</b> e escolha o TikTok no menu. Se não aparecer, toque em <b>Baixar</b>, abra o TikTok, toque no <b>+</b> e escolha o vídeo da galeria.", "Cole a legenda: use o botão <b>TikTok</b> em \"Copiar a legenda ajustada\" (com mais hashtags e \"link no perfil\").", "Imagem parada: o TikTok aceita fotos em algumas contas; se não aparecer essa opção, use o vídeo."]],
      ["🎬 Kwai", "Você toca em publicar", ["Toque em <b>🎬 Vídeo (Reels/Status)</b> e escolha o Kwai no menu. Se não aparecer, toque em <b>Baixar</b>, abra o Kwai, toque no <b>+</b> e escolha o vídeo da galeria.", "Cole a legenda do botão <b>Kwai</b> em \"Copiar a legenda ajustada\"."]],
      ["✖️ X (antigo Twitter)", "Você toca em publicar", ["Mais rápido: em Criar arte, toque em <b>Baixar imagem</b> e depois em <b>✖️ Abrir o X com o texto</b>. O X abre com o texto pronto; é só anexar a imagem baixada e publicar.", "Ou toque em <b>Postar</b> e escolha o X no menu (celular).", "O X aceita no máximo 280 caracteres. Use o botão <b>X</b> em \"Copiar a legenda ajustada\": ele corta o texto e avisa quantos caracteres ficaram."]]
    ];
    c.innerHTML = '<div class="cartao"><h2>📲 Como publicar em cada rede</h2>' +
      '<div class="aviso">Só o <b>Telegram</b> publica sozinho. Instagram, Facebook, WhatsApp, TikTok, Kwai e X não deixam aplicativos de fora publicarem: o Anuncia Aí deixa a arte, o vídeo e a legenda prontos, e você toca em publicar.</div>' +
      '<p class="mudo peq" style="margin-top:8px">Os nomes dos botões mudam de tempos em tempos nos apps das redes. Se algo estiver diferente, procure o botão <b>+</b> ou <b>Criar</b>.</p>' +
      '<p class="peq"><b>Dica:</b> no celular, o botão <b>Postar</b> abre o menu de compartilhar do aparelho. No computador, use <b>Baixar</b> e envie o arquivo pelo site da rede.</p>' +
      R_.map(function (r, i) {
        return '<details style="margin-top:8px"' + (i < 2 ? " open" : "") + '><summary class="forte">' + r[0] + ' <span class="selo ' + (i === 0 ? "bom" : "atencao") + '">' + r[1] + '</span></summary><ol style="margin:8px 0 0 18px;padding:0">' +
          r[2].map(function (p) { return '<li style="margin:4px 0">' + p + "</li>"; }).join("") + "</ol></details>";
      }).join("") + "</div>";
  }
  function verVideos(c) {
    // [arquivo, título, descrição, [[segundo em que o passo começa, texto], ...]]  (tempos medidos nos vídeos gravados)
    var vs = [["apresentacao-anuncia-voz-feminina-narrado", "Apresentação do Anuncia Aí (1 minuto, com narração)", "O que o app faz: marca, artes, Arte pronta, Biblioteca, Status e Reels, frases do dia e indique e ganhe.",
      [[0, "Tem empresa que perde cliente por não aparecer nas redes"], [4.5, "Artes profissionais com a sua marca, no celular"], [11.9, "Cadastre a sua marca uma vez"], [19.3, "Escolha o modelo e escreva"],
        [25.6, "Já tem uma arte pronta? Envie na Arte pronta"], [33.1, "Biblioteca: uma arte por dia no Telegram"], [41, "Status e Reels com um toque"], [48.4, "Frases do dia e legendas"], [54, "Indique e ganhe"], [60.3, "Teste grátis"]]],
      ["como-criar-e-publicar", "Criar uma arte e publicar", "Escolher o modelo, preencher, colocar a foto, trocar o formato e publicar ou agendar no Telegram.",
      [[0, "Anuncia Aí: a sua arte pronta em 1 minuto"], [3.5, "1. Escolha o modelo"], [6.75, "2. Preencha os textos"], [14.75, "3. Coloque a sua foto"], [17.5, "A arte sai pronta, com a sua marca"],
        [21.25, "Feed ou Story: é só trocar o formato"], [26.5, "4. Publique com um toque"], [31.5, "Ou agende o dia e a hora"], [37.75, "Teste grátis"]]],
      ["biblioteca-publicacao-diaria", "Biblioteca: uma arte por dia, sozinha", "Guardar as artes, escolher as categorias e a hora, e deixar o servidor publicar todo dia.",
      [[0, "Biblioteca: as suas artes saem sozinhas, todo dia"], [4.5, "1. Guarde as artes na biblioteca"], [10.5, "2. Escolha as categorias e a ordem"], [15.5, "3. Escolha a hora: 9h todo dia"],
        [19.75, "4. Salve: a rotina fica ligada"], [23, "Veja a prévia dos próximos dias"], [27.5, "Quer publicar uma agora? Um toque"], [33.25, "Teste grátis"]]]];
    c.innerHTML = '<div class="cartao"><h2>🎬 Como usar</h2><p class="mudo peq">Vídeos curtos (a apresentação tem narração; os outros são sem som). A legenda de cada passo aparece ao lado e acompanha o vídeo; toque em um passo para ir até ele. As telas dos vídeos usam dados de exemplo.</p></div>' +
      vs.map(function (v, n) {
        return '<div class="cartao"><h3>' + esc(v[1]) + '</h3><p class="mudo peq" style="margin:2px 0 10px">' + esc(v[2]) + '</p>' +
          '<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;justify-content:center">' +
          '<video controls playsinline preload="metadata" data-vd="' + n + '" style="flex:0 0 auto;width:100%;max-width:300px;border-radius:12px;background:#000" src="videos/' + v[0] + '.mp4"></video>' +
          '<ol data-vl="' + n + '" style="flex:1 1 220px;min-width:200px;margin:0;padding:0;list-style:none">' +
          v[3].map(function (p, k) { return '<li><button class="texto" data-vp="' + k + '" style="display:block;width:100%;text-align:left;padding:8px 10px;margin:0 0 4px;border-radius:10px;border:2px solid transparent;font-size:15px">' + esc(p[1]) + "</button></li>"; }).join("") +
          "</ol></div></div>";
      }).join("");
    vs.forEach(function (v, n) {
      var vid = $('[data-vd="' + n + '"]', c), btns = $$('[data-vl="' + n + '"] [data-vp]', c), atual = -1;
      function marca() {
        var t = vid.currentTime || 0, k = 0;
        v[3].forEach(function (p, i) { if (t >= p[0]) k = i; });
        if (k === atual) return; atual = k;
        btns.forEach(function (b, i) { var on = i === k; b.style.borderColor = on ? "#7c3aed" : "transparent"; b.style.background = on ? "#f1e8ff" : ""; b.style.fontWeight = on ? "800" : ""; });
      }
      vid.addEventListener("timeupdate", marca); vid.addEventListener("seeked", marca); vid.addEventListener("loadedmetadata", marca);
      btns.forEach(function (b, i) { b.onclick = function () { vid.currentTime = v[3][i][0] + 0.05; vid.play().catch(function () {}); }; });
      marca();
    });
  }
  function verMais(c) {
    var ps = A.CFG.OUTROS_PROJETOS || [];
    try { localStorage.setItem("anuncia_mais_visto_" + E.id, "1"); } catch (e) { /* sem armazenamento */ }
    c.innerHTML = '<div class="cartao"><h2>✨ Mais apps</h2><p class="mudo peq">Outros projetos de quem faz o Anuncia Aí. Não precisa de outro cadastro para conhecer.</p></div>' +
      (ps.length ? ps.map(function (p) {
        return '<div class="cartao"><div class="linha"><span style="font-size:32px">' + esc(p.ic || "✨") + '</span><h2 style="flex:1">' + esc(p.nome) + "</h2>" +
          (p.em_breve ? '<span class="selo atencao">em breve</span>' : "") + "</div>" + (p.desc ? '<p style="margin:8px 0">' + esc(p.desc) + "</p>" : "") +
          ((p.itens || []).length ? '<ul class="peq" style="margin:0 0 8px;padding-left:20px">' + p.itens.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>" : "") +
          '<div class="acoes">' + (p.em_breve ? '<button class="prim" data-aviso="' + esc(p.id) + '">🔔 Quero ser avisado</button>' : "") +
          (p.link ? '<a class="botao' + (p.em_breve ? "" : " prim") + '" target="_blank" rel="noopener" href="' + esc(p.link) + '">' + esc(p.link_nome || "Conhecer") + "</a>" : "") +
          (p.link2 ? '<a class="botao" target="_blank" rel="noopener" href="' + esc(p.link2) + '">' + esc(p.link2_nome || "Ver mais") + "</a>" : "") +
          (p.whatsapp ? '<a class="botao zap" target="_blank" rel="noopener" href="' + esc(A.linkZap(p.whatsapp, "Olá! Sou da " + E.nome + " (uso o Anuncia Aí) e quero saber mais sobre " + p.nome + ".")) + '">💬 WhatsApp</a>' : "") +
          "</div></div>";
      }).join("") : '<div class="cartao vazio">Em breve.</div>');
    var marcados = {};
    function botoes() {
      $$("[data-aviso]", c).forEach(function (b) {
        var sim = !!marcados[b.dataset.aviso];
        b.textContent = sim ? "✅ Você será avisado (tocar para cancelar)" : "🔔 Quero ser avisado"; b.classList.toggle("prim", !sim);
        b.onclick = function () {
          A.ocupado(b, true, "...");
          q(sb.rpc("quero_ser_avisado", { p_projeto: b.dataset.aviso, p_sim: !sim })).then(function () {
            A.ocupado(b, false); if (sim) delete marcados[b.dataset.aviso]; else marcados[b.dataset.aviso] = 1;
            if (!sim) A.avisar("🔔 Combinado! Avisamos você quando lançar.", "ok"); botoes();
          }).catch(function (e) { A.ocupado(b, false); A.avisar(erroComunidade(e).replace("Comunidade", "lista de espera"), "erro"); });
        };
      });
    }
    q(sb.from("interesses").select("projeto").eq("empresa_id", E.id)).then(function (ls) { ls.forEach(function (x) { marcados[x.projeto] = 1; }); botoes(); }).catch(function () { botoes(); });
  }

  // ---------- sugestões ----------
  // resposta nova da equipe: bolinha vermelha na aba até o cliente abrir e ver (guardado neste aparelho)
  var RESP_NOVAS = 0;
  function chaveResp() { return "anuncia_resp_vistas_" + E.id; }
  function respVistas() { try { return JSON.parse(localStorage.getItem(chaveResp()) || "{}"); } catch (e) { return {}; } }
  function marcaResp(x) { return x.id + ":" + String(x.resposta || "").length; }
  function conferirRespostas() {
    q(sb.from("sugestoes").select("id,resposta").eq("empresa_id", E.id).limit(50)).then(function (ls) {
      var v = respVistas(); RESP_NOVAS = ls.filter(function (x) { return x.resposta && !v[marcaResp(x)]; }).length;
      if (RESP_NOVAS && location.hash.slice(1) !== "sugestoes") { rota(); A.avisar("💬 A equipe do Anuncia Aí respondeu a sua mensagem. Veja em 💡 Sugestões.", "ok"); }
    }).catch(function () { /* sugestões ainda não ativas */ });
  }
  var TIPOS_SUG = { sugestao: "💡 Sugestão", problema: "⚠️ Problema", elogio: "👏 Elogio" };
  function verSugestoes(c) {
    var zap = A.CFG.SUPORTE_WHATSAPP;
    c.innerHTML = '<div class="cartao"><h2>💡 Sugestões</h2><p class="mudo peq">Ideia de modelo novo, algo que não funcionou ou um elogio: a mensagem chega direto para a equipe do Anuncia Aí.</p>' +
      '<label for="sg-tipo">Tipo</label><select id="sg-tipo">' + Object.keys(TIPOS_SUG).map(function (k) { return '<option value="' + k + '">' + TIPOS_SUG[k] + "</option>"; }).join("") + "</select>" +
      '<label for="sg-texto">Mensagem</label><textarea id="sg-texto" rows="4" maxlength="1000" placeholder="Ex.: queria um modelo de cardápio da semana"></textarea>' +
      '<div id="sg-msg"></div><div class="acoes"><button class="prim" id="sg-enviar">Enviar</button><button id="sg-aval">⭐ Avaliar o app</button>' +
      (zap ? '<a class="botao" id="sg-zap" target="_blank" rel="noopener" href="#">📲 Falar no WhatsApp</a>' : "") + "</div></div>" +
      '<div class="cartao"><h2>Minhas mensagens</h2><div id="sg-lista" class="mudo peq">Carregando...</div></div>';
    function textoZap() { return "Olá! Sou da " + E.nome + " (Anuncia Aí). " + TIPOS_SUG[$("#sg-tipo").value].replace(/^\S+ /, "") + ": " + $("#sg-texto").value.trim(); }
    if ($("#sg-zap")) $("#sg-zap").onclick = function () { this.href = A.linkZap(zap, textoZap()); };
    function lista() {
      q(sb.from("sugestoes").select("*").eq("empresa_id", E.id).order("criado_em", { ascending: false }).limit(30)).then(function (ls) {
        var v = respVistas();
        $("#sg-lista").innerHTML = ls.length ? ls.map(function (x) {
          var nova = x.resposta && !v[marcaResp(x)];
          return '<div style="padding:10px 0;border-top:1px solid var(--borda)"' + (nova ? ' class="sug-nova"' : "") + '><span class="selo">' + esc(TIPOS_SUG[x.tipo] || x.tipo) + "</span> " + (nova ? '<span class="selo critico">🔴 resposta nova</span> ' : "") +
            '<span class="peq mudo">' + A.dataHora(x.criado_em) + "</span> " + (x.lida ? '<span class="selo bom">lida</span>' : '<span class="selo atencao">enviada</span>') +
            '<div style="margin-top:6px;white-space:pre-wrap">' + esc(x.texto) + "</div>" +
            (x.resposta ? '<div class="aviso ok" style="margin-top:6px;white-space:pre-wrap"><b>Resposta:</b> ' + esc(x.resposta) + "</div>" : "") + "</div>";
        }).join("") : "Você ainda não enviou nenhuma mensagem.";
        // abriu e viu: as respostas deixam de ser novas (a bolinha da aba some; o vermelho fica até sair da aba)
        ls.forEach(function (x) { if (x.resposta) v[marcaResp(x)] = 1; });
        try { localStorage.setItem(chaveResp(), JSON.stringify(v)); } catch (e) { /* sem armazenamento */ }
        if (RESP_NOVAS) { RESP_NOVAS = 0; var ab = $('#abas a[href="#sugestoes"] .bolinha'); if (ab) ab.remove(); }
      }).catch(function () { $("#sg-lista").textContent = "As sugestões ainda não estão ativas. Use o WhatsApp acima."; });
    }
    $("#sg-aval").onclick = function () { avaliarApp(lista); };
    $("#sg-enviar").onclick = function () {
      var b = this, t = $("#sg-texto").value.trim();
      if (t.length < 3) { $("#sg-msg").innerHTML = '<div class="aviso erro">Escreva a sua mensagem.</div>'; return; }
      A.ocupado(b, true, "Enviando...");
      q(sb.rpc("enviar_sugestao", { p_tipo: $("#sg-tipo").value, p_texto: t })).then(function () {
        A.ocupado(b, false); $("#sg-texto").value = ""; $("#sg-msg").innerHTML = '<div class="aviso ok">Recebemos! Obrigado por ajudar a melhorar o Anuncia Aí.</div>'; lista();
      }).catch(function (e) { A.ocupado(b, false); $("#sg-msg").innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
    };
    lista();
  }

  // ---------- assinatura ----------
  function verAssinatura(c) {
    var s = A.situacao(E), plano = PLANOS.filter(function (p) { return p.id === E.plano; })[0] || PLANOS[0];
    var est = s.bloqueada ? '<span class="selo critico">pausada</span>' : s.teste ? '<span class="selo atencao">teste grátis</span>' : '<span class="selo bom">ativa</span>';
    c.innerHTML = '<div class="cartao"><div class="linha"><h2>💳 Assinatura</h2>' + est + "</div>" +
      '<p style="margin:8px 0 0">' + (s.bloqueada ? "Acesso pausado desde " + A.data(E.valido_ate) + "." : (s.teste ? "Teste grátis até " : "Acesso liberado até ") + "<b>" + A.data(E.valido_ate) + "</b>.") + "</p>" +
      (s.cartao ? '<div class="aviso ok">✅ Renovação automática no cartão ativa. Para cancelar, use “Assinaturas” no app ou site do Mercado Pago.</div>' : "") +
      '<h3 style="margin-top:16px">Plano</h3><div class="planos" id="as-planos">' + PLANOS.map(function (p) {
        return '<div class="plano' + (plano && p.id === plano.id ? " escolhido" : "") + '" data-plano="' + esc(p.id) + '"><div class="forte">' + esc(p.nome) + '</div><div class="preco">' + A.dinheiro(p.preco) +
          '</div><div class="mudo peq">' + (p.meses === 1 ? "por mês" : "a cada " + p.meses + " meses (" + A.dinheiro(p.preco / p.meses) + "/mês)") + "</div></div>";
      }).join("") + "</div>" +
      '<div class="acoes"><button class="prim" id="as-cartao">💳 Cartão (renova sozinho)</button><button class="dest" id="as-pix">⚡ Pagar com Pix</button></div>' +
      '<div id="as-res"></div><p class="mudo peq">Pagamento seguro pelo Mercado Pago. Assim que o pagamento é aprovado, o acesso é liberado automaticamente.</p></div>' +
      '<div class="cartao"><h3>Pagamentos</h3><div id="as-hist" class="mudo peq">Carregando...</div></div>' +
      '<p class="mudo peq" style="text-align:center">Dúvidas? ' + (A.CFG.SUPORTE_WHATSAPP ? '<a target="_blank" rel="noopener" href="' + esc(A.linkZap(A.CFG.SUPORTE_WHATSAPP, "Olá! Preciso de ajuda com o Anuncia Aí (" + E.nome + ").")) + '">WhatsApp ' + esc(A.CFG.SUPORTE_WHATSAPP) + "</a>" : "") + "</p>";
    var escolhido = plano ? plano.id : null;
    $$("[data-plano]", c).forEach(function (d) {
      d.onclick = function () { escolhido = d.dataset.plano; $$("[data-plano]", c).forEach(function (x) { x.classList.toggle("escolhido", x === d); }); };
    });
    $("#as-cartao").onclick = function () {
      var b = this; A.ocupado(b, true, "Abrindo o Mercado Pago...");
      A.funcao(sb, "assinar", { metodo: "cartao", plano: escolhido }).then(function (r) { location.href = r.link; })
        .catch(function (e) { A.ocupado(b, false); $("#as-res").innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
    };
    $("#as-pix").onclick = function () {
      var b = this; A.ocupado(b, true, "Gerando o Pix...");
      A.funcao(sb, "assinar", { metodo: "pix", plano: escolhido }).then(function (r) {
        A.ocupado(b, false);
        var p = r.pix || {};
        $("#as-res").innerHTML = '<div class="cartao" style="margin-top:14px;text-align:center"><h3>⚡ Pix de ' + A.dinheiro(p.valor) + "</h3>" +
          (p.qr ? '<img class="pix-qr" alt="QR Code do Pix" src="data:image/png;base64,' + esc(p.qr) + '">' : "") +
          '<p class="peq mudo">Abra o app do seu banco, escolha Pix e leia o QR, ou use o copia e cola:</p><div class="copia" id="as-copia">' + esc(p.copia || "") + "</div>" +
          '<div class="acoes"><button class="prim" id="as-copiar">📋 Copiar código Pix</button>' + (p.link ? '<a class="botao" target="_blank" rel="noopener" href="' + esc(p.link) + '">Abrir no Mercado Pago</a>' : "") + "</div>" +
          (!p.copia && p.situacao !== "approved" ? '<div class="aviso erro">O Mercado Pago não devolveu o código do Pix' + (p.detalhe ? " (" + esc(p.detalhe) + ")" : "") + ". Tente de novo ou fale com o suporte.</div>" : "") +
          '<p class="peq" id="as-espera"><span class="carregando"></span> Aguardando o pagamento... (válido até ' + A.dataHora(p.vence_em) + ")</p></div>";
        $("#as-copiar").onclick = function () { A.copiar(p.copia || "", "Código Pix copiado. Cole no app do banco."); };
        esperarPagamento();
      }).catch(function (e) { A.ocupado(b, false); $("#as-res").innerHTML = '<div class="aviso erro">' + esc(A.msgErro(e)) + "</div>"; });
    };
    if (/#assinatura/.test(location.hash) && document.referrer.indexOf("mercadopago") >= 0) $("#as-res").innerHTML = '<div class="aviso ok">Recebemos a sua assinatura. Assim que o Mercado Pago aprovar a cobrança, o acesso é liberado.</div>';
    q(sb.from("pagamentos").select("*").eq("empresa_id", E.id).order("criado_em", { ascending: false }).limit(20)).then(function (ps) {
      $("#as-hist").innerHTML = ps.length ? '<div class="tabela"><table><thead><tr><th>Data</th><th>Forma</th><th>Valor</th><th>Situação</th></tr></thead><tbody>' + ps.map(function (p) {
        var st = p.status === "approved" ? '<span class="selo bom">pago</span>' : p.status === "pending" ? '<span class="selo atencao">aguardando</span>' : '<span class="selo critico">' + esc(p.status) + "</span>";
        return "<tr><td>" + A.data(p.pago_em || p.criado_em) + "</td><td>" + (p.tipo === "pix" ? "Pix" : p.tipo === "cartao" ? "Cartão" : "Manual") + "</td><td>" + A.dinheiro(p.valor) + "</td><td>" + st + "</td></tr>";
      }).join("") + "</tbody></table></div>" : "Nenhum pagamento ainda.";
    }).catch(function () { $("#as-hist").textContent = ""; });
  }
  // confere a cada 5 s se o Mercado Pago já confirmou (o servidor libera sozinho)
  function esperarPagamento() {
    if (vigiaPix) clearInterval(vigiaPix);
    var antes = new Date(E.valido_ate).getTime(), voltas = 0;
    vigiaPix = setInterval(function () {
      if (++voltas > 240) { clearInterval(vigiaPix); vigiaPix = null; return; }
      // a cada 15 s pede ao servidor para conferir o Pix direto no Mercado Pago
      if (voltas % 3 === 1) A.funcao(sb, "assinar", { metodo: "verificar" }).catch(function () {});
      q(sb.from("empresas").select("*").eq("id", E.id).single()).then(function (n) {
        if (new Date(n.valido_ate).getTime() > antes && n.status === "ativa") {
          clearInterval(vigiaPix); vigiaPix = null; E = n;
          A.avisar("✅ Pagamento confirmado! Acesso liberado até " + A.data(n.valido_ate), "ok");
          location.hash = "#criar"; rota();
        }
      }).catch(function () {});
    }, 5000);
  }

  iniciar();
})();
