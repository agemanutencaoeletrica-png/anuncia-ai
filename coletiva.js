// Propaganda coletiva (painel do dono): uma arte com vários clientes juntos.
// Entram só as empresas do Guia (vitrine ligada por escolha delas + assinatura em dia): usa a mesma função pública "guia".
(function () {
  "use strict";
  var A = window.AN, esc = A.esc, $ = A.$, $$ = A.$$, CFG = A.CFG;
  var FORMATOS = { post: { w: 1080, h: 1350, linhas: 4, nome: "Post (feed) 1080×1350" }, story: { w: 1080, h: 1920, linhas: 5, nome: "Story / Status 1080×1920" } };
  var COLS = 3, qrPronto = null;

  function carregarQr() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (!qrPronto) qrPronto = new Promise(function (ok, falha) {
      var sc = document.createElement("script"); sc.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js";
      sc.onload = function () { window.qrcode ? ok(window.qrcode) : falha(new Error("QR indisponível.")); };
      sc.onerror = function () { qrPronto = null; sc.remove(); falha(new Error("Sem internet para gerar o QR Code.")); };
      document.head.appendChild(sc);
    });
    return qrPronto;
  }
  function urlLogo(caminho) {
    return caminho ? CFG.SUPABASE_URL + "/storage/v1/object/public/logos/" + String(caminho).split("/").map(encodeURIComponent).join("/") : "";
  }
  function carregarImg(u) {
    return new Promise(function (ok) {
      if (!u) return ok(null);
      var im = new Image(); im.crossOrigin = "anonymous"; im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = u;
    });
  }
  function linkGuia() { return new URL("guia.html", location.href).href; }
  function rr(cx, x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function quebrar(cx, texto, maxw, maxLinhas) {
    var pal = String(texto || "").split(/\s+/), linhas = [], at = "";
    pal.forEach(function (p) { var t = (at + " " + p).trim(); if (cx.measureText(t).width <= maxw || !at) at = t; else { linhas.push(at); at = p; } });
    if (at) linhas.push(at);
    if (linhas.length > maxLinhas) { linhas = linhas.slice(0, maxLinhas); var u = linhas[maxLinhas - 1]; while (u.length > 1 && cx.measureText(u + "…").width > maxw) u = u.slice(0, -1); linhas[maxLinhas - 1] = u + "…"; }
    return linhas;
  }

  // desenha uma página da arte. itens: empresas desta página; imgs: slug -> Image|null
  function desenhar(canvas, itens, pagina, paginas, fmt, imgs, Q) {
    var F = FORMATOS[fmt], W = F.w, H = F.h; canvas.width = W; canvas.height = H;
    var cx = canvas.getContext("2d"), M = 64;
    var g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#6d28d9"); g.addColorStop(1, "#a855f7"); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.fillStyle = "rgba(255,255,255,.10)"; cx.beginPath(); cx.arc(W - 60, 40, 330, 0, 7); cx.fill();
    cx.fillStyle = "rgba(245,158,11,.16)"; cx.beginPath(); cx.arc(40, H - 120, 300, 0, 7); cx.fill();
    var topo = fmt === "story" ? 110 : 36, rede = CFG.NOME_REDE || "AGE Conecta", slogan = CFG.SLOGAN_REDE || "";
    cx.textAlign = "center"; cx.fillStyle = "#fff"; cx.font = "900 78px system-ui, Arial, sans-serif"; cx.fillText(rede, W / 2, topo + 78);
    cx.fillStyle = "#fde68a"; cx.font = "700 32px system-ui, Arial, sans-serif";
    quebrar(cx, slogan, W - 2 * M, 2).forEach(function (l, i) { cx.fillText(l, W / 2, topo + 126 + i * 38); });
    cx.fillStyle = "#fff"; cx.font = "800 38px system-ui, Arial, sans-serif"; cx.fillText("Empresas da nossa rede", W / 2, topo + 196);
    var rodapeH = fmt === "story" ? 250 : 210, gy0 = topo + 226, gy1 = H - rodapeH - (fmt === "story" ? 120 : 64);
    var gap = 20, cw = (W - 2 * M - gap * (COLS - 1)) / COLS, ch = (gy1 - gy0 - gap * (F.linhas - 1)) / F.linhas;
    var usadas = Math.ceil(itens.length / COLS), oy = (F.linhas - usadas) * (ch + gap) / 2;
    itens.forEach(function (e, i) {
      var lin = Math.floor(i / COLS), col = i % COLS, nLin = Math.min(COLS, itens.length - lin * COLS);
      var x0 = M + (COLS - nLin) * (cw + gap) / 2 + col * (cw + gap), y = gy0 + oy + lin * (ch + gap);
      cx.save(); cx.shadowColor = "rgba(30,10,70,.25)"; cx.shadowBlur = 16; cx.shadowOffsetY = 6; cx.fillStyle = "#fff"; rr(cx, x0, y, cw, ch, 26); cx.fill(); cx.restore();
      var im = imgs[e.slug], bx = x0 + 18, by = y + 12, bw = cw - 36, bh = ch * 0.40;
      if (im) { var k = Math.min(bw / im.naturalWidth, bh / im.naturalHeight); cx.drawImage(im, bx + (bw - im.naturalWidth * k) / 2, by + (bh - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k); }
      else { var r = Math.min(bh, bw) / 2; cx.fillStyle = /^#[0-9a-f]{6}$/i.test(e.cor1 || "") ? e.cor1 : "#7c3aed"; cx.beginPath(); cx.arc(bx + bw / 2, by + bh / 2, r, 0, 7); cx.fill();
        cx.fillStyle = "#fff"; cx.font = "900 " + Math.round(r) + "px system-ui, Arial, sans-serif"; cx.textBaseline = "middle"; cx.fillText(String(e.nome || "?").charAt(0).toUpperCase(), bx + bw / 2, by + bh / 2 + 3); cx.textBaseline = "alphabetic"; }
      cx.fillStyle = "#2e1065"; cx.font = "800 26px system-ui, Arial, sans-serif";
      var nome = quebrar(cx, e.nome, cw - 28, 2), ty = y + 12 + bh + 30;
      nome.forEach(function (l, j) { cx.fillText(l, x0 + cw / 2, ty + j * 30); });
      if (e.ramo) { cx.fillStyle = "#7c3aed"; cx.font = "600 21px system-ui, Arial, sans-serif"; var rl = quebrar(cx, e.ramo, cw - 28, 1)[0]; cx.fillText(rl, x0 + cw / 2, ty + (nome.length - 1) * 30 + 28); }
    });
    // rodapé: QR do guia + chamada
    var fy = H - rodapeH - (fmt === "story" ? 90 : 44), fh = rodapeH;
    cx.fillStyle = "#fff"; rr(cx, M - 10, fy, W - 2 * M + 20, fh, 32); cx.fill();
    var qs = fh - 52, qx = M + 14, qy = fy + 26;
    if (Q) { var qr = Q(0, "M"); qr.addData(linkGuia()); qr.make(); var n = qr.getModuleCount(), m = qs / (n + 2);
      cx.fillStyle = "#fff"; cx.fillRect(qx, qy, qs, qs); cx.fillStyle = "#4c1d95";
      for (var r2 = 0; r2 < n; r2++) for (var c2 = 0; c2 < n; c2++) if (qr.isDark(r2, c2)) cx.fillRect(qx + (c2 + 1) * m, qy + (r2 + 1) * m, Math.ceil(m), Math.ceil(m)); }
    cx.textAlign = "left"; var tx = qx + qs + 34;
    cx.fillStyle = "#4c1d95"; cx.font = "900 44px system-ui, Arial, sans-serif"; cx.fillText("Encontre no Guia", tx, fy + 74);
    cx.fillStyle = "#3b3354"; cx.font = "600 28px system-ui, Arial, sans-serif"; cx.fillText("Empresas da sua cidade, direto", tx, fy + 118); cx.fillText("no WhatsApp.", tx, fy + 154);
    cx.fillStyle = "#7c3aed"; cx.font = "600 23px system-ui, Arial, sans-serif"; cx.fillText("aponte a câmera para abrir o Guia", tx, fy + fh - 28);
    if (paginas > 1) { cx.textAlign = "right"; cx.fillStyle = "#6b21a8"; cx.font = "700 24px system-ui, Arial, sans-serif"; cx.fillText((pagina + 1) + "/" + paginas, W - M, fy + 40); }
    cx.textAlign = "center"; cx.fillStyle = "#f3e8ff"; cx.font = "600 24px system-ui, Arial, sans-serif";
    cx.fillText("Anuncia Aí · artes com a sua marca", W / 2, H - (fmt === "story" ? 52 : 14));
  }

  function legenda(lista) {
    var linhas = lista.map(function (e) {
      var ig = e.instagram ? (" " + (String(e.instagram).charAt(0) === "@" ? e.instagram : "@" + String(e.instagram).replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, ""))) : "";
      return "• " + e.nome + (e.ramo ? " — " + e.ramo : "") + ig;
    });
    return "🤝 " + (CFG.NOME_REDE || "AGE Conecta") + (CFG.SLOGAN_REDE ? ": " + CFG.SLOGAN_REDE : "") + "\n\nConheça empresas da nossa rede:\n" + linhas.join("\n") +
      "\n\n👉 Encontre a empresa certa no Guia: " + linkGuia();
  }

  function ver(c, sb) {
    c.innerHTML = '<div class="cartao"><h2>📣 Propaganda coletiva</h2><div class="mudo peq">Carregando o Guia...</div></div>';
    Promise.resolve(sb.rpc("guia", { p_cidade: null, p_ramo: null, p_busca: null })).then(function (r) {
      if (r.error) throw r.error;
      montar(c, r.data || []);
    }).catch(function (e) { c.innerHTML = '<div class="cartao"><h2>📣 Propaganda coletiva</h2><div class="aviso erro">' + esc(A.msgErro(e)) + "</div></div>"; });
  }

  function montar(c, todas) {
    var cidades = {}; todas.forEach(function (e) { var k = String(e.cidade || "").trim(); if (k) cidades[k.toLowerCase()] = cidades[k.toLowerCase()] || k; });
    var sel = {}; todas.forEach(function (e) { sel[e.slug] = true; });
    var cache = {}, pagina = 0, fmt = "post", cidade = "", Q = null;
    c.innerHTML = '<div class="cartao"><h2>📣 Propaganda coletiva</h2>' +
      '<p class="mudo peq">Uma arte só com vários clientes juntos, para divulgar o Guia. Entram as empresas que <b>ligaram a vitrine</b> (aparecem no Guia por escolha delas) e estão com a <b>assinatura em dia</b>. Mostra só o que já é público: nome, ramo e logo.</p>' +
      (todas.length ? '<div class="duas"><div><label for="co-fmt">Formato</label><select id="co-fmt">' + Object.keys(FORMATOS).map(function (k) { return '<option value="' + k + '">' + FORMATOS[k].nome + "</option>"; }).join("") + "</select></div>" +
        '<div><label for="co-cid">Cidade</label><select id="co-cid"><option value="">Todas</option>' + Object.keys(cidades).sort().map(function (k) { return '<option value="' + esc(cidades[k]) + '">' + esc(cidades[k]) + "</option>"; }).join("") + "</select></div></div>" +
        '<p class="peq" style="margin:10px 0 4px"><b>Quem entra</b> <button class="texto peq" id="co-todas">marcar todas</button> · <button class="texto peq" id="co-nenhuma">desmarcar</button></p><div id="co-lista" style="max-height:220px;overflow:auto;border:1px solid var(--borda);border-radius:10px;padding:6px 10px"></div>' : '<div class="aviso">Ainda não há empresas no Guia (vitrine ligada e assinatura em dia).</div>') +
      "</div>" + (todas.length ? '<div class="cartao"><div id="co-info" class="mudo peq"></div><div style="text-align:center;margin:10px 0"><canvas id="co-cv" style="max-width:100%;height:auto;border-radius:12px;box-shadow:var(--sombra)"></canvas></div>' +
        '<div class="acoes" style="justify-content:center"><button id="co-ant">← Anterior</button><button id="co-prox">Próxima →</button></div>' +
        '<div class="acoes" style="justify-content:center"><button class="prim" id="co-baixar">⬇ Baixar esta imagem</button><button id="co-todasimg">⬇ Baixar todas</button></div>' +
        '<label for="co-leg" style="margin-top:12px">Legenda pronta</label><textarea id="co-leg" rows="8"></textarea><div class="acoes"><button id="co-copiar">📋 Copiar legenda</button></div></div>' : "");
    if (!todas.length) return;
    function lista() { return todas.filter(function (e) { return (!cidade || String(e.cidade || "").trim().toLowerCase() === cidade.toLowerCase()) && sel[e.slug]; }); }
    function visiveis() { return todas.filter(function (e) { return !cidade || String(e.cidade || "").trim().toLowerCase() === cidade.toLowerCase(); }); }
    function checks() {
      $("#co-lista", c).innerHTML = visiveis().map(function (e) { return '<label class="marca-linha" style="font-weight:400"><input type="checkbox" data-s="' + esc(e.slug) + '"' + (sel[e.slug] ? " checked" : "") + "> " + esc(e.nome) + (e.ramo ? ' <span class="mudo peq">· ' + esc(e.ramo) + "</span>" : "") + "</label>"; }).join("");
      $$("[data-s]", c).forEach(function (i) { i.onchange = function () { sel[i.dataset.s] = i.checked; pagina = 0; redesenhar(); }; });
    }
    function paginas(l) { var max = COLS * FORMATOS[fmt].linhas, n = Math.ceil(l.length / max), por = Math.ceil(l.length / (n || 1)), p = []; for (var i = 0; i < l.length; i += por) p.push(l.slice(i, i + por)); return p; }   // reparte por igual (14 empresas = 7 + 7)
    function imagens(itens) { return Promise.all(itens.map(function (e) { if (cache[e.slug] !== undefined) return cache[e.slug]; return carregarImg(urlLogo(e.logo)).then(function (im) { cache[e.slug] = im; return im; }); })).then(function () { var m = {}; itens.forEach(function (e) { m[e.slug] = cache[e.slug]; }); return m; }); }
    function pintar(canvas, ps, i) { return imagens(ps[i]).then(function (m) { return (Q ? Promise.resolve(Q) : carregarQr().then(function (q) { Q = q; return q; }).catch(function () { return null; })).then(function (q) { desenhar(canvas, ps[i], i, ps.length, fmt, m, q); }); }); }
    function redesenhar() {
      var l = lista(), ps = paginas(l); $("#co-leg", c).value = legenda(l);
      if (!ps.length) { $("#co-info", c).textContent = "Marque ao menos uma empresa."; var cv = $("#co-cv", c); cv.width = 10; cv.height = 10; return; }
      if (pagina >= ps.length) pagina = ps.length - 1;
      $("#co-info", c).textContent = l.length + " empresa(s) · imagem " + (pagina + 1) + " de " + ps.length;
      $("#co-ant", c).disabled = pagina === 0; $("#co-prox", c).disabled = pagina >= ps.length - 1;
      pintar($("#co-cv", c), ps, pagina);
    }
    function baixar(canvas, nome) { canvas.toBlob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }, "image/jpeg", 0.92); }
    $("#co-fmt", c).onchange = function () { fmt = this.value; pagina = 0; redesenhar(); };
    $("#co-cid", c).onchange = function () { cidade = this.value; pagina = 0; checks(); redesenhar(); };
    $("#co-todas", c).onclick = function () { visiveis().forEach(function (e) { sel[e.slug] = true; }); checks(); redesenhar(); };
    $("#co-nenhuma", c).onclick = function () { visiveis().forEach(function (e) { sel[e.slug] = false; }); checks(); redesenhar(); };
    $("#co-ant", c).onclick = function () { if (pagina > 0) { pagina--; redesenhar(); } };
    $("#co-prox", c).onclick = function () { pagina++; redesenhar(); };
    $("#co-copiar", c).onclick = function () { A.copiar($("#co-leg", c).value, "Legenda copiada"); };
    $("#co-baixar", c).onclick = function () { baixar($("#co-cv", c), "propaganda-coletiva-" + fmt + "-" + (pagina + 1) + ".jpg"); };
    $("#co-todasimg", c).onclick = function () {
      var ps = paginas(lista()), tmp = document.createElement("canvas"), i = 0, b = this; if (!ps.length) return; A.ocupado(b, true, "Gerando...");
      (function prox() { if (i >= ps.length) { A.ocupado(b, false); return; } pintar(tmp, ps, i).then(function () { baixar(tmp, "propaganda-coletiva-" + fmt + "-" + (i + 1) + ".jpg"); i++; setTimeout(prox, 700); }); })();
    };
    checks(); redesenhar();
  }
  window.AN_COLETIVA = { ver: ver, desenhar: desenhar, legenda: legenda };
})();
