// 📈 Funil (painel do dono): onde as pessoas desistem, do anúncio até pagar. Só contagens (nada de dado pessoal).
// Antes do cadastro: tabela funil_eventos (supabase/funil.sql). Depois do cadastro: as próprias empresas e pagamentos.
(function () {
  "use strict";
  var A = window.AN, esc = A.esc, $ = A.$, $$ = A.$$;
  var PERIODOS = [[7, "7 dias"], [30, "30 dias"], [90, "90 dias"], [0, "Tudo"]], DIA = 864e5;
  var dias = 30;

  function pct(a, b) { return b > 0 ? Math.round(a * 1000 / b) / 10 : null; }
  function txtPct(p) { return p === null ? "—" : String(p).replace(".", ",") + "%"; }
  function mediana(v) { if (!v.length) return null; v = v.slice().sort(function (a, b) { return a - b; }); var m = Math.floor(v.length / 2); return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; }
  function duracao(h) { return h === null ? "—" : h < 1 ? Math.round(h * 60) + " min" : h < 48 ? Math.round(h) + " h" : Math.round(h / 24) + " dias"; }

  // monta as etapas e destaca a maior queda entre uma etapa e a seguinte
  function etapas(lista, titulo, dica) {
    var maior = -1, qd = 0;
    lista.forEach(function (e, i) { if (i && e.de > 0) { var q = (e.de - e.n) / e.de; if (q > qd) { qd = q; maior = i; } } });
    return '<h3 style="margin:14px 0 4px">' + esc(titulo) + "</h3>" + (dica ? '<p class="mudo peq" style="margin:0 0 6px">' + dica + "</p>" : "") +
      '<div class="tabela"><table><thead><tr><th>Etapa</th><th class="num">Pessoas</th><th class="num">Da etapa anterior</th></tr></thead><tbody>' +
      lista.map(function (e, i) {
        return "<tr" + (i === maior && qd > 0.3 ? ' style="background:var(--critico-f)"' : "") + "><td>" + esc(e.nome) + "</td><td class=\"num\"><b>" + e.n + "</b></td><td class=\"num\">" +
          (i ? txtPct(pct(e.n, e.de)) + (i === maior && qd > 0.3 ? " ⚠️ maior perda" : "") : "—") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function ver(c, sb, S) {
    c.innerHTML = '<div class="cartao"><h2>📈 Funil</h2><p class="mudo">Carregando...</p></div>';
    sb.from("funil_eventos").select("*").limit(10000).then(function (r) { desenhar(c, S, r.error ? null : (r.data || [])); }, function () { desenhar(c, S, null); });
  }

  function desenhar(c, S, ev) {
    var agora = Date.now(), ini = dias ? agora - dias * DIA : 0, iniDia = dias ? new Date(ini).toISOString().slice(0, 10) : "";
    var emp = (S.emp || []).filter(function (e) { return !ini || new Date(e.criado_em).getTime() >= ini; });
    var temAtiv = (S.emp || []).some(function (e) { return "primeira_arte_em" in e; });
    var pagantes = {}; (S.pag || []).forEach(function (p) { if (p.status === "approved" && p.aplicado && !p.estornado_em) pagantes[p.empresa_id] = true; });
    var soma = function (nome, origem) { return (ev || []).filter(function (x) { return x.evento === nome && (!iniDia || x.dia >= iniDia) && (origem === undefined || x.origem === origem); }).reduce(function (t, x) { return t + x.qtd; }, 0); };

    var html = '<div class="cartao"><h2>📈 Funil</h2><p class="mudo peq">Mostra em que etapa as pessoas desistem, do link até o pagamento. Só contagens: nada de nome, e-mail ou telefone.</p>' +
      '<div class="linha" style="gap:6px;margin:8px 0">' + PERIODOS.map(function (p) { return '<button class="peq ' + (p[0] === dias ? "prim" : "") + '" data-per="' + p[0] + '">' + p[1] + "</button>"; }).join("") + "</div>";

    // --- antes do cadastro ---
    if (ev === null) {
      html += '<div class="aviso">Para contar visitas e cliques antes do cadastro, rode uma vez o <b>supabase/funil.sql</b> no SQL Editor do Supabase (projeto <b>anuncia-ai</b>). A parte "depois do cadastro" abaixo já funciona.</div>';
    } else {
      var vis = soma("vendas_visita"), cd = soma("vendas_demo_clique"), ct = soma("vendas_testar_clique"), da = soma("demo_aberto"), dar = soma("demo_arte"), av = soma("app_visita"), ok = soma("cadastro_ok");
      html += etapas([{ nome: "Abriram a página de vendas", n: vis, de: vis }, { nome: "Tocaram em Experimente ou em Testar (soma dos dois botões)", n: cd + ct, de: vis },
        { nome: "Cadastraram a empresa (pelo app)", n: ok, de: cd + ct }], "Antes do cadastro",
        "Uma pessoa conta uma vez por aba aberta. Quem chega direto no app (sem passar pela página de vendas) não entra na primeira linha.");
      html += '<div class="tabela" style="margin-top:8px"><table><thead><tr><th>Outros números do período</th><th class="num">Quantidade</th></tr></thead><tbody>' +
        "<tr><td>Tocaram em 👀 Experimente sem cadastro</td><td class=\"num\">" + cd + "</td></tr><tr><td>Tocaram em Testar 30 dias grátis</td><td class=\"num\">" + ct + "</td></tr>" +
        "<tr><td>Abriram o modo de teste</td><td class=\"num\">" + da + "</td></tr><tr><td>Baixaram ou postaram uma arte no modo de teste</td><td class=\"num\">" + dar + " (" + txtPct(pct(dar, da)) + " dos que abriram)</td></tr>" +
        "<tr><td>Viram a tela de entrada do app (inclui clientes que só vão entrar)</td><td class=\"num\">" + av + "</td></tr></tbody></table></div>";
      // por origem do link (?utm_source=... ou ?origem=...)
      var origens = {}; (ev || []).forEach(function (x) { if (iniDia && x.dia < iniDia) return; var o = x.origem || "(sem origem)"; (origens[o] = origens[o] || {})[x.evento] = (origens[o][x.evento] || 0) + x.qtd; });
      var lo = Object.keys(origens).sort(function (a, b) { return (origens[b].vendas_visita || 0) - (origens[a].vendas_visita || 0); });
      if (lo.length) html += '<h3 style="margin:14px 0 4px">Por origem do link</h3><p class="mudo peq" style="margin:0 0 6px">Ponha <b>?origem=instagram</b> (ou meta, whatsapp, grupo…) no fim do link que você divulga. Ex.: <b>.../vendas.html?origem=meta</b>.</p>' +
        '<div class="tabela"><table><thead><tr><th>Origem</th><th class="num">Visitas</th><th class="num">Experimente</th><th class="num">Testar</th><th class="num">Cadastros</th></tr></thead><tbody>' +
        lo.map(function (o) { var x = origens[o]; return "<tr><td>" + esc(o) + "</td><td class=\"num\">" + (x.vendas_visita || 0) + "</td><td class=\"num\">" + (x.vendas_demo_clique || 0) + "</td><td class=\"num\">" + (x.vendas_testar_clique || 0) + "</td><td class=\"num\">" + (x.cadastro_ok || 0) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    }

    // --- depois do cadastro ---
    var n0 = emp.length, comLogo = emp.filter(function (e) { return !!e.logo; }), com1 = emp.filter(function (e) { return !!e.primeira_arte_em; }), pag = emp.filter(function (e) { return pagantes[e.id]; });
    var ainda = pag.filter(function (e) { return e.status === "ativa" && A.situacao(e).liberado; });
    var lista = [{ nome: "Empresas cadastradas", n: n0, de: n0 }, { nome: "Enviaram o logo", n: comLogo.length, de: n0 }];
    if (temAtiv) lista.push({ nome: "Criaram a 1ª arte (baixaram, postaram ou fizeram vídeo)", n: com1.length, de: comLogo.length });
    lista.push({ nome: "Pagaram (pelo menos um pagamento aprovado)", n: pag.length, de: temAtiv ? com1.length : comLogo.length }, { nome: "Seguem ativas hoje", n: ainda.length, de: pag.length });
    html += etapas(lista, "Depois do cadastro (empresas criadas no período)", "Cortesias liberadas por você (como a Bianca) não contam como pagas. Contas de teste suas contam como cadastro.");
    if (!temAtiv) html += '<div class="aviso" style="margin-top:6px">Para saber quem criou a 1ª arte, rode o <b>supabase/atividade.sql</b> (e o <b>lembrete-email.sql</b>) no SQL Editor do projeto <b>anuncia-ai</b>. Sem ele essa etapa fica de fora.</div>';
    if (temAtiv) {
      var h = com1.map(function (e) { return (new Date(e.primeira_arte_em) - new Date(e.criado_em)) / 36e5; }).filter(function (x) { return x >= 0; });
      html += '<p style="margin:8px 0"><b>Tempo até a 1ª arte (mediana):</b> ' + duracao(mediana(h)) + (h.length < 5 ? ' <span class="mudo peq">(poucos dados: ' + h.length + ")</span>" : "") + "</p>";
    }
    // cadastros por semana (8 semanas)
    var sem = []; for (var i = 7; i >= 0; i--) { var fim = agora - i * 7 * DIA, ii = fim - 7 * DIA; sem.push({ ini: ii, n: (S.emp || []).filter(function (e) { var t = new Date(e.criado_em).getTime(); return t > ii && t <= fim; }).length }); }
    var mx = Math.max.apply(null, sem.map(function (s2) { return s2.n; }).concat([1]));
    html += '<h3 style="margin:14px 0 4px">Cadastros por semana (últimas 8)</h3><div class="linha" style="align-items:flex-end;gap:6px;height:90px">' +
      sem.map(function (s2) { return '<div style="flex:1;text-align:center"><div class="peq">' + s2.n + '</div><div style="background:var(--prim);height:' + Math.max(3, Math.round(s2.n / mx * 60)) + 'px;border-radius:4px"></div><div class="peq mudo">' + new Date(s2.ini).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + "</div></div>"; }).join("") + "</div>";
    html += '<p class="mudo peq" style="margin-top:12px">Como ler: com poucos números (menos de umas 30 pessoas por etapa) as porcentagens oscilam muito; use o período maior. A linha em vermelho é onde mais gente desistiu: é onde vale mexer primeiro.</p></div>';
    c.innerHTML = html;
    $$("[data-per]", c).forEach(function (b) { b.onclick = function () { dias = Number(b.dataset.per); desenhar(c, S, ev); }; });
  }
  window.AN_FUNIL = { ver: ver };
})();
