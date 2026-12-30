// Carrossel: várias telas 1080x1350 (capa, conteúdo, chamada final) para postar de uma vez. Roteiros prontos por ramo, tudo editável.
(function () {
  var W = 1080, H = 1350, FONTE = '"Segoe UI", Inter, Arial, Helvetica, sans-serif';
  var DICAS = {
    obra: ["Chame um profissional antes de a obra começar: o orçamento fica claro e sem surpresa.", "Peça o orçamento por escrito, com material, mão de obra e prazo.", "Prepare o local: proteja móveis e libere o acesso para o trabalho render.", "Material de qualidade custa um pouco mais, mas dura bem mais.", "Peça garantia do serviço e guarde o contato de quem fez."],
    comida: ["Peça com antecedência em datas especiais: a agenda enche rápido.", "Confira o prazo de validade e a procedência dos ingredientes.", "Escolha o tamanho certo para o grupo: evita falta e desperdício.", "Guarde direito: pergunte como conservar e por quanto tempo.", "Fale com a gente pelo WhatsApp e monte o pedido do seu jeito."],
    beleza: ["Agende com antecedência: horário marcado é horário garantido.", "Conte o que você quer: referência em foto ajuda muito.", "Cuide em casa: o resultado dura mais com o cuidado certo.", "Faça a manutenção no prazo indicado pelo profissional.", "Dúvida sobre o procedimento? Pergunte antes, a gente explica."],
    saude: ["Mantenha as consultas e exames em dia, mesmo sem sintomas.", "Anote suas dúvidas antes de chegar: o atendimento rende mais.", "Siga a orientação do profissional até o fim do tratamento.", "Hábitos simples fazem diferença: sono, água e movimento.", "Agende pelo WhatsApp e escolha o melhor horário."],
    pets: ["Vacinas e vermífugo em dia protegem o seu pet e a família.", "Alimentação certa para a idade e o porte do animal.", "Passeio e brincadeira todos os dias gastam energia e dão alegria.", "Banho e tosa regulares previnem pele e pelo com problema.", "Notou algo diferente? Traga o pet para uma avaliação."],
    carro: ["Faça a revisão no prazo: o carro agradece e o bolso também.", "Confira óleo, pneus e freios com frequência.", "Barulho diferente é sinal de alerta: não deixe para depois.", "Peça a lista do que foi trocado e guarde a nota.", "Agende pelo WhatsApp e evite fila."],
    negocio: ["Defina o objetivo antes de começar: o que você quer alcançar?", "Conheça o seu cliente: é para ele que você comunica.", "Mantenha a sua marca consistente: cores, logo e jeito de falar.", "Planeje o mês e poste com regularidade, sem exagero.", "Meça o que funciona e repita o que deu certo."],
    comercio: ["Conheça os nossos produtos e peça ajuda para escolher.", "Compare qualidade e preço antes de decidir.", "Aproveite as promoções da semana: elas mudam sempre.", "Guarde a nota: ela garante a troca e a garantia.", "Peça pelo WhatsApp e retire ou receba onde preferir."]
  };
  var PASSOS = [["Fale com a gente", "Chame no WhatsApp e conte o que você precisa."], ["Receba o orçamento", "Valores claros, sem surpresa."], ["Combine o melhor dia", "Escolhemos o horário que fica bom para você."], ["Serviço feito com capricho", "Qualidade e cuidado do começo ao fim."], ["Pós-atendimento", "Ficou alguma dúvida? Estamos aqui."]];
  var PORQUE = [["Atendimento direto", "Você fala com quem resolve, sem enrolação."], ["Preço justo", "Orçamento claro e sem custo escondido."], ["Qualidade", "Cuidado em cada detalhe do que entregamos."], ["Compromisso", "Combinou, cumpriu: prazo e palavra em dia."], ["Experiência", "Clientes satisfeitos na nossa região."]];
  var ROTEIROS = {
    dicas: { nome: "Dicas do ramo", capa: function (e, n) { return [n + " dicas que todo cliente deveria saber", "Salve este post para consultar depois"]; } },
    passos: { nome: "Como funciona (passo a passo)", capa: function () { return ["Como funciona o nosso atendimento", "Simples, em poucos passos"]; } },
    porque: { nome: "Por que escolher a gente", capa: function (e) { return ["Por que escolher " + (e.nome || "a nossa empresa") + "?", "Veja o que nos diferencia"]; } }
  };
  function grupoDe(e) { try { return window.AN_ARTES.grupoRamo(e.ramo); } catch (x) { return "comercio"; } }
  // monta as telas: capa + (n-2) de conteúdo + chamada final
  function roteiro(tipo, e, n) {
    e = e || {}; n = Math.max(3, Math.min(7, n | 0 || 5)); var k = n - 2, itens, i;
    if (tipo === "passos") itens = PASSOS.map(function (p) { return { t: p[0], x: p[1] }; });
    else if (tipo === "porque") itens = PORQUE.map(function (p) { return { t: p[0], x: p[1] }; });
    else itens = (DICAS[grupoDe(e)] || DICAS.comercio).map(function (d) { return { t: "", x: d }; });
    var cp = (ROTEIROS[tipo] || ROTEIROS.dicas).capa(e, k), tel = [{ tipo: "capa", t: cp[0], x: cp[1] }];
    for (i = 0; i < k; i++) tel.push({ tipo: "item", t: itens[i % itens.length].t, x: itens[i % itens.length].x });
    tel.push({ tipo: "cta", t: "Gostou? Fale com a gente!", x: "Chame no WhatsApp e peça o seu orçamento." });
    return tel;
  }
  function quebra(cx, txt, larg) {
    var linhas = [], par = String(txt || "").split("\n"), j, pal, l, t, k;
    for (j = 0; j < par.length; j++) { pal = par[j].split(/\s+/).filter(Boolean); l = ""; if (!pal.length) { linhas.push(""); continue; } for (k = 0; k < pal.length; k++) { t = l ? l + " " + pal[k] : pal[k]; if (cx.measureText(t).width > larg && l) { linhas.push(l); l = pal[k]; } else l = t; } linhas.push(l); }
    return linhas;
  }
  function escurece(hex, f) { var n = parseInt(String(hex || "#7c3aed").slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return "rgb(" + Math.round(r * f) + "," + Math.round(g * f) + "," + Math.round(b * f) + ")"; }
  function luz(hex) { var n = parseInt(String(hex || "#000000").slice(1), 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; }
  // texto que cabe: reduz a fonte até caber na altura
  function bloco(cx, txt, x, y, larg, altMax, tam, tamMin, peso, cor, ent, alinhar) {
    var s = tam, l;
    for (; s >= tamMin; s -= 4) { cx.font = peso + " " + s + "px " + FONTE; l = quebra(cx, txt, larg); if (l.length * s * ent <= altMax) break; }
    cx.fillStyle = cor; cx.textAlign = alinhar || "left"; cx.textBaseline = "top"; var py = y;
    l.forEach(function (ln) { cx.fillText(ln, x, py); py += s * ent; });
    return py;
  }
  // desenha a tela i (0 = capa) de n
  function desenhar(cv, tela, i, n, e, logo, estilo) {
    e = e || {}; estilo = estilo || {}; cv.width = W; cv.height = H;
    var cx = cv.getContext("2d"), cor1 = estilo.cor1 || e.cor1 || "#7c3aed", cor2 = estilo.cor2 || e.cor2 || "#f59e0b", escuro = luz(cor1) <= 0.62, P = 80, cheio = tela.tipo !== "item";
    var fundo = cheio ? cor1 : "#ffffff", txt = cheio ? (escuro ? "#ffffff" : "#1d1830") : "#1d1830", txt2 = cheio ? (escuro ? "rgba(255,255,255,.85)" : "rgba(29,24,48,.78)") : "#4b4763";
    if (cheio) { var g = cx.createLinearGradient(0, 0, W, H); g.addColorStop(0, cor1); g.addColorStop(1, escurece(cor1, escuro ? 0.62 : 0.86)); cx.fillStyle = g; } else cx.fillStyle = fundo;
    cx.fillRect(0, 0, W, H);
    cx.globalAlpha = cheio ? 0.16 : 0.1; cx.fillStyle = cor2; cx.beginPath(); cx.arc(W - 40, 140, 280, 0, 7); cx.fill(); cx.beginPath(); cx.arc(20, H - 260, 210, 0, 7); cx.fill(); cx.globalAlpha = 1;
    // cabeçalho: logo + nome
    var y = P, tl = 96;
    if (logo) { cx.save(); cx.beginPath(); cx.arc(P + tl / 2, y + tl / 2, tl / 2, 0, 7); cx.fillStyle = "#fff"; cx.fill(); cx.clip(); var lw = logo.naturalWidth || logo.width, lh = logo.naturalHeight || logo.height, k = Math.min((tl - 12) / lw, (tl - 12) / lh); cx.drawImage(logo, P + (tl - lw * k) / 2, y + (tl - lh * k) / 2, lw * k, lh * k); cx.restore(); }
    var nx = P + (logo ? tl + 24 : 0);
    cx.font = "700 40px " + FONTE; cx.fillStyle = cheio ? txt : "#1d1830"; cx.textAlign = "left"; cx.textBaseline = "middle"; cx.fillText(String(e.nome || "").slice(0, 28), nx, y + tl / 2);
    var larg = W - 2 * P, topo = 250, base = H - 190;
    if (tela.tipo === "capa") {
      var py = bloco(cx, tela.t, P, topo + 120, larg, 560, 104, 60, "800", txt, 1.12);
      cx.fillStyle = cor2; cx.fillRect(P, py + 30, 140, 10);
      bloco(cx, tela.x, P, py + 80, larg, 200, 44, 30, "500", txt2, 1.3);
    } else if (tela.tipo === "item") {
      cx.font = "800 150px " + FONTE; cx.fillStyle = cor1; cx.textAlign = "left"; cx.textBaseline = "top"; cx.fillText(String(i), P, topo);
      cx.fillStyle = cor2; cx.fillRect(P, topo + 170, 120, 10);
      var ty = topo + 220;
      if (tela.t) { ty = bloco(cx, tela.t, P, ty, larg, 260, 88, 48, "800", "#1d1830", 1.15) + 24; bloco(cx, tela.x, P, ty, larg, base - ty, 56, 34, "500", txt2, 1.35); }
      else bloco(cx, tela.x, P, ty, larg, base - ty, 64, 36, "700", "#1d1830", 1.28);
    } else {
      var yy = bloco(cx, tela.t, P, topo + 100, larg, 420, 92, 54, "800", txt, 1.12) + 30;
      yy = bloco(cx, tela.x, P, yy, larg, 200, 46, 30, "500", txt2, 1.3) + 40;
      var cont = [e.whatsapp ? "WhatsApp: " + e.whatsapp : "", e.instagram ? "Instagram: " + (/^@/.test(e.instagram) ? e.instagram : "@" + e.instagram) : "", e.site ? e.site : "", e.cidade ? e.cidade + (e.endereco ? " · " + e.endereco : "") : "", e.horario || ""].filter(Boolean);
      // cada contato quebra em mais de uma linha se não couber (antes o endereço era cortado na borda)
      cx.font = "700 40px " + FONTE;
      var linhas = []; cont.forEach(function (c0) {
        var cur = ""; String(c0).split(" ").forEach(function (w0) { var t0 = cur ? cur + " " + w0 : w0; if (cx.measureText(t0).width <= larg - 72 || !cur) cur = t0; else { linhas.push(cur); cur = w0; } });
        if (cur) linhas.push(cur);
      });
      var bh = linhas.length * 54 + 50; cx.fillStyle = "rgba(255,255,255,.16)"; cx.beginPath(); cx.roundRect ? cx.roundRect(P, yy, larg, bh, 28) : cx.rect(P, yy, larg, bh); cx.fill();
      cx.font = "700 40px " + FONTE; cx.fillStyle = txt; cx.textBaseline = "middle"; cx.textAlign = "left";
      linhas.forEach(function (c0, q) { cx.fillText(c0, P + 36, yy + 25 + 27 + q * 54); });
    }
    // rodapé: pontos de progresso + "arraste"
    var dy = H - 96, dw = 26, gap = 18, tot = n * dw + (n - 1) * gap, dx = P;
    for (var q = 0; q < n; q++) { cx.fillStyle = q === i ? (cheio ? txt : cor1) : (cheio ? "rgba(255,255,255,.35)" : "rgba(29,24,48,.18)"); if (cheio && !escuro) cx.fillStyle = q === i ? txt : "rgba(29,24,48,.25)"; cx.beginPath(); cx.arc(dx + dw / 2, dy, dw / 2 - (q === i ? 0 : 5), 0, 7); cx.fill(); dx += dw + gap; }
    if (i < n - 1) { cx.font = "700 38px " + FONTE; cx.fillStyle = cheio ? txt : cor1; cx.textAlign = "right"; cx.textBaseline = "middle"; cx.fillText("Arraste  →", W - P, dy); }
    return cv;
  }
  // legenda com palavras de busca (ramo, cidade) e chamada para salvar
  function legenda(tipo, tela0, e) {
    e = e || {}; var t = String(tela0.t || "").trim(), busca = [e.ramo, e.cidade].filter(Boolean).join(" em ");
    var contato = [e.whatsapp ? "📲 WhatsApp: " + e.whatsapp : "", e.endereco ? "📍 " + e.endereco + (e.cidade ? " - " + e.cidade : "") : (e.cidade ? "📍 " + e.cidade : ""), e.horario ? "🕒 " + e.horario : "", e.site ? "🌐 " + e.site : ""].filter(Boolean).join("\n");
    var tags = ""; try { tags = window.AN_ARTES.legenda("aviso", { titulo: "", texto: "" }, e, {}).split("\n").pop(); } catch (x) { tags = ""; }
    return "🎠 " + t + "\n\nArraste para o lado e veja tudo. 👉\n💾 Salve este post para consultar depois e 📤 envie para quem precisa.\n\n" + (e.nome ? e.nome + "\n" : "") + (busca ? "🔎 " + busca + "\n" : "") + (contato ? contato + "\n" : "") + (tags ? "\n" + tags : "");
  }
  window.AN_CARR = { ROTEIROS: ROTEIROS, roteiro: roteiro, desenhar: desenhar, legenda: legenda, W: W, H: H };
})();
